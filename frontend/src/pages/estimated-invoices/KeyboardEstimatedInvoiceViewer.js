import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, Result, Space, Spin, Typography } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import dayjs from 'dayjs';

import { fetchEstimatedInvoiceById } from '../../api';
import { useKeyboard } from '../../context/useKeyboard'; // Import the hook
import styles from './EstimatedInvoiceViewer.module.css';

const { Title } = Typography;

// Helper function numberToWords (unchanged)
const numberToWords = (num) => {
  // ... original implementation
  if (num === null || num === undefined) return '';
  const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  
  const inWords = (n) => {
      let str = '';
      if (n > 19) str += b[Math.floor(n / 10)] + ' ' + a[n % 10];
      else str += a[n];
      if (n !== 0) return str;
      return '';
  };

  let output = '';
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num / 100000) % 100);
  const thousand = Math.floor((num / 1000) % 100);
  const hundred = Math.floor((num / 100) % 10);
  const remainder = num % 100;

  if (crore > 0) output += inWords(crore) + 'Crore ';
  if (lakh > 0) output += inWords(lakh) + 'Lakh ';
  if (thousand > 0) output += inWords(thousand) + 'Thousand ';
  if (hundred > 0) output += inWords(hundred) + 'Hundred ';
  if (output !== '' && remainder > 0) output += 'and ';
  if (remainder > 0) output += inWords(remainder);
  
  return output.replace(/\s+/g, ' ').trim() + ' Only';
};

const KeyboardEstimatedInvoiceViewer = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [pdfUrl, setPdfUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // --- Keyboard Handler ---
  const onKey = useCallback((e) => {
    if (e.key === 'Escape') {
      navigate(-1);
      return true;
    }
    return false;
  }, [navigate]);

  useKeyboard({ onKey });

  // --- PDF Generation (unchanged) ---
  const generatePdf = (invoiceData) => {
      const doc = new jsPDF();
      const {
          estimatedInvoiceNumber,
          estimatedInvoiceDate,
          customerDetails,
          items,
          subTotal,
          totalAmount,
      } = invoiceData;
  
      // --- Header ---
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.text('C A S H    M E M O  /  B I L L', 105, 20, { align: 'center' });
  
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('B . E . S', 105, 30, { align: 'center' });
      
      // --- Bill Details ---
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.text(`Estimate No: ${estimatedInvoiceNumber}`, 20, 45);
      doc.text(`Date : ${dayjs(estimatedInvoiceDate).format('DD-MM-YYYY')}`, 190, 45, { align: 'right' });
      doc.text(`Party : ${customerDetails?.name || 'N/A'} (${customerDetails?.address || 'JIND'})`, 20, 52);
  
      // --- Table ---
      const tableColumn = ["S.No.", "Particulars", "Qty", "Rate", "Amount"];
      const tableRows = items.map((item, index) => [
        index + 1,
        item.productName,
        `${item.quantity} ${item.productType}`,
        item.pricePerUnit.toFixed(2),
        item.itemTotal.toFixed(2),
      ]);
  
      autoTable(doc, {
          head: [tableColumn],
          body: tableRows,
          startY: 60,
          theme: 'plain',
          styles: { fontSize: 11, cellPadding: 2.5 },
          headStyles: { fontStyle: 'bold', textColor: [0,0,0], lineWidth: 0.1 },
          columnStyles: {
              0: { halign: 'center', cellWidth: 15 },
              1: { cellWidth: 'auto' },
              2: { halign: 'right' },
              3: { halign: 'right' },
              4: { halign: 'right' },
          }
      });
  
      // --- Totals Section ---
      let finalY = (doc).lastAutoTable.finalY + 10;
      doc.setFontSize(12);
      
      // Subtotal
      doc.setFont('helvetica', 'normal');
      doc.text('Subtotal:', 180, finalY, { align: 'right' });
      doc.text(subTotal.toFixed(2), 195, finalY, { align: 'right' });
      finalY += 7;
  
      // Line separator
      doc.setLineWidth(0.5);
      doc.line(140, finalY, 200, finalY);
      finalY += 7;
  
      // Grand Total
      doc.setFont('helvetica', 'bold');
      doc.text('GRAND TOTAL:', 180, finalY, { align: 'right' });
      doc.text(totalAmount.toFixed(2), 195, finalY, { align: 'right' });
      finalY += 10;
      doc.line(10, finalY, 200, finalY);
      finalY += 7;
      // Amount in words
      doc.setFont('helvetica', 'normal');
      doc.text(`Amount in Words: ${numberToWords(Math.round(totalAmount))}`, 20, finalY);
  
      // --- Footer ---
      const pageHeight = doc.internal.pageSize.height;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'italic');
      doc.text('E. & O.E. (Errors and Omissions Excepted)', 20, pageHeight - 15);
  
      return doc.output('datauristring');
    };

  // --- Data Fetching (unchanged) ---
  useEffect(() => {
    setLoading(true);
    fetchEstimatedInvoiceById(id)
      .then(response => {
        if (!response.data) {
          throw new Error('Invoice not found.');
        }
        setPdfUrl(generatePdf(response.data));
      })
      .catch(e => setError(e))
      .finally(() => setLoading(false));
  }, [id]);

  // --- UI Rendering (unchanged) ---
  if (loading)
    return <div className={styles.centerContainer}><Spin size="large" tip="Generating Estimate…" /></div>;

  if (error)
    return <Result status="error" title="Failed to Generate PDF" subTitle={error.message}
            extra={<Button type="primary" onClick={()=>navigate('/estimated-invoices')}>Back to List</Button>} />;

  return (
    <div className={styles.viewerContainer}>
      <div className={styles.pageHeader}>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={()=>navigate(-1)} />
          <Title level={4} style={{margin:0}}>Estimate Viewer</Title>
        </Space>
      </div>
      <div className={styles.pdfContainer}>
        {pdfUrl && (
          <iframe
            title="Estimate PDF"
            src={pdfUrl}
            style={{ width:'100%', height:'100%', border:'none' }}
          />
        )}
      </div>
    </div>
  );
};

export default KeyboardEstimatedInvoiceViewer;
