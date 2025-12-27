const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const customerSchema = new Schema({
    customerName: { type: String, required: true },
    gstNo: { type: String },
    address: { type: String, default: "Jind, Haryana, India"},
    phoneNo: { type: String },
    pincode: { type: String, default: "126102" },
    state: { type: String, default: "Haryana" },
}, { timestamps: true });
module.exports = mongoose.model('Customer', customerSchema);
