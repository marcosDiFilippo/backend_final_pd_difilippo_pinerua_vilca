const users = require('../repositories/users.repository');

function toPublicVeterinarian(row) {
    return {
        id: Number(row.id),
        firstName: row.first_name,
        lastName: row.last_name,
        active: Boolean(row.active),
    };
}

async function list(reqUser, query) {
    let active = query.active;

    if (active === undefined) {
        active = true;
    }

    if (reqUser.role !== 'admin') {
        active = true;
    }

    const rows = await users.listVeterinarians({
        active: active === null ? undefined : active,
        search: query.search,
    });

    return rows.map(toPublicVeterinarian);
}

module.exports = { list };
