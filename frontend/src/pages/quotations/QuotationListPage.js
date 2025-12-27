// src/pages/quotations/QuotationListPage.jsx
import React, { useState, useEffect } from 'react';
import { Table, Button, message, Spin, Card, Typography,Tooltip } from 'antd';
import { PlusOutlined, EditOutlined,EyeOutlined } from '@ant-design/icons';
import { useNavigate,Link } from 'react-router-dom';
import { fetchQuotations } from '../../api';

const { Title } = Typography;

const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN');

const QuotationListPage = () => {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    fetchQuotations()
      .then(res => setQuotations(res.data))
      .catch(() => message.error('Failed to load quotations.'))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    { title: 'Quotation ID', dataIndex: '_id', key: '_id' },
    { title: 'Customer', dataIndex: ['customerDetails', 'name'], key: 'customer', render: name => name || 'N/A' },
    { title: 'Date', dataIndex: 'quotationDate', key: 'date', render: formatDate },
    { title: 'Items', dataIndex: 'items', key: 'items', render: items => items.length },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <>
            <Tooltip title="View Invoice">
                <Link to={`/quotations/view/${record._id}`}>
                    <Button shape="circle" icon={<EyeOutlined />} />
                </Link>
          </Tooltip>
            <Button 
            icon={<EditOutlined />} 
            onClick={() => navigate(`/quotations/edit/${record._id}`)}
            >
            Edit
            </Button>
        </>
        
      ),
    },
  ];

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><Spin size="large" /></div>;
  }

  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>All Quotations</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/quotations/new')}>
          Create Quotation
        </Button>
      </div>
      <Table
        dataSource={quotations}
        columns={columns}
        rowKey="_id"
        pagination={{ pageSize: 10 }}
      />
    </Card>
  );
};

export default QuotationListPage;
