const pool = require('../config/db');

async function create({
  userId,
  jti,
  tokenHash,
  tokenType = 'access',
  expiresAt,
  userAgent,
  ip,
}) {
  await pool.execute(
    `INSERT INTO auth_tokens
      (user_id, jti, token_hash, token_type, expires_at, user_agent, ip)
     VALUES
      (?, ?, ?, ?, ?, ?, ?)`,
    [userId, jti, tokenHash, tokenType, expiresAt, userAgent || null, ip || null]
  );
}

async function findActiveByJti(jti) {
  const [rows] = await pool.execute(
    `SELECT id, user_id, jti, token_hash, expires_at, revoked_at
       FROM auth_tokens
      WHERE jti = ?
        AND revoked_at IS NULL
        AND expires_at > UTC_TIMESTAMP()
      LIMIT 1`,
    [jti]
  );
  return rows[0] || null;
}

async function revokeByJti(jti) {
  await pool.execute(
    `UPDATE auth_tokens
        SET revoked_at = UTC_TIMESTAMP()
      WHERE jti = ?
        AND revoked_at IS NULL`,
    [jti]
  );
}

async function revokeAllForUserExcept(userId, currentJti) {
  await pool.execute(
    `UPDATE auth_tokens
        SET revoked_at = UTC_TIMESTAMP()
      WHERE user_id = ?
        AND jti <> ?
        AND revoked_at IS NULL`,
    [userId, currentJti]
  );
}

async function revokeAllForUser(userId) {
  await pool.execute(
    `UPDATE auth_tokens
        SET revoked_at = UTC_TIMESTAMP()
      WHERE user_id = ?
        AND revoked_at IS NULL`,
    [userId]
  );
}

async function touch(jti) {
  await pool.execute(
    `UPDATE auth_tokens
        SET last_used_at = UTC_TIMESTAMP()
      WHERE jti = ?
        AND (last_used_at IS NULL
             OR last_used_at < UTC_TIMESTAMP() - INTERVAL 5 MINUTE)`,
    [jti]
  );
}

module.exports = {
  create,
  findActiveByJti,
  revokeByJti,
  revokeAllForUserExcept,
  revokeAllForUser,
  touch,
};
