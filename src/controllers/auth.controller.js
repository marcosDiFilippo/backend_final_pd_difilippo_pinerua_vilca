const env = require('../config/env');
const authService = require('../services/auth.service');
const users = require('../repositories/users.repository');
const { setCsrfCookie, clearCsrfCookie } = require('../middlewares/csrf');

function accessCookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookie.secure,
    sameSite: env.cookie.sameSite,
    maxAge: env.jwt.accessTtlSeconds * 1000,
    path: '/api',
  };
}

async function register(req, res) {
  const user = await authService.registerWeb(req.body);
  res.status(201).json({ success: true, data: { user } });
}

async function login(req, res) {
  const result = await authService.loginWeb({
    ...req.body,
    userAgent: req.get('user-agent'),
    ip: req.ip,
  });

  res.cookie(env.cookie.accessName, result.token, accessCookieOptions());
  setCsrfCookie(res, result.csrfToken);

  res.json({
    success: true,
    data: {
      user: result.user,
      csrfToken: result.csrfToken,
    },
  });
}

async function logout(req, res) {
  await authService.logoutWeb(req.auth.jti);
  res.clearCookie(env.cookie.accessName, accessCookieOptions());
  clearCsrfCookie(res);
  res.status(204).end();
}

async function me(req, res) {
  res.json({
    success: true,
    data: { user: users.toPublicUser(req.user) },
  });
}

async function updateMe(req, res) {
  const updated = await users.updateProfile(req.user.id, req.body);
  res.json({
    success: true,
    data: { user: users.toPublicUser(updated) },
  });
}

async function changePassword(req, res) {
  await authService.changePassword({
    userId: req.user.id,
    currentJti: req.auth.jti,
    ...req.body,
  });
  res.status(204).end();
}

async function registerProfile(req, res) {
  const result = await authService.registerMobileProfile({
    firebaseUid: req.firebase.uid,
    email: req.firebase.email,
    emailVerified: req.firebase.email_verified === true,
    ...req.body,
  });

  res.status(result.created ? 201 : 200).json({
    success: true,
    data: result,
  });
}

async function verifyEmail(req, res) {
  const user = await authService.verifyEmail(
    req.params.id,
    req.body.emailVerified
  );
  res.json({ success: true, data: { user } });
}

module.exports = {
  register,
  login,
  logout,
  me,
  updateMe,
  changePassword,
  registerProfile,
  verifyEmail,
};
