import React, { useEffect, useRef, useState, useMemo, useCallback, createRef } from 'react';
import { Card, Table, Input, Button, Form, message, Spin, Typography, Space, Divider } from 'antd';
import { PlusOutlined, SearchOutlined, ArrowLeftOutlined, EditOutlined } from '@ant-design/icons';
import { fetchCustomers, createCustomer, updateCustomer } from '../../api';
import { useKeyboard } from '../../context/useKeyboard';
import styles from './Customers.module.css';

const { Title } = Typography;

// --- Main Page Component (View Controller) ---

/**
 * CustomerPage acts as a state machine or a "view controller".
 * It manages which of the three views (Menu, List, or Form) is currently active.
 */
export default function CustomerPage() {
  // 'view' state determines which component to render: 'menu', 'list', or 'form'.
  const [view, setView] = useState('menu');
  // 'editingCustomer' holds the customer data for the form, or null if adding a new one.
  const [editingCustomer, setEditingCustomer] = useState(null);

  // Navigation functions to switch between views
  const goToMenu = () => setView('menu');
  const goToList = () => setView('list');
  const goToAddForm = () => {
    setEditingCustomer(null); // Clear any previous customer data
    setView('form');
  };
  const goToEditForm = (customer) => {
    setEditingCustomer(customer);
    setView('form');
  };

  // The switch statement renders the correct view based on the current state.
  switch (view) {
    case 'list':
      return <CustomerList onAdd={goToAddForm} onEdit={goToEditForm} onBack={goToMenu} />;
    case 'form':
      return <CustomerForm customer={editingCustomer} onDone={goToList} onCancel={goToList} />;
    default: // 'menu'
      return <CustomerMenu onViewAll={goToList} onAddNew={goToAddForm} />;
  }
}


// --- View 1: CustomerMenu Component ---

/**
 * Displays the main navigation menu for the customers section.
 * It's fully keyboard-navigable using Arrow Keys and Enter.
 */
function CustomerMenu({ onViewAll, onAddNew }) {
  const menuItems = useMemo(() => [
    { label: 'View All Customers', action: onViewAll },
    { label: 'Add New Customer', action: onAddNew },
  ], [onViewAll, onAddNew]);

  const [activeIndex, setActiveIndex] = useState(0);

  // Keyboard navigation logic for the menu.
  useKeyboard({
    onKey(e) {
      switch (e.key) {
        case 'ArrowUp':
          // Move selection up, wrapping around from the first to the last item.
          setActiveIndex(i => (i - 1 + menuItems.length) % menuItems.length);
          return true; // Event handled
        case 'ArrowDown':
          // Move selection down, wrapping around.
          setActiveIndex(i => (i + 1) % menuItems.length);
          return true;
        case 'Enter':
          // Trigger the action of the currently selected menu item.
          menuItems[activeIndex].action();
          return true;
        case 'Escape':
          // Go back in the browser history.
          window.history.back();
          return true;
        default:
          return false; // Event not handled
      }
    },
  });

  return (
    <Card title="Customer Management" className={styles.menuCard}>
      <p>Select an action using your arrow keys and press Enter.</p>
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


// --- View 2: CustomerList Component ---

// Custom hook to encapsulate data fetching and filtering logic.
const useCustomerData = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  // Fetch data on initial component mount.
  useEffect(() => {
    fetchCustomers()
      .then(res => setCustomers(res.data))
      .catch(() => message.error('Failed to load customers.'))
      .finally(() => setLoading(false));
  }, []);

  // Memoize the filtered list to avoid re-calculating on every render.
  const filteredCustomers = useMemo(() => {
    const lowerCaseQuery = query.toLowerCase();
    return customers.filter(c =>
      (c.customerName || '').toLowerCase().includes(lowerCaseQuery) ||
      (c.phoneNo || '').toLowerCase().includes(lowerCaseQuery) ||
      (c.gstNo || '').toLowerCase().includes(lowerCaseQuery)
    );
  }, [customers, query]);

  return { loading, query, setQuery, filteredCustomers };
};

/**
 * Displays the list of customers in a searchable, navigable table.
 */
function CustomerList({ onAdd, onEdit, onBack }) {
  const { loading, query, setQuery, filteredCustomers } = useCustomerData();
  
  // -1 represents the search input, 0 and above represent table rows.
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchRef = useRef(null);
  
  // Create refs for each table row to enable programmatic focus.
  const rowRefs = useRef(filteredCustomers.map(() => createRef()));

  // Keyboard navigation for the list view.
  useKeyboard({
    onKey(e) {
      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          setActiveIndex(i => Math.max(-1, i - 1)); // Don't go below -1 (search input)
          return true;
        case 'ArrowDown':
          e.preventDefault();
          setActiveIndex(i => Math.min(filteredCustomers.length - 1, i + 1)); // Don't exceed list length
          return true;
        case 'Enter':
          if (activeIndex > -1) { // If a row is selected
            onEdit(filteredCustomers[activeIndex]);
          }
          return true;
        case 'Escape':
          onBack(); // Go back to the main menu
          return true;
        default:
          return false;
      }
    },
  });

  // Effect to manage focus based on the activeIndex.
  useEffect(() => {
    if (loading) return;
    if (activeIndex === -1) {
      searchRef.current?.focus();
    } else {
      rowRefs.current[activeIndex]?.current?.focus();
    }
  }, [activeIndex, loading]);
  
  const handleSearchChange = (e) => {
      setQuery(e.target.value);
      setActiveIndex(-1); // Reset focus to search bar on new search
  };

  const columns = [
    { title: 'Customer Name', dataIndex: 'customerName', key: 'customerName' },
    { title: 'GST No.', dataIndex: 'gstNo', key: 'gstNo', render: text => text || '—' },
    { title: 'Phone No.', dataIndex: 'phoneNo', key: 'phoneNo', render: text => text || '—' },
    { title: 'Address', dataIndex: 'address', key: 'address', render: text => text || '—' },
    { 
      title: 'Actions', key: 'actions', align: 'center', 
      render: (_, record) => <Button icon={<EditOutlined />} onClick={() => onEdit(record)}>Edit</Button> 
    },
  ];

  return (
    <Card>
      <div className={styles.header}>
        <Title level={4} style={{ margin: 0 }}>Customer List</Title>
        <Space>
          <Input
            ref={searchRef}
            placeholder="Search customers..."
            prefix={<SearchOutlined />}
            value={query}
            onChange={handleSearchChange}
            onFocus={() => setActiveIndex(-1)}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={onAdd}>
            Add Customer
          </Button>
        </Space>
      </div>
      <Divider />
      <Table
        loading={loading}
        dataSource={filteredCustomers}
        columns={columns}
        rowKey="_id"
        pagination={false}
        onRow={(record, rowIndex) => ({
          ref: rowRefs.current[rowIndex],
          onClick: () => onEdit(record),      // Allow mouse click
          onFocus: () => setActiveIndex(rowIndex), // Sync index on focus
          className: styles.tableRow,
          tabIndex: -1, // Make row focusable programmatically
        })}
      />
      <Button icon={<ArrowLeftOutlined />} onClick={onBack} style={{ marginTop: 16 }}>
        Back to Menu
      </Button>
    </Card>
  );
}


