const pool = require('../config/db');
const env = require('../config/env');
const appointments = require('../repositories/appointments.repository');
const pets = require('../repositories/pets.repository');
const users = require('../repositories/users.repository');
const treatments = require('../repositories/treatments.repository');
const {
    canSetStatus,
    isPastAppointment,
    isValidDuration,
    isValidTimeBlock,
    isWithinSchedule,
    normalizeTime,
    timeToMinutes,
} = require('../domain/rules/appointment.rules');
const { clinicNow } = require('../utils/clinic-time');
const { AppError } = require('../utils/errors');

const ALL_ROLES = ['client', 'veterinarian', 'receptionist', 'admin'];
const ADMIN_ROLES = ['receptionist', 'admin'];
const DELETE_ROLES = ['veterinarian', 'receptionist', 'admin'];

const PATCH_FIELDS = [
    'status',
    'appointmentDate',
    'appointmentTime',
    'durationMinutes',
    'veterinarianId',
    'reason',
    'notes',
    'amount',
];

const PATCH_ALLOWED = {
    client: ['status'],
    veterinarian: ['status', 'reason', 'notes'],
    receptionist: PATCH_FIELDS,
    admin: PATCH_FIELDS,
};

function assertRole(reqUser, roles, message) {
    if (!roles.includes(reqUser.role)) {
        throw new AppError(403, 'FORBIDDEN', message);
    }
}

function assertScope(row, reqUser) {
    if (
        reqUser.role === 'client' &&
        Number(row.owner_id) !== Number(reqUser.id)
    ) {
        throw new AppError(
            404,
            'APPOINTMENT_NOT_FOUND',
            'El turno no existe.'
        );
    }

    if (
        reqUser.role === 'veterinarian' &&
        Number(row.veterinarian_id) !== Number(reqUser.id)
    ) {
        throw new AppError(
            404,
            'APPOINTMENT_NOT_FOUND',
            'El turno no existe.'
        );
    }
}

function assertNoFields(data, fields, message) {
    const present = fields.filter((field) => data[field] !== undefined);

    if (present.length > 0) {
        throw new AppError(
            422,
            'FORBIDDEN_FIELD',
            message,
            present.map((field) => ({
                field,
                message: 'Campo no permitido para tu rol.',
            }))
        );
    }
}

function assertPatchFields(reqUser, data) {
    const allowed = PATCH_ALLOWED[reqUser.role] || [];
    const present = PATCH_FIELDS.filter(
        (field) => data[field] !== undefined
    );
    const forbidden = present.filter((field) => !allowed.includes(field));

    if (forbidden.length > 0) {
        throw new AppError(
            422,
            'FORBIDDEN_FIELD',
            'Hay campos que no podes modificar con tu rol.',
            forbidden.map((field) => ({
                field,
                message: 'Campo no permitido para tu rol.',
            }))
        );
    }

    if (reqUser.role === 'client' && data.status !== 'cancelled') {
        throw new AppError(
            422,
            'FORBIDDEN_FIELD',
            'El cliente solo puede cancelar el turno.'
        );
    }

    if (
        ADMIN_ROLES.includes(reqUser.role) &&
        data.status === 'completed'
    ) {
        throw new AppError(
            422,
            'FORBIDDEN_FIELD',
            'Solo el veterinario asignado puede completar el turno.',
            [
                {
                    field: 'status',
                    message: 'Solo el veterinario asignado puede completar el turno.',
                },
            ]
        );
    }
}

function validatePet(pet, reqUser) {
    if (!pet) {
        throw new AppError(404, 'PET_NOT_FOUND', 'La mascota no existe.');
    }

    if (!pet.active) {
        throw new AppError(
            422,
            'INACTIVE_PET',
            'No se puede operar con una mascota inactiva.'
        );
    }

    if (
        reqUser.role === 'client' &&
        Number(pet.owner_id) !== Number(reqUser.id)
    ) {
        throw new AppError(404, 'PET_NOT_FOUND', 'La mascota no existe.');
    }
}

function validateVeterinarian(veterinarian) {
    if (
        !veterinarian ||
        veterinarian.role !== 'veterinarian' ||
        !veterinarian.active
    ) {
        throw new AppError(
            422,
            'INVALID_VETERINARIAN',
            'El veterinario debe existir, estar activo y tener rol de veterinario.'
        );
    }
}

