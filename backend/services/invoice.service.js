const mongoose = require('mongoose');
const Invoice = require('../models/invoice.model');
const Product = require('../models/product.model');
const Counter = require('../models/counter.model');
const CompanyProfile = require('../models/companyProfile.model');
const Customer = require('../models/customer.model');

const getNextInvoiceNumber = async () => {
    const counter = await Counter.findByIdAndUpdate({ _id: 'invoiceNumber' }, { $inc: { sequence_value: 1 } }, { new: true, upsert: true });
    return counter.sequence_value;
};

exports.createInvoice = async (invoiceData) => {
    const companyProfile = await CompanyProfile.findOne();
    if (!companyProfile) throw new Error("Company profile not set up.");
    let customerDetails = null;
    if (invoiceData.customerId) {
        const customer = await Customer.findById(invoiceData.customerId);
        if (customer) {
            customerDetails = { name: customer.customerName, gstNo: customer.gstNo, address: customer.address, phoneNo: customer.phoneNo };
        }
    }

    let subTotal = 0;
    invoiceData.items.forEach(item => {
        item.itemTotal = item.quantity * item.pricePerUnit;
        subTotal += item.itemTotal;
    });

    let totalTaxAmount = 0;
    if (invoiceData.appliedTaxes && invoiceData.appliedTaxes.length > 0) {
        invoiceData.appliedTaxes.forEach(tax => {
            totalTaxAmount += subTotal * (tax.taxRate / 100);
        });
    }
    const totalAmount = subTotal + totalTaxAmount;

    const finalInvoiceData = {
        ...invoiceData,
        invoiceNumber: await getNextInvoiceNumber(),
        companyProfileSnapshot: companyProfile.toObject(),
        customerDetails,
        subTotal,
        totalTaxAmount,
        totalAmount
    };

    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        for (const item of invoiceData.items) {
            await Product.findByIdAndUpdate(item.productId, { $inc: { quantity: -item.quantity } }, { session });
        }
        const newInvoice = new Invoice(finalInvoiceData);
        await newInvoice.save({ session });
        await session.commitTransaction();
        return newInvoice;
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};

exports.updateInvoice = async (invoiceId, updatedData) => {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        // Step 1: Fetch the original invoice to get old item quantities
        const originalInvoice = await Invoice.findById(invoiceId).session(session);
        if (!originalInvoice) {
            throw new Error("Invoice not found.");
        }

        // --- FIX: ADD CUSTOMER SNAPSHOT LOGIC ---
        // This block was missing. It fetches customer details based on the new customerId.
        let customerDetails = null;
        if (updatedData.customerId) {
            const customer = await Customer.findById(updatedData.customerId).session(session);
            if (customer) {
                customerDetails = { 
                    name: customer.customerName, 
                    gstNo: customer.gstNo, 
                    address: customer.address, 
                    phoneNo: customer.phoneNo 
                };
            }
        }
        // --- END FIX ---

        // Step 2: Calculate inventory adjustments
        const inventoryAdjustments = {};
        originalInvoice.items.forEach(item => {
            const productId = item.productId.toString();
            inventoryAdjustments[productId] = (inventoryAdjustments[productId] || 0) + item.quantity;
        });
        updatedData.items.forEach(item => {
            const productId = item.productId.toString();
            inventoryAdjustments[productId] = (inventoryAdjustments[productId] || 0) - item.quantity;
        });

        // Step 3: Apply the net changes to product inventory
        for (const productId in inventoryAdjustments) {
            if (inventoryAdjustments[productId] !== 0) { // Only update if there's a change
                await Product.findByIdAndUpdate(productId, 
                    { $inc: { quantity: inventoryAdjustments[productId] } },
                    { session }
                );
            }
        }

        // Step 4: Server-side recalculation of totals
        let subTotal = 0;
        updatedData.items.forEach(item => {
            item.itemTotal = item.quantity * item.pricePerUnit;
            subTotal += item.itemTotal;
        });
        
        let totalTaxAmount = 0;
        if (updatedData.appliedTaxes && updatedData.appliedTaxes.length > 0) {
            updatedData.appliedTaxes.forEach(tax => {
                totalTaxAmount += subTotal * (tax.taxRate / 100);
            });
        }
        const totalAmount = subTotal + totalTaxAmount;
        
        // Step 5: Assemble the final update object, now including the correct customerDetails
        const finalUpdatedData = {
            ...updatedData,
            customerDetails, // <-- Add the snapshot here
            subTotal,
            totalTaxAmount,
            totalAmount,
        };

        const updatedInvoice = await Invoice.findByIdAndUpdate(invoiceId, finalUpdatedData, { new: true, session });

        await session.commitTransaction();
        return updatedInvoice;

    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
};