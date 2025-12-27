import React, { useEffect, useRef, useState } from 'react';
import { Card, Table, Input, Button, Form, Select, message, Spin, Typography, Space, Divider } from 'antd';
import { PlusOutlined, SearchOutlined, ArrowLeftOutlined, EditOutlined } from '@ant-design/icons';
import { fetchProducts, createProduct, updateProduct } from '../../api';
import { useKeyboard } from '../../context/useKeyboard';
import styles from './Products.module.css'; // Import the new CSS module

const { Title } = Typography;
const { Option } = Select;

const UNITS = [
  { label: 'Piece', value: 'pc' },
  { label: 'Liter', value: 'liter' },
  { label: 'Meter', value: 'meter' },
  { label: 'Kilogram', value: 'kg' },
  { label: 'Box', value: 'box' },
  { label: 'Pack', value: 'pack' },
  { label: 'Bundle', value: 'bundle' },
];

export default function ProductPage() {
  const [view, setView] = useState('menu'); // 'menu' | 'list' | 'form'
  const [editingProduct, setEditingProduct] = useState(null); // null for 'add' mode

  // Main menu navigation
  const goToMenu = () => setView('menu');
  const goToList = () => setView('list');
  const goToAddForm = () => {
    setEditingProduct(null);
    setView('form');
  };
  const goToEditForm = (product) => {
    setEditingProduct(product);
    setView('form');
  };

  // Render the current view based on state
  switch (view) {
    case 'list':
      return <ProductList onAdd={goToAddForm} onEdit={goToEditForm} onBack={goToMenu} />;
    case 'form':
      return <ProductForm product={editingProduct} onDone={goToList} onCancel={goToList} />;
    default: // 'menu'
      return <ProductMenu onView={goToList} onAdd={goToAddForm} />;
  }
}

// --- View 1: Main Menu ---
function ProductMenu({ onView, onAdd }) {
  const menuItems = [
    { label: 'View All Products', action: onView },
    { label: 'Add New Product', action: onAdd },
  ];
  const [activeIndex, setActiveIndex] = useState(0);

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
          menuItems[activeIndex].action();
          return true;
        case 'Escape':
          window.history.back();
          return true;
        default:
          return false;
      }
    },
  });

  return (
    <Card title="Product Management" className={styles.menuCard}>
      <p>Select an action using your arrow keys and Press Enter.</p>
      <div role="listbox">
        {menuItems.map((item, index) => (
          <div
            key={item.label}
            role="option"
            aria-selected={index === activeIndex}
            className={`${styles.menuItem} ${index === activeIndex ? styles.active : ''}`}
            onClick={item.action}
          >
            {item.label}
          </div>
        ))}
      </div>
    </Card>
  );
}

// --- View 2: Product List ---
function ProductList({ onAdd, onEdit, onBack }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1); // -1 means search input is active

  const searchRef = useRef(null);

  useEffect(() => {
    fetchProducts()
      .then(res => setProducts(res.data))
      .catch(() => message.error('Failed to load products.'))
      .finally(() => setLoading(false));
  }, []);
  
  const filteredProducts = products.filter(p =>
    (p.productName + (p.hsnCode || '')).toLowerCase().includes(search.toLowerCase())
  );

  useKeyboard({
    onKey(e) {
      switch (e.key) {
        case 'ArrowUp':
          setActiveIndex(i => Math.max(-1, i - 1));
          return true;
        case 'ArrowDown':
          setActiveIndex(i => Math.min(filteredProducts.length - 1, i + 1));
          return true;
        case 'Enter':
          if (activeIndex > -1) {
            onEdit(filteredProducts[activeIndex]);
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
    if (activeIndex === -1) {
        searchRef.current?.focus();
    }
  }, [activeIndex]);

  const columns = [
    { title: 'Product Name', dataIndex: 'productName', key: 'productName' },
    { title: 'HSN Code', dataIndex: 'hsnCode', key: 'hsnCode', render: text => text || '—' },
    { title: 'Type', dataIndex: 'productType', key: 'productType', render: type => UNITS.find(u => u.value === type)?.label || type },
    { title: 'Stock', dataIndex: 'quantity', key: 'quantity', align: 'right' },
    { title: 'Price', dataIndex: 'price', key: 'price', align: 'right', render: price => `₹${Number(price || 0).toFixed(2)}` },
    { title: 'Actions', key: 'actions', align: 'center', render: (_, record) => <Button icon={<EditOutlined />} onClick={() => onEdit(record)}>Edit</Button> },
  ];

  return (
    <Card>
        <div className={styles.header}>
            <Title level={4} style={{margin: 0}}>Product List</Title>
            <Space>
                <Input
                    ref={searchRef}
                    id="productSearch"
                    placeholder="Search products..."
                    prefix={<SearchOutlined />}
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className={activeIndex === -1 ? styles.activeInput : ''}
                />
                <Button type="primary" icon={<PlusOutlined />} onClick={onAdd}>
                    Add Product
                </Button>
            </Space>
        </div>
        <Divider />
        <Table
            loading={loading}
            dataSource={filteredProducts}
            columns={columns}
            rowKey="_id"
            pagination={{ pageSize: 10 }}
            onRow={(record, rowIndex) => ({
                onClick: () => onEdit(record),
                className: `${styles.tableRow} ${rowIndex === activeIndex ? styles.activeRow : ''}`
            })}
        />
        <Button icon={<ArrowLeftOutlined />} onClick={onBack} style={{ marginTop: 16 }}>
            Back to Menu
        </Button>
    </Card>
  );
}

// --- View 3: Add/Edit Form ---
function ProductForm({ product, onDone, onCancel }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const isEdit = !!product;

  const handleSave = async (values) => {
    setSaving(true);
    try {
      const payload = {
        ...values,
        quantity: Number(values.quantity || 0),
        price: Number(values.price || 0),
      };
      if (isEdit) {
        await updateProduct(product._id, payload);
        message.success('Product updated successfully!');
      } else {
        await createProduct(payload);
        message.success('Product created successfully!');
      }
      onDone();
    } catch (err) {
      message.error(err.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };
  
  // No need for keyboard nav here, Ant Design's Form handles it.
  useKeyboard({ onKey: (e) => e.key === 'Escape' && onCancel() });

  return (
    <Card title={isEdit ? 'Edit Product' : 'Add New Product'}>
      <Spin spinning={saving}>
        <Form form={form} layout="vertical" onFinish={handleSave} initialValues={product || { productType: 'pc' }}>
          <Form.Item name="productName" label="Product Name" rules={[{ required: true, message: 'Please enter a product name' }]}>
            <Input autoFocus />
          </Form.Item>
          <Form.Item name="hsnCode" label="HSN Code">
            <Input />
          </Form.Item>
          <Form.Item name="productType" label="Product Type" rules={[{ required: true }]}>
            <Select>
              {UNITS.map(u => <Option key={u.value} value={u.value}>{u.label}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="quantity" label="Stock Quantity">
            <Input type="number" min="0" />
          </Form.Item>
          <Form.Item name="price" label="Price (₹)">
            <Input type="number" min="0" step="0.01" />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">Save Product</Button>
            <Button onClick={onCancel}>Cancel</Button>
          </Space>
        </Form>
      </Spin>
    </Card>
  );
}
