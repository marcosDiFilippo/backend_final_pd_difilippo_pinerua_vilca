const express = require('express');

const reportsController = require('../controllers/reports.controller');
const {
    authenticateWeb,
    requireRole,
} = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const {
    reportSummaryQuerySchema,
} = require('../validators/reports.validators');

const router = express.Router();

router.get(
    '/summary',
    authenticateWeb,
    requireRole('admin'),
    validate(reportSummaryQuerySchema, 'query'),
    reportsController.summary
);

module.exports = router;
