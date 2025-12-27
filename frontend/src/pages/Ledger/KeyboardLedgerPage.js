import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Typography,
  Card,
  Statistic,
  Input,
  Skeleton,
  message,
  Row,
  Col,
  Space,
  Table,
  Tabs,
} from 'antd';
import { DollarCircleOutlined, CreditCardOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useKeyboard } from '../../context/useKeyboard'; // your global hook
import { fetchSalesBook } from '../../api'; // your backend API

const { Title } = Typography;
const { TabPane } = Tabs;

// Helper to format currency
const formatCurrency = (amount) => `₹${Math.round(amount || 0).toLocaleString('en-IN')}`;

// Helper to format dates
const formatDate = (iso) => {
  if (!iso) return '–';
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

// Define table columns outside the component for performance
const salesTableColumns = [
  {
    title: 'Invoice #',
    dataIndex: 'invoiceNumber',
    key: 'invoiceNumber',
  },
  {
    title: 'Customer',
    dataIndex: ['customerDetails', 'name'],
    key: 'customer',
    render: (name) => name || 'Cash Sale',
  },
  {
    title: 'Date',
    dataIndex: 'invoiceDate',
    key: 'invoiceDate',
    render: formatDate,
  },
  {
    title: 'Amount',
    dataIndex: 'totalAmount',
    key: 'totalAmount',
    align: 'right',
    render: formatCurrency,
  },
];

/*
 * Main Component
 */
export default function KeyboardLedgerPage() {
  const [data, setData] = useState({ cashSales: {}, creditSales: {} });
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('credit');
  const [cursor, setCursor] = useState(-1); // -1 = search box, 0+ = table row
  const searchInputRef = useRef(null);
  const navigate = useNavigate();

  // Fetch data on mount
  useEffect(() => {
    fetchSalesBook()
      .then((r) => setData(r.data))
      .catch(() => message.error('Failed to load sales data.'))
      .finally(() => setLoading(false));
  }, []);

  // Filter credit sales based on search query
  const creditFiltered = useMemo(
    () =>
      data.creditSales.invoices?.filter((inv) =>
        inv.customerDetails?.name?.toLowerCase().includes(query.toLowerCase())
      ) || [],
    [query, data.creditSales.invoices]
  );
  
  // Reset cursor when query or tab changes
  useEffect(() => {
    setCursor(-1); // Reset to search box or default
    if (activeTab === 'credit') {
        searchInputRef.current?.focus();
    }
  }, [query, activeTab]);

  /*
   * Keyboard Navigation Logic
   */
  useKeyboard({
    onKey(e) {
      const isCreditTab = activeTab === 'credit';
      const activeList = isCreditTab ? creditFiltered : data.cashSales?.invoices || [];
      const maxIndex = activeList.length - 1;

      const move = (direction) => {
        let nextCursor = cursor + direction;
        // Clamp cursor within bounds [-1, maxIndex]
        if (nextCursor < -1) nextCursor = -1;
        if (nextCursor > maxIndex) nextCursor = maxIndex;

        setCursor(nextCursor);

        if (nextCursor === -1 && isCreditTab) {
          searchInputRef.current?.focus();
        }
      };

      switch (e.key) {
        case 'ArrowDown':
          move(1);
          return true;
        case 'ArrowUp':
          // Allow default behavior if in search input and not at the start
          if (document.activeElement === searchInputRef.current?.input && cursor === -1) {
              return false;
          }
          move(-1);
          return true;
        case 'Enter':
          if (cursor >= 0 && cursor <= maxIndex) {
            const selectedInvoice = activeList[cursor];
            if (selectedInvoice?._id) {
              navigate(`/invoices/edit/${selectedInvoice._id}`);
            }
          }
          return true;
        case 'Escape':
          navigate(-1);
          return true;
        default:
          return false;
      }
    },
  });
  
  // Main render
  if (loading) {
    return (
      <div style={{ padding: 24 }}>
        <Skeleton active round paragraph={{ rows: 10 }} />
      </div>
    );
  }

  return (
    <>
      {/* Add a style tag for the active row highlight */}
      <style>{`
        .ant-table-row.active-row > td {
          background-color: #e8f0fe !important;
        }
      `}</style>

      <div style={{ padding: 24 }}>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Title level={3}>Sales Book</Title>

          {/* Totals Section */}
          <Row gutter={[24, 24]}>
            <Col xs={24} sm={12}>
              <Card>
                <Statistic
                  title="Total Credit Sales (Receivables)"
                  value={data.creditSales.total}
                  precision={2}
                  prefix={<CreditCardOutlined />}
                  valueStyle={{ color: '#cf1322' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12}>
              <Card>
                <Statistic
                  title="Total Cash Sales"
                  value={data.cashSales.total}
                  precision={2}
                  prefix={<DollarCircleOutlined />}
                  valueStyle={{ color: '#3f8600' }}
                />
              </Card>
            </Col>
          </Row>

          {/* Tabs for Credit and Cash Sales */}
          <Tabs activeKey={activeTab} onChange={setActiveTab}>
            <TabPane tab="Credit Sales" key="credit">
              <Space direction="vertical" style={{ width: '100%' }}>
                <Input.Search
                  ref={searchInputRef}
                  id="ledgerSearch"
                  placeholder="Search by customer name..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => setCursor(-1)}
                  style={{ maxWidth: 400 }}
                  allowClear
                />
                <Table
                  columns={salesTableColumns}
                  dataSource={creditFiltered}
                  rowKey="_id"
                  loading={loading}
                  pagination={false}
                  onRow={(_, index) => ({
                      onClick: () => setCursor(index), // For mouse navigation
                  })}
                  rowClassName={(_, index) => (index === cursor ? 'active-row' : '')}
                />
              </Space>
            </TabPane>
            <TabPane tab="Cash Sales" key="cash">
                <Table
                  columns={salesTableColumns}
                  dataSource={data.cashSales.invoices}
                  rowKey="_id"
                  loading={loading}
                  pagination={false}
                  onRow={(_, index) => ({
                      onClick: () => setCursor(index), // For mouse navigation
                  })}
                  rowClassName={(_, index) => (index === cursor ? 'active-row' : '')}
                />
            </TabPane>
          </Tabs>
        </Space>
      </div>
    </>
  );
}
