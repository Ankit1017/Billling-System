// src/pages/estimated-invoices/EstimatedInvoiceListPage.jsx
import React, { useState, useEffect } from 'react';
import { Table, Button, message, Spin, Card, Typography, Space, Popconfirm,Tooltip } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined,EyeOutlined } from '@ant-design/icons';
import { useNavigate ,Link} from 'react-router-dom';
import { fetchEstimatedInvoices, deleteEstimatedInvoice } from '../../api';

const { Title } = Typography;

const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN');
const formatCurrency = (amount) => `₹${Number(amount).toFixed(2)}`;

const EstimatedInvoiceListPage = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadInvoices = () => {
    setLoading(true);
    fetchEstimatedInvoices()
      .then(res => setInvoices(res.data))
      .catch(() => message.error('Failed to load estimated invoices.'))
      .finally(() => setLoading(false));
  };
  
  useEffect(loadInvoices, []);

  const handleDelete = async (id) => {
    try {
      await deleteEstimatedInvoice(id);
      message.success('Invoice deleted successfully!');
      loadInvoices(); // Refresh the list
    } catch (error) {
      message.error('Failed to delete invoice.');
    }
  };

  const columns = [
    { title: 'Invoice #', dataIndex: 'estimatedInvoiceNumber', key: 'number', sorter: (a, b) => a.estimatedInvoiceNumber - b.estimatedInvoiceNumber },
    { title: 'Customer', dataIndex: ['customerDetails', 'name'], key: 'customer' },
    { title: 'Date', dataIndex: 'estimatedInvoiceDate', key: 'date', render: formatDate },
    { title: 'Total Amount', dataIndex: 'totalAmount', key: 'total', render: formatCurrency, align: 'right' },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Tooltip title="View Invoice">
                <Link to={`/estimated-invoices/view/${record._id}`}>
                    <Button shape="circle" icon={<EyeOutlined />} />
                </Link>
          </Tooltip>
          <Button icon={<EditOutlined />} onClick={() => navigate(`/estimated-invoices/edit/${record._id}`)} />
          <Popconfirm
            title="Are you sure you want to delete this invoice?"
            onConfirm={() => handleDelete(record._id)}
            okText="Yes"
            cancelText="No"
          >
            <Button icon={<DeleteOutlined />} danger />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><Spin size="large" /></div>;
  }

  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>All Estimated Invoices</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/estimated-invoices/new')}>
          Create Estimated Invoice
        </Button>
      </div>
      <Table
        dataSource={invoices}
        columns={columns}
        rowKey="_id"
        pagination={{ pageSize: 10 }}
      />
    </Card>
  );
};

export default EstimatedInvoiceListPage;