function validateTreatment(treatment, petId, veterinarianId) {
    if (!treatment) {
        throw new AppError(
            404,
            'TREATMENT_NOT_FOUND',
            'El tratamiento no existe.'
        );
    }

    if (
        Number(treatment.pet_id) !== Number(petId) ||
        Number(treatment.veterinarian_id) !== Number(veterinarianId)
    ) {
        throw new AppError(
            422,
            'TREATMENT_MISMATCH',
            'El tratamiento no corresponde a la mascota o al veterinario.'
        );
    }

    if (treatment.status !== 'active') {
        throw new AppError(
            409,
            'TREATMENT_NOT_ACTIVE',
            'Solo se pueden asociar turnos a tratamientos activos.'
        );
    }
}

function validateSchedule(appointmentDate, appointmentTime, durationMinutes) {
    if (!isValidTimeBlock(appointmentTime)) {
        throw new AppError(
            422,
            'INVALID_TIME',
            'La hora debe estar en bloques de 30 minutos entre 09:00 y 17:30.'
        );
    }

    if (!isValidDuration(durationMinutes)) {
        throw new AppError(
            422,
            'INVALID_DURATION',
            'La duracion debe ser multiplo de 30 entre 30 y 510 minutos.'
        );
    }

    const start = timeToMinutes(appointmentTime);

    if (!isWithinSchedule(start, durationMinutes)) {
        throw new AppError(
            422,
            'OUT_OF_SCHEDULE',
            'El turno no puede terminar despues de las 17:30.'
        );
    }

    return {
        start,
        end: start + Number(durationMinutes),
    };
}

function buildTarget(locked, data) {
    return {
        petId: Number(locked.pet_id),
        veterinarianId:
            data.veterinarianId !== undefined
                ? data.veterinarianId
                : Number(locked.veterinarian_id),
        treatmentId:
            locked.treatment_id === null
                ? null
                : Number(locked.treatment_id),
        appointmentDate:
            data.appointmentDate !== undefined
                ? data.appointmentDate
                : locked.appointment_date,
        appointmentTime:
            data.appointmentTime !== undefined
                ? data.appointmentTime
                : normalizeTime(locked.appointment_time),
        durationMinutes:
            data.durationMinutes !== undefined
                ? data.durationMinutes
                : Number(locked.duration_minutes),
        reason:
            data.reason !== undefined ? data.reason : locked.reason,
        status: data.status !== undefined ? data.status : locked.status,
        amount:
            data.amount !== undefined ? data.amount : Number(locked.amount),
        notes: data.notes !== undefined ? data.notes : locked.notes,
    };
}

async function lockVeterinarianOrFail(veterinarianId, connection) {
    const locked = await appointments.lockVeterinarian(
        veterinarianId,
        connection
    );

    if (!locked) {
        throw new AppError(
            422,
            'INVALID_VETERINARIAN',
            'El veterinario debe existir, estar activo y tener rol de veterinario.'
        );
    }
}

async function assertAmountNotBelowPaid(
    appointmentId,
    amount,
    connection
) {
    const paid = await appointments.sumPayments(
        appointmentId,
        connection
    );

    if (Number(amount) < paid) {
        throw new AppError(
            409,
            'AMOUNT_BELOW_PAID',
            'El importe no puede ser menor a lo ya pagado.'
        );
    }
}

async function assertNoPaymentsForCancellation(appointmentId, connection) {
    const paid = await appointments.sumPayments(
        appointmentId,
        connection
    );

    if (paid > 0) {
        throw new AppError(
            409,
            'APPOINTMENT_HAS_PAYMENTS',
            'No se puede cancelar un turno con pagos registrados.'
        );
    }
}

