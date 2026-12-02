const usersService = require('../services/users.service');
const authService = require('../services/auth.service');

async function list(req, res) {
  const users = await usersService.list(req.query, req.user);
  res.json({ success: true, data: { users } });
}

async function update(req, res) {
  const user = await usersService.updateAdmin(
    req.params.id,
    req.body,
    req.user.id
  );
  res.json({ success: true, data: { user } });
}

async function verifyEmail(req, res) {
  const user = await authService.verifyEmail(
    req.params.id,
    req.body.emailVerified
  );
  res.json({ success: true, data: { user } });
}

async function create(req, res) {
  const user = await usersService.createAdmin(req.body);
  res.status(201).json({ success: true, data: { user } });
}

module.exports = { list, create, update, verifyEmail };