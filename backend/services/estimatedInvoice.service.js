// src/services/estimatedInvoice.service.js

const EstimatedInvoice = require('../models/estimatedInvoice.model');

/**
 * Creates a new estimated invoice.
 * A unique estimatedInvoiceNumber must be provided.
 * @param {object} invoiceData - The data for the new estimated invoice.
 * @returns {Promise<Document>} The saved document.
 */
const create = async (invoiceData) => {
  try {
    const estimatedInvoice = new EstimatedInvoice(invoiceData);
    return await estimatedInvoice.save();
  } catch (error) {
    // Handle potential duplicate key errors for estimatedInvoiceNumber
    if (error.code === 11000) {
      throw new Error('An estimated invoice with this number already exists.');
    }
    throw new Error(`Error creating estimated invoice: ${error.message}`);
  }
};

/**
 * Updates an existing estimated invoice by its MongoDB _id.
 * @param {string} id - The _id of the document to update.
 * @param {object} updateData - The fields to update.
 * @returns {Promise<Document|null>} The updated document, or null if not found.
 */
const update = async (id, updateData) => {
  try {
    const updatedInvoice = await EstimatedInvoice.findByIdAndUpdate(id, updateData, {
      new: true,          // Return the modified document
      runValidators: true // Ensure updates follow schema rules
    });
    return updatedInvoice;
  } catch (error) {
    throw new Error(`Error updating estimated invoice: ${error.message}`);
  }
};

/**
 * Finds a single estimated invoice by its MongoDB _id.
 * @param {string} id - The _id of the document.
 * @returns {Promise<Document|null>} The found document, or null.
 */
const findById = async (id) => {
  return EstimatedInvoice.findById(id).populate('customerId').populate('appliedTaxes.taxId');
};

/**
 * Retrieves all estimated invoices, with optional filtering and sorting.
 * @param {object} filter - A Mongoose query filter object.
 * @returns {Promise<Array<Document>>} An array of documents.
 */
const findAll = async (filter = {}) => {
  return EstimatedInvoice.find(filter).sort({ estimatedInvoiceDate: -1 });
};

/**
 * Deletes an estimated invoice by its ID.
 * @param {string} id - The _id of the document to delete.
 * @returns {Promise<object|null>} The result of the delete operation, or null if not found.
 */
const remove = async (id) => {
    const result = await EstimatedInvoice.findByIdAndDelete(id);
    return result;
};


module.exports = {
  create,
  update,
  findById,
  findAll,
  remove, // Export the delete function
};
