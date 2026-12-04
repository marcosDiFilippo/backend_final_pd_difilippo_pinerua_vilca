const express = require('express');

const authController = require('../controllers/auth.controller');
const { validate } = require('../middlewares/validate');
const { authenticateWeb } = require('../middlewares/auth');
const { requireCsrf } = require('../middlewares/csrf');
const {
  registerSchema,
  loginSchema,
  updateMeSchema,
  changePasswordSchema,
} = require('../validators/auth.validators');

const router = express.Router();

router.post(
  '/register',
  validate(registerSchema),
  authController.register
);

router.post(
  '/login',
  validate(loginSchema),
  authController.login
);

router.post(
  '/logout',
  authenticateWeb,
  requireCsrf,
  authController.logout
);

router.get('/me', authenticateWeb, authController.me);

router.patch(
  '/me',
  authenticateWeb,
  requireCsrf,
  validate(updateMeSchema),
  authController.updateMe
);

router.patch(
  '/me/password',
  authenticateWeb,
  requireCsrf,
  validate(changePasswordSchema),
  authController.changePassword
);

module.exports = router;
