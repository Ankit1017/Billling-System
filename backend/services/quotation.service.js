// src/services/quotation.service.js

const Quotation = require('../models/quotation.model');

/**
 * Creates a new quotation in the database.
 * @param {object} quotationData - The data for the new quotation.
 * @returns {Promise<Document>} The saved quotation document.
 */
const createQuotation = async (quotationData) => {
  try {
    // Note: The model uses a custom string _id, which must be provided in quotationData.
    const quotation = new Quotation(quotationData);
    return await quotation.save();
  } catch (error) {
    // It's good practice to handle potential validation or database errors.
    throw new Error(`Error creating quotation: ${error.message}`);
  }
};

/**
 * Updates an existing quotation by its ID.
 * @param {string} id - The _id of the quotation to update.
 * @param {object} updateData - The fields to update.
 * @returns {Promise<Document|null>} The updated quotation document, or null if not found.
 */
const updateQuotation = async (id, updateData) => {
  try {
    // The { new: true } option returns the document after the update is applied.
    const updatedQuotation = await Quotation.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true, // Ensures that updates also adhere to schema validations.
    });
    return updatedQuotation;
  } catch (error) {
    throw new Error(`Error updating quotation: ${error.message}`);
  }
};

/**
 * Finds a single quotation by its ID.
 * @param {string} id - The _id of the quotation.
 * @returns {Promise<Document|null>} The found quotation document, or null if not found.
 */
const findQuotationById = async (id) => {
  return Quotation.findById(id);
};

/**
 * Retrieves all quotations, with optional filtering.
 * @param {object} filter - Mongoose query filter object.
 * @returns {Promise<Array<Document>>} An array of quotation documents.
 */
const findAllQuotations = async (filter = {}) => {
  // Example filter: { 'customerDetails.name': 'John Doe' }
  return Quotation.find(filter).sort({ quotationDate: -1 }); // Sort by most recent
};


module.exports = {
  createQuotation,
  updateQuotation,
  findQuotationById,
  findAllQuotations,
};
