const pool = require('../config/db');
const { remainingSessions } = require('../domain/rules/treatment.rules');

const TREATMENT_COLUMNS = `
  t.id,
  t.pet_id,
  t.veterinarian_id,
  t.name,
  t.notes,
  t.total_sessions,
  t.start_date,
  t.status,
  t.created_at,
  t.updated_at,
  p.name AS pet_name,
  p.species AS pet_species,
  p.owner_id AS pet_owner_id,
  u.first_name AS veterinarian_first_name,
  u.last_name AS veterinarian_last_name,
  (
    SELECT COUNT(*)
      FROM appointments a
     WHERE a.treatment_id = t.id
       AND a.status = 'completed'
  ) AS completed_sessions,
  (
    SELECT COUNT(*)
      FROM appointments a
     WHERE a.treatment_id = t.id
       AND a.status IN ('pending', 'confirmed')
  ) AS scheduled_sessions,
  (
    SELECT COUNT(*)
      FROM appointments a
     WHERE a.treatment_id = t.id
       AND a.status = 'cancelled'
  ) AS cancelled_sessions
`;

const TREATMENT_FROM = `
  FROM treatments t
  INNER JOIN pets p ON p.id = t.pet_id
  INNER JOIN users u ON u.id = t.veterinarian_id
`;

async function findById(id, connection = pool) {
    const [rows] = await connection.execute(
        `SELECT ${TREATMENT_COLUMNS}
       ${TREATMENT_FROM}
      WHERE t.id = ?
      LIMIT 1`,
        [id]
    );

    return rows[0] || null;
}

async function lockById(id, connection) {
    const [rows] = await connection.execute(
        `SELECT id, pet_id, veterinarian_id, name, notes, total_sessions,
                start_date, status
         FROM treatments
         WHERE id = ?
             FOR UPDATE`,
        [id]
    );

    return rows[0] || null;
}

async function countSessionStatuses(treatmentId, connection = pool) {
    const [rows] = await connection.execute(
        `SELECT
            COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0)
              AS completed,
            COALESCE(SUM(CASE WHEN status IN ('pending', 'confirmed') THEN 1 ELSE 0 END), 0)
              AS scheduled
       FROM appointments
      WHERE treatment_id = ?`,
        [treatmentId]
    );

    return {
        completed: Number(rows[0].completed),
        scheduled: Number(rows[0].scheduled),
    };
}

async function createTreatment({
    petId,
    veterinarianId,
    name,
    notes,
    totalSessions,
    startDate,
}) {
    const [result] = await pool.execute(
        `INSERT INTO treatments
      (pet_id, veterinarian_id, name, notes, total_sessions, start_date, status)
     VALUES
      (?, ?, ?, ?, ?, ?, 'active')`,
        [
            petId,
            veterinarianId,
            name,
            notes || null,
            totalSessions,
            startDate,
        ]
    );

    return findById(result.insertId);
}

async function updateTreatment(
    id,
    { name, notes, totalSessions, startDate, status },
    connection = pool
) {
    await connection.execute(
        `UPDATE treatments
        SET name = ?,
            notes = ?,
            total_sessions = ?,
            start_date = ?,
            status = ?
      WHERE id = ?`,
        [name, notes || null, totalSessions, startDate, status, id]
    );

    return findById(id, connection);
}

async function deleteTreatmentCascade(id, connection) {
    await connection.execute(
        `DELETE p
       FROM payments p
       INNER JOIN appointments a ON a.id = p.appointment_id
      WHERE a.treatment_id = ?`,
        [id]
    );

    await connection.execute(
        `DELETE FROM appointments
      WHERE treatment_id = ?`,
        [id]
    );

    await connection.execute(
        `DELETE FROM treatments
      WHERE id = ?`,
        [id]
    );
}

function buildFilters({
    ownerId,
    petId,
    veterinarianId,
    status,
    from,
    to,
}) {
    const conditions = [];
    const params = [];

    if (ownerId !== undefined) {
        conditions.push('p.owner_id = ?');
        params.push(ownerId);
    }

    if (petId !== undefined) {
        conditions.push('t.pet_id = ?');
        params.push(petId);
    }

    if (veterinarianId !== undefined) {
        conditions.push('t.veterinarian_id = ?');
        params.push(veterinarianId);
    }

    if (status !== undefined) {
        conditions.push('t.status = ?');
        params.push(status);
    }

    if (from !== undefined) {
        conditions.push('t.start_date >= ?');
        params.push(from);
    }

    if (to !== undefined) {
        conditions.push('t.start_date <= ?');
        params.push(to);
    }

    return {
        where: conditions.length
            ? `WHERE ${conditions.join(' AND ')}`
            : '',
        params,
    };
}

async function listTreatments({
    ownerId,
    petId,
    veterinarianId,
    status,
    from,
    to,
    sort = 'startDate',
    order = 'desc',
    limit = 20,
    offset = 0,
}) {
    const { where, params } = buildFilters({
        ownerId,
        petId,
        veterinarianId,
        status,
        from,
        to,
    });

    const sortColumns = {
        startDate: 't.start_date',
        createdAt: 't.created_at',
        status: 't.status',
    };

    const sortColumn = sortColumns[sort] || sortColumns.startDate;
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';

    const [rows] = await pool.execute(
        `SELECT ${TREATMENT_COLUMNS}
       ${TREATMENT_FROM}
       ${where}
      ORDER BY ${sortColumn} ${sortOrder}
      LIMIT ? OFFSET ?`,
        [...params, Number(limit), Number(offset)]
    );

    return rows;
}

async function countTreatments({
    ownerId,
    petId,
    veterinarianId,
    status,
    from,
    to,
}) {
    const { where, params } = buildFilters({
        ownerId,
        petId,
        veterinarianId,
        status,
        from,
        to,
    });

    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
       FROM treatments t
       INNER JOIN pets p ON p.id = t.pet_id
       ${where}`,
        params
    );

    return Number(rows[0].total);
}

function toPublicTreatment(row) {
    if (!row) return null;

    const totalSessions = Number(row.total_sessions);
    const completedSessions = Number(row.completed_sessions);
    const scheduledSessions = Number(row.scheduled_sessions);
    const cancelledSessions = Number(row.cancelled_sessions);

    return {
        id: Number(row.id),
        petId: Number(row.pet_id),
        pet: {
            id: Number(row.pet_id),
            name: row.pet_name,
            species: row.pet_species,
        },
        veterinarianId: Number(row.veterinarian_id),
        veterinarian: {
            id: Number(row.veterinarian_id),
            firstName: row.veterinarian_first_name,
            lastName: row.veterinarian_last_name,
        },
        name: row.name,
        notes: row.notes,
        totalSessions,
        completedSessions,
        scheduledSessions,
        cancelledSessions,
        remainingSessions: remainingSessions(
            totalSessions,
            completedSessions,
            scheduledSessions
        ),
        startDate: row.start_date,
        status: row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

module.exports = {
    findById,
    lockById,
    countSessionStatuses,
    createTreatment,
    updateTreatment,
    deleteTreatmentCascade,
    listTreatments,
    countTreatments,
    toPublicTreatment,
};
