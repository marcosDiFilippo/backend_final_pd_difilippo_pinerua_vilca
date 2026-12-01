const express = require('express');

const petsController = require('../controllers/pets.controller');
const {
  authenticateAny,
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
  authenticateAny,
  requireRole('client', 'veterinarian', 'receptionist', 'admin'),
  validate(listPetsQuerySchema, 'query'),
  petsController.list
);

router.post(
  '/',
  authenticateAny,
  requireRole('client', 'admin'),
  requireCsrf,
  validate(createPetSchema),
  petsController.create
);

router.get(
  '/:id',
  authenticateAny,
  validate(petIdSchema, 'params'),
  petsController.getById
);

router.put(
  '/:id',
  authenticateAny,
  requireRole('client', 'admin'),
  requireCsrf,
  validate(petIdSchema, 'params'),
  validate(updatePetSchema),
  petsController.update
);

router.delete(
  '/:id',
  authenticateAny,
  requireRole('client', 'admin'),
  requireCsrf,
  validate(petIdSchema, 'params'),
  petsController.deactivate
);

module.exports = router;

