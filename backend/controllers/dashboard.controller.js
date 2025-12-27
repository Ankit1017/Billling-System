// controllers/dashboard.controller.js
const Invoice = require('../models/invoice.model');
const Product = require('../models/product.model');
const dayjs = require('dayjs');

exports.getDashboardStats = async (req, res) => {
    try {
        const today = dayjs();
        const oneYearAgo = today.subtract(1, 'year').toDate();

        // 1. Key Statistics (Total Revenue, Invoices, Credit vs Cash)
        const stats = await Invoice.aggregate([
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: "$totalAmount" },
                    totalInvoices: { $sum: 1 },
                    totalCreditSales: { $sum: { $cond: [{ $eq: ["$paymentMode", "Credit"] }, "$totalAmount", 0] } },
                }
            }
        ]);

        // 2. Sales Over Time (Last 12 Months)
        const monthlySales = await Invoice.aggregate([
            { $match: { invoiceDate: { $gte: oneYearAgo } } },
            {
                $group: {
                    _id: { year: { $year: "$invoiceDate" }, month: { $month: "$invoiceDate" } },
                    total: { $sum: "$totalAmount" }
                }
            },
            { $sort: { "_id.year": 1, "_id.month": 1 } }
        ]);

        // 3. Top 5 Selling Products by Quantity
        const topProducts = await Invoice.aggregate([
            { $unwind: "$items" },
            {
                $group: {
                    _id: "$items.productName",
                    totalQuantity: { $sum: "$items.quantity" }
                }
            },
            { $sort: { totalQuantity: -1 } },
            { $limit: 5 }
        ]);

        // 4. Recent Invoices
        const recentInvoices = await Invoice.find().sort({ createdAt: -1 }).limit(5);

        res.status(200).json({
            stats: stats[0] || { totalRevenue: 0, totalInvoices: 0, totalCreditSales: 0 },
            monthlySales,
            topProducts,
            recentInvoices
        });

    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch dashboard stats.', error: error.message });
    }
};
