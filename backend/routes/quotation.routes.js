// src/routes/quotation.routes.js

const express = require('express');
const router = express.Router();
const quotationController = require('../controllers/quotation.controller');

// Define RESTful endpoints for quotations

// POST /api/quotations - Create a new quotation
router.post('/', quotationController.create);

// GET /api/quotations - Get all quotations
router.get('/', quotationController.findAll);

// GET /api/quotations/:id - Get a single quotation by ID
router.get('/:id', quotationController.findOne);

// PUT /api/quotations/:id - Update a quotation by ID
router.put('/:id', quotationController.update);

// You could also add a DELETE route if needed:
// router.delete('/:id', quotationController.delete);

module.exports = router;
