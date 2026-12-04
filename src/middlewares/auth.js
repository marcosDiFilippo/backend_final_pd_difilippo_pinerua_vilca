const jwt = require('jsonwebtoken');

const env = require('../config/env');
const users = require('../repositories/users.repository');
const authTokens = require('../repositories/auth-tokens.repository');
const { AppError } = require('../utils/errors');
const { sha256 } = require('../utils/tokens');

async function authenticateWeb(req, res, next) {
  const token = req.cookies?.[env.cookie.accessName];

  if (!token) {
    throw new AppError(401, 'UNAUTHORIZED', 'No hay una sesion web activa.');
  }

  let decoded;

  try {
    decoded = jwt.verify(token, env.jwt.secret, {
      algorithms: ['HS256'],
      issuer: env.jwt.issuer,
      audience: env.jwt.audience,
    });
  } catch {
    throw new AppError(401, 'INVALID_TOKEN', 'El token web no es valido.');
  }

  if (decoded.token_type !== 'web' || !decoded.jti || !decoded.sub) {
    throw new AppError(401, 'INVALID_TOKEN', 'El token web no es valido.');
  }

  const stored = await authTokens.findActiveByJti(decoded.jti);

  if (!stored) {
    throw new AppError(
      401,
      'TOKEN_REVOKED_OR_EXPIRED',
      'La sesion expiro o fue revocada.'
    );
  }

  if (
    Number(stored.user_id) !== Number(decoded.sub) ||
    stored.token_hash !== sha256(token)
  ) {
    throw new AppError(401, 'INVALID_TOKEN', 'El token web no es valido.');
  }

  const user = await users.findById(stored.user_id);

  if (!user) {
    throw new AppError(401, 'INVALID_TOKEN', 'El usuario no existe.');
  }

  if (!user.active) {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'La cuenta esta desactivada.');
  }

  req.user = user;
  req.auth = { provider: 'web', jti: decoded.jti };
  authTokens.touch(decoded.jti).catch(() => {});
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'No tenes permisos para esta operacion.'
      );
    }
    next();
  };
}

function requireAdmin(req, res, next) {
  return requireRole('admin')(req, res, next);
}

module.exports = {
  authenticateWeb,
  requireRole,
  requireAdmin,
};
