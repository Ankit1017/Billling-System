import React, { useEffect, useRef, useState, createRef } from 'react';
import { Card, Table, Input, Button, message, Spin, Typography, Space, Divider } from 'antd';
import { PlusOutlined, SearchOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { fetchInvoices } from '../../api';
import { useKeyboard } from '../../context/useKeyboard';
import styles from './Invoices.module.css';

const { Title } = Typography;

// --- Main Component (View Switcher) ---
export default function InvoicePage() {
  const [view, setView] = useState('menu');

  if (view === 'list') {
    return <InvList onBack={() => setView('menu')} />;
  }
  return <InvMenu onView={() => setView('list')} />;
}

// --- View 1: Main Menu ---
function InvMenu({ onView }) {
  const menuItems = ['View Invoices', 'Create New Invoice'];
  const [activeIndex, setActiveIndex] = useState(0);
  const navigate = useNavigate();

  useKeyboard({
    onKey(e) {
      switch (e.key) {
        case 'ArrowUp':
          setActiveIndex(i => (i - 1 + menuItems.length) % menuItems.length);
          return true;
        case 'ArrowDown':
          setActiveIndex(i => (i + 1) % menuItems.length);
          return true;
        case 'Enter':
          activeIndex === 0 ? onView() : navigate('new');
          return true;
        case 'Escape':
          navigate("/keyboard")
          return true;
        default:
          return false;
      }
    },
  });

  return (
    <Card title="Invoice Management" className={styles.menuCard}>
      <p>Select an action using your arrow keys and press Enter.</p>
      <div role="listbox">
        {menuItems.map((label, index) => (
          <div
            key={label}
            role="option"
            aria-selected={index === activeIndex}
            className={`${styles.menuItem} ${index === activeIndex ? styles.active : ''}`}
            onClick={() => (index === 0 ? onView() : navigate(''))}
          >
            {label}
          </div>
        ))}
      </div>
    </Card>
  );
}

// --- View 2: Invoice List ---
function InvList({ onBack }) {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selectedInvoice, setSelectedInvoice] = useState(null); // <-- New state for the action menu
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;

  const searchRef = useRef(null);
  const rowRefs = useRef([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchInvoices()
      .then(res => {
        const sorted = [...res.data].sort((a, b) => new Date(b.invoiceDate) - new Date(a.invoiceDate));
        setInvoices(sorted);
      })
      .catch(() => message.error('Failed to load invoices.'))
      .finally(() => setLoading(false));
  }, []);

  const filteredInvoices = invoices.filter(inv =>
    (inv.customerDetails?.customerName || 'Cash Sale').toLowerCase().includes(query.toLowerCase()) ||
    String(inv.invoiceNumber).includes(query)
  );

  rowRefs.current = filteredInvoices.map((_, i) => rowRefs.current[i] ?? createRef());

  useKeyboard({
    onKey(e) {
      if (selectedInvoice) return false; // Let the action menu handle keys

      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          setActiveIndex(i => Math.max(-1, i - 1));
          return true;
        case 'ArrowDown':
          e.preventDefault();
          setActiveIndex(i => Math.min(filteredInvoices.length - 1, i + 1));
          return true;
        case 'Enter':
          if (activeIndexRef.current > -1) {
            setSelectedInvoice(filteredInvoices[activeIndexRef.current]);
          }
          return true;
        case 'Escape':
          onBack();
          return true;
        default:
          return false;
      }
    },
  });

  useEffect(() => {
    if (loading || selectedInvoice) return;
    if (activeIndex === -1) {
      searchRef.current?.focus();
    } else if (rowRefs.current[activeIndex]) {
      rowRefs.current[activeIndex].current?.focus();
    }
  }, [activeIndex, loading, selectedInvoice]);

  const formatDate = (iso) => {
    if (!iso) return 'N/A';
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  };

  const columns = [
    { title: 'Invoice #', dataIndex: 'invoiceNumber', key: 'invoiceNumber' },
    { title: 'Customer', dataIndex: ['customerDetails', 'customerName'], key: 'customerName', render: name => name || 'Cash Sale' },
    { title: 'Date', dataIndex: 'invoiceDate', key: 'invoiceDate', render: formatDate },
    { title: 'Amount', dataIndex: 'totalAmount', key: 'totalAmount', align: 'right', render: amount => `₹${Math.round(amount || 0).toLocaleString('en-IN')}`},
    { title: 'Mode', dataIndex: 'paymentMode', key: 'paymentMode' },
  ];

  if (loading) {
      return <div className={styles.centered}><Spin size="large" /></div>;
  }
  
  // Conditionally render the Action Menu if an invoice is selected
  if (selectedInvoice) {
      navigate(`${selectedInvoice._id}/actions`)
  }

  return (
    <Card>
      <div className={styles.header}>
        <Title level={4} style={{ margin: 0 }}>All Invoices</Title>
        <Space>
          <Input
            ref={searchRef}
            placeholder="Search by customer or invoice #"
            prefix={<SearchOutlined />}
            value={query}
            onChange={e => { setQuery(e.target.value); setActiveIndex(-1); }}
            onFocus={() => setActiveIndex(-1)}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('new')}>
            Create Invoice
          </Button>
        </Space>
      </div>
      <Divider />
      <Table
        dataSource={filteredInvoices}
        columns={columns}
        rowKey="_id"
        pagination={{ pageSize: 10, position: ['bottomCenter'] }}
        onRow={(record, rowIndex) => ({
          ref: rowRefs.current[rowIndex],
          onFocus: () => setActiveIndex(rowIndex),
          className: styles.tableRow,
          tabIndex: -1,
        })}
      />
      <Button icon={<ArrowLeftOutlined />} onClick={onBack} style={{ marginTop: 16 }}>
        Back to Menu
      </Button>
    </Card>
  );
}
