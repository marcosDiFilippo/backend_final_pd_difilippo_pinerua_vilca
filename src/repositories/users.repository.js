const pool = require('../config/db');

const USER_COLUMNS = `
  id,
  password_hash,
  first_name,
  last_name,
  email,
  phone,
  role,
  active,
  created_at,
  updated_at
`;

async function findByEmail(email) {
  const [rows] = await pool.execute(
    `SELECT ${USER_COLUMNS} FROM users WHERE email = ? LIMIT 1`,
    [email]
  );
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT ${USER_COLUMNS} FROM users WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function createWebUser({
  firstName,
  lastName,
  email,
  passwordHash,
  phone,
}) {
  const [result] = await pool.execute(
    `INSERT INTO users
      (password_hash, first_name, last_name, email, phone, role, active)
     VALUES
      (?, ?, ?, ?, ?, 'client', TRUE)`,
    [passwordHash, firstName, lastName, email, phone || null]
  );

  return findById(result.insertId);
}

async function updatePassword(userId, passwordHash) {
  await pool.execute(
    'UPDATE users SET password_hash = ? WHERE id = ?',
    [passwordHash, userId]
  );
}

async function updateProfile(userId, { firstName, lastName, phone }) {
  const fields = [];
  const values = [];

  if (firstName !== undefined) {
    fields.push('first_name = ?');
    values.push(firstName);
  }
  if (lastName !== undefined) {
    fields.push('last_name = ?');
    values.push(lastName);
  }
  if (phone !== undefined) {
    fields.push('phone = ?');
    values.push(phone || null);
  }

  if (fields.length === 0) {
    return findById(userId);
  }

  values.push(userId);
  await pool.execute(
    `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
  return findById(userId);
}

function toPublicUser(user) {
  if (!user) return null;

  return {
    id: Number(user.id),
    firstName: user.first_name,
    lastName: user.last_name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    active: Boolean(user.active),
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

async function listUsers({ role, active, search, limit = 100, offset = 0 }) {
  const conditions = [];
  const values = [];

  if (role) {
    conditions.push('role = ?');
    values.push(role);
  }
  if (active !== undefined) {
    conditions.push('active = ?');
    values.push(active);
  }
  if (search) {
    conditions.push('(first_name LIKE ? OR last_name LIKE ? OR email LIKE ?)');
    const term = `%${search}%`;
    values.push(term, term, term);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 100);
  const safeOffset = Math.max(Number(offset) || 0, 0);

  const [rows] = await pool.query(
    `SELECT ${USER_COLUMNS}
       FROM users
       ${where}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?`,
    [...values, safeLimit, safeOffset]
  );

  return rows;
}

async function listVeterinarians({ active, search } = {}) {
  const conditions = ["role = 'veterinarian'"];
  const values = [];

  if (active !== undefined) {
    conditions.push('active = ?');
    values.push(active);
  }

  if (search) {
    conditions.push('(first_name LIKE ? OR last_name LIKE ?)');
    const term = `%${search}%`;
    values.push(term, term);
  }

  const [rows] = await pool.execute(
    `SELECT id, first_name, last_name, active
       FROM users
      WHERE ${conditions.join(' AND ')}
      ORDER BY last_name ASC, first_name ASC`,
    values
  );

  return rows;
}

async function updateAdmin(id, changes) {
  const fields = [];
  const values = [];

  if (changes.firstName !== undefined) {
    fields.push('first_name = ?');
    values.push(changes.firstName);
  }
  if (changes.lastName !== undefined) {
    fields.push('last_name = ?');
    values.push(changes.lastName);
  }
  if (changes.phone !== undefined) {
    fields.push('phone = ?');
    values.push(changes.phone || null);
  }
  if (changes.role !== undefined) {
    fields.push('role = ?');
    values.push(changes.role);
  }
  if (changes.active !== undefined) {
    fields.push('active = ?');
    values.push(changes.active);
  }

  if (fields.length === 0) {
    return findById(id);
  }

  values.push(id);
  await pool.execute(
    `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
  return findById(id);
}

module.exports = {
  findByEmail,
  findById,
  createWebUser,
  updatePassword,
  updateProfile,
  listUsers,
  listVeterinarians,
  updateAdmin,
  toPublicUser,
};
