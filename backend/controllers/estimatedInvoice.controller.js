// src/controllers/estimatedInvoice.controller.js

const estimatedInvoiceService = require('../services/estimatedInvoice.service');

/**
 * Controller to create a new estimated invoice.
 */
const create = async (req, res) => {
  try {
    const newInvoice = await estimatedInvoiceService.create(req.body);
    res.status(201).json({
      message: 'Estimated invoice created successfully!',
      data: newInvoice,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

/**
 * Controller to update an existing estimated invoice.
 */
const update = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const updatedInvoice = await estimatedInvoiceService.update(id, updateData);
    
    if (!updatedInvoice) {
      return res.status(404).json({ message: 'Estimated invoice not found.' });
    }
    
    res.status(200).json({
      message: 'Estimated invoice updated successfully!',
      data: updatedInvoice,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

/**
 * Controller to find a single estimated invoice by its ID.
 */
const findOne = async (req, res) => {
  try {
    const { id } = req.params;
    const invoice = await estimatedInvoiceService.findById(id);
    
    if (!invoice) {
      return res.status(404).json({ message: 'Estimated invoice not found.' });
    }
    
    res.status(200).json(invoice);
  } catch (error) {
    res.status(500).json({ message: 'Server error while retrieving data.', error: error.message });
  }
};

/**
 * Controller to find all estimated invoices.
 */
const findAll = async (req, res) => {
  try {
    const invoices = await estimatedInvoiceService.findAll(req.query); // Pass query params for filtering
    res.status(200).json(invoices);
  } catch (error) {
    res.status(500).json({ message: 'Server error while retrieving data.', error: error.message });
  }
};

/**
 * Controller to delete an estimated invoice.
 */
const remove = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedInvoice = await estimatedInvoiceService.remove(id);

        if (!deletedInvoice) {
            return res.status(404).json({ message: 'Estimated invoice not found.' });
        }

        res.status(200).json({ message: 'Estimated invoice deleted successfully.' });
    } catch (error) {
        res.status(500).json({ message: 'Server error while deleting data.', error: error.message });
    }
};

module.exports = {
  create,
  update,
  findOne,
  findAll,
  remove,
};
