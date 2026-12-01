const pets = require('../repositories/pets.repository');
const users = require('../repositories/users.repository');
const { AppError } = require('../utils/errors');


async function validateOwner(ownerId) {
    const owner = await users.findById(ownerId);

    if (!owner || owner.role !== 'client' || !owner.active) {
        throw new AppError(
            422,
            'INVALID_PET_OWNER',
            'El dueño debe ser un cliente existente y activo.'
        );
    }

    return owner;
}

async function list(reqUser, query) {
    if (
        !['client', 'veterinarian', 'receptionist', 'admin'].includes(reqUser.role)
    ) {
        throw new AppError(
            403,
            'FORBIDDEN',
            'No tenes permisos para consultar mascotas.'
        );
    }

    const page = query.page || 1;
    const limit = query.limit || 20;
    const offset = (page - 1) * limit;

    // Los clientes solamente pueden consultar sus propias mascotas.
    // El personal autorizado puede filtrar por dueño.
    const ownerId =
        reqUser.role === 'client'
            ? reqUser.id
            : query.ownerId;

    const filters = {
        ownerId,
        active: query.active,
        species: query.species,
        search: query.search,
    };

    const [rows, total] = await Promise.all([
        pets.listPets({
            ...filters,
            sort: query.sort || 'createdAt',
            order: query.order || 'desc',
            limit,
            offset,
        }),
        pets.countPets(filters),
    ]);

    return {
        pets: rows.map(pets.toPublicPet),
        meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
}


async function create(reqUser, data) {
    let ownerId;

    if (reqUser.role === 'client') {
        if (data.ownerId !== undefined) {
            throw new AppError(
                422,
                'OWNER_ID_FORBIDDEN',
                'El cliente no puede indicar el dueño de la mascota.'
            );
        }

        ownerId = reqUser.id;
    } else if (reqUser.role === 'admin') {
        if (data.ownerId === undefined) {
            throw new AppError(
                422,
                'OWNER_ID_REQUIRED',
                'El administrador debe indicar el ID del dueño.'
            );
        }

        ownerId = data.ownerId;
    } else {
        throw new AppError(
            403,
            'FORBIDDEN',
            'No tenes permisos para registrar mascotas.'
        );
    }

    await validateOwner(ownerId);

    const pet = await pets.createPet({
        ...data,
        ownerId,
    });

    return pets.toPublicPet(pet);
}


async function getById(id, reqUser) {
    if (
        !['client', 'veterinarian', 'receptionist', 'admin'].includes(reqUser.role)
    ) {
        throw new AppError(
            403,
            'FORBIDDEN',
            'No tenes permisos para consultar mascotas.'
        );
    }

    const pet = await pets.findById(id);

    if (!pet) {
        throw new AppError(
            404,
            'PET_NOT_FOUND',
            'La mascota no existe.'
        );
    }

    if (
        reqUser.role === 'client' &&
        Number(pet.owner_id) !== Number(reqUser.id)
    ) {
        throw new AppError(
            404,
            'PET_NOT_FOUND',
            'La mascota no existe.'
        );
    }

    return pets.toPublicPet(pet);
}


async function update(id, data, reqUser) {
    if (!['client', 'admin'].includes(reqUser.role)) {
        throw new AppError(
            403,
            'FORBIDDEN',
            'No tenes permisos para modificar mascotas.'
        );
    }

    const pet = await pets.findById(id);

    if (!pet) {
        throw new AppError(
            404,
            'PET_NOT_FOUND',
            'La mascota no existe.'
        );
    }

    if (
        reqUser.role !== 'admin' &&
        Number(pet.owner_id) !== Number(reqUser.id)
    ) {
        throw new AppError(
            404,
            'PET_NOT_FOUND',
            'La mascota no existe.'
        );
    }

    if (data.active !== undefined && reqUser.role !== 'admin') {
        throw new AppError(
            403,
            'FORBIDDEN',
            'Solo un administrador puede modificar el estado de una mascota.'
        );
    }

    if (data.active === false && pet.active) {
        const hasAppointments = await pets.hasFutureAppointments(id);

        if (hasAppointments) {
            throw new AppError(
                409,
                'PET_HAS_FUTURE_APPOINTMENTS',
                'No se puede desactivar una mascota con turnos pendientes o confirmados.'
            );
        }
    }

    const updatedPet = await pets.updatePet(id, data);

    return pets.toPublicPet(updatedPet);
}


async function deactivate(id, reqUser) {
    if (!['client', 'admin'].includes(reqUser.role)) {
        throw new AppError(
            403,
            'FORBIDDEN',
            'No tenes permisos para desactivar mascotas.'
        );
    }

    const pet = await pets.findById(id);

    if (!pet) {
        throw new AppError(
            404,
            'PET_NOT_FOUND',
            'La mascota no existe.'
        );
    }

    if (
        reqUser.role !== 'admin' &&
        Number(pet.owner_id) !== Number(reqUser.id)
    ) {
        throw new AppError(
            404,
            'PET_NOT_FOUND',
            'La mascota no existe.'
        );
    }

    if (!pet.active) {
        return;
    }

    const hasAppointments = await pets.hasFutureAppointments(id);

    if (hasAppointments) {
        throw new AppError(
            409,
            'PET_HAS_FUTURE_APPOINTMENTS',
            'No se puede desactivar una mascota con turnos pendientes o confirmados.'
        );
    }

    await pets.deactivatePet(id);
}


module.exports = {
    list,
    create,
    getById,
    update,
    deactivate,
};
