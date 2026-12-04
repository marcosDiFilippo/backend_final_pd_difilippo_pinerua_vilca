const express = require('express');

const petsController = require('../controllers/pets.controller');
const {
  authenticateWeb,
  requireRole,
} = require('../middlewares/auth');
const { requireCsrf } = require('../middlewares/csrf');
const { validate } = require('../middlewares/validate');
const {
  petIdSchema,
  createPetSchema,
  updatePetSchema,
  listPetsQuerySchema,
} = require('../validators/pets.validators');

const router = express.Router();

router.get(
  '/',
  authenticateWeb,
  requireRole('client', 'veterinarian', 'receptionist', 'admin'),
  validate(listPetsQuerySchema, 'query'),
  petsController.list
);

router.post(
  '/',
  authenticateWeb,
  requireRole('client', 'admin'),
  requireCsrf,
  validate(createPetSchema),
  petsController.create
);

router.get(
  '/:id',
  authenticateWeb,
  validate(petIdSchema, 'params'),
  petsController.getById
);

router.put(
  '/:id',
  authenticateWeb,
  requireRole('client', 'admin'),
  requireCsrf,
  validate(petIdSchema, 'params'),
  validate(updatePetSchema),
  petsController.update
);

router.delete(
  '/:id',
  authenticateWeb,
  requireRole('client', 'admin'),
  requireCsrf,
  validate(petIdSchema, 'params'),
  petsController.deactivate
);

module.exports = router;

