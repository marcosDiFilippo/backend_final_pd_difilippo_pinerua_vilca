const crypto = require('node:crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const env = require('../config/env');
const users = require('../repositories/users.repository');
const authTokens = require('../repositories/auth-tokens.repository');
const { AppError } = require('../utils/errors');
const { sha256, randomToken } = require('../utils/tokens');

function normalizeEmail(email) {
  return String(email).trim().toLowerCase();
}

async function registerWeb({ firstName, lastName, email, password, phone }) {
  const normalizedEmail = normalizeEmail(email);
  const existing = await users.findByEmail(normalizedEmail);

  if (existing) {
    throw new AppError(
      409,
      'EMAIL_IN_USE',
      'Ya existe una cuenta con ese correo electronico.'
    );
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const user = await users.createWebUser({
    firstName,
    lastName,
    email: normalizedEmail,
    passwordHash,
    phone,
    emailVerified: false,
  });

  return users.toPublicUser(user);
}

async function loginWeb({ email, password, userAgent, ip }) {
  const user = await users.findByEmail(normalizeEmail(email));

  if (!user || !user.password_hash) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Credenciales incorrectas.');
  }

  const passwordMatches = await bcrypt.compare(password, user.password_hash);

  if (!passwordMatches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Credenciales incorrectas.');
  }

  if (!user.active) {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'La cuenta esta desactivada.');
  }

  const jti = crypto.randomUUID();
  const token = jwt.sign(
    {
      sub: String(user.id),
      email: user.email,
      role: user.role,
      token_type: 'web',
    },
    env.jwt.secret,
    {
      algorithm: 'HS256',
      expiresIn: env.jwt.accessTtlSeconds,
      issuer: env.jwt.issuer,
      audience: env.jwt.audience,
      jwtid: jti,
    }
  );

  const expiresAt = new Date(
    Date.now() + env.jwt.accessTtlSeconds * 1000
  );

  await authTokens.create({
    userId: user.id,
    jti,
    tokenHash: sha256(token),
    tokenType: 'access',
    expiresAt,
    userAgent,
    ip,
  });

  return {
    user: users.toPublicUser(user),
    token,
    csrfToken: randomToken(),
    expiresAt,
  };
}

async function logoutWeb(jti) {
  await authTokens.revokeByJti(jti);
}

async function changePassword({
  userId,
  currentJti,
  currentPassword,
  newPassword,
  confirmPassword,
}) {
  if (newPassword !== confirmPassword) {
    throw new AppError(
      422,
      'PASSWORD_MISMATCH',
      'La nueva contrasena y su confirmacion no coinciden.'
    );
  }

  if (String(newPassword).length < 8) {
    throw new AppError(
      422,
      'WEAK_PASSWORD',
      'La nueva contrasena debe tener al menos 8 caracteres.'
    );
  }

  const user = await users.findById(userId);

  if (!user || !user.password_hash) {
    throw new AppError(
      400,
      'PASSWORD_NOT_CONFIGURED',
      'La cuenta no tiene una contrasena web configurada.'
    );
  }

  const matches = await bcrypt.compare(currentPassword, user.password_hash);

  if (!matches) {
    throw new AppError(
      401,
      'INVALID_CURRENT_PASSWORD',
      'La contrasena actual no es correcta.'
    );
  }

  const passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);
  await users.updatePassword(userId, passwordHash);
  await authTokens.revokeAllForUserExcept(userId, currentJti);
}

async function registerMobileProfile({
  firebaseUid,
  email,
  emailVerified,
  firstName,
  lastName,
  phone,
}) {
  if (!email) {
    throw new AppError(
      422,
      'EMAIL_REQUIRED',
      'La cuenta de Firebase no tiene un correo electronico asociado.'
    );
  }

  const normalizedEmail = normalizeEmail(email);
  const byUid = await users.findByFirebaseUid(firebaseUid);

  if (byUid) {
    return {
      user: users.toPublicUser(byUid),
      created: false,
      linked: false,
    };
  }

  const byEmail = await users.findByEmail(normalizedEmail);

  if (byEmail) {
    if (byEmail.firebase_uid && byEmail.firebase_uid !== firebaseUid) {
      throw new AppError(
        409,
        'EMAIL_ALREADY_LINKED',
        'Ese correo electronico ya esta vinculado a otra cuenta mobile.'
      );
    }

    if (!byEmail.email_verified || !emailVerified) {
      throw new AppError(
        409,
        'EMAIL_LINK_REQUIRES_VERIFICATION',
        'El correo electronico debe estar verificado en web y en Firebase para vincular las cuentas.'
      );
    }

    const linked = await users.linkFirebaseUid(byEmail.id, firebaseUid);

    return {
      user: users.toPublicUser(linked),
      created: false,
      linked: true,
    };
  }

  const created = await users.createMobileUser({
    firebaseUid,
    firstName,
    lastName,
    email: normalizedEmail,
    emailVerified,
    phone,
  });

  return {
    user: users.toPublicUser(created),
    created: true,
    linked: false,
  };
}

async function verifyEmail(userId, emailVerified) {
  const user = await users.findById(userId);

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'El usuario no existe.');
  }

  const updated = await users.setEmailVerified(userId, emailVerified);
  return users.toPublicUser(updated);
}

module.exports = {
  registerWeb,
  loginWeb,
  logoutWeb,
  changePassword,
  registerMobileProfile,
  verifyEmail,
};
