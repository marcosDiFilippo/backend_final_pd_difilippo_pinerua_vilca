const jwt = require('jsonwebtoken');

const env = require('../config/env');
const users = require('../repositories/users.repository');
const authTokens = require('../repositories/auth-tokens.repository');
const { getFirebaseAuth } = require('../config/firebase');
const { AppError } = require('../utils/errors');
const { sha256 } = require('../utils/tokens');

function getBearerToken(req) {
  const header = req.get('authorization');

  if (!header) return null;

  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new AppError(
      401,
      'INVALID_TOKEN_FORMAT',
      'El token debe enviarse con el formato Bearer <token>.'
    );
  }

  return token;
}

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

async function verifyFirebaseToken(req) {
  const token = getBearerToken(req);

  if (!token) {
    throw new AppError(
      401,
      'UNAUTHORIZED',
      'Falta el Firebase ID Token en la cabecera Authorization.'
    );
  }

  const firebaseAuth = getFirebaseAuth();
  let decoded;

  try {
    decoded = await firebaseAuth.verifyIdToken(token);
  } catch {
    throw new AppError(
      401,
      'INVALID_FIREBASE_TOKEN',
      'El Firebase ID Token no es valido.'
    );
  }

  return decoded;
}

async function authenticateMobile(req, res, next) {
  const decoded = await verifyFirebaseToken(req);
  const user = await users.findByFirebaseUid(decoded.uid);

  if (!user) {
    throw new AppError(
      404,
      'PROFILE_NOT_FOUND',
      'La cuenta de Firebase no tiene un perfil en PataSana.'
    );
  }

  if (!user.active) {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'La cuenta esta desactivada.');
  }

  req.user = user;
  req.auth = { provider: 'mobile', firebaseUid: decoded.uid };
  req.firebase = decoded;
  next();
}

async function authenticateFirebaseOnly(req, res, next) {
  req.firebase = await verifyFirebaseToken(req);
  next();
}

function authenticateAny(req, res, next) {
  if (req.get('authorization')) {
    return authenticateMobile(req, res, next);
  }

  return authenticateWeb(req, res, next);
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
  authenticateMobile,
  authenticateFirebaseOnly,
  authenticateAny,
  requireRole,
  requireAdmin,
};
