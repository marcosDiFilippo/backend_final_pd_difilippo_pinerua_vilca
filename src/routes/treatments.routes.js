const express = require('express');

const treatmentsController = require('../controllers/treatments.controller');
const {
  authenticateWeb,
  requireRole,
} = require('../middlewares/auth');
const { requireCsrf } = require('../middlewares/csrf');
const { validate } = require('../middlewares/validate');
const {
  treatmentIdSchema,
  createTreatmentSchema,
  updateTreatmentSchema,
  listTreatmentsQuerySchema,
} = require('../validators/treatments.validators');

const router = express.Router();

router.get(
  '/',
  authenticateWeb,
  requireRole('client', 'veterinarian', 'receptionist', 'admin'),
  validate(listTreatmentsQuerySchema, 'query'),
  treatmentsController.list
);

router.post(
  '/',
  authenticateWeb,
  requireRole('veterinarian', 'receptionist', 'admin'),
  requireCsrf,
  validate(createTreatmentSchema),
  treatmentsController.create
);

router.get(
  '/:id',
  authenticateWeb,
  requireRole('client', 'veterinarian', 'receptionist', 'admin'),
  validate(treatmentIdSchema, 'params'),
  treatmentsController.getById
);

router.put(
  '/:id',
  authenticateWeb,
  requireRole('veterinarian', 'receptionist', 'admin'),
  requireCsrf,
  validate(treatmentIdSchema, 'params'),
  validate(updateTreatmentSchema),
  treatmentsController.update
);

router.delete(
  '/:id',
  authenticateWeb,
  requireRole('veterinarian', 'receptionist', 'admin'),
  requireCsrf,
  validate(treatmentIdSchema, 'params'),
  treatmentsController.deactivate
);

module.exports = router;
