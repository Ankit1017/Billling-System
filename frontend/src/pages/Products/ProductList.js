import React, { useState, useEffect } from 'react';
import {
  Table, Button, Typography, Modal, Form, Input, message,
  Tag, Space, Skeleton, theme, InputNumber, Select
} from 'antd';
import { PlusOutlined, EditOutlined } from '@ant-design/icons';
import { useAppContext } from '../../context/AppContext';
import { createProduct, updateProduct } from '../../api';   // ← NEW IMPORT
import styles from '../SharedListStyles.module.css';

const { Title } = Typography;
const { Search } = Input;
const { Option } = Select;

const allowedProductTypes = [
  { label: 'Piece',  value: 'pc'    },
  { label: 'Liter',  value: 'liter' },
  { label: 'Meter',  value: 'meter' },
  { label: 'Kilogram', value: 'kg' },
  { label: 'Box',    value: 'box' },
  { label: 'Pack',   value: 'pack' },
  { label: 'Bunddle', value: 'bundle' },
];

const ProductList = () => {
  const { products, loading, refreshData } = useAppContext();
  const { token } = theme.useToken();

  const [filteredProducts, setFilteredProducts] = useState(products);
  const [isModalVisible, setIsModalVisible]   = useState(false);
  const [editingProduct, setEditingProduct]   = useState(null); // ← NEW
  const [form] = Form.useForm();

  /* ---------------------------------------------------------------- */
  /* Sync filtered list with context                                  */
  useEffect(() => setFilteredProducts(products), [products]);

  /* ---------------------------------------------------------------- */
  /* Search handler                                                   */
  const handleSearch = (value) => {
    const v = value.toLowerCase();
    setFilteredProducts(products.filter(p => p.productName.toLowerCase().includes(v)));
  };

  /* ---------------------------------------------------------------- */
  /* Add OR Update                                                    */
  const handleSubmit = async (values) => {
    try {
      if (editingProduct) {
        await updateProduct(editingProduct._id, values);
        message.success('Product updated successfully!');
      } else {
        await createProduct(values);
        message.success('Product added successfully!');
      }

      form.resetFields();
      setIsModalVisible(false);
      setEditingProduct(null);
      refreshData();
    } catch (err) {
      message.error('Operation failed, try again.');
    }
  };

  /* ---------------------------------------------------------------- */
  /* Edit-button click                                                */
  const openEditModal = (product) => {
    setEditingProduct(product);
    setIsModalVisible(true);
    // pre-fill form
    form.setFieldsValue({
      productName: product.productName,
      hsnCode:     product.hsnCode,
      productType: product.productType,
      quantity:    product.quantity,
      price:       product.price,
    });
  };

  /* ---------------------------------------------------------------- */
  /* Table columns                                                    */
  const columns = [
    { title: 'Product Name', dataIndex: 'productName', key: 'productName', onCell: () => ({ 'data-label': 'Product Name' }) },
    { title: 'HSN Code',     dataIndex: 'hsnCode',     key: 'hsnCode',     onCell: () => ({ 'data-label': 'HSN Code' }) },
    {
      title: 'Product Type', dataIndex: 'productType', key: 'productType', onCell: () => ({ 'data-label': 'Product Type' }),
      render: (t) => (allowedProductTypes.find(p => p.value === t)?.label || t || '-')
    },
    {
      title: 'Stock', dataIndex: 'quantity', key: 'quantity',
      sorter: (a, b) => a.quantity - b.quantity,
      onCell: () => ({ 'data-label': 'Stock' }),
      render: (q) => (
        <Space>
          <span>{q}</span>
          {q <= 10 && <Tag color={token.colorWarning}>Low Stock</Tag>}
        </Space>
      )
    },
    { title: 'Price', dataIndex: 'price', key: 'price', render: (p) => `₹${p.toFixed(2)}`, onCell: () => ({ 'data-label': 'Price' }) },

    /* ---------- NEW ACTIONS COLUMN ---------- */
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Button type="link" icon={<EditOutlined />} onClick={() => openEditModal(record)}>
          Edit
        </Button>
      ),
    },
  ];

  /* ---------------------------------------------------------------- */
  if (loading) return <Skeleton active round paragraph={{ rows: 8 }} />;

  return (
    <>
      {/* Header */}
      <div className={styles.pageHeader}>
        <Title level={2} style={{ margin: 0 }}>Products</Title>
        <Space className={styles.headerActions}>
          <Search placeholder="Search Products" onChange={(e) => handleSearch(e.target.value)} allowClear />
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => { setEditingProduct(null); setIsModalVisible(true); form.resetFields(); }}>
            Add Product
          </Button>
        </Space>
      </div>

      {/* Table */}
      <div className={styles.listTable}>
        <Table columns={columns} dataSource={filteredProducts} rowKey="_id" />
      </div>

      {/* Modal (Add & Edit share the same component) */}
      <Modal
        title={editingProduct ? 'Edit Product' : 'Add New Product'}
        open={isModalVisible}
        onCancel={() => { setIsModalVisible(false); setEditingProduct(null); }}
        onOk={() => form.submit()}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          name="product_form"
        >
          <Form.Item
            name="productName"
            label="Product Name"
            rules={[{ required: true, message: 'Please enter product name' }]}
          >
            <Input />
          </Form.Item>

          <Form.Item name="hsnCode" label="HSN Code">
            <Input />
          </Form.Item>

          <Form.Item
            name="productType"
            label="Product Type"
            rules={[{ required: true, message: 'Please select product type' }]}
            initialValue="pc"
          >
            <Select placeholder="Select product type">
              {allowedProductTypes.map(pt => (
                <Option key={pt.value} value={pt.value}>{pt.label}</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="quantity"
            label="Stock Quantity"
            rules={[{ required: true, message: 'Please enter stock quantity' }]}
          >
            <InputNumber style={{ width: '100%' }} min={0} />
          </Form.Item>

          <Form.Item
            name="price"
            label="Price"
            rules={[{ required: true, message: 'Please enter price' }]}
          >
            <InputNumber style={{ width: '100%' }} prefix="₹" min={0} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default ProductList;
