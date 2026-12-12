const pool = require('../config/db');
const { normalizeTime } = require('../domain/rules/appointment.rules');

const APPOINTMENT_COLUMNS = `
  a.id,
  a.pet_id,
  a.veterinarian_id,
  a.treatment_id,
  a.appointment_date,
  a.appointment_time,
  a.duration_minutes,
  a.reason,
  a.status,
  a.amount,
  a.notes,
  a.created_at,
  a.updated_at,
  p.name AS pet_name,
  p.species AS pet_species,
  p.owner_id AS owner_id,
  o.first_name AS owner_first_name,
  o.last_name AS owner_last_name,
  v.first_name AS veterinarian_first_name,
  v.last_name AS veterinarian_last_name
`;

const APPOINTMENT_FROM = `
  FROM appointments a
  INNER JOIN pets p ON p.id = a.pet_id
  INNER JOIN users o ON o.id = p.owner_id
  INNER JOIN users v ON v.id = a.veterinarian_id
`;

const LOCK_COLUMNS = `
  id,
  pet_id,
  veterinarian_id,
  treatment_id,
  appointment_date,
  appointment_time,
  duration_minutes,
  reason,
  status,
  amount,
  notes
`;

const UPDATE_COLUMNS = {
    petId: 'pet_id',
    veterinarianId: 'veterinarian_id',
    treatmentId: 'treatment_id',
    appointmentDate: 'appointment_date',
    appointmentTime: 'appointment_time',
    durationMinutes: 'duration_minutes',
    reason: 'reason',
    status: 'status',
    amount: 'amount',
    notes: 'notes',
};

async function findById(id, connection = pool) {
    const [rows] = await connection.execute(
        `SELECT ${APPOINTMENT_COLUMNS}
       ${APPOINTMENT_FROM}
      WHERE a.id = ?
      LIMIT 1`,
        [id]
    );

    return rows[0] || null;
}

async function lockById(id, connection) {
    const [rows] = await connection.execute(
        `SELECT ${LOCK_COLUMNS}
       FROM appointments
      WHERE id = ?
      FOR UPDATE`,
        [id]
    );

    return rows[0] || null;
}

async function lockVeterinarian(veterinarianId, connection) {
    const [rows] = await connection.execute(
        `SELECT id
       FROM users
      WHERE id = ?
        AND role = 'veterinarian'
        AND active = 1
      FOR UPDATE`,
        [veterinarianId]
    );

    return rows[0] || null;
}

async function findOverlaps(
    {
        veterinarianId,
        appointmentDate,
        startSeconds,
        endSeconds,
        excludeId,
    },
    connection
) {
    const conditions = [
        'veterinarian_id = ?',
        'appointment_date = ?',
        "status <> 'cancelled'",
        'TIME_TO_SEC(appointment_time) < ?',
        'TIME_TO_SEC(appointment_time) + duration_minutes * 60 > ?',
    ];

    const params = [
        veterinarianId,
        appointmentDate,
        endSeconds,
        startSeconds,
    ];

    if (excludeId !== undefined) {
        conditions.push('id <> ?');
        params.push(excludeId);
    }

    const [rows] = await connection.execute(
        `SELECT id
       FROM appointments
      WHERE ${conditions.join(' AND ')}
      FOR UPDATE`,
        params
    );

    return rows;
}

async function countNonCancelledSessions(treatmentId, connection = pool) {
    const [rows] = await connection.execute(
        `SELECT COUNT(*) AS total
       FROM appointments
      WHERE treatment_id = ?
        AND status <> 'cancelled'`,
        [treatmentId]
    );

    return Number(rows[0].total);
}

