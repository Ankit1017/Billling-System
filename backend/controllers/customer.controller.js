const Customer = require('../models/customer.model');
// Create and Save a new Customer
exports.create = async (req, res) => {
    try {
        const customer = new Customer(req.body);
        const savedCustomer = await customer.save();
        res.status(201).json(savedCustomer);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
// Retrieve all Customers from the database.
exports.findAll = async (req, res) => {
    try {
        const customers = await Customer.find();
        res.status(200).json(customers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.search = async (req, res) => {
    try {
        const query = req.query.q || '';
        if (!query) {
            return res.status(200).json([]);
        }
        
        // Find customers where the name matches the query (case-insensitive)
        const customers = await Customer.find({ 
            customerName: { $regex: query, $options: 'i' } 
        }).limit(50); // Limit results to prevent overload

        res.status(200).json(customers);
    } catch (error) {
        res.status(500).json({ message: 'Failed to search for customers.' });
    }
};

// Update an existing Customer
exports.update = async (req, res) => {
  try {
    const { id } = req.params;          // Customer ID comes from the URL

    // Apply the changes contained in req.body
    const updatedCustomer = await Customer.findByIdAndUpdate(
      id,
      req.body,
      { new: true, runValidators: true } // return the updated doc & keep schema validation
    );

    // If the customer is not found, respond with 404
    if (!updatedCustomer) {
      return res.status(404).json({ message: 'Customer not found.' });
    }

    // Success
    res.status(200).json(updatedCustomer);
  } catch (error) {
    // Covers malformed IDs, validation errors, etc.
    res.status(400).json({ message: error.message });
  }
};