// --- View 3: CustomerForm Component ---

/**
 * A form for creating or editing a customer, with full keyboard navigation between fields.
 */
function CustomerForm({ customer, onDone, onCancel }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const isEditMode = !!customer;
  const formRef = useRef(null);

  // Custom hook for navigating form elements
  const { moveFocus } = useFormNavigation(formRef);

  // Keyboard navigation for the form view.
  useKeyboard({
    onKey(e) {
      const activeEl = document.activeElement;
      
      // Special handling for TEXTAREA to allow native up/down arrow behavior
      if (activeEl?.tagName === 'TEXTAREA') {
        const isAtTop = activeEl.selectionStart === 0;
        const isAtBottom = activeEl.selectionStart === activeEl.value.length;
        if (e.key === 'ArrowUp' && isAtTop) moveFocus(-1);
        else if (e.key === 'ArrowDown' && isAtBottom) moveFocus(1);
        else return false; // Let textarea handle the key press
        return true;
      }
      
      // General navigation for other input types
      switch (e.key) {
        case 'ArrowUp': moveFocus(-1); return true;
        case 'ArrowDown': moveFocus(1); return true;
        case 'Enter':
            // Allow Enter to submit the form only if a button is focused
            if (activeEl?.type === 'submit') activeEl.click();
            return true;
        case 'Escape': onCancel(); return true;
        default: return false;
      }
    },
  });

  // Handler for form submission
  const handleSave = async (values) => {
    setSaving(true);
    try {
      if (isEditMode) {
        await updateCustomer(customer._id, values);
        message.success('Customer updated successfully!');
      } else {
        await createCustomer(values);
        message.success('Customer created successfully!');
      }
      onDone(); // Navigate back to the list on success
    } catch (err) {
      message.error(err.message || 'Failed to save customer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title={isEditMode ? 'Edit Customer' : 'Add New Customer'} className={styles.formCard}>
      <Spin spinning={saving}>
        <div ref={formRef}>
          <Form form={form} layout="vertical" onFinish={handleSave} initialValues={customer}>
            <Form.Item name="customerName" label="Customer Name" rules={[{ required: true }]}>
              <Input autoFocus />
            </Form.Item>
            <Form.Item name="gstNo" label="GST No." ><Input /></Form.Item>
            <Form.Item name="phoneNo" label="Phone No." ><Input /></Form.Item>
            <Form.Item name="address" label="Address" ><Input.TextArea rows={3} /></Form.Item>
            <Form.Item name="state" label="State" ><Input /></Form.Item>
            <Form.Item name="pincode" label="Pincode" ><Input /></Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">Save Customer</Button>
              <Button onClick={onCancel}>Cancel</Button>
            </Space>
          </Form>
        </div>
      </Spin>
    </Card>
  );
}

// --- Custom Hook for Form Navigation ---

/**
 * Encapsulates the logic for keyboard navigation within a form.
 * @param {React.RefObject} formRef - A ref attached to the form's wrapper div.
 * @returns {{moveFocus: function}} - A function to move focus by a given delta.
 */
function useFormNavigation(formRef) {
  const focusableElements = useRef([]);
  
  // Populate the list of focusable elements once the form is rendered.
  useEffect(() => {
    if (formRef.current) {
      focusableElements.current = Array.from(
        formRef.current.querySelectorAll(
          'input:not([disabled]), textarea:not([disabled]), button:not([disabled])'
        )
      );
      // Set initial focus on the first element
      focusableElements.current[0]?.focus();
    }
  }, [formRef]);

  const moveFocus = useCallback((delta) => {
    const elements = focusableElements.current;
    if (elements.length === 0) return;
    
    const currentIndex = elements.findIndex(el => el === document.activeElement);
    if (currentIndex === -1) return;
    
    // Calculate the next index, wrapping around if necessary.
    const nextIndex = (currentIndex + delta + elements.length) % elements.length;
    elements[nextIndex]?.focus();
  }, []);

  return { moveFocus };
}
