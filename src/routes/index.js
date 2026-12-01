const express = require('express');

const authRoutes = require('./auth.routes');
const usersRoutes = require('./users.routes');
const healthRoutes = require('./health.routes');
const petsRoutes = require('./pets.routes');
const treatmentsRoutes = require('./treatments.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/health', healthRoutes);
router.use('/pets', petsRoutes);
router.use('/treatments', treatmentsRoutes);

module.exports = router;
