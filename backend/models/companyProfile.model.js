const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const companyProfileSchema = new Schema({
    _id: { type: String, default: 'main_profile' },
    companyName: { type: String, required: true },
    gstin: { type: String, required: true },
    address: { type: String, required: true },
    phoneNo: { type: String, required: true },
    accountDetails: { type: String, required: true },
    invoiceHeader: {type: String}
});
module.exports = mongoose.model('CompanyProfile', companyProfileSchema);