async function list(reqUser, query) {
    assertRole(
        reqUser,
        ALL_ROLES,
        'No tenes permisos para consultar turnos.'
    );

    const page = query.page || 1;
    const limit = query.limit || 20;
    const offset = (page - 1) * limit;

    let ownerId = query.ownerId;
    let veterinarianId = query.veterinarianId;

    if (reqUser.role === 'client') {
        ownerId = reqUser.id;
    } else if (reqUser.role === 'veterinarian') {
        ownerId = undefined;
        veterinarianId = reqUser.id;
    }

    const filters = {
        ownerId,
        petId: query.petId,
        veterinarianId,
        treatmentId: query.treatmentId,
        status: query.status,
        date: query.date,
        from: query.from,
        to: query.to,
    };

    const [rows, total] = await Promise.all([
        appointments.listAppointments({
            ...filters,
            sort: query.sort || 'appointmentDate',
            order: query.order || 'desc',
            limit,
            offset,
        }),
        appointments.countAppointments(filters),
    ]);

    return {
        appointments: rows.map(appointments.toPublicAppointment),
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
        ALL_ROLES,
        'No tenes permisos para crear turnos.'
    );

    const isClient = reqUser.role === 'client';

    if (isClient) {
        assertNoFields(
            data,
            ['amount', 'notes', 'status', 'treatmentId'],
            'El cliente no puede indicar importe, notas, estado ni tratamiento.'
        );
    }

    if (reqUser.role === 'veterinarian') {
        if (Number(data.veterinarianId) !== Number(reqUser.id)) {
            throw new AppError(
                422,
                'FORBIDDEN_FIELD',
                'El veterinario solo puede crear turnos propios.',
                [
                    {
                        field: 'veterinarianId',
                        message: 'Debe coincidir con el veterinario autenticado.',
                    },
                ]
            );
        }

        if (data.treatmentId === undefined || data.treatmentId === null) {
            throw new AppError(
                422,
                'TREATMENT_REQUIRED',
                'El veterinario debe indicar un tratamiento propio.'
            );
        }
    }

    const pet = await pets.findById(data.petId);
    validatePet(pet, reqUser);

    const veterinarian = await users.findById(data.veterinarianId);
    validateVeterinarian(veterinarian);

    let treatment = null;

    if (data.treatmentId !== undefined && data.treatmentId !== null) {
        treatment = await treatments.findById(data.treatmentId);
        validateTreatment(
            treatment,
            data.petId,
            data.veterinarianId
        );
    }

    const durationMinutes = data.durationMinutes ?? 30;

    validateSchedule(
        data.appointmentDate,
        data.appointmentTime,
        durationMinutes
    );

    if (
        isClient &&
        isPastAppointment(
            data.appointmentDate,
            data.appointmentTime,
            clinicNow()
        )
    ) {
        throw new AppError(
            422,
            'PAST_DATE_NOT_ALLOWED',
            'El cliente no puede reservar un horario que ya paso.'
        );
    }

    const status = isClient ? 'pending' : 'confirmed';
    const amount = isClient
        ? env.clinic.defaultConsultationAmount
        : data.amount ?? env.clinic.defaultConsultationAmount;
    const notes = isClient ? null : data.notes ?? null;

    const connection = await pool.getConnection();
    let createdId;

    try {
        await connection.beginTransaction();

        await lockVeterinarianOrFail(data.veterinarianId, connection);

        if (treatment) {
            const lockedTreatment = await treatments.lockById(
                treatment.id,
                connection
            );

            validateTreatment(
                lockedTreatment,
                data.petId,
                data.veterinarianId
            );

            const sessionCount =
                await appointments.countNonCancelledSessions(
                    treatment.id,
                    connection
                );

            if (sessionCount >= Number(lockedTreatment.total_sessions)) {
                throw new AppError(
                    409,
                    'TREATMENT_SESSIONS_EXCEEDED',
                    'El tratamiento ya alcanzo su total de sesiones.'
                );
            }
        }

        const { start, end } = validateSchedule(
            data.appointmentDate,
            data.appointmentTime,
            durationMinutes
        );

        const overlaps = await appointments.findOverlaps(
            {
                veterinarianId: data.veterinarianId,
                appointmentDate: data.appointmentDate,
                startSeconds: start * 60,
                endSeconds: end * 60,
            },
            connection
        );

        if (overlaps.length > 0) {
            throw new AppError(
                409,
                'SLOT_OVERLAP',
                'El horario ya esta ocupado para ese veterinario.'
            );
        }

        const result = await appointments.createAppointment(
            {
                petId: data.petId,
                veterinarianId: data.veterinarianId,
                treatmentId: data.treatmentId ?? null,
                appointmentDate: data.appointmentDate,
                appointmentTime: data.appointmentTime,
                durationMinutes,
                reason: data.reason,
                status,
                amount,
                notes,
            },
            connection
        );

        createdId = result.insertId;
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }

    const created = await appointments.findById(createdId);

    return appointments.toPublicAppointment(created);
}

async function getById(id, reqUser) {
    assertRole(
        reqUser,
        ALL_ROLES,
        'No tenes permisos para consultar turnos.'
    );

    const appointment = await appointments.findById(id);

    if (!appointment) {
        throw new AppError(
            404,
            'APPOINTMENT_NOT_FOUND',
            'El turno no existe.'
        );
    }

    assertScope(appointment, reqUser);

    const payments = await appointments.listPayments(id);

    return appointments.toPublicAppointmentDetail(appointment, payments);
}

