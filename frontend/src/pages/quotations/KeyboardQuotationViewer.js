import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, Result, Space, Spin, Typography } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import dayjs from 'dayjs';

import { fetchQuotationById } from '../../api';
import { useKeyboard } from '../../context/useKeyboard'; // Import the hook
import styles from './QuotationViewer.module.css';

const { Title } = Typography;

const KeyboardQuotationViewer = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [pdfUrl, setPdfUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /* --------------------------- Keyboard Handler -------------------------- */
  const onKey = useCallback((e) => {
    if (e.key === 'Escape') {
      navigate(-1); // Go back to the previous page
      return true; // Consume the event
    }
    return false;
  }, [navigate]);

  useKeyboard({ onKey });

  /* --------------------------- PDF maker ----------------------------- */
  const generatePdf = (quotationData) => {
    const doc = new jsPDF();
    const {
      quotationDate,
      customerDetails,
      items,
      companyProfileSnapshot,
    } = quotationData;

    // --- Header Section ---
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Subject to Jind Jurisdiction only', 105, 15, { align: 'center' });

    const gstin = companyProfileSnapshot?.gstin || '06AREPB8882G1ZP';
    const mobile = companyProfileSnapshot?.phoneNo || '94163-58870';
    doc.text(`GSTIN : ${gstin}`, 20, 22);
    doc.text(`Mob. : ${mobile}`, 190, 22, { align: 'right' });

    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text(companyProfileSnapshot?.companyName || 'M/s. BANSAL ELECTRIC STORE', 105, 32, { align: 'center' });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('DEALS IN : ALL KINDS OF ELECTRICALS GOODS', 105, 38, { align: 'center' });
    
    const address = companyProfileSnapshot?.address || 'BANK ROAD, JIND-126102 (HARYANA)';
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(address, 105, 44, { align: 'center' });
    
    doc.setLineWidth(0.5);
    doc.line(20, 48, 190, 48);

    // --- Bill Details (Ref No. and Date) ---
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`Ref. No...........:`, 20, 55);
    doc.text(`Date: ${dayjs(quotationDate).format('DD-MM-YYYY')}`, 190, 55, { align: 'right' });
    
    // --- **NEW: Party Details Section** ---
    doc.setLineWidth(1);
    doc.line(10, 58, 200, 58); // Line after Ref/Date
    
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text("QUOTATION", 87, 64);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    
    doc.text(customerDetails?.name || '', 93, 70);
    doc.setLineWidth(0.2);
    doc.line(90, 71, 110, 71); // Line after Party Details

    // --- Table ---
    const tableColumn = ["S.No.", "Particulars", "Unit", "Rate"];
    const tableRows = items.map((item, index) => [
      index + 1,
      item.productName,
      item.productType,
      item.pricePerUnit.toFixed(2),
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 80, // Adjusted startY to make space for the party details
      theme: 'grid',
      styles: { fontSize: 11, cellPadding: 2.5 },
      headStyles: { fontStyle: 'bold', fillColor: [240, 240, 240], textColor: [0,0,0] },
      columnStyles: {
        0: { halign: 'center', cellWidth: 15 },
        1: { cellWidth: 'auto' },
        2: { halign: 'center' },
        3: { halign: 'right' },
      }
    });

    // --- Footer ---
    const pageHeight = doc.internal.pageSize.height;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.text('Terms & Conditions Apply.', 20, pageHeight - 15);
    // --- **CORRECTED FOOTER SECTION** ---
    const footerStartY = pageHeight - 10; // Start position for the footer block

    // Line 1: GST Notice
    doc.setFont('helvetica', 'bold');
    doc.text('GST 18% will be extra on all items.', 20, footerStartY);
    
    return doc.output('datauristring');
  };

  /* --------------------------- lifecycle ----------------------------- */
  useEffect(() => {
    setLoading(true);
    fetchQuotationById(id)
      .then(response => {
        if (!response.data) {
          throw new Error('Quotation not found.');
        }
        setPdfUrl(generatePdf(response.data));
      })
      .catch(e => {
        setError(e);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  /* ------------------------------ UI -------------------------------- */
  if (loading)
    return <div className={styles.centerContainer}><Spin size="large" tip="Generating Quotation…" /></div>;

  if (error)
    return <Result status="error" title="Failed to Generate PDF" subTitle={error.message}
            extra={<Button type="primary" onClick={()=>navigate('/quotations')}>Back to List</Button>} />;

  return (
    <div className={styles.viewerContainer}>
      <div className={styles.pageHeader}>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={()=>navigate(-1)} />
          <Title level={4} style={{margin:0}}>Quotation Viewer</Title>
        </Space>
      </div>
      <div className={styles.pdfContainer}>
        {pdfUrl && (
          <iframe
            title="Quotation PDF"
            src={pdfUrl}
            style={{ width:'100%', height:'100%', border:'none' }}
          />
        )}
      </div>
    </div>
  );
};

export default KeyboardQuotationViewer;
