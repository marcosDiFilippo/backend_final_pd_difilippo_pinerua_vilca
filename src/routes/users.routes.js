const express = require('express');

const usersController = require('../controllers/users.controller');
const { authenticateWeb, requireAdmin, requireRole } = require('../middlewares/auth');
const { requireCsrf } = require('../middlewares/csrf');
const { validate } = require('../middlewares/validate');
const {
    adminCreateUserSchema,
    adminUpdateUserSchema,
} = require('../validators/users.validators');
const { verifyEmailSchema } = require('../validators/auth.validators');

const router = express.Router();

router.get(
    '/',
    authenticateWeb,
    requireRole('admin', 'receptionist', 'veterinarian'),
    usersController.list
);

router.post(
    '/',
    authenticateWeb,
    requireAdmin,
    requireCsrf,
    validate(adminCreateUserSchema),
    usersController.create
);

router.patch(
  '/:id',
  authenticateWeb,
  requireAdmin,
  requireCsrf,
  validate(adminUpdateUserSchema),
  usersController.update
);

router.patch(
  '/:id/email-verified',
  authenticateWeb,
  requireAdmin,
  requireCsrf,
  validate(verifyEmailSchema),
  usersController.verifyEmail
);

module.exports = router;