async function patch(id, data, reqUser) {
    assertRole(
        reqUser,
        ALL_ROLES,
        'No tenes permisos para modificar turnos.'
    );

    const current = await appointments.findById(id);

    if (!current) {
        throw new AppError(
            404,
            'APPOINTMENT_NOT_FOUND',
            'El turno no existe.'
        );
    }

    assertScope(current, reqUser);
    assertPatchFields(reqUser, data);

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const locked = await appointments.lockById(id, connection);

        if (!locked) {
            throw new AppError(
                404,
                'APPOINTMENT_NOT_FOUND',
                'El turno no existe.'
            );
        }

        if (
            reqUser.role === 'veterinarian' &&
            Number(locked.veterinarian_id) !== Number(reqUser.id)
        ) {
            throw new AppError(
                404,
                'APPOINTMENT_NOT_FOUND',
                'El turno no existe.'
            );
        }

        if (locked.status === 'completed' || locked.status === 'cancelled') {
            throw new AppError(
                409,
                'INVALID_STATE_TRANSITION',
                'Un turno completado o cancelado no se puede modificar.'
            );
        }

        if (
            data.status !== undefined &&
            !canSetStatus(locked.status, data.status)
        ) {
            throw new AppError(
                409,
                'INVALID_STATE_TRANSITION',
                'El cambio de estado del turno no esta permitido.'
            );
        }

        const target = buildTarget(locked, data);
        const schedule = validateSchedule(
            target.appointmentDate,
            target.appointmentTime,
            target.durationMinutes
        );

        if (reqUser.role === 'client') {
            if (
                isPastAppointment(
                    locked.appointment_date,
                    locked.appointment_time,
                    clinicNow()
                )
            ) {
                throw new AppError(
                    409,
                    'CANCELLATION_NOT_ALLOWED',
                    'El turno ya comenzo y no puede cancelarse por el cliente.'
                );
            }
        }

        if (target.status === 'completed') {
            if (
                data.notes === undefined ||
                data.notes === null ||
                !String(data.notes).trim()
            ) {
                throw new AppError(
                    422,
                    'NOTES_REQUIRED',
                    'Para completar el turno debes registrar notas.'
                );
            }
        }

        const veterinarianChanged =
            data.veterinarianId !== undefined &&
            Number(data.veterinarianId) !==
                Number(locked.veterinarian_id);

        if (locked.treatment_id !== null && veterinarianChanged) {
            throw new AppError(
                422,
                'TREATMENT_MISMATCH',
                'El veterinario de una sesion debe coincidir con el tratamiento.'
            );
        }

        if (veterinarianChanged) {
            const veterinarian = await users.findById(
                target.veterinarianId
            );
            validateVeterinarian(veterinarian);
        }

        const veterinarianIds = [
            ...new Set([
                Number(locked.veterinarian_id),
                Number(target.veterinarianId),
            ]),
        ].sort((a, b) => a - b);

        for (const veterinarianId of veterinarianIds) {
            await lockVeterinarianOrFail(veterinarianId, connection);
        }

        if (target.status === 'cancelled') {
            await assertNoPaymentsForCancellation(id, connection);
        }

        if (data.amount !== undefined) {
            await assertAmountNotBelowPaid(
                id,
                target.amount,
                connection
            );
        }

        const rescheduled =
            data.appointmentDate !== undefined ||
            data.appointmentTime !== undefined ||
            data.durationMinutes !== undefined ||
            veterinarianChanged;

        if (rescheduled && target.status !== 'cancelled') {
            const overlaps = await appointments.findOverlaps(
                {
                    veterinarianId: target.veterinarianId,
                    appointmentDate: target.appointmentDate,
                    startSeconds: schedule.start * 60,
                    endSeconds: schedule.end * 60,
                    excludeId: id,
                },
                connection
            );

            if (overlaps.length > 0) {
                throw new AppError(
                    409,
                    'SLOT_OVERLAP',
                    'El horario ya esta ocupado para ese veterinario.'
                );
            }
        }

        await appointments.updateAppointment(
            id,
            {
                appointmentDate: data.appointmentDate,
                appointmentTime: data.appointmentTime,
                durationMinutes: data.durationMinutes,
                veterinarianId: data.veterinarianId,
                reason: data.reason,
                notes: data.notes,
                amount: data.amount,
                status: data.status,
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

    const updated = await appointments.findById(id);
    const payments = await appointments.listPayments(id);

    return appointments.toPublicAppointmentDetail(updated, payments);
}

async function replace(id, data, reqUser) {
    assertRole(
        reqUser,
        ADMIN_ROLES,
        'No tenes permisos para reemplazar turnos.'
    );

    const current = await appointments.findById(id);

    if (!current) {
        throw new AppError(
            404,
            'APPOINTMENT_NOT_FOUND',
            'El turno no existe.'
        );
    }

    if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError(
            409,
            'INVALID_STATE_TRANSITION',
            'Un turno completado o cancelado no se puede modificar.'
        );
    }

    if (!canSetStatus(current.status, data.status)) {
        throw new AppError(
            409,
            'INVALID_STATE_TRANSITION',
            'El cambio de estado del turno no esta permitido.'
        );
    }

    const pet = await pets.findById(data.petId);
    validatePet(pet, reqUser);

    const veterinarian = await users.findById(data.veterinarianId);
    validateVeterinarian(veterinarian);

    let treatment = null;

    if (data.treatmentId !== null) {
        treatment = await treatments.findById(data.treatmentId);
        validateTreatment(
            treatment,
            data.petId,
            data.veterinarianId
        );
    }

    const schedule = validateSchedule(
        data.appointmentDate,
        data.appointmentTime,
        data.durationMinutes
    );

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const veterinarianIds = [
            ...new Set([
                Number(current.veterinarian_id),
                Number(data.veterinarianId),
            ]),
        ].sort((a, b) => a - b);

        for (const veterinarianId of veterinarianIds) {
            await lockVeterinarianOrFail(veterinarianId, connection);
        }

        const locked = await appointments.lockById(id, connection);

        if (!locked) {
            throw new AppError(
                404,
                'APPOINTMENT_NOT_FOUND',
                'El turno no existe.'
            );
        }

        if (locked.status === 'completed' || locked.status === 'cancelled') {
            throw new AppError(
                409,
                'INVALID_STATE_TRANSITION',
                'Un turno completado o cancelado no se puede modificar.'
            );
        }

        if (!canSetStatus(locked.status, data.status)) {
            throw new AppError(
                409,
                'INVALID_STATE_TRANSITION',
                'El cambio de estado del turno no esta permitido.'
            );
        }

        const currentTreatmentId =
            locked.treatment_id === null
                ? null
                : Number(locked.treatment_id);
        const nextTreatmentId =
            data.treatmentId === null ? null : Number(data.treatmentId);
        const treatmentChanged = currentTreatmentId !== nextTreatmentId;

        if (treatmentChanged && nextTreatmentId !== null) {
            const lockedTreatment = await treatments.lockById(
                nextTreatmentId,
                connection
            );

            validateTreatment(
                lockedTreatment,
                data.petId,
                data.veterinarianId
            );

            const sessionCount =
                await appointments.countNonCancelledSessions(
                    nextTreatmentId,
                    connection
                );

            if (sessionCount >= Number(lockedTreatment.total_sessions)) {
                throw new AppError(
                    409,
                    'TREATMENT_SESSIONS_EXCEEDED',
                    'El tratamiento ya alcanzo su total de sesiones.'
                );
            }
        }

        if (data.status === 'cancelled') {
            await assertNoPaymentsForCancellation(id, connection);
        }

        await assertAmountNotBelowPaid(id, data.amount, connection);

        if (data.status !== 'cancelled') {
            const overlaps = await appointments.findOverlaps(
                {
                    veterinarianId: data.veterinarianId,
                    appointmentDate: data.appointmentDate,
                    startSeconds: schedule.start * 60,
                    endSeconds: schedule.end * 60,
                    excludeId: id,
                },
                connection
            );

            if (overlaps.length > 0) {
                throw new AppError(
                    409,
                    'SLOT_OVERLAP',
                    'El horario ya esta ocupado para ese veterinario.'
                );
            }
        }

        await appointments.updateAppointment(
            id,
            {
                petId: data.petId,
                veterinarianId: data.veterinarianId,
                treatmentId: data.treatmentId,
                appointmentDate: data.appointmentDate,
                appointmentTime: data.appointmentTime,
                durationMinutes: data.durationMinutes,
                reason: data.reason,
                status: data.status,
                amount: data.amount,
                notes: data.notes,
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

    const updated = await appointments.findById(id);
    const payments = await appointments.listPayments(id);

    return appointments.toPublicAppointmentDetail(updated, payments);
}

async function remove(id, reqUser) {
    assertRole(
        reqUser,
        DELETE_ROLES,
        'No tenes permisos para eliminar turnos.'
    );

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const locked = await appointments.lockById(id, connection);

        if (!locked) {
            throw new AppError(
                404,
                'APPOINTMENT_NOT_FOUND',
                'El turno no existe.'
            );
        }

        if (
            reqUser.role === 'veterinarian' &&
            Number(locked.veterinarian_id) !== Number(reqUser.id)
        ) {
            throw new AppError(
                404,
                'APPOINTMENT_NOT_FOUND',
                'El turno no existe.'
            );
        }

        await appointments.deleteAppointmentCascade(id, connection);
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

module.exports = {
    list,
    create,
    getById,
    patch,
    replace,
    remove,
};
