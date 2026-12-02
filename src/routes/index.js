const express = require('express');

const authRoutes = require('./auth.routes');
const usersRoutes = require('./users.routes');
const healthRoutes = require('./health.routes');
const petsRoutes = require('./pets.routes');
const treatmentsRoutes = require('./treatments.routes');
const appointmentsRoutes = require('./appointments.routes');
const veterinariansRoutes = require('./veterinarians.routes');
const paymentsRoutes = require('./payments.routes');
const reportsRoutes = require('./reports.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/health', healthRoutes);
router.use('/pets', petsRoutes);
router.use('/treatments', treatmentsRoutes);
router.use('/appointments', appointmentsRoutes);
router.use('/payments', paymentsRoutes);
router.use('/veterinarians', veterinariansRoutes);
router.use('/reports', reportsRoutes);

module.exports = router;
