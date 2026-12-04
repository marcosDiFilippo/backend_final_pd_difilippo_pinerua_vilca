const express = require('express');

const veterinariansController = require('../controllers/veterinarians.controller');
const {
  authenticateWeb,
  requireRole,
} = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const {
  veterinarianIdSchema,
  listVeterinariansQuerySchema,
  availabilityQuerySchema,
} = require('../validators/veterinarians.validators');

const router = express.Router();

router.get(
  '/',
  authenticateWeb,
  requireRole('client', 'veterinarian', 'receptionist', 'admin'),
  validate(listVeterinariansQuerySchema, 'query'),
  veterinariansController.list
);

router.get(
  '/:id/availability',
  authenticateWeb,
  requireRole('client', 'veterinarian', 'receptionist', 'admin'),
  validate(veterinarianIdSchema, 'params'),
  validate(availabilityQuerySchema, 'query'),
  veterinariansController.availability
);

module.exports = router;
