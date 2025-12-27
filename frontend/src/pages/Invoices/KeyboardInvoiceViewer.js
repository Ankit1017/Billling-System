import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, Result, Space, Spin, Typography } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

import { fetchInvoiceById } from '../../api';
import { useKeyboard } from '../../context/useKeyboard';
import styles from './InvoiceViewer.module.css';

const { Title, Text } = Typography;

// --- Helper: number → Indian-style words (unchanged) ---
const numberToWords = (num) => {
    const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    if ((num = num.toString()).length > 9) return 'overflow';
    const n = ('000000000' + num).slice(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
    if (!n) return '';
    let str = '';
    str += (+n[1] ? (a[+n[1]] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '');
    str += (+n[2] ? (a[+n[2]] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '');
    str += (+n[3] ? (a[+n[3]] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '');
    str += (+n[4] ? (a[+n[4]] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '');
    str += (+n[5] ? ((str !== '') ? 'and ' : '') + (a[+n[5]] || b[n[5][0]] + ' ' + a[n[5][1]]) : '');
    return str.trim() + ' Only';
};

const KeyboardInvoiceViewer = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [pdfUrl, setPdfUrl] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useKeyboard({
        onKey(e) {
            if (e.key === 'Escape') {
                navigate(-1);
                return true;
            }
            return false;
        },
    });

    const generatePdf = (invoice) => {
        const doc = new jsPDF();
        const pageW = doc.internal.pageSize.getWidth();
        const pageH = doc.internal.pageSize.getHeight();
        const company = invoice.companyProfileSnapshot || {};
        const customer = invoice.customerDetails || {};
        const shipTo = invoice.shipTo || customer;

        const drawHeader = (pageNum) => {
            doc.setFont('helvetica', 'bold').setFontSize(10);
            doc.text(`GSTIN: ${company.gstin || 'N/A'}`, 14, 15);
            doc.text('Tax Invoice', pageW / 2, 18, { align: 'center' });
            
            doc.setFontSize(18);
            doc.text(company.companyName || 'Your Company Name', pageW / 2, 24, { align: 'center' });
            
            doc.setFont('helvetica', 'normal').setFontSize(9);
            doc.text(company.address || 'Company Address', pageW / 2, 29, { align: 'center' });
            doc.text(company.phoneNo || 'Company Phone', pageW / 2, 33, { align: 'center' });
            
            doc.setLineWidth(0.5).line(14, 36, pageW - 14, 36);

            const headerY0 = 38;
            const gridH = 22;
            const midX = pageW / 2;

            doc.setLineWidth(0.2).rect(12, headerY0, pageW - 24, gridH * 2).line(12, headerY0 + gridH, pageW - 12, headerY0 + gridH).line(midX, headerY0, midX, headerY0 + gridH * 2);

            const d = new Date(invoice.invoiceDate);
            const ddmmy = `${d.getDate().toString().padStart(2, '0')}/${d.toLocaleString('en-GB', { month: 'short' })}/${d.getFullYear()}`;
            
            let y = headerY0 + 5;
            doc.setFont('helvetica', 'bold').text('Invoice No:', 14, y).text('Date:', 14, y + 5).text('Payment Mode:', 14, y + 10);
            doc.setFont('helvetica', 'normal').text(`${company.invoiceHeader || ''}${invoice.invoiceNumber}`, 55, y).text(ddmmy, 55, y + 5).text(invoice.paymentMode || 'N/A', 55, y + 10);
            
            y = headerY0 + 5;
            doc.setFont('helvetica', 'bold').text('E-Way Bill No:', midX + 2, y).text('Dispatch through:', midX + 2, y + 5).text('Order no:', midX + 2, y + 10).text('Terms of delivery:', midX + 2, y + 15);
            doc.setFont('helvetica', 'normal').text(invoice.ebayBillNo || '', midX + 36, y).text(invoice.through || '', midX + 36, y + 5).text(invoice.buyerOrderNo || '', midX + 36, y + 10).text(invoice.termsOfDelivery || '', midX + 36, y + 15);

            y = headerY0 + gridH + 5;
            doc.setFont('helvetica', 'bold').text('Details of Receiver (Billed to)', 14, y).text('Details of Consignee (Shipped to)', midX + 2, y);
            doc.setFont('helvetica', 'normal').text(customer.customerName || 'CASH', 14, y + 6).text(customer.address || '', 14, y + 11).text(customer.gstNo || '', 14, y + 16);
            doc.text(shipTo.customerName || 'N/A', midX + 2, y + 6).text(shipTo.address || '', midX + 2, y + 11).text(shipTo.gstNo || '', midX + 2, y + 16);

            doc.setFont('helvetica', 'bold').setFontSize(10).text(`Page ${pageNum}`, pageW - 20, 15);
        };

        const cols = ['Sr', 'Description of Goods', 'HSN', 'Qty.', 'Unit', 'Rate', 'Amount'];
        const rows = (invoice.items || []).map((it, i) => [i + 1, it.productName || 'N/A', it.hsnCode || 'N/A', +it.quantity || 0, it.productType || 'pc', (+it.pricePerUnit || 0).toFixed(2), (it.itemTotal || 0).toFixed(2)]);
        const subtotal = +invoice.subTotal || 0;
        const beforeRound = +invoice.totalAmount || 0;
        const grandTotal = Math.round(beforeRound);
        const roundOff = grandTotal - beforeRound;

        const CHUNK_SIZE = 12;
        const chunks = [];
        for (let i = 0; i < rows.length; i += CHUNK_SIZE) chunks.push(rows.slice(i, i + CHUNK_SIZE));
        
        let pageNum = 1;
        let lastTableY = 0;
        chunks.forEach((chunk, idx) => {
            if (idx > 0) doc.addPage();
            drawHeader(pageNum);
            autoTable(doc, {
                head: [cols],
                body: chunk,
                startY: 82,
                theme: 'grid',
                headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', fontSize: 9 },
                styles: { fontSize: 9, cellPadding: 2, lineWidth: 0.2 },
                columnStyles: { 0: { cellWidth: 10 }, 5: { halign: 'right' }, 6: { halign: 'right' } }
            });
            lastTableY = doc.lastAutoTable.finalY;
            if (idx < chunks.length - 1) {
                doc.setFont('helvetica', 'italic').setFontSize(9).text('Continued…', pageW / 2, pageH - 12, { align: 'center' });
            }
            pageNum += 1;
        });

        let y = lastTableY + 8;
        const lblX = pageW - 70;
        const valX = pageW - 25;
        doc.setFont('helvetica', 'normal').setFontSize(10);
        doc.text('Taxable Value:', lblX, y).text(` ${subtotal.toFixed(2)}`, valX + 10, y, { align: 'right' });
        (invoice.appliedTaxes || []).forEach(tax => {
            const amt = subtotal * ((+tax.taxRate || 0) / 100);
            y += 6;
            doc.text(`${tax.taxName} @ ${tax.taxRate}%:`, lblX, y).text(`${amt.toFixed(2)}`, valX + 10, y, { align: 'right' });
        });
        y += 6;
        doc.text('Round Off:', lblX, y).text(`${roundOff.toFixed(2)}`, valX + 10, y, { align: 'right' });
        doc.setLineWidth(0.5).line(lblX - 2, y + 3, pageW - 14, y + 3);
        y += 9;
        doc.setFont('helvetica', 'bold').text('Grand Total:', lblX, y).text(`Rs. ${grandTotal.toFixed(2)}`, valX + 10, y, { align: 'right' });
        doc.setLineWidth(0.5).line(14, y + 6, pageW - 14, y + 6);
        doc.setFont('helvetica', 'normal').setFontSize(9).text(`Amount in Words: ${numberToWords(grandTotal)}`, 14, y + 11);

        const footY = pageH - 45;
        doc.setLineWidth(0.5).line(14, footY, pageW - 14, footY);
        doc.setFont('helvetica', 'bold').setFontSize(9).text('Bank Details:', 14, footY + 8);
        doc.setFont('helvetica', 'normal').text(company.accountDetails || '', 14, footY + 13, { maxWidth: 110 });
        doc.setFont('helvetica', 'bold').text('Terms & Conditions:', 14, footY + 22);
        doc.setFont('helvetica', 'normal').text("1. Goods once sold can't be returned.", 14, footY + 27).text("2. All disputes are subject to JIND Jurisdiction only. E.&O.E.", 14, footY + 32);
        doc.setFont('helvetica', 'bold').text(`For ${company.companyName || 'Your Company'}`, pageW - 15, footY + 15, { align: 'right' }).text('Authorised Signatory', pageW - 15, footY + 32, { align: 'right' });

        return doc.output('datauristring');
    };

    useEffect(() => {
        (async () => {
            try {
                const { data } = await fetchInvoiceById(id);
                if (!data) throw new Error('Invoice not found.');
                setPdfUrl(generatePdf(data));
            } catch (e) {
                setError(e);
            } finally {
                setLoading(false);
            }
        })();
    }, [id]);

    if (loading) {
        return (
            <div className={styles.centerContainer}>
                <Spin size="large" tip="Generating Invoice PDF…" />
            </div>
        );
    }

    if (error) {
        return (
            <Result
                status="error"
                title="Failed to Generate Invoice"
                subTitle={error.message}
                extra={<Button type="primary" onClick={() => navigate('/invoices')}>Back to List</Button>}
            />
        );
    }

    return (
        <div className={styles.viewerContainer}>
            <div className={styles.pageHeader}>
                <Space>
                    <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} />
                    <Title level={4} style={{ margin: 0 }}>Invoice Viewer</Title>
                </Space>
                <Text type="secondary">(Press Esc to go back)</Text>
            </div>
            <div className={styles.pdfContainer}>
                {pdfUrl && (
                    <iframe
                        title="Invoice PDF"
                        src={pdfUrl}
                        className={styles.iframe}
                    />
                )}
            </div>
        </div>
    );
};

export default KeyboardInvoiceViewer;
