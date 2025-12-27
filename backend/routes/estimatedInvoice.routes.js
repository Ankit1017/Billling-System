// src/routes/estimatedInvoice.routes.js

const express = require('express');
const router = express.Router();
const estimatedInvoiceController = require('../controllers/estimatedInvoice.controller');

// Define RESTful endpoints for estimated invoices

// POST /api/estimated-invoices - Create a new estimated invoice
router.post('/', estimatedInvoiceController.create);

// GET /api/estimated-invoices - Get all estimated invoices
router.get('/', estimatedInvoiceController.findAll);

// GET /api/estimated-invoices/:id - Get a single estimated invoice by ID
router.get('/:id', estimatedInvoiceController.findOne);

// PUT /api/estimated-invoices/:id - Update an estimated invoice by ID
router.put('/:id', estimatedInvoiceController.update);

// DELETE /api/estimated-invoices/:id - Delete an estimated invoice by ID
router.delete('/:id', estimatedInvoiceController.remove);

module.exports = router;
