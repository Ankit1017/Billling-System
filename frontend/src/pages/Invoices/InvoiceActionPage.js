// src/pages/InvoiceActionPage.jsx

import React, { useState, useEffect } from 'react';
import { Card, Button, Typography, Space, Spin, message } from 'antd';
import { EyeOutlined, EditOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { useKeyboard } from '../../context/useKeyboard';
import { fetchInvoiceById } from '../../api'; // Assume you have an API to get one invoice
import styles from './Invoices.module.css';

const { Text } = Typography;

export default function InvoiceActionPage() {
  const { invoiceId } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);

  const actionItems = [
    { label: 'View Invoice Details', icon: <EyeOutlined />, action: () => navigate(`/keyboard/invoices/view/${invoiceId}`) },
    { label: 'Edit this Invoice', icon: <EditOutlined />, action: () => navigate(`/keyboard/invoices/edit/${invoiceId}`) },
  ];

  // Fetch invoice data based on ID from URL
  useEffect(() => {
    if (!invoiceId) return;
    setLoading(true);
    // You should have an API to fetch a single invoice by its ID
    fetchInvoiceById(invoiceId)
        .then(res => setInvoice(res.data))
        .catch(() => message.error('Could not load invoice details.'))
        .finally(() => setLoading(false));
  }, [invoiceId]);

  // Keyboard navigation for the action menu
  useKeyboard({
    onKey(e) {
      switch (e.key) {
        case 'ArrowUp':
          setActiveIndex(i => (i - 1 + actionItems.length) % actionItems.length);
          return true;
        case 'ArrowDown':
          setActiveIndex(i => (i + 1) % actionItems.length);
          return true;
        case 'Enter':
          actionItems[activeIndex].action();
          return true;
        case 'Escape':
          navigate('/keyboard/invoices'); // Go back to the list
          return true;
        default:
          return false;
      }
    },
  });

  if (loading) {
    return <div className={styles.centered}><Spin size="large" /></div>;
  }

  if (!invoice) {
      return (
          <Card title="Error">
              <Text>Invoice not found. It may have been deleted.</Text>
              <Button onClick={() => navigate('keyboard/invoice')} style={{marginTop: 20}}>Back to List</Button>
          </Card>
      )
  }

  return (
    <Card
      title={`Actions for Invoice #${invoice.invoiceNumber}`}
      extra={<Button icon={<ArrowLeftOutlined />} onClick={() => navigate('keyboard/invoice')}>Back to List</Button>}
      className={styles.menuCard}
    >
      <p>Select an action for this invoice using your arrow keys and press Enter.</p>
      <div role="listbox">
        {actionItems.map((item, index) => (
          <div
            key={item.label}
            role="option"
            aria-selected={index === activeIndex}
            className={`${styles.menuItem} ${index === activeIndex ? styles.active : ''}`}
            onClick={item.action}
          >
            <Space>{item.icon}{item.label}</Space>
          </div>
        ))}
      </div>
    </Card>
  );
}
