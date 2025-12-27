// src/controllers/quotation.controller.js

const quotationService = require('../services/quotation.service');

/**
 * Controller to handle the creation of a new quotation.
 */
const create = async (req, res) => {
  try {
    const newQuotation = await quotationService.createQuotation(req.body);
    res.status(201).json({
      message: 'Quotation created successfully!',
      data: newQuotation,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

/**
 * Controller to handle updating an existing quotation.
 */
const update = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const updatedQuotation = await quotationService.updateQuotation(id, updateData);
    
    if (!updatedQuotation) {
      return res.status(404).json({ message: 'Quotation not found.' });
    }
    
    res.status(200).json({
      message: 'Quotation updated successfully!',
      data: updatedQuotation,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

/**
 * Controller to find a single quotation by its ID.
 */
const findOne = async (req, res) => {
  try {
    const { id } = req.params;
    const quotation = await quotationService.findQuotationById(id);
    
    if (!quotation) {
      return res.status(404).json({ message: 'Quotation not found.' });
    }
    
    res.status(200).json(quotation);
  } catch (error) {
    res.status(500).json({ message: 'Internal server error.', error: error.message });
  }
};

/**
 * Controller to find all quotations.
 */
const findAll = async (req, res) => {
  try {
    // You can extend this to take query parameters for filtering, e.g., req.query
    const quotations = await quotationService.findAllQuotations();
    res.status(200).json(quotations);
  } catch (error) {
    res.status(500).json({ message: 'Internal server error.', error: error.message });
  }
};

module.exports = {
  create,
  update,
  findOne,
  findAll,
};
