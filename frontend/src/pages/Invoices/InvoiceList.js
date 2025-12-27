import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Typography, Tag, message, Input, Tooltip, Skeleton, theme } from 'antd';
import { PlusOutlined, EditOutlined, EyeOutlined  } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { fetchInvoices} from '../../api'; // Assuming you have this api call
// import fileSaver from 'file-saver';
import styles from './Invoice.module.css'; // Import the new CSS module

const { Title } = Typography;
const { Search } = Input;

const InvoiceList = () => {
    const [allInvoices, setAllInvoices] = useState([]);
    const [filteredInvoices, setFilteredInvoices] = useState([]);
    const [loading, setLoading] = useState(true); // Set initial loading to true
    const { token } = theme.useToken(); // Hook to get theme tokens

    useEffect(() => {
        fetchInvoices()
            .then(res => {
                const sortedData = res.data.sort((a, b) => new Date(b.invoiceDate) - new Date(a.invoiceDate));
                setAllInvoices(sortedData);
                setFilteredInvoices(sortedData);
            })
            .catch(() => message.error("Failed to fetch invoices."))
            .finally(() => setLoading(false));
    }, []);

    const handleSearch = (value) => {
        const lowercasedValue = value.toLowerCase();
        const filtered = allInvoices.filter(invoice => 
            (invoice.customerDetails?.name?.toLowerCase().includes(lowercasedValue)) ||
            (invoice.invoiceNumber.toString().includes(lowercasedValue))
        );
        setFilteredInvoices(filtered);
    };
    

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
        { title: 'Invoice #', dataIndex: 'invoiceNumber', key: 'invoiceNumber', sorter: (a, b) => a.invoiceNumber - b.invoiceNumber },
        { title: 'Customer Name', dataIndex: ['customerDetails', 'name'], key: 'customerName', render: (name) => name || <Tag>Cash Sale</Tag> },
        {
            title: 'Date',
            dataIndex: 'invoiceDate',
            key: 'invoiceDate',
            render: (date) => {
                const d = new Date(date);
                const day = String(d.getDate()).padStart(2, '0');
                const month = String(d.getMonth() + 1).padStart(2, '0'); // Months are zero-based
                const year = d.getFullYear();
                return `${day}/${month}/${year}`;
            },
            sorter: (a, b) => new Date(a.invoiceDate) - new Date(b.invoiceDate),
            defaultSortOrder: 'descend'
        },
        {
            title: 'Total Amount',
            dataIndex: 'totalAmount',
            key: 'totalAmount',

            // 1️⃣ – display: nearest-rupee, no decimals
            render: amount => `₹${Math.round(amount).toLocaleString('en-IN')}`,

            // make the sorter use the same rounded value
            sorter: (a, b) => Math.round(a.totalAmount) - Math.round(b.totalAmount),
        },

        { title: 'Payment Mode', dataIndex: 'paymentMode', key: 'paymentMode', render: (mode) => <Tag color={mode === 'Credit' ? token.colorError : token.colorSuccess}>{mode?.toUpperCase()}</Tag> },
        {
            title: 'Actions',
            key: 'action',
            align: 'center',
            render: (_, record) => (
                <Space size="middle">
                    <Tooltip title="View Invoice">
                        <Link to={`/invoices/view/${record._id}`}>
                            <Button shape="circle" icon={<EyeOutlined />} />
                        </Link>
                    </Tooltip>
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

    if (loading) {
        return <Skeleton active round paragraph={{ rows: 6 }} />;
    }

    return (
        <>
            <div className={styles.pageHeader}>
                <Title level={2} style={{ margin: 0 }}>Invoices</Title>
                <Space className={styles.headerActions}>
                    <Search 
                      placeholder="Search by Customer or Invoice #" 
                      onSearch={handleSearch} 
                      onChange={(e) => handleSearch(e.target.value)} // Live search
                      allowClear 
                      style={{ width: 300 }} 
                    />
                    <Link to="/invoices/new">
                        <Button type="primary" icon={<PlusOutlined />}>Create Invoice</Button>
                    </Link>
                </Space>
            </div>
            <div className={styles.invoiceTable}>
                <Table 
                    columns={columns} 
                    dataSource={filteredInvoices} 
                    rowKey="_id" 
                    loading={loading}
                />
            </div>
        </>
    );
};

export default InvoiceList;
