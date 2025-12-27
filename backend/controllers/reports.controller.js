// controllers/reports.controller.js
const Invoice = require('../models/invoice.model');

const round = n => Math.round(Number(n) || 0);   // helper ─ nearest-rupee

// GET  /api/reports/sales-book
exports.getSalesBook = async (req, res) => {
  try {
    /* 1. Fetch invoices (lean => plain JS objects we can mutate) */
    const [cashSales, creditSales] = await Promise.all([
      Invoice.find({ paymentMode: 'Cash'   }).sort({ invoiceDate: -1 }).lean(),
      Invoice.find({ paymentMode: 'Credit' }).sort({ invoiceDate: -1 }).lean(),
    ]);

    /* 2. Round every invoice’s totalAmount */
    cashSales.forEach(inv   => { inv.totalAmount = round(inv.totalAmount); });
    creditSales.forEach(inv => { inv.totalAmount = round(inv.totalAmount); });

    /* 3. Compute section totals with the same rounded numbers */
    const totalCashSales   = cashSales  .reduce((sum, inv) => sum + inv.totalAmount, 0);
    const totalCreditSales = creditSales.reduce((sum, inv) => sum + inv.totalAmount, 0);

    /* 4. Respond */
    res.status(200).json({
      cashSales:   { invoices: cashSales,   total: totalCashSales   },
      creditSales: { invoices: creditSales, total: totalCreditSales },
    });

  } catch (error) {
    res.status(500).json({
      message: 'Failed to fetch sales book data.',
      error:   error.message,
    });
  }
};