async function createAppointment(
    {
        petId,
        veterinarianId,
        treatmentId,
        appointmentDate,
        appointmentTime,
        durationMinutes,
        reason,
        status,
        amount,
        notes,
    },
    connection = pool
) {
    const [result] = await connection.execute(
        `INSERT INTO appointments
      (pet_id, veterinarian_id, treatment_id, appointment_date,
       appointment_time, duration_minutes, reason, status, amount, notes)
     VALUES
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            petId,
            veterinarianId,
            treatmentId,
            appointmentDate,
            appointmentTime,
            durationMinutes,
            reason,
            status,
            amount,
            notes || null,
        ]
    );

    return result;
}

async function updateAppointment(id, changes, connection = pool) {
    const fields = [];
    const values = [];

    for (const [key, column] of Object.entries(UPDATE_COLUMNS)) {
        if (changes[key] !== undefined) {
            fields.push(`${column} = ?`);
            values.push(changes[key]);
        }
    }

    if (fields.length === 0) {
        return;
    }

    values.push(id);

    await connection.execute(
        `UPDATE appointments
        SET ${fields.join(', ')}
      WHERE id = ?`,
        values
    );
}

async function deleteAppointmentCascade(id, connection) {
    await connection.execute(
        `DELETE FROM payments
      WHERE appointment_id = ?`,
        [id]
    );

    await connection.execute(
        `DELETE FROM appointments
      WHERE id = ?`,
        [id]
    );
}

async function listPayments(appointmentId, connection = pool) {
    const [rows] = await connection.execute(
        `SELECT id, amount, method, payment_date
       FROM payments
      WHERE appointment_id = ?
      ORDER BY payment_date ASC, id ASC`,
        [appointmentId]
    );

    return rows;
}

async function sumPayments(appointmentId, connection = pool) {
    const [rows] = await connection.execute(
        `SELECT COALESCE(SUM(amount), 0) AS paid
            FROM payments
            WHERE appointment_id = ?`,
        [appointmentId]
    );

    return Number(rows[0].paid);
}

async function listBusyIntervals(
    veterinarianId,
    appointmentDate,
    excludeAppointmentId = null,
    connection = pool
) {
    const conditions = [
        'veterinarian_id = ?',
        'appointment_date = ?',
        "status <> 'cancelled'",
    ];
    const params = [veterinarianId, appointmentDate];

    if (excludeAppointmentId !== null) {
        conditions.push('id <> ?');
        params.push(excludeAppointmentId);
    }

    const [rows] = await connection.execute(
        `SELECT appointment_time, duration_minutes
        FROM appointments
        WHERE ${conditions.join(' AND ')}
        ORDER BY appointment_time ASC`,
        params
    );

    return rows;
}

function buildFilters({
    ownerId,
    petId,
    veterinarianId,
    treatmentId,
    status,
    date,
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
        conditions.push('a.pet_id = ?');
        params.push(petId);
    }

    if (veterinarianId !== undefined) {
        conditions.push('a.veterinarian_id = ?');
        params.push(veterinarianId);
    }

    if (treatmentId !== undefined) {
        conditions.push('a.treatment_id = ?');
        params.push(treatmentId);
    }

    if (status !== undefined) {
        conditions.push('a.status = ?');
        params.push(status);
    }

    if (date !== undefined) {
        conditions.push('a.appointment_date = ?');
        params.push(date);
    }

    if (from !== undefined) {
        conditions.push('a.appointment_date >= ?');
        params.push(from);
    }

    if (to !== undefined) {
        conditions.push('a.appointment_date <= ?');
        params.push(to);
    }

    return {
        where: conditions.length
            ? `WHERE ${conditions.join(' AND ')}`
            : '',
        params,
    };
}

async function listAppointments({
    ownerId,
    petId,
    veterinarianId,
    treatmentId,
    status,
    date,
    from,
    to,
    sort = 'appointmentDate',
    order = 'desc',
    limit = 20,
    offset = 0,
}) {
    const { where, params } = buildFilters({
        ownerId,
        petId,
        veterinarianId,
        treatmentId,
        status,
        date,
        from,
        to,
    });

    const sortColumns = {
        appointmentDate: 'a.appointment_date',
        appointmentTime: 'a.appointment_time',
        createdAt: 'a.created_at',
        status: 'a.status',
    };

    const sortColumn = sortColumns[sort] || sortColumns.appointmentDate;
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';
    const secondary =
        sort === 'appointmentDate'
            ? `, a.appointment_time ${sortOrder}`
            : '';

    const [rows] = await pool.execute(
        `SELECT ${APPOINTMENT_COLUMNS}
       ${APPOINTMENT_FROM}
       ${where}
      ORDER BY ${sortColumn} ${sortOrder}${secondary}
      LIMIT ? OFFSET ?`,
        [...params, Number(limit), Number(offset)]
    );

    return rows;
}

async function countAppointments({
    ownerId,
    petId,
    veterinarianId,
    treatmentId,
    status,
    date,
    from,
    to,
}) {
    const { where, params } = buildFilters({
        ownerId,
        petId,
        veterinarianId,
        treatmentId,
        status,
        date,
        from,
        to,
    });

    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
       FROM appointments a
       INNER JOIN pets p ON p.id = a.pet_id
       ${where}`,
        params
    );

    return Number(rows[0].total);
}

function toPublicAppointment(row) {
    if (!row) return null;

    return {
        id: Number(row.id),
        petId: Number(row.pet_id),
        pet: {
            id: Number(row.pet_id),
            name: row.pet_name,
            species: row.pet_species,
            ownerId: Number(row.owner_id),
        },
        owner: {
            id: Number(row.owner_id),
            firstName: row.owner_first_name,
            lastName: row.owner_last_name,
        },
        veterinarianId: Number(row.veterinarian_id),
        veterinarian: {
            id: Number(row.veterinarian_id),
            firstName: row.veterinarian_first_name,
            lastName: row.veterinarian_last_name,
        },
        treatmentId:
            row.treatment_id === null ? null : Number(row.treatment_id),
        appointmentDate: row.appointment_date,
        appointmentTime: normalizeTime(row.appointment_time),
        durationMinutes: Number(row.duration_minutes),
        reason: row.reason,
        status: row.status,
        amount: Number(row.amount),
        notes: row.notes,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

function toPublicPayment(row) {
    return {
        id: Number(row.id),
        amount: Number(row.amount),
        method: row.method,
        paymentDate: row.payment_date,
    };
}

function toPublicAppointmentDetail(row, payments = []) {
    const appointment = toPublicAppointment(row);
    const paid = payments.reduce(
        (total, payment) => total + Number(payment.amount),
        0
    );

    return {
        ...appointment,
        payments: payments.map(toPublicPayment),
        billing: {
            amount: appointment.amount,
            paid,
            balance: Math.max(0, appointment.amount - paid),
        },
    };
}

module.exports = {
    findById,
    lockById,
    lockVeterinarian,
    findOverlaps,
    countNonCancelledSessions,
    createAppointment,
    updateAppointment,
    deleteAppointmentCascade,
    listPayments,
    sumPayments,
    listBusyIntervals,
    listAppointments,
    countAppointments,
    toPublicAppointment,
    toPublicAppointmentDetail,
};
