// models/invoice.model.js
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const allowedProductTypes = ['pc', 'liter', 'meter', 'kg', 'box', 'pack','bundle']; // add more as needed

const invoiceItemSchema = new Schema({
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    hsnCode: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    pricePerUnit: { type: Number, required: true },
    productType: {
        type: String,
        enum: allowedProductTypes, // optional validation; remove enum if you want free form
        default: 'pc',
    },
    itemTotal: { type: Number, required: true }
}, { _id: false });

const invoiceSchema = new Schema({
    // Core Details
    invoiceNumber: { type: Number, required: true, unique: true },
    invoiceDate: { type: Date, default: Date.now },
    invoiceType: { type: String, enum: ['Cash Invoice', 'Customer Invoice'], required: true },
    
    // Customer Details
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', default: null },
    customerDetails: { name: String, gstNo: String, address: String, phoneNo: String },
    
    // Items
    items: [invoiceItemSchema],
    
    // Financials
    appliedTaxes: [{ taxId: { type: Schema.Types.ObjectId, ref: 'Tax' }, taxName: String, taxRate: Number }],
    subTotal: { type: Number, required: true },
    totalTaxAmount: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    paymentMode: { type: String, enum: ['Cash', 'Credit', null] },
    
    // --- NEW OPTIONAL FIELDS ---
    shipTo: { type: String },
    vehicleNo: { type: String },
    through: { type: String },
    termsOfDelivery: { type: String },
    supplierRef: { type: String },
    otherReference: { type: String },
    deliveryNote: { type: String },
    buyerOrderNo: { type: String },
    dispatchDocNo: { type: String },
    ebayBillNo: {type: String},
    // --- END NEW FIELDS ---

    // Snapshot
    companyProfileSnapshot: { companyName: String, gstin: String, address: String, phoneNo: String, accountDetails: String, invoiceHeader: String }
}, { timestamps: true });

module.exports = mongoose.model('Invoice', invoiceSchema);
