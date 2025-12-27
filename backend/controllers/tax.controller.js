const Tax = require('../models/tax.model');
// Create and Save a new Tax
exports.create = async (req, res) => {
    try {
        const tax = new Tax(req.body);
        const savedTax = await tax.save();
        res.status(201).json(savedTax);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
// Retrieve all Taxes from the database.
exports.findAll = async (req, res) => {
    try {
        const taxes = await Tax.find();
        res.status(200).json(taxes);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
