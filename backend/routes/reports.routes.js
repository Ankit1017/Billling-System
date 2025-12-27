// routes/reports.routes.js
const express = require('express');
const router = express.Router();
const controller = require('../controllers/reports.controller');

// GET /api/reports/sales-book
router.get('/sales-book', controller.getSalesBook);

module.exports = router;
