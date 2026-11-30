const users = require('../repositories/users.repository');
const authTokens = require('../repositories/auth-tokens.repository');
const { AppError } = require('../utils/errors');

async function list(query) {
  const rows = await users.listUsers({
    role: query.role,
    active:
      query.active === undefined
        ? undefined
        : query.active === 'true' || query.active === true,
    search: query.search,
    limit: query.limit,
    offset: query.offset,
  });

  return rows.map(users.toPublicUser);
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

module.exports = { list, updateAdmin };
