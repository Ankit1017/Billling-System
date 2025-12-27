import React, { useState, useEffect, useMemo } from 'react';
import { Table, Typography, Tabs, message, Row, Col, Card, Statistic, Input, Space, Tooltip, Button, theme, Skeleton } from 'antd';
import { fetchSalesBook } from '../../api'; // Assuming you have this api call
import { DollarCircleOutlined, CreditCardOutlined, EditOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
// import fileSaver from 'file-saver';
import styles from '../SharedListStyles.module.css'; // Import the shared styles

const { Title } = Typography;
const { Search } = Input;

// --- Reusable Component for the Sales Table ---
// This avoids repeating the table definition for each tab.
const SalesTable = ({ dataSource, loading }) => {
    // const handleDownload = async (invoiceId, invoiceNumber) => {
    //     message.loading({ content: 'Downloading...', key: 'download' });
    //     try {
    //         const response = await downloadInvoice(invoiceId);
    //         const blob = new Blob([response.data], { type: 'application/pdf' });
    //         fileSaver.saveAs(blob, `invoice-${invoiceNumber}.pdf`);
    //         message.success({ content: 'Downloaded!', key: 'download', duration: 2 });
    //     } catch (error) {
    //         message.error({ content: 'Download failed!', key: 'download', duration: 2 });
    //     }
    // };

    const columns = [
        { title: 'Invoice #', dataIndex: 'invoiceNumber', key: 'invoiceNumber', sorter: (a, b) => a.invoiceNumber - b.invoiceNumber, onCell: () => ({ 'data-label': 'Invoice #' }) },
        { title: 'Customer', dataIndex: ['customerDetails', 'name'], key: 'customerName', render: (name) => name || 'Cash Sale', onCell: () => ({ 'data-label': 'Customer' }) },
        {
            title: 'Date',
            dataIndex: 'invoiceDate',
            key: 'invoiceDate',
            render: (date) => {
                const d = new Date(date);
                const day = String(d.getDate()).padStart(2, '0');
                const month = String(d.getMonth() + 1).padStart(2, '0'); // Months are 0-based
                const year = d.getFullYear();
                return `${day}/${month}/${year}`;
            },
            sorter: (a, b) => new Date(a.invoiceDate) - new Date(b.invoiceDate),
            onCell: () => ({ 'data-label': 'Date' })
        },
        {
            title: 'Amount',
            dataIndex: 'totalAmount',
            key: 'totalAmount',

            // display – nearest-rupee, comma-separated, no decimals
            render: amount =>
                `₹${Math.round(amount).toLocaleString('en-IN')}`,

            // sorter – use the same rounded number
            sorter: (a, b) =>
                Math.round(a.totalAmount) - Math.round(b.totalAmount),

            // keeps your accessibility/data-label hook
            onCell: () => ({ 'data-label': 'Amount' }),
        },
        {
            title: 'Actions',
            key: 'action',
            align: 'right', // Align actions to the right
            fixed: 'right',  // Fix column to the right, helps with mobile styling
            render: (_, record) => (
                <Space size="middle">
                    <Tooltip title="Edit Invoice">
                        <Link to={`/invoices/edit/${record._id}`}>
                            <Button shape="circle" icon={<EditOutlined />} />
                        </Link>
                    </Tooltip>
                    {/* <Tooltip title="Download PDF">
                        <Button shape="circle" icon={<DownloadOutlined />} onClick={() => handleDownload(record._id, record.invoiceNumber)} />
                    </Tooltip> */}
                </Space>
            ),
        },
    ];

    return (
        <div className={styles.listTable}>
            <Table columns={columns} dataSource={dataSource} rowKey="_id" loading={loading} />
        </div>
    );
};

const LedgerPage = () => {
    const [salesData, setSalesData] = useState({ cashSales: { invoices: [], total: 0 }, creditSales: { invoices: [], total: 0 } });
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const { token } = theme.useToken(); // Hook to get theme colors

    useEffect(() => {
        setLoading(true);
        fetchSalesBook()
            .then(res => setSalesData(res.data))
            .catch(() => message.error("Failed to fetch sales book data."))
            .finally(() => setLoading(false));
    }, []);

    // useMemo is a performance optimization that only re-filters when the search term or data changes.
    const filteredCreditInvoices = useMemo(() => {
        if (!searchTerm) {
            return salesData.creditSales.invoices;
        }
        return salesData.creditSales.invoices.filter(invoice =>
            invoice.customerDetails?.name?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [searchTerm, salesData.creditSales.invoices]);

    const tabItems = [
        {
            key: '1',
            label: 'Credit Sales',
            children: (
                <>
                    <Search
                        placeholder="Search by customer name..."
                        onSearch={setSearchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={styles.headerActions}
                        style={{ maxWidth: 400, marginBottom: 16 }}
                        allowClear
                    />
                    <SalesTable dataSource={filteredCreditInvoices} loading={loading} />
                </>
            ),
        },
        {
            key: '2',
            label: 'Cash Sales',
            children: <SalesTable dataSource={salesData.cashSales.invoices} loading={loading} />,
        },
    ];

    if (loading) {
        return <Skeleton active round paragraph={{ rows: 10 }} />;
    }

    return (
        <>
            <Title level={2} style={{ marginBottom: '24px' }}>Sales Book / Ledger</Title>

            <Row gutter={[24, 24]} style={{ marginBottom: '24px' }}>
                <Col xs={24} md={12}>
                    <Card className={styles.transparentCard}>
                        <Statistic 
                            title="Total Cash Sales" 
                            value={salesData.cashSales.total} 
                            precision={2} 
                            prefix={<DollarCircleOutlined />}
                            valueStyle={{ color: token.colorSuccess }}
                        />
                    </Card>
                </Col>
                <Col xs={24} md={12}>
                    <Card className={styles.transparentCard}>
                        <Statistic 
                            title="Total Credit Sales (Receivables)" 
                            value={salesData.creditSales.total} 
                            precision={2} 
                            prefix={<CreditCardOutlined />}
                            valueStyle={{ color: token.colorError }}
                        />
                    </Card>
                </Col>
            </Row>

            <Card className={styles.transparentCard}>
                <Tabs defaultActiveKey="1" items={tabItems} />
            </Card>
        </>
    );
};

export default LedgerPage;
