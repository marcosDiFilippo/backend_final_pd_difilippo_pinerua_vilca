const express = require('express');

const paymentsController = require('../controllers/payments.controller');
const {
    authenticateAny,
    requireRole,
} = require('../middlewares/auth');
const { requireCsrf } = require('../middlewares/csrf');
const { validate } = require('../middlewares/validate');
const {
    paymentIdSchema,
    createPaymentSchema,
    listPaymentsQuerySchema,
} = require('../validators/payments.validators');

const router = express.Router();

router.get(
    '/',
    authenticateAny,
    requireRole('client', 'receptionist', 'admin'),
    validate(listPaymentsQuerySchema, 'query'),
    paymentsController.list
);

router.post(
    '/',
    authenticateAny,
    requireRole('receptionist', 'admin'),
    requireCsrf,
    validate(createPaymentSchema),
    paymentsController.create
);

router.get(
    '/:id',
    authenticateAny,
    requireRole('client', 'receptionist', 'admin'),
    validate(paymentIdSchema, 'params'),
    paymentsController.getById
);

module.exports = router;