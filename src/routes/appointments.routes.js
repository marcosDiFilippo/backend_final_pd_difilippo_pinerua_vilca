const express = require('express');

const appointmentsController = require('../controllers/appointments.controller');
const {
  authenticateWeb,
  requireRole,
} = require('../middlewares/auth');
const { requireCsrf } = require('../middlewares/csrf');
const { validate } = require('../middlewares/validate');
const {
  appointmentIdSchema,
  createAppointmentSchema,
  putAppointmentSchema,
  patchAppointmentSchema,
  listAppointmentsQuerySchema,
} = require('../validators/appointments.validators');

const router = express.Router();

router.get(
  '/',
  authenticateWeb,
  requireRole('client', 'veterinarian', 'receptionist', 'admin'),
  validate(listAppointmentsQuerySchema, 'query'),
  appointmentsController.list
);

router.post(
  '/',
  authenticateWeb,
  requireRole('client', 'veterinarian', 'receptionist', 'admin'),
  requireCsrf,
  validate(createAppointmentSchema),
  appointmentsController.create
);

router.get(
  '/:id',
  authenticateWeb,
  requireRole('client', 'veterinarian', 'receptionist', 'admin'),
  validate(appointmentIdSchema, 'params'),
  appointmentsController.getById
);

router.put(
  '/:id',
  authenticateWeb,
  requireRole('veterinarian', 'receptionist', 'admin'),
  requireCsrf,
  validate(appointmentIdSchema, 'params'),
  validate(putAppointmentSchema),
  appointmentsController.replace
);

router.patch(
  '/:id',
  authenticateWeb,
  requireRole('client', 'veterinarian', 'receptionist', 'admin'),
  requireCsrf,
  validate(appointmentIdSchema, 'params'),
  validate(patchAppointmentSchema),
  appointmentsController.patch
);

router.delete(
  '/:id',
  authenticateWeb,
  requireRole('veterinarian', 'receptionist', 'admin'),
  requireCsrf,
  validate(appointmentIdSchema, 'params'),
  appointmentsController.remove
);

module.exports = router;
