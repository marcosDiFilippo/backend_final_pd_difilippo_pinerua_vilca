const bcrypt = require('bcrypt');
const env = require('../config/env');

const users = require('../repositories/users.repository');
const authTokens = require('../repositories/auth-tokens.repository');
const { AppError } = require('../utils/errors');


async function list(query, reqUser) {
  const isAdmin = reqUser.role === 'admin';

  const rows = await users.listUsers({
    role: isAdmin ? query.role : 'client',
    active:
        query.active === undefined
            ? undefined
            : query.active === 'true' || query.active === true,
    search: query.search,
    limit: query.limit,
    offset: query.offset,
  });

  return rows.map((row) => {
    const user = users.toPublicUser(row);

    if (isAdmin) {
      return user;
    }

    if (reqUser.role === 'receptionist') {
      return {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        active: user.active,
      };
    }

    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      active: user.active,
    };
  });
}

async function createAdmin(
    {
      firstName,
      lastName,
      email,
      password,
      phone,
      role,
      active = true,
    }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await users.findByEmail(normalizedEmail);

  if (existing) {
    throw new AppError(
        409,
        'EMAIL_IN_USE',
        'Ya existe una cuenta con ese correo electronico.'
    );
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

  const created = await users.createWebUser({
    firstName,
    lastName,
    email: normalizedEmail,
    passwordHash,
    phone,
    emailVerified: true,
  });

  const updated = await users.updateAdmin(created.id, {
    role,
    active,
  });

  return users.toPublicUser(updated);
}

async function updateAdmin(id, changes, actorId) {
  if (
    Number(actorId) === Number(id) &&
    changes.role !== undefined
  ) {
    throw new AppError(
      409,
      'SELF_ROLE_CHANGE',
      'No podes cambiar tu propio rol.'
    );
  }

  const updated = await users.updateAdmin(id, changes);

  if (!updated) {
    throw new AppError(404, 'USER_NOT_FOUND', 'El usuario no existe.');
  }

  if (changes.active === false) {
    await authTokens.revokeAllForUser(id);
  }

  return users.toPublicUser(updated);
}

module.exports = {
  list,
  createAdmin,
  updateAdmin,
};
