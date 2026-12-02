const pool = require('../config/db');

async function getUsersSummary() {
    const [rows] = await pool.execute(
        `SELECT
            role,
            COUNT(*) AS role_total,
            SUM(CASE WHEN active = 1 THEN 1 ELSE 0 END) AS active_total
        FROM users
        GROUP BY role`
    );

    const users = {
        total: 0,
        active: 0,
        byRole: {
            client: 0,
            veterinarian: 0,
            receptionist: 0,
            admin: 0,
        },
    };

    for (const row of rows) {
        const roleTotal = Number(row.role_total);
        const activeTotal = Number(row.active_total);

        users.total += roleTotal;
        users.active += activeTotal;
        users.byRole[row.role] = roleTotal;
    }

    return users;
}

async function getPetsSummary() {
    const [rows] = await pool.execute(
        `SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN active = 1 THEN 1 ELSE 0 END) AS active
        FROM pets`
    );

    return {
        total: Number(rows[0].total),
        active: Number(rows[0].active),
    };
}


async function getAppointmentsSummary(from, to) {
    const [rows] = await pool.execute(
        `SELECT
            status,
            COUNT(*) AS total
        FROM appointments
        WHERE appointment_date BETWEEN ? AND ?
        GROUP BY status`,
        [from, to]
    );

    const appointments = {
        total: 0,
        byStatus: {
            pending: 0,
            confirmed: 0,
            completed: 0,
            cancelled: 0,
        },
    };

    for (const row of rows) {
        const count = Number(row.total);

        appointments.total += count;
        appointments.byStatus[row.status] = count;
    }

    return appointments;
}


async function getTreatmentsSummary() {
    const [rows] = await pool.execute(
        `SELECT
            status,
            COUNT(*) AS total
        FROM treatments
        GROUP BY status`
    );

    const treatments = {
        total: 0,
        byStatus: {
            active: 0,
            completed: 0,
            cancelled: 0,
        },
    };

    for (const row of rows) {
        const count = Number(row.total);

        treatments.total += count;
        treatments.byStatus[row.status] = count;
    }

    return treatments;
}


async function getBillingSummary(from, to) {
    const [appointmentRows] = await pool.execute(
        `SELECT
            COALESCE(SUM(a.amount), 0) AS billed,
            COALESCE(
                SUM(a.amount - COALESCE(paid.total_paid, 0)),
                0
            ) AS outstanding
        FROM appointments a
        LEFT JOIN (
            SELECT
                appointment_id,
                SUM(amount) AS total_paid
            FROM payments
            GROUP BY appointment_id
        ) paid ON paid.appointment_id = a.id
        WHERE a.status = 'completed'
          AND a.appointment_date BETWEEN ? AND ?`,
        [from, to]
    );

    const [paymentRows] = await pool.execute(
        `SELECT
            method,
            SUM(amount) AS total
        FROM payments
        WHERE payment_date >= ?
          AND payment_date < DATE_ADD(?, INTERVAL 1 DAY)
        GROUP BY method`,
        [`${from} 00:00:00`, to]
    );

    const billing = {
        billed: Number(appointmentRows[0].billed),
        collected: 0,
        outstanding: Number(appointmentRows[0].outstanding),
        paymentsByMethod: {
            cash: 0,
            transfer: 0,
            card: 0,
        },
    };

    for (const row of paymentRows) {
        const amount = Number(row.total);

        billing.collected += amount;
        billing.paymentsByMethod[row.method] = amount;
    }

    return billing;
}


async function getSummary({ from, to }) {
    const [
        users,
        pets,
        appointments,
        treatments,
        billing,
    ] = await Promise.all([
        getUsersSummary(),
        getPetsSummary(),
        getAppointmentsSummary(from, to),
        getTreatmentsSummary(),
        getBillingSummary(from, to),
    ]);

    return {
        users,
        pets,
        appointments,
        treatments,
        billing,
    };
}


module.exports = {
    getSummary,
};
