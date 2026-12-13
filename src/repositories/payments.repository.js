const pool = require('../config/db');

async function create(paymentData, connection = pool) {
    const [result] = await connection.execute(
        `INSERT INTO payments (
            appointment_id,
            amount,
            method,
            payment_date,
            registered_by_id
        ) VALUES (?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP), ?)`,
        [
            paymentData.appointmentId,
            paymentData.amount,
            paymentData.method,
            paymentData.paymentDate || null,
            paymentData.registeredById,
        ]
    );

    return result.insertId;
}

async function lockById(id, connection = pool) {
    const [rows] = await connection.execute(
        `SELECT
            id,
            appointment_id,
            amount,
            method,
            payment_date,
            registered_by_id
        FROM payments
        WHERE id = ?
        FOR UPDATE`,
        [id]
    );

    return rows[0] || null;
}

async function findById(id, connection = pool) {
    const [rows] = await connection.execute(
        `SELECT
            p.id,
            p.appointment_id,
            p.amount,
            p.method,
            p.payment_date,
            p.registered_by_id,
            p.created_at,
            a.amount AS appointment_amount,
            a.status AS appointment_status,
            a.pet_id,
            pet.name AS pet_name,
            pet.owner_id
        FROM payments p
        INNER JOIN appointments a ON a.id = p.appointment_id
        INNER JOIN pets pet ON pet.id = a.pet_id
        WHERE p.id = ?
        LIMIT 1`,
        [id]
    );

    return rows[0] || null;
}

async function list({
                        ownerId,
                        appointmentId,
                        from,
                        to,
                        method,
                        sort = 'paymentDate',
                        order = 'desc',
                        limit = 20,
                        offset = 0,
                    }) {
    const conditions = [];
    const params = [];

    if (ownerId !== undefined) {
        conditions.push('pet.owner_id = ?');
        params.push(ownerId);
    }

    if (appointmentId !== undefined) {
        conditions.push('p.appointment_id = ?');
        params.push(appointmentId);
    }
    if (from !== undefined) {
        conditions.push('p.payment_date >= ?');
        params.push(`${from} 00:00:00`);
    }

    if (to !== undefined) {
        conditions.push('p.payment_date < DATE_ADD(?, INTERVAL 1 DAY)');
        params.push(to);
    }

    if (method !== undefined) {
        conditions.push('p.method = ?');
        params.push(method);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(' AND ')}`
        : '';

    const sortColumn = {
        paymentDate: 'p.payment_date',
        amount: 'p.amount',
    }[sort];

    const sortOrder = order.toUpperCase();

    const [rows] = await pool.execute(
        `SELECT
            p.id,
            p.appointment_id,
            p.amount,
            p.method,
            p.payment_date,
            p.registered_by_id,
            u.first_name AS registered_by_first_name,
            u.last_name AS registered_by_last_name,
            p.created_at,
            a.amount AS appointment_amount,
            a.status AS appointment_status,
            a.pet_id,
            pet.name AS pet_name,
            pet.owner_id
        FROM payments p
        INNER JOIN appointments a ON a.id = p.appointment_id
        INNER JOIN pets pet ON pet.id = a.pet_id
        INNER JOIN users u ON u.id = p.registered_by_id
        ${where}
        ORDER BY ${sortColumn} ${sortOrder}, p.id DESC
        LIMIT ? OFFSET ?`,
        [...params, Number(limit), Number(offset)]
    );

    return rows;
}

async function count({
                         ownerId,
                         appointmentId,
                         from,
                         to,
                         method,
                     }) {
    const conditions = [];
    const params = [];

    if (ownerId !== undefined) {
        conditions.push('pet.owner_id = ?');
        params.push(ownerId);
    }

    if (appointmentId !== undefined) {
        conditions.push('p.appointment_id = ?');
        params.push(appointmentId);
    }
    if (from !== undefined) {
        conditions.push('p.payment_date >= ?');
        params.push(`${from} 00:00:00`);
    }

    if (to !== undefined) {
        conditions.push('p.payment_date < DATE_ADD(?, INTERVAL 1 DAY)');
        params.push(to);
    }

    if (method !== undefined) {
        conditions.push('p.method = ?');
        params.push(method);
    }

    const where = conditions.length
        ? `WHERE ${conditions.join(' AND ')}`
        : '';

    const [rows] = await pool.execute(
        `SELECT COUNT(*) AS total
        FROM payments p
        INNER JOIN appointments a ON a.id = p.appointment_id
        INNER JOIN pets pet ON pet.id = a.pet_id
        ${where}`,
        params
    );

    return Number(rows[0].total);
}

async function update(id, changes, connection = pool) {
    const fields = [];
    const values = [];

    if (changes.amount !== undefined) {
        fields.push('amount = ?');
        values.push(changes.amount);
    }

    if (changes.method !== undefined) {
        fields.push('method = ?');
        values.push(changes.method);
    }

    if (changes.paymentDate !== undefined) {
        fields.push('payment_date = ?');
        values.push(changes.paymentDate);
    }

    if (fields.length === 0) {
        return;
    }

    values.push(id);

    await connection.execute(
        `UPDATE payments
            SET ${fields.join(', ')}
          WHERE id = ?`,
        values
    );
}

async function remove(id, connection = pool) {
    await connection.execute(
        `DELETE FROM payments
          WHERE id = ?`,
        [id]
    );
}

module.exports = {
    create,
    lockById,
    findById,
    list,
    count,
    update,
    remove,
};