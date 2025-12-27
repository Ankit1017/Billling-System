import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, List, Typography, Spin, message, Space } from 'antd';
import { FileDoneOutlined, PlusCircleOutlined, EditOutlined, EyeOutlined } from '@ant-design/icons';
import { useKeyboard } from '../../context/useKeyboard';
import { fetchEstimatedInvoices } from '../../api';
import styles from './Keyboard.module.css';

const { Title, Text, Paragraph } = Typography;

const KeyboardEstimatedInvoicePage = () => {
  const [pageState, setPageState] = useState('MAIN_MENU');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const navigate = useNavigate();

  // --- Data Fetching ---
  useEffect(() => {
    if (pageState === 'INVOICE_LIST') {
        setLoading(true);
        fetchEstimatedInvoices()
          .then(res => setInvoices(res.data))
          .catch(() => message.error('Failed to load estimated invoices.'))
          .finally(() => setLoading(false));
    }
  }, [pageState]);

  // --- Keyboard Handler Logic ---
  const onKey = useCallback((e) => {
    let handled = true;
    switch (e.key) {
      case 'ArrowUp':
        if (pageState === 'MAIN_MENU' || pageState === 'INVOICE_ACTIONS') {
          setSelectedIndex(prev => (prev === 0 ? 1 : 0));
        } else if (pageState === 'INVOICE_LIST' && invoices.length > 0) {
          setSelectedIndex(prev => (prev - 1 + invoices.length) % invoices.length);
        }
        break;

      case 'ArrowDown':
        if (pageState === 'MAIN_MENU' || pageState === 'INVOICE_ACTIONS') {
          setSelectedIndex(prev => (prev === 0 ? 1 : 0));
        } else if (pageState === 'INVOICE_LIST' && invoices.length > 0) {
          setSelectedIndex(prev => (prev + 1) % invoices.length);
        }
        break;

      case 'Enter':
        if (pageState === 'MAIN_MENU') {
          if (selectedIndex === 0) {
            setPageState('INVOICE_LIST');
            setSelectedIndex(0);
          } else {
            navigate('new');
          }
        } else if (pageState === 'INVOICE_LIST' && invoices[selectedIndex]) {
          setSelectedInvoice(invoices[selectedIndex]);
          setPageState('INVOICE_ACTIONS');
          setSelectedIndex(0);
        } else if (pageState === 'INVOICE_ACTIONS' && selectedInvoice) {
          if (selectedIndex === 0) {
            navigate(`edit/${selectedInvoice._id}`);
          } else {
            navigate(`view/${selectedInvoice._id}`);
          }
        }
        break;

      case 'Escape':
        if (pageState === 'INVOICE_LIST') {
          setPageState('MAIN_MENU');
          setSelectedIndex(0);
        } else if (pageState === 'INVOICE_ACTIONS') {
          setPageState('INVOICE_LIST');
          setSelectedIndex(invoices.findIndex(inv => inv._id === selectedInvoice._id) || 0);
          setSelectedInvoice(null);
        } else {
          navigate(-1);
        }
        break;
      
      default:
        handled = false;
    }
    if (handled) e.preventDefault();
  }, [pageState, selectedIndex, invoices, navigate, selectedInvoice]);

  useKeyboard({ onKey });

  // --- Render Logic ---
  const renderMainMenu = () => (
    <Card>
      <Title level={3} style={{ textAlign: 'center', marginBottom: '24px' }}>Estimated Invoices Menu</Title>
      <List>
        <List.Item className={selectedIndex === 0 ? styles.activeListItem : styles.listItem}>
          <List.Item.Meta
            avatar={<FileDoneOutlined style={{ fontSize: '24px' }} />}
            title={<Title level={5}>View All Estimated Invoices</Title>}
            description="Browse, view, or edit existing estimates."
          />
        </List.Item>
        <List.Item className={selectedIndex === 1 ? styles.activeListItem : styles.listItem}>
          <List.Item.Meta
            avatar={<PlusCircleOutlined style={{ fontSize: '24px' }} />}
            title={<Title level={5}>Create a New Estimated Invoice</Title>}
            description="Start a new estimate from scratch."
          />
        </List.Item>
      </List>
    </Card>
  );

  const renderInvoiceList = () => (
    <Card>
        <div className={styles.listHeader}>
            <Title level={4}>All Estimated Invoices</Title>
            <Text type="secondary">Press Esc to go back</Text>
        </div>
        {loading ? <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" /></div> :
        <List
            itemLayout="horizontal"
            dataSource={invoices}
            renderItem={(item, index) => (
            <List.Item className={index === selectedIndex ? styles.activeListItem : styles.listItem}>
                <List.Item.Meta
                title={<Text strong>{`#${item.estimatedInvoiceNumber} - ${item.customerDetails?.name || 'N/A'}`}</Text>}
                description={`Date: ${new Date(item.estimatedInvoiceDate).toLocaleDateString('en-IN')} - Total: ₹${Number(item.totalAmount).toFixed(2)}`}
                />
            </List.Item>
            )}
        />
        }
    </Card>
  );

  const renderInvoiceActions = () => (
    <Card>
      <Title level={4} style={{ marginBottom: '4px' }}>Invoice: #{selectedInvoice?.estimatedInvoiceNumber}</Title>
      <Paragraph type="secondary">Customer: {selectedInvoice?.customerDetails?.name}</Paragraph>
      <List>
        <List.Item className={selectedIndex === 0 ? styles.activeListItem : styles.listItem}>
          <List.Item.Meta avatar={<EditOutlined />} title="Edit Invoice" />
        </List.Item>
        <List.Item className={selectedIndex === 1 ? styles.activeListItem : styles.listItem}>
          <List.Item.Meta avatar={<EyeOutlined />} title="View PDF" />
        </List.Item>
      </List>
    </Card>
  );

  const renderContent = () => {
    switch (pageState) {
      case 'INVOICE_LIST': return renderInvoiceList();
      case 'INVOICE_ACTIONS': return renderInvoiceActions();
      default: return renderMainMenu();
    }
  };

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.mainContainer}>
        {renderContent()}
        <div className={styles.footer}>
          Use <Text code>↑</Text> / <Text code>↓</Text> to navigate, <Text code>Enter</Text> to select, <Text code>Esc</Text> to go back.
        </div>
      </div>
    </div>
  );
};

export default KeyboardEstimatedInvoicePage;
