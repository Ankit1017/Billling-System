const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const taxSchema = new Schema({
    taxName: { type: String, required: true, unique: true },
    taxRate: { type: Number, required: true }
});
module.exports = mongoose.model('Tax', taxSchema);
