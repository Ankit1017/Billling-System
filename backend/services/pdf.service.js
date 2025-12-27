// Step 1: Import the new packages
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');

exports.generateInvoicePDF = async (invoice) => {
    // --- Helper function for date formatting (unchanged) ---
    const formatDate = (date) => new Date(date).toLocaleDateString('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric'
    });

    // --- HTML Content (remains the same) ---
    const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8" />
            <title>Invoice #${invoice.invoiceNumber}</title>
            <style>
                body {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif;
                    font-size: 13px;
                    line-height: 1.5;
                    color: #333;
                    background-color: #f9f9f9;
                }
                .invoice-container { max-width: 800px; margin: auto; padding: 0; background: #fff; box-shadow: 0 0 10px rgba(0, 0, 0, 0.15); }
                .invoice-header { background: #003366; color: #fff; padding: 30px; display: flex; justify-content: space-between; align-items: center; }
                .header-left h1 { font-size: 2.2em; margin: 0; letter-spacing: 1px; }
                .header-right { text-align: right; }
                .header-right h2 { margin: 0 0 5px 0; font-size: 1.1em; }
                .header-right p { margin: 0; font-size: 0.9em; }
                .main-content { padding: 30px; }
                .details-section { display: flex; justify-content: space-between; margin-bottom: 25px; page-break-inside: avoid; align-items: flex-start; }
                .details-section .column { width: 24%; }
                .details-section h3 { margin-top: 0; margin-bottom: 10px; font-size: 0.8em; color: #555; text-transform: uppercase; letter-spacing: 1px; }
                .details-section p, .details-section td { font-size: 0.9em; }
                .details-table { width: 100%; }
                .details-table td { padding: 2px 0; vertical-align: top; }
                .details-table td:first-child { font-weight: bold; color: #555; padding-right: 8px; width: auto; }
                .items-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                .items-table thead th { background-color: #003366; color: #fff; text-align: left; padding: 12px; font-size: 0.85em; text-transform: uppercase; }
                .items-table tbody td { padding: 12px; border-bottom: 1px solid #eee; }
                .items-table th.right, .items-table td.right { text-align: right; }
                .invoice-summary { display: flex; justify-content: flex-end; page-break-inside: avoid; }
                .totals-table { width: 45%; }
                .totals-table td { padding: 8px; }
                .totals-table .label { text-align: right; color: #555; }
                .totals-table .value { text-align: right; font-weight: bold; }
                .totals-table .grand-total { background-color: #f2f2f2; }
                .totals-table .grand-total .value { font-size: 1.2em; color: #003366; }
                .footer-section { margin-top: 30px; padding: 30px; border-top: 2px solid #003366; font-size: 0.9em; display: flex; justify-content: space-between; }
                .footer-section .payment-info { width: 60%; }
                .footer-section .signature { width: 35%; text-align: right; }
                .signature-line { border-bottom: 1px solid #333; height: 40px; margin-bottom: 5px; }
            </style>
        </head>
        <body>
            <div class="invoice-container">
                <div class="invoice-header">
                    <div class="header-left"><h1>TAX INVOICE</h1></div>
                    <div class="header-right">
                        <h2>${invoice.companyProfileSnapshot.companyName}</h2>
                        <p>${invoice.companyProfileSnapshot.address.replace(/\n/g, '<br/>')}</p>
                        <p>GSTIN: ${invoice.companyProfileSnapshot.gstin}</p>
                    </div>
                </div>
                <div class="main-content">
                    <div class="details-section">
                        <div class="column">
                            <h3>Bill To</h3>
                            <p>
                                <strong>${invoice.customerDetails?.name || 'Cash Sale'}</strong><br>
                                ${(invoice.customerDetails?.address || '').replace(/\n/g, '<br/>')}<br>
                                ${invoice.customerDetails?.gstNo ? `GSTIN: ${invoice.customerDetails.gstNo}<br>` : ''}
                                ${invoice.customerDetails?.phoneNo ? `Phone: ${invoice.customerDetails.phoneNo}` : ''}
                            </p>
                        </div>
                        <div class="column">
                            <h3>Ship To</h3>
                            <p>${(invoice.shipTo || 'Same as Bill To').replace(/\n/g, '<br/>')}</p>
                        </div>
                        <div class="column">
                            <h3>Invoice Details</h3>
                            <table class="details-table">
                                <tr><td>Invoice No:</td><td>#${invoice.invoiceNumber}</td></tr>
                                <tr><td>Date:</td><td>${formatDate(invoice.invoiceDate)}</td></tr>
                                <tr><td>Payment Mode:</td><td>${invoice.paymentMode || ''}</td></tr>
                                <tr><td>E-Way Bill No:</td><td>${invoice.ebayBillNo || ''}</td></tr>
                            </table>
                        </div>
                        <div class="column">
                           <h3>Delivery Note</h3>
                        </div>
                    </div>
                    <table class="items-table">
                        <thead>
                            <tr>
                                <th>Product / Service</th>
                                <th>HSN</th>
                                <th class="right">Qty</th>
                                <th class="right">Rate</th>
                                <th class="right">per</th>
                                <th class="right">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${(invoice.items || []).map(item => `
                                <tr>
                                    <td>${item.productName || ''}</td>
                                    <td>${item.hsnCode || ''}</td>
                                    <td class="right">${item.quantity || ''}</td>
                                    <td class="right">₹${(item.pricePerUnit || 0).toFixed(2)}</td>
                                    <td class="right">${item.productType || ''}</td>
                                    <td class="right">₹${(item.itemTotal || 0).toFixed(2)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                    <div class="invoice-summary">
                        <table class="totals-table">
                            <tbody>
                                <tr><td class="label">Subtotal:</td><td class="value">₹${(invoice.subTotal || 0).toFixed(2)}</td></tr>
                                ${(invoice.appliedTaxes || []).map(tax => `
                                    <tr><td class="label">${tax.taxName} @ ${tax.taxRate}%:</td><td class="value">₹${((invoice.subTotal || 0) * (tax.taxRate || 0) / 100).toFixed(2)}</td></tr>
                                `).join('')}
                                <tr class="grand-total"><td class="label">Grand Total:</td><td class="value">₹${(invoice.totalAmount || 0).toFixed(2)}</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
                <div class="footer-section">
                    <div class="payment-info">
                        <strong>Bank Details:</strong><br>
                        ${(invoice.companyProfileSnapshot.accountDetails || '').replace(/\n/g, '<br/>')}<br><br>
                        <strong>Terms & Declaration:</strong><br>
                        Goods once sold can't be returned. All Subject to JIND Jurisdiction E.&O.E.
                    </div>
                    <div class="signature">
                        <div class="signature-line"></div>
                        For ${invoice.companyProfileSnapshot.companyName}<br>
                        (Authorised Signatory)
                    </div>
                </div>
            </div>
        </body>
        </html>
    `;

    let browser = null;
    try {
        // Step 2: Launch Puppeteer with the correct settings for serverless
        browser = await puppeteer.launch({
            args: chromium.args,
            defaultViewport: chromium.defaultViewport,
            executablePath: await chromium.executablePath(),
            headless: chromium.headless,
        });

        const page = await browser.newPage();
        await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

        const pdfData = await page.pdf({
            format: 'A4',
            printBackground: true,
            margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' }
        });
        
        return Buffer.from(pdfData);

    } catch (error) {
        console.error("Error generating PDF:", error);
        throw new Error("Failed to generate PDF. Please check server logs for details.");
    } finally {
        if (browser !== null) {
            await browser.close();
        }
    }
};
