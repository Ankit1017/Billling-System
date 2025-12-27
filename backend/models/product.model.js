const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const allowedProductTypes = ['pc', 'liter', 'meter', 'kg', 'box', 'pack','bundle']; // add more as needed

const productSchema = new Schema({
    productName: { type: String, required: true, unique: true },
    hsnCode: { type: String },
    quantity: { type: Number, min: 0, default: 1},
    price: { type: Number, default: 0 },
    productType: {
        type: String,
        enum: allowedProductTypes, // optional validation; remove enum if you want free form
        default: 'pc',
    }
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);
