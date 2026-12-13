const pool = require('../config/db');
const payments = require('../repositories/payments.repository');
const appointments = require('../repositories/appointments.repository');
const { AppError } = require('../utils/errors');

const ALL_ROLES = ['client', 'receptionist', 'admin'];
const REGISTER_ROLES = ['receptionist', 'admin'];

function toMysqlDateTime(value) {
    return value
        ? new Date(value).toISOString().slice(0, 19).replace('T', ' ')
        : null;
}

function assertRole(reqUser, roles, message) {
    if (!roles.includes(reqUser.role)) {
        throw new AppError(403, 'FORBIDDEN', message);
    }
}

function assertScope(payment, reqUser) {
    if (
        reqUser.role === 'client' &&
        Number(payment.owner_id) !== Number(reqUser.id)
    ) {
        throw new AppError(
            404,
            'PAYMENT_NOT_FOUND',
            'El pago no existe.'
        );
    }
}

async function getById(id, reqUser) {
    assertRole(
        reqUser,
        ALL_ROLES,
        'No tenes permisos para consultar pagos.'
    );

    const payment = await payments.findById(id);

    if (!payment) {
        throw new AppError(
            404,
            'PAYMENT_NOT_FOUND',
            'El pago no existe.'
        );
    }

    assertScope(payment, reqUser);

    return {
        id: Number(payment.id),
        appointmentId: Number(payment.appointment_id),
        amount: Number(payment.amount),
        method: payment.method,
        paymentDate: payment.payment_date,
        createdAt: payment.created_at,
        ...(reqUser.role !== 'client' && {
            registeredById: Number(payment.registered_by_id),
        }),
    };
}

async function list(reqUser, query) {
    assertRole(
        reqUser,
        ALL_ROLES,
        'No tenes permisos para consultar pagos.'
    );

    const page = query.page || 1;
    const limit = query.limit || 20;
    const offset = (page - 1) * limit;

    const ownerId =
        reqUser.role === 'client' ? reqUser.id : undefined;

    const filters = {
        ownerId,
        appointmentId: query.appointmentId,
        from: query.from,
        to: query.to,
        method: query.method,
    };

    const [rows, total] = await Promise.all([
        payments.list({
            ...filters,
            sort: query.sort,
            order: query.order,
            limit,
            offset,
        }),
        payments.count(filters),
    ]);

    return {
        payments: rows.map((payment) => ({
            id: Number(payment.id),
            appointmentId: Number(payment.appointment_id),
            amount: Number(payment.amount),
            method: payment.method,
            paymentDate: payment.payment_date,
            ...(reqUser.role !== 'client' && {
                registeredById: Number(payment.registered_by_id),
                registeredBy: {
                    id: Number(payment.registered_by_id),
                    firstName: payment.registered_by_first_name,
                    lastName: payment.registered_by_last_name,
                },
            }),
            createdAt: payment.created_at,
        })),
        meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
}

async function create(reqUser, data) {
    assertRole(
        reqUser,
        REGISTER_ROLES,
        'No tenes permisos para registrar pagos.'
    );

    const connection = await pool.getConnection();
    let createdId;

    try {
        await connection.beginTransaction();

        const appointment = await appointments.lockById(
            data.appointmentId,
            connection
        );

        if (!appointment) {
            throw new AppError(
                404,
                'APPOINTMENT_NOT_FOUND',
                'El turno no existe.'
            );
        }

        if (appointment.status === 'cancelled') {
            throw new AppError(
                409,
                'APPOINTMENT_CANCELLED',
                'No se pueden registrar pagos para turnos cancelados.'
            );
        }

        const paid = await appointments.sumPayments(
            data.appointmentId,
            connection
        );

        const appointmentAmount = Math.round(
            Number(appointment.amount) * 100
        );
        const paidAmount = Math.round(paid * 100);
        const paymentAmount = Math.round(Number(data.amount) * 100);

        if (paidAmount + paymentAmount > appointmentAmount) {
            throw new AppError(
                409,
                'PAYMENT_EXCEEDS_BALANCE',
                'El pago supera el saldo pendiente del turno.'
            );
        }

        createdId = await payments.create(
            {
                appointmentId: data.appointmentId,
                amount: data.amount,
                method: data.method,
                paymentDate: toMysqlDateTime(data.paymentDate),
                registeredById: reqUser.id,
            },
            connection
        );

        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }

    return getById(createdId, reqUser);
}

async function update(id, data, reqUser) {
    assertRole(
        reqUser,
        REGISTER_ROLES,
        'No tenes permisos para modificar pagos.'
    );

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const current = await payments.lockById(id, connection);

        if (!current) {
            throw new AppError(
                404,
                'PAYMENT_NOT_FOUND',
                'El pago no existe.'
            );
        }

        const appointment = await appointments.lockById(
            current.appointment_id,
            connection
        );

        if (!appointment) {
            throw new AppError(
                404,
                'APPOINTMENT_NOT_FOUND',
                'El turno no existe.'
            );
        }

        if (appointment.status === 'cancelled') {
            throw new AppError(
                409,
                'APPOINTMENT_CANCELLED',
                'No se pueden modificar pagos de turnos cancelados.'
            );
        }

        if (data.amount !== undefined) {
            const paid = await appointments.sumPayments(
                current.appointment_id,
                connection
            );

            const otherPaidCents = Math.round(
                (paid - Number(current.amount)) * 100
            );
            const nextAmountCents = Math.round(
                Number(data.amount) * 100
            );
            const appointmentAmountCents = Math.round(
                Number(appointment.amount) * 100
            );

            if (
                otherPaidCents + nextAmountCents >
                appointmentAmountCents
            ) {
                throw new AppError(
                    409,
                    'PAYMENT_EXCEEDS_BALANCE',
                    'El pago supera el saldo pendiente del turno.'
                );
            }
        }

        const changes = {};

        if (data.amount !== undefined) {
            changes.amount = data.amount;
        }
        if (data.method !== undefined) {
            changes.method = data.method;
        }
        if (data.paymentDate !== undefined) {
            changes.paymentDate = toMysqlDateTime(data.paymentDate);
        }

        await payments.update(id, changes, connection);
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }

    return getById(id, reqUser);
}

async function remove(id, reqUser) {
    assertRole(
        reqUser,
        REGISTER_ROLES,
        'No tenes permisos para eliminar pagos.'
    );

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const current = await payments.lockById(id, connection);

        if (!current) {
            throw new AppError(
                404,
                'PAYMENT_NOT_FOUND',
                'El pago no existe.'
            );
        }

        await payments.remove(id, connection);
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

module.exports = {
    getById,
    list,
    create,
    update,
    remove,
};