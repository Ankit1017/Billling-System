// routes/dashboard.routes.js
const express = require('express');
const router = express.Router();
const controller = require('../controllers/dashboard.controller');

// GET /api/dashboard/stats
router.get('/stats', controller.getDashboardStats);

module.exports = router;
