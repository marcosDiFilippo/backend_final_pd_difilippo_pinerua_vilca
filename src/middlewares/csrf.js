const env = require('../config/env');
const { AppError } = require('../utils/errors');
const { safeEqual } = require('../utils/tokens');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function cookieOptions() {
  return {
    httpOnly: false,
    secure: env.cookie.secure,
    sameSite: env.cookie.sameSite,
    maxAge: env.jwt.accessTtlSeconds * 1000,
    path: '/',
  };
}

function setCsrfCookie(res, token) {
  res.cookie(env.cookie.csrfName, token, cookieOptions());
}

function clearCsrfCookie(res) {
  res.clearCookie(env.cookie.csrfName, { path: '/' });
}

function requireCsrf(req, res, next) {
  if (req.auth?.provider !== 'web' || SAFE_METHODS.has(req.method)) {
    return next();
  }

  const cookieToken = req.cookies?.[env.cookie.csrfName];
  const headerToken = req.get('x-csrf-token');

  if (!cookieToken || !headerToken || !safeEqual(cookieToken, headerToken)) {
    throw new AppError(
      403,
      'CSRF_INVALID',
      'El token CSRF falta o no es valido.'
    );
  }

  next();
}

module.exports = { setCsrfCookie, clearCsrfCookie, requireCsrf };
