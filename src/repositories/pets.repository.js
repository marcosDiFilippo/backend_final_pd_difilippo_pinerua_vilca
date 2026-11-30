const pool = require('../config/db');

const PET_COLUMNS = `
  p.id,
  p.owner_id,
  p.name,
  p.species,
  p.breed,
  p.sex,
  p.birth_date,
  p.weight,
  p.active,
  p.photo_mime,
  p.photo_size,
  p.photo_sha256,
  p.photo_updated_at,
  p.created_at,
  p.updated_at
`;


async function findById(id) {
    const [rows] = await pool.execute(
        `SELECT ${PET_COLUMNS},
            u.first_name AS owner_first_name,
            u.last_name AS owner_last_name
       FROM pets p
       INNER JOIN users u ON u.id = p.owner_id
      WHERE p.id = ?
      LIMIT 1`,
        [id]
    );

    return rows[0] || null;
}


async function createPet({
    ownerId,
    name,
    species,
    breed,
    sex,
    birthDate,
    weight,
}) {
    const [result] = await pool.execute(
        `INSERT INTO pets
      (owner_id, name, species, breed, sex, birth_date, weight, active)
     VALUES
      (?, ?, ?, ?, ?, ?, ?, TRUE)`,
        [
            ownerId,
            name,
            species,
            breed || null,
            sex,
            birthDate || null,
            weight ?? null,
        ]
    );

    return findById(result.insertId);
}


async function updatePet(
    id,
    {
        name,
        species,
        breed,
        sex,
        birthDate,
        weight,
    }
) {
    await pool.execute(
        `UPDATE pets
        SET name = ?,
            species = ?,
            breed = ?,
            sex = ?,
            birth_date = ?,
            weight = ?
      WHERE id = ?`,
        [
            name,
            species,
            breed,
            sex,
            birthDate,
            weight,
            id,
        ]
    );

    return findById(id);
}


async function deactivatePet(id) {
    await pool.execute(
        `UPDATE pets
        SET active = FALSE
      WHERE id = ?`,
        [id]
    );

    return findById(id);
}


async function updateActive(id, active) {
    await pool.execute(
        `UPDATE pets
        SET active = ?
      WHERE id = ?`,
        [active, id]
    );

    return findById(id);
}


async function hasFutureAppointments(petId) {
    const [rows] = await pool.execute(
        `SELECT id
       FROM appointments
      WHERE pet_id = ?
        AND (
        appointment_date > CURDATE()
        OR (
    appointment_date = CURDATE()
    AND appointment_time > CURTIME()
  )
)
        AND status IN ('pending', 'confirmed')
      LIMIT 1`,
        [petId]
    );

    return rows.length > 0;
}


async function listPets({
    ownerId,
    active,
    species,
    search,
    sort = 'createdAt',
    order = 'desc',
    limit = 20,
    offset = 0,
}) {
    const conditions = [];
    const params = [];

    if (ownerId !== undefined) {
        conditions.push('p.owner_id = ?');
        params.push(ownerId);
    }

    if (active !== undefined) {
        conditions.push('p.active = ?');
        params.push(active);
    }

    if (species !== undefined) {
        conditions.push('p.species = ?');
        params.push(species);
    }

    if (search) {
        conditions.push('(p.name LIKE ? OR p.breed LIKE ?)');
        params.push(`%${search}%`, `%${search}%`);
    }

    const sortColumns = {
        name: 'p.name',
        createdAt: 'p.created_at',
        species: 'p.species',
    };

    const sortColumn = sortColumns[sort] || sortColumns.createdAt;
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';

    const where = conditions.length
        ? `WHERE ${conditions.join(' AND ')}`
        : '';

    const [rows] = await pool.execute(
        `SELECT ${PET_COLUMNS},
            u.first_name AS owner_first_name,
            u.last_name AS owner_last_name
       FROM pets p
       INNER JOIN users u ON u.id = p.owner_id
       ${where}
      ORDER BY ${sortColumn} ${sortOrder}
      LIMIT ? OFFSET ?`,
        [...params, Number(limit), Number(offset)]
    );

    return rows;
}


async function countPets({
    ownerId,
    active,
    species,
    search,
}) {
    const conditions = [];
    const params = [];

    if (ownerId !== undefined) {
        conditions.push('owner_id = ?');
        params.push(ownerId);
    }

    if (active !== undefined) {
        conditions.push('active = ?');
        params.push(active);
    }

    if (species !== undefined) {
        conditions.push('species = ?');
        params.push(species);
    }

    if (search) {
        conditions.push('(name LIKE ? OR breed LIKE ?)');
        params.push(`%${search}%`, `%${search}%`);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(' AND ')}`
        : '';

    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
       FROM pets
       ${where}`,
        params
    );

    return Number(rows[0].total);
}


function toPublicPet(pet) {
    if (!pet) return null;

    return {
        id: Number(pet.id),
        ownerId: Number(pet.owner_id),
        owner: {
            id: Number(pet.owner_id),
            firstName: pet.owner_first_name,
            lastName: pet.owner_last_name,
        },
        name: pet.name,
        species: pet.species,
        breed: pet.breed,
        sex: pet.sex,
        birthDate: pet.birth_date,
        weight: pet.weight === null ? null : Number(pet.weight),
        active: Boolean(pet.active),
        hasPhoto: Boolean(pet.photo_mime),
        photoMime: pet.photo_mime,
        photoSize: pet.photo_size,
        photoSha256: pet.photo_sha256,
        photoUpdatedAt: pet.photo_updated_at,
        createdAt: pet.created_at,
        updatedAt: pet.updated_at,
    };
}

module.exports = {
    findById,
    createPet,
    updatePet,
    deactivatePet,
    updateActive,
    hasFutureAppointments,
    listPets,
    countPets,
    toPublicPet,
};

