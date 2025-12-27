const Product = require('../models/product.model');
// Create and Save a new Product
exports.create = async (req, res) => {
    console.log("hi");
    try {
        const product = new Product(req.body);
        const savedProduct = await product.save();
        res.status(201).json(savedProduct);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
// Retrieve all Products from the database.
exports.findAll = async (req, res) => {
    try {
        const products = await Product.find();
        res.status(200).json(products);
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

        // Find products where the name matches the query (case-insensitive)
        const products = await Product.find({ 
            productName: { $regex: query, $options: 'i' } 
        }).limit(50); // Limit results

        res.status(200).json(products);
    } catch (error) {
        res.status(500).json({ message: 'Failed to search for products.' });
    }
};


exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const updatedProduct = await Product.findByIdAndUpdate(
      id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updatedProduct) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    res.status(200).json(updatedProduct);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};