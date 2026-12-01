const express = require('express');

const treatmentsController = require('../controllers/treatments.controller');
const {
  authenticateAny,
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
  authenticateAny,
  requireRole('client', 'veterinarian', 'receptionist', 'admin'),
  validate(listTreatmentsQuerySchema, 'query'),
  treatmentsController.list
);

router.post(
  '/',
  authenticateAny,
  requireRole('veterinarian', 'receptionist', 'admin'),
  requireCsrf,
  validate(createTreatmentSchema),
  treatmentsController.create
);

router.get(
  '/:id',
  authenticateAny,
  requireRole('client', 'veterinarian', 'receptionist', 'admin'),
  validate(treatmentIdSchema, 'params'),
  treatmentsController.getById
);

router.put(
  '/:id',
  authenticateAny,
  requireRole('veterinarian', 'receptionist', 'admin'),
  requireCsrf,
  validate(treatmentIdSchema, 'params'),
  validate(updateTreatmentSchema),
  treatmentsController.update
);

router.delete(
  '/:id',
  authenticateAny,
  requireRole('veterinarian', 'receptionist', 'admin'),
  requireCsrf,
  validate(treatmentIdSchema, 'params'),
  treatmentsController.deactivate
);

module.exports = router;
