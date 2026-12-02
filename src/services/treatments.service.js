const pool = require('../config/db');
const treatments = require('../repositories/treatments.repository');
const pets = require('../repositories/pets.repository');
const users = require('../repositories/users.repository');
const {
    canTransition,
    canReduceTotalSessions,
} = require('../domain/rules/treatment.rules');
const { AppError } = require('../utils/errors');

const READ_ROLES = ['client', 'veterinarian', 'receptionist', 'admin'];
const WRITE_ROLES = ['veterinarian', 'receptionist', 'admin'];

function assertRole(reqUser, roles, message) {
    if (!roles.includes(reqUser.role)) {
        throw new AppError(403, 'FORBIDDEN', message);
    }
}

function assertTreatmentScope(row, reqUser) {
    if (
        reqUser.role === 'client' &&
        Number(row.pet_owner_id) !== Number(reqUser.id)
    ) {
        throw new AppError(
            404,
            'TREATMENT_NOT_FOUND',
            'El tratamiento no existe.'
        );
    }

    if (
        reqUser.role === 'veterinarian' &&
        Number(row.veterinarian_id) !== Number(reqUser.id)
    ) {
        throw new AppError(
            404,
            'TREATMENT_NOT_FOUND',
            'El tratamiento no existe.'
        );
    }
}

async function resolveVeterinarian(reqUser, data) {
    let veterinarianId;

    if (reqUser.role === 'veterinarian') {
        if (
            data.veterinarianId !== undefined &&
            Number(data.veterinarianId) !== Number(reqUser.id)
        ) {
            throw new AppError(
                422,
                'VETERINARIAN_ID_FORBIDDEN',
                'El veterinario solo puede crear tratamientos propios.'
            );
        }

        veterinarianId = reqUser.id;
    } else {
        if (data.veterinarianId === undefined) {
            throw new AppError(
                422,
                'VETERINARIAN_ID_REQUIRED',
                'La recepcion y el administrador deben indicar el veterinario responsable.'
            );
        }

        veterinarianId = data.veterinarianId;
    }

    const veterinarian = await users.findById(veterinarianId);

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

    return veterinarianId;
}

async function list(reqUser, query) {
    assertRole(
        reqUser,
        READ_ROLES,
        'No tenes permisos para consultar tratamientos.'
    );

    const page = query.page || 1;
    const limit = query.limit || 20;
    const offset = (page - 1) * limit;

    let ownerId;
    let veterinarianId = query.veterinarianId;

    if (reqUser.role === 'client') {
        ownerId = reqUser.id;
        veterinarianId = undefined;
    } else if (reqUser.role === 'veterinarian') {
        veterinarianId = reqUser.id;
    }

    const filters = {
        ownerId,
        petId: query.petId,
        veterinarianId,
        status: query.status,
        from: query.from,
        to: query.to,
    };

    const [rows, total] = await Promise.all([
        treatments.listTreatments({
            ...filters,
            sort: query.sort || 'startDate',
            order: query.order || 'desc',
            limit,
            offset,
        }),
        treatments.countTreatments(filters),
    ]);

    return {
        treatments: rows.map(treatments.toPublicTreatment),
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
        WRITE_ROLES,
        'No tenes permisos para crear tratamientos.'
    );

    const veterinarianId = await resolveVeterinarian(reqUser, data);

    const pet = await pets.findById(data.petId);

    if (!pet) {
        throw new AppError(404, 'PET_NOT_FOUND', 'La mascota no existe.');
    }

    if (!pet.active) {
        throw new AppError(
            422,
            'INACTIVE_PET',
            'No se puede crear un tratamiento para una mascota inactiva.'
        );
    }

    const treatment = await treatments.createTreatment({
        petId: data.petId,
        veterinarianId,
        name: data.name,
        notes: data.notes,
        totalSessions: data.totalSessions,
        startDate: data.startDate,
    });

    return treatments.toPublicTreatment(treatment);
}

async function getById(id, reqUser) {
    assertRole(
        reqUser,
        READ_ROLES,
        'No tenes permisos para consultar tratamientos.'
    );

    const treatment = await treatments.findById(id);

    if (!treatment) {
        throw new AppError(
            404,
            'TREATMENT_NOT_FOUND',
            'El tratamiento no existe.'
        );
    }

    assertTreatmentScope(treatment, reqUser);

    return treatments.toPublicTreatment(treatment);
}

async function update(id, data, reqUser) {
    assertRole(
        reqUser,
        WRITE_ROLES,
        'No tenes permisos para modificar tratamientos.'
    );

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const current = await treatments.lockById(id, connection);

        if (!current) {
            throw new AppError(
                404,
                'TREATMENT_NOT_FOUND',
                'El tratamiento no existe.'
            );
        }

        if (
            reqUser.role === 'veterinarian' &&
            Number(current.veterinarian_id) !== Number(reqUser.id)
        ) {
            throw new AppError(
                404,
                'TREATMENT_NOT_FOUND',
                'El tratamiento no existe.'
            );
        }

        if (current.status === 'cancelled') {
            throw new AppError(
                409,
                'INVALID_STATE_TRANSITION',
                'Un tratamiento cancelado no se puede modificar.'
            );
        }

        if (
            data.status !== undefined &&
            !canTransition(current.status, data.status)
        ) {
            throw new AppError(
                409,
                'INVALID_STATE_TRANSITION',
                'El cambio de estado del tratamiento no esta permitido.'
            );
        }

        const next = {
            name: data.name !== undefined ? data.name : current.name,
            notes: data.notes !== undefined ? data.notes : current.notes,
            totalSessions:
                data.totalSessions !== undefined
                    ? data.totalSessions
                    : Number(current.total_sessions),
            startDate:
                data.startDate !== undefined
                    ? data.startDate
                    : current.start_date,
            status: data.status !== undefined ? data.status : current.status,
        };

        if (data.totalSessions !== undefined) {
            const sessionCounts = await treatments.countSessionStatuses(
                id,
                connection
            );

            if (
                !canReduceTotalSessions(
                    next.totalSessions,
                    sessionCounts.completed,
                    sessionCounts.scheduled
                )
            ) {
                throw new AppError(
                    409,
                    'TOTAL_SESSIONS_TOO_LOW',
                    'El total de sesiones no puede ser menor a las sesiones completadas y agendadas.'
                );
            }
        }

        await treatments.updateTreatment(id, next, connection);
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }

    const updated = await treatments.findById(id);

    return treatments.toPublicTreatment(updated);
}

async function deactivate(id, reqUser) {
    assertRole(
        reqUser,
        WRITE_ROLES,
        'No tenes permisos para eliminar tratamientos.'
    );

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const current = await treatments.lockById(id, connection);

        if (!current) {
            throw new AppError(
                404,
                'TREATMENT_NOT_FOUND',
                'El tratamiento no existe.'
            );
        }

        if (
            reqUser.role === 'veterinarian' &&
            Number(current.veterinarian_id) !== Number(reqUser.id)
        ) {
            throw new AppError(
                404,
                'TREATMENT_NOT_FOUND',
                'El tratamiento no existe.'
            );
        }

        await treatments.deleteTreatmentCascade(id, connection);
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
    update,
    deactivate,
};
