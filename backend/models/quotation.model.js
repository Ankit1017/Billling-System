// models/invoice.model.js
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const allowedProductTypes = ['pc', 'liter', 'meter', 'kg', 'box', 'pack','bundle']; // add more as needed

const quotationItemSchema = new Schema({
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    pricePerUnit: { type: Number, required: true },
    productType: {
        type: String,
        enum: allowedProductTypes, // optional validation; remove enum if you want free form
        default: 'pc',
    },
}, { _id: false });

const quotationSchema = new Schema({
    // Core Details
    _id: { type: String, required: true },
    quotationDate: { type: Date, default: Date.now },
    // Customer Details
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', default: null },
    customerDetails: { name: String, gstNo: String, address: String, phoneNo: String },
    // Items
    items: [quotationItemSchema],
    // Snapshot
    companyProfileSnapshot: { companyName: String, gstin: String, address: String, phoneNo: String, accountDetails: String, invoiceHeader: String }
}, { timestamps: true });

module.exports = mongoose.model('Quotation', quotationSchema);
