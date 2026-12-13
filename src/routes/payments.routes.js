const express = require('express');

const paymentsController = require('../controllers/payments.controller');
const {
    authenticateWeb,
    requireRole,
} = require('../middlewares/auth');
const { requireCsrf } = require('../middlewares/csrf');
const { validate } = require('../middlewares/validate');
const {
    paymentIdSchema,
    createPaymentSchema,
    updatePaymentSchema,
    listPaymentsQuerySchema,
} = require('../validators/payments.validators');

const router = express.Router();

router.get(
    '/',
    authenticateWeb,
    requireRole('client', 'receptionist', 'admin'),
    validate(listPaymentsQuerySchema, 'query'),
    paymentsController.list
);

router.post(
    '/',
    authenticateWeb,
    requireRole('receptionist', 'admin'),
    requireCsrf,
    validate(createPaymentSchema),
    paymentsController.create
);

router.get(
    '/:id',
    authenticateWeb,
    requireRole('client', 'receptionist', 'admin'),
    validate(paymentIdSchema, 'params'),
    paymentsController.getById
);

router.patch(
    '/:id',
    authenticateWeb,
    requireRole('receptionist', 'admin'),
    requireCsrf,
    validate(paymentIdSchema, 'params'),
    validate(updatePaymentSchema),
    paymentsController.update
);

router.delete(
    '/:id',
    authenticateWeb,
    requireRole('receptionist', 'admin'),
    requireCsrf,
    validate(paymentIdSchema, 'params'),
    paymentsController.remove
);

module.exports = router;