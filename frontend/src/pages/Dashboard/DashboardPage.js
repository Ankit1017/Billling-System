import React, { useState, useEffect, useMemo } from 'react';
import { Typography, Row, Col, Card, Statistic, Table, message, theme, Skeleton } from 'antd';
import { ShoppingCartOutlined, FileTextOutlined } from '@ant-design/icons';
import { Line, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title as ChartTitle, Tooltip, Legend, ArcElement } from 'chart.js';
import { fetchDashboardStats } from '../../api';
import dayjs from 'dayjs';
import styles from './DashboardPage.module.css';

const { Title } = Typography;

// Register Chart.js components. This only needs to be done once.
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ChartTitle, Tooltip, Legend, ArcElement);

// --- Custom Hooks for Logic Encapsulation ---

/**
 * Custom hook to fetch and manage dashboard statistics.
 * @returns {{stats: object|null, loading: boolean}} - The fetched data and loading state.
 */
const useDashboardStats = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats()
      .then(res => setStats(res.data))
      .catch(() => message.error("Failed to load dashboard data."))
      .finally(() => setLoading(false));
  }, []);

  return { stats, loading };
};

/**
 * Custom hook to prepare configurations for charts based on stats and theme.
 * @param {object|null} stats - The dashboard statistics data.
 * @returns {object} - Prepared data and options for all charts.
 */
const useChartConfigs = (stats) => {
  const { token } = theme.useToken(); // Hook to get Ant Design theme colors and styles

  return useMemo(() => {
    if (!stats) return {}; // Return empty if stats are not loaded

    // Configuration for the main sales trend line chart
    const lineChartData = {
      labels: stats.monthlySales.map(d => dayjs(`${d._id.year}-${d._id.month}-01`).format('MMM YYYY')),
      datasets: [{
        label: 'Sales',
        data: stats.monthlySales.map(d => d.total),
        borderColor: token.colorPrimary,
        backgroundColor: token.colorPrimaryBg,
        fill: true,
        tension: 0.3,
      }],
    };

    const lineChartOptions = {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: token.colorTextSecondary }, grid: { color: token.colorSplit } },
        y: { ticks: { color: token.colorTextSecondary }, grid: { color: token.colorSplit } },
      },
    };
    
    // Configuration for the payment mode doughnut chart
    const doughnutChartData = {
      labels: ['Cash Sales', 'Credit Sales'],
      datasets: [{
        data: [
          (stats.stats.totalRevenue || 0) - (stats.stats.totalCreditSales || 0),
          stats.stats.totalCreditSales || 0
        ],
        backgroundColor: [token.colorSuccess, token.colorWarning],
        borderColor: token.colorBorderSecondary, // Use a subtle border color from theme
        borderWidth: 1,
      }],
    };
    
    const doughnutChartOptions = {
      responsive: true,
      cutout: '60%',
      plugins: {
        legend: { position: 'bottom', labels: { color: token.colorText } },
      },
    };

    return { lineChartData, lineChartOptions, doughnutChartData, doughnutChartOptions };
  }, [stats, token]);
};


// --- Child Components for Different Dashboard Sections ---

/**
 * A reusable card for displaying a single statistic.
 * Handles its own loading skeleton state.
 */
const StatCard = ({ loading, title, value, prefix, precision, valueStyle }) => (
  <Card className={styles.dashboardCard}>
    {loading ? (
      <Skeleton active title={false} paragraph={{ rows: 2 }} />
    ) : (
      <Statistic title={title} value={value} prefix={prefix} precision={precision} valueStyle={valueStyle} />
    )}
  </Card>
);

/**
 * Renders the Sales Trend line chart.
 */
const SalesTrendChart = ({ loading, data, options }) => (
  <Card title="Sales Trend (Last 12 Months)" className={styles.dashboardCard}>
    <div className={styles.chartContainer}>
      {loading ? <Skeleton active paragraph={{ rows: 4 }} /> : <Line data={data} options={options} />}
    </div>
  </Card>
);

/**
 * Renders the Payment Mode doughnut chart.
 */
const PaymentModeChart = ({ loading, data, options }) => (
  <Card title="Sales by Payment Mode" className={styles.dashboardCard}>
    <div className={styles.chartContainer}>
      {loading ? <Skeleton.Node active fullSize><div/></Skeleton.Node> : <Doughnut data={data} options={options} />}
    </div>
  </Card>
);

/**
 * Renders the table for top selling products.
 */
const TopProductsTable = ({ loading, data }) => {
  const columns = [
    { title: 'Product Name', dataIndex: '_id', key: 'name' },
    { title: 'Total Quantity Sold', dataIndex: 'totalQuantity', key: 'qty', align: 'right' },
  ];
  return (
    <Card title="Top 5 Selling Products" className={styles.dashboardCard}>
      <Table dataSource={data} columns={columns} pagination={false} rowKey="_id" loading={loading} />
    </Card>
  );
};

/**
 * Renders the table for recent invoices.
 */
const RecentInvoicesTable = ({ loading, data }) => {
  const columns = [
    { title: 'Invoice #', dataIndex: 'invoiceNumber', key: 'invoiceNumber' },
    { title: 'Customer', dataIndex: ['customerDetails', 'name'], key: 'customerName', render: name => name || 'Cash Sale' },
    { title: 'Amount', dataIndex: 'totalAmount', key: 'totalAmount', render: amount => `₹${amount.toFixed(2)}`, align: 'right' },
  ];
  return (
    <Card title="Recent Invoices" className={styles.dashboardCard}>
      <Table dataSource={data} columns={columns} pagination={false} rowKey="_id" loading={loading} />
    </Card>
  );
};


// --- Main Dashboard Page Component ---

const DashboardPage = () => {
  const { stats, loading } = useDashboardStats();
  const { token } = theme.useToken();
  const { 
    lineChartData, lineChartOptions, 
    doughnutChartData, doughnutChartOptions 
  } = useChartConfigs(stats);

  return (
    <>
      <Title level={2} style={{ marginBottom: 24 }}>Bansal Electric Store Dashboard</Title>
      <Row gutter={[24, 24]}>
        {/* Key Stat Cards */}
        <Col xs={24} sm={12} md={6}>
          <StatCard loading={loading} title="Total Revenue" value={stats?.stats.totalRevenue} precision={2} prefix="₹" valueStyle={{ color: token.colorSuccess }} />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <StatCard loading={loading} title="Total Invoices" value={stats?.stats.totalInvoices} prefix={<FileTextOutlined />} />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <StatCard loading={loading} title="Credit Sales" value={stats?.stats.totalCreditSales} precision={2} prefix="₹" valueStyle={{ color: token.colorError }} />
        </Col>
        <Col xs={24} sm={12} md={6}>
          <StatCard loading={loading} title="Top Product" value={stats?.topProducts[0]?._id || 'N/A'} prefix={<ShoppingCartOutlined />} />
        </Col>

        {/* Sales Charts */}
        <Col xs={24} lg={16}>
          <SalesTrendChart loading={loading} data={lineChartData} options={lineChartOptions} />
        </Col>
        <Col xs={24} lg={8}>
          <PaymentModeChart loading={loading} data={doughnutChartData} options={doughnutChartOptions} />
        </Col>
        
        {/* Data Tables */}
        <Col xs={24} lg={12}>
          <TopProductsTable loading={loading} data={stats?.topProducts} />
        </Col>
        <Col xs={24} lg={12}>
          <RecentInvoicesTable loading={loading} data={stats?.recentInvoices} />
        </Col>
      </Row>
    </>
  );
};

export default DashboardPage;
