const express = require('express');

const reportsController = require('../controllers/reports.controller');
const {
    authenticateAny,
    requireRole,
} = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const {
    reportSummaryQuerySchema,
} = require('../validators/reports.validators');

const router = express.Router();

router.get(
    '/summary',
    authenticateAny,
    requireRole('admin'),
    validate(reportSummaryQuerySchema, 'query'),
    reportsController.summary
);

module.exports = router;
