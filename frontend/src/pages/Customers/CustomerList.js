import React, { useState, useEffect, useCallback } from 'react';
import {
  Table, Button, Typography, Modal, Form, Input, message,
  Space, Skeleton
} from 'antd';
import { PlusOutlined, EditOutlined } from '@ant-design/icons';
import { useAppContext } from '../../context/AppContext';
import { createCustomer, updateCustomer } from '../../api';
import styles from '../SharedListStyles.module.css';

// Destructure components from Ant Design for cleaner usage
const { Title } = Typography;
const { Search } = Input;

// --- Child Components ---
// By breaking the UI into smaller components, the main component becomes a simple orchestrator.

/**
 * Renders the header section of the page with title, search bar, and add button.
 * @param {object} props - Component props.
 * @param {function} props.onSearch - Function to call when search input changes.
 * @param {function} props.onAdd - Function to call when the "Add Customer" button is clicked.
 */
const PageHeader = ({ onSearch, onAdd }) => (
  <div className={styles.pageHeader}>
    <Title level={2} style={{ margin: 0 }}>Customers</Title>
    <Space className={styles.headerActions}>
      <Search
        placeholder="Search by Name or Phone"
        onChange={e => onSearch(e.target.value)}
        onSearch={onSearch} // Allows pressing enter to search
        allowClear
        style={{ width: 250 }}
      />
      <Button type="primary" icon={<PlusOutlined />} onClick={onAdd}>
        Add Customer
      </Button>
    </Space>
  </div>
);

/**
 * Renders the data table for displaying customers.
 * @param {object} props - Component props.
 * @param {object[]} props.customers - Array of customer data to display.
 * @param {function} props.onEdit - Function to handle the edit action.
 */
const CustomerTable = ({ customers, onEdit }) => {
  const columns = [
    { title: 'Customer Name', dataIndex: 'customerName', key: 'customerName', sorter: (a, b) => a.customerName.localeCompare(b.customerName) },
    { title: 'GST No.', dataIndex: 'gstNo', key: 'gstNo', render: gst => gst || 'N/A' },
    { title: 'Phone No.', dataIndex: 'phoneNo', key: 'phoneNo' },
    { title: 'Address', dataIndex: 'address', key: 'address' },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Button type="link" icon={<EditOutlined />} onClick={() => onEdit(record)}>
          Edit
        </Button>
      ),
    },
  ];

  return (
    <div className={styles.listTable}>
      <Table columns={columns} dataSource={customers} rowKey="_id" />
    </div>
  );
};

/**
 * Renders the Modal with a form for adding or editing a customer.
 * @param {object} props - Component props.
 * @param {boolean} props.open - Controls if the modal is visible.
 * @param {object|null} props.customer - The customer data to edit, or null for adding.
 * @param {function} props.onCancel - Function to call when the modal is closed.
 * @param {function} props.onFinish - Function to call when the form is submitted successfully.
 */
const CustomerFormModal = ({ open, customer, onCancel, onFinish }) => {
  const [form] = Form.useForm();
  const isEditing = !!customer;

  // Use useEffect to populate the form when a customer is being edited.
  // `destroyOnClose` on Modal also helps reset the form, but this ensures values are set.
  useEffect(() => {
    if (isEditing) {
      form.setFieldsValue(customer);
    } else {
      form.resetFields();
    }
  }, [customer, form, isEditing]);

  return (
    <Modal
      title={isEditing ? 'Edit Customer' : 'Add New Customer'}
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()} // Triggers the onFinish callback
      destroyOnClose // Unmounts form fields on close, ensuring a clean state
      confirmLoading={false} // Add a loading state if the submission is slow
    >
      <Form form={form} layout="vertical" onFinish={onFinish} name="customer_form">
        <Form.Item name="customerName" label="Customer Name" rules={[{ required: true, message: 'Please enter a customer name' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="gstNo" label="GST No.">
          <Input />
        </Form.Item>
        <Form.Item name="phoneNo" label="Phone No.">
          <Input />
        </Form.Item>
        <Form.Item name="address" label="Address">
          <Input.TextArea rows={2} />
        </Form.Item>
        <Form.Item name="state" label="State">
          <Input />
        </Form.Item>
        <Form.Item name="pincode" label="Pincode">
          <Input />
        </Form.Item>
      </Form>
    </Modal>
  );
};


// --- Main Component ---

/**
 * Manages the state and logic for the customer list page, including
 * fetching, displaying, searching, adding, and editing customers.
 */
const CustomerList = () => {
  // State from global context for data and loading status
  const { customers, loading, refreshData } = useAppContext();

  // Local state for UI interactions
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  // Effect to sync the local filtered list whenever the main customers list changes
  useEffect(() => {
    setFilteredCustomers(customers);
  }, [customers]);

  /**
   * Filters the customer list based on a search query.
   * useCallback is used for performance optimization, preventing re-creation on re-renders.
   */
  const handleSearch = useCallback((query) => {
    const lowercasedQuery = query.toLowerCase();
    if (!lowercasedQuery) {
      setFilteredCustomers(customers); // Reset filter if search is empty
      return;
    }
    const filtered = customers.filter(c =>
      c.customerName.toLowerCase().includes(lowercasedQuery) ||
      (c.phoneNo || '').toLowerCase().includes(lowercasedQuery)
    );
    setFilteredCustomers(filtered);
  }, [customers]);

  /**
   * Handles the form submission for both creating and updating a customer.
   */
  const handleFormSubmit = async (values) => {
    try {
      if (editingCustomer) {
        // Update existing customer
        await updateCustomer(editingCustomer._id, values);
        message.success('Customer updated successfully!');
      } else {
        // Create new customer
        await createCustomer(values);
        message.success('Customer added successfully!');
      }
      setIsModalVisible(false); // Close modal on success
      setEditingCustomer(null); // Reset editing state
      refreshData(); // Refresh the main data list
    } catch (err) {
      console.error('Failed to save customer:', err);
      message.error('An error occurred while saving the customer.');
    }
  };
  
  // --- Modal Visibility Handlers ---

  const handleOpenAddModal = () => {
    setEditingCustomer(null); // Ensure we are in "add" mode
    setIsModalVisible(true);
  };
  
  const handleOpenEditModal = (customer) => {
    setEditingCustomer(customer); // Set the customer to edit
    setIsModalVisible(true);
  };
  
  const handleModalCancel = () => {
    setIsModalVisible(false);
    setEditingCustomer(null); // Clean up state on cancel
  };

  // Render a skeleton loader while data is being fetched
  if (loading) {
    return <Skeleton active round paragraph={{ rows: 8 }} />;
  }

  // --- Render ---
  return (
    <>
      <PageHeader onSearch={handleSearch} onAdd={handleOpenAddModal} />

      <CustomerTable customers={filteredCustomers} onEdit={handleOpenEditModal} />

      <CustomerFormModal
        open={isModalVisible}
        customer={editingCustomer}
        onCancel={handleModalCancel}
        onFinish={handleFormSubmit}
      />
    </>
  );
};

export default CustomerList;
