import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import debounce from 'lodash.debounce';
import dayjs from 'dayjs';

// Ant Design Imports
import {
  Form, Input, Button, Select, DatePicker, Typography, Card, Col, Row, 
  message, Radio, Divider, Statistic, Spin, Collapse, theme, Skeleton, 
  Modal, InputNumber
} from 'antd';
import { 
  SaveOutlined, RedoOutlined, PlusOutlined, MinusCircleOutlined, 
  UserAddOutlined, PlusSquareOutlined 
} from '@ant-design/icons';

// Local Imports
import { 
  searchCustomers, searchProducts, createInvoice, fetchInvoiceById, 
  updateInvoice, createCustomer, createProduct 
} from '../../api'; // Adjust path if needed
import { useAppContext } from '../../context/AppContext';
import { useKeyboard } from '../../context/useKeyboard'; // Import the keyboard hook
import styles from './Invoice.module.css';

const { Option } = Select;
const { Title, Text } = Typography;
const { Panel } = Collapse;

const ALLOWED_PRODUCT_TYPES = [
  { label: 'Piece', value: 'pc' },
  { label: 'Liter', value: 'liter' },
  { label: 'Meter', value: 'meter' },
  { label: 'Kilogram', value: 'kg' },
  { label: 'Box', value: 'box' },
  { label: 'Pack', value: 'pack' },
  { label: 'Bundle', value: 'bundle' },
];

// --- Caret position helpers for TextAreas ---
const caretOnFirstLine = (el) => el.value.lastIndexOf('\n', el.selectionStart - 1) === -1;
const caretOnLastLine = (el) => el.value.indexOf('\n', el.selectionStart) === -1;

const KeyboardInvoiceForm = () => {
  const { id: invoiceId } = useParams();
  const isEditMode = !!invoiceId;
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { taxes } = useAppContext();
  const { token } = theme.useToken();

  // --- State remains mostly the same ---
  const [customerOptions, setCustomerOptions] = useState([]);
  const [productOptions, setProductOptions] = useState([]);
  const [isSearchingCustomers, setIsSearchingCustomers] = useState(false);
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);
  const [addCustomerModal, setAddCustomerModal] = useState(false);
  const [addProductModal, setAddProductModal] = useState({ show: false, fieldIndex: null });
  const [submitting, setSubmitting] = useState(false);
  const [pageLoading, setPageLoading] = useState(isEditMode);
  const [invoiceNumber, setInvoiceNumber] = useState(null);
  const [subTotal, setSubTotal] = useState(0);
  const [taxDetails, setTaxDetails] = useState([]);
  const [grandTotal, setGrandTotal] = useState(0);

  // --- Refs for Keyboard Navigation ---
  const formRef = useRef(null);
  const elsRef = useRef([]);
  const cursorIndex = useRef(0);

  const invoiceType = Form.useWatch('invoiceType', form);
  const items = Form.useWatch('items', form);
  const appliedTaxIds = Form.useWatch('appliedTaxIds', form);

  // --- Keyboard Navigation Implementation ---
  useEffect(() => {
    if (pageLoading || !formRef.current) return;
    
    // This query selector is complex to grab all Ant Design focusable elements
    elsRef.current = [
      ...formRef.current.querySelectorAll(
        '.ant-radio-button-input, .ant-select-selector, .ant-picker-input > input, .ant-input, .ant-input-number-input, textarea, button:not([disabled])'
      ),
    ];
    // Don't auto-focus, let the user start
  }, [pageLoading, submitting, items]); // Re-run when items change to include new rows

  const moveFocus = (delta) => {
    if (!elsRef.current.length) return;
    const newIndex = (cursorIndex.current + delta + elsRef.current.length) % elsRef.current.length;
    cursorIndex.current = newIndex;
    elsRef.current[newIndex]?.focus();
  };

  useKeyboard({
    onKey(e) {
      const activeEl = document.activeElement;
      const tag = activeEl?.tagName;

      // Let dropdowns and date pickers handle their own keys
      if (document.querySelector('.ant-select-dropdown:not(.ant-select-dropdown-hidden)') || document.querySelector('.ant-picker-dropdown:not(.ant-picker-dropdown-hidden)')) {
          return false;
      }
      
      if (tag === 'TEXTAREA') {
        if (e.key === 'ArrowUp' && caretOnFirstLine(activeEl)) {
          moveFocus(-1); return true;
        }
        if (e.key === 'ArrowDown' && caretOnLastLine(activeEl)) {
          moveFocus(1); return true;
        }
        return false;
      }
      
      switch (e.key) {
        case 'ArrowUp':
          moveFocus(-1);
          return true;
        case 'ArrowDown':
          moveFocus(1);
          return true;
        case 'Enter':
          return false; // Explicitly disable Enter key functionality
        case 'Escape':
          navigate(-1); // Go back to the previous page
          return true;
        default:
          return false;
      }
    },
  });

  // --- All other logic remains the same ---

  const debouncedCustomerSearch = useCallback(debounce((value) => {
      if (value) {
          setIsSearchingCustomers(true);
          searchCustomers(value).then(res => setCustomerOptions(res.data)).finally(() => setIsSearchingCustomers(false));
      } else {
          setCustomerOptions([]);
      }
  }, 500), []);

  const debouncedProductSearch = useCallback(debounce((value) => {
      if (value) {
          setIsSearchingProducts(true);
          searchProducts(value).then(res => setProductOptions(res.data)).finally(() => setIsSearchingProducts(false));
      } else {
          setProductOptions([]);
      }
  }, 500), []);

  useEffect(() => {
    if (isEditMode) {
      setPageLoading(true);
      fetchInvoiceById(invoiceId).then(res => {
        const d = res.data;
        setInvoiceNumber(d.invoiceNumber);
        if (d.customerDetails) setCustomerOptions([d.customerDetails]);
        setProductOptions(d.items.map(item => ({...item, _id: item.productId, price: item.pricePerUnit})));
        form.setFieldsValue({...d, invoiceDate: dayjs(d.invoiceDate), appliedTaxIds: d.appliedTaxes.map(t => t.taxId)});
      }).catch(() => message.error('Failed to fetch invoice details.')).finally(() => setPageLoading(false));
    } else {
      form.setFieldsValue({ invoiceDate: dayjs(), invoiceType: 'Customer Invoice', items: [{ quantity: 1, pricePerUnit: 0 }] });
    }
  }, [isEditMode, invoiceId, form]);

  useEffect(() => {
    const sub = items?.reduce((acc, item) => (acc + (parseFloat(item?.quantity || 0) * parseFloat(item?.pricePerUnit || 0))), 0) || 0;
    setSubTotal(sub);
    const taxD = appliedTaxIds?.map(id => {
      const tax = taxes.find(t => t._id === id);
      return tax ? { name: tax.taxName, rate: tax.taxRate, amount: sub * (tax.taxRate / 100) } : null;
    }).filter(Boolean) || [];
    setTaxDetails(taxD);
    const taxTotal = taxD.reduce((acc, tax) => acc + tax.amount, 0);
    setGrandTotal(sub + taxTotal);
  }, [items, appliedTaxIds, taxes]);

  useEffect(() => { if (invoiceType === 'Cash Invoice') form.setFieldsValue({ customerId: undefined }); }, [invoiceType, form]);

  const handleProductSelect = (id, idx) => {
    const p = productOptions.find(opt => opt._id === id);
    if (p) {
      const allItems = form.getFieldValue('items');
      allItems[idx] = { ...allItems[idx], productId: p._id, productName: p.productName, hsnCode: p.hsnCode, productType: p.productType, pricePerUnit: p.price };
      form.setFieldsValue({ items: [...allItems] });
    }
  };

  const onFinish = async (values) => {
    setSubmitting(true);
    message.loading({ content: isEditMode ? 'Updating Invoice...' : 'Creating Invoice...', key: 'submit' });
    const sTaxes = values.appliedTaxIds ? taxes.filter(t => values.appliedTaxIds.includes(t._id)) : [];
    const finalVals = { ...values, appliedTaxes: sTaxes.map(t => ({ taxId: t._id, taxName: t.taxName, taxRate: t.taxRate })) };
    delete finalVals.appliedTaxIds;
    try {
      isEditMode ? await updateInvoice(invoiceId, finalVals) : await createInvoice(finalVals);
      message.success({ content: `Invoice ${isEditMode ? 'Updated' : 'Created'}!`, key: 'submit' });
      navigate('/invoices');
    } catch (e) {
      message.error({ content: `Failed to ${isEditMode ? 'update' : 'create'} invoice.`, key: 'submit' });
    } finally {
      setSubmitting(false);
    }
  };
  
  // Modals etc. are standard and don't need keyboard nav logic
  const handleAddCustomer = async (values) => {
    createCustomer(values).then(res => {
      setCustomerOptions(prev => [...prev, res.data]);
      form.setFieldsValue({ customerId: res.data._id });
      message.success('Customer added!');
      setAddCustomerModal(false);
    }).catch(() => message.error('Failed to add customer'));
  };

  const handleAddProduct = async (values) => {
    createProduct(values).then(res => {
      const newProd = res.data;
      setProductOptions(p => [...p, newProd]);
      const idx = addProductModal.fieldIndex;
      const allItems = form.getFieldValue('items');
      allItems[idx] = { ...allItems[idx], productId: newProd._id, productName: newProd.productName, hsnCode: newProd.hsnCode, pricePerUnit: newProd.price, productType: newProd.productType };
      form.setFieldsValue({ items: [...allItems] });
      message.success('Product added!');
      setAddProductModal({ show: false, fieldIndex: null });
    }).catch(() => message.error('Failed to add product'));
  };

  if (pageLoading) return <Skeleton active round paragraph={{ rows: 12 }} />;

  const renderAddDropdownFooter = (handler, text, icon) => (
    <><Divider style={{ margin: '8px 0' }} /><Button icon={icon} type="text" onClick={handler} block>{text}</Button></>
  );

  return (
    <div className={styles.pageWrapper} ref={formRef}>
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Row gutter={[24, 24]}>
          <Col xs={24} lg={16}>
            <Card>
              <Title level={3} style={{ marginTop: 0 }}>
                {isEditMode ? `Edit Invoice #${invoiceNumber}` : 'Create New Invoice'}
                <Text type="secondary" style={{fontSize: '0.9rem', marginLeft: '1rem'}}>(Esc to go back)</Text>
              </Title>
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item name="invoiceType" label="Invoice Type"><Radio.Group><Radio.Button value="Customer Invoice">Customer</Radio.Button><Radio.Button value="Cash Invoice">Cash</Radio.Button></Radio.Group></Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item label="Customer" name="customerId" rules={[{ required: invoiceType === 'Customer Invoice' }]}>
                    <Select showSearch placeholder="Search customers..." onSearch={debouncedCustomerSearch} loading={isSearchingCustomers} filterOption={false} disabled={invoiceType === 'Cash Invoice'} dropdownRender={menu => (<>{menu}{renderAddDropdownFooter(() => setAddCustomerModal(true), 'Add New Customer', <UserAddOutlined />)}</>)}>
                      {customerOptions.map(c => <Option key={c._id} value={c._id}>{c.name || c.customerName}</Option>)}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}><Form.Item name="invoiceDate" label="Invoice Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
                <Col xs={24} md={12}><Form.Item name="paymentMode" label="Payment Mode" rules={[{ required: true }]}><Select placeholder="Select mode"><Option value="Cash">Cash</Option><Option value="Credit">Credit</Option></Select></Form.Item></Col>
              </Row>
              <Divider>Items</Divider>
              <Form.List name="items">
                {(fields, { add, remove }) => (
                  <><Row gutter={[0, 16]}>{fields.map(({ key, name, ...restField }, idx) => {
                    const lineTotal = (items?.[idx]?.quantity || 0) * (items?.[idx]?.pricePerUnit || 0);
                    return (<Col span={24} key={key}><Card size="small" className={styles.itemCard}><Row gutter={16} align="middle">
                      <Col xs={24} md={10}><Form.Item {...restField} name={[name, 'productId']} rules={[{ required: true, message: 'Required' }]} noStyle><Select showSearch placeholder="Search products..." onSearch={debouncedProductSearch} loading={isSearchingProducts} filterOption={false} onSelect={(val) => handleProductSelect(val, idx)} dropdownRender={menu => (<>{menu}{renderAddDropdownFooter(() => setAddProductModal({ show: true, fieldIndex: idx }), 'Add New Product', <PlusSquareOutlined />)}</>)}>{productOptions.map(p => <Option key={p._id} value={p._id}>{p.productName}</Option>)}</Select></Form.Item></Col>
                      <Col xs={8} md={4}><Form.Item {...restField} name={[name, 'quantity']} rules={[{ required: true, message: 'Qty' }]} noStyle><InputNumber placeholder="Qty" min={1} style={{ width: '100%' }} /></Form.Item></Col>
                      <Col xs={8} md={4}><Form.Item {...restField} name={[name, 'pricePerUnit']} rules={[{ required: true, message: 'Price' }]} noStyle><InputNumber placeholder="Price" prefix="₹" min={0} style={{ width: '100%' }} /></Form.Item></Col>
                      <Col xs={8} md={4} style={{ textAlign: 'right' }}><Text strong>₹{lineTotal.toFixed(2)}</Text></Col>
                      <Col xs={24} md={2} style={{ textAlign: 'center' }}><MinusCircleOutlined className={styles.removeItemButton} onClick={() => remove(name)} /></Col>
                    </Row></Card></Col>);})}
                  </Row><Form.Item style={{ marginTop: 16 }}><Button type="dashed" onClick={() => add({ quantity: 1, pricePerUnit: 0 })} block icon={<PlusOutlined />}>Add Item</Button></Form.Item></>)}
              </Form.List>
              <Collapse ghost style={{ marginTop: 24 }}><Panel header="Advanced Options (Shipping, etc.)" key="1"><Row gutter={16}>
                  <Col xs={24} sm={12}><Form.Item name="shipTo" label="Ship To Address"><Input.TextArea rows={3} /></Form.Item></Col>
                  <Col xs={24} sm={12}><Form.Item name="termsOfDelivery" label="Terms of Delivery"><Input.TextArea rows={3} /></Form.Item></Col>
                  <Col xs={24} md={8}><Form.Item name="vehicleNo" label="Vehicle No."><Input /></Form.Item></Col>
                  <Col xs={24} md={8}><Form.Item name="through" label="Through / Transporter"><Input /></Form.Item></Col>
                  <Col xs={24} md={8}><Form.Item name="deliveryNote" label="Delivery Note"><Input /></Form.Item></Col>
              </Row></Panel></Collapse>
            </Card>
          </Col>
          <Col xs={24} lg={8}>
            <Card title="Invoice Summary" className={styles.summaryCard}>
              <Statistic title="Subtotal" value={subTotal} precision={2} prefix="₹" />
              <Divider />
              <Form.Item name="appliedTaxIds" label="Apply Taxes"><Select mode="multiple" placeholder="Select taxes" style={{ width: '100%' }}>{taxes.map(t => <Option key={t._id} value={t._id}>{`${t.taxName} @ ${t.taxRate}%`}</Option>)}</Select></Form.Item>
              <div className={styles.taxDetailsContainer}>{taxDetails.map((tax, index) => (<div key={index} className={styles.summaryRow}><Text>{tax.name} ({tax.rate}%)</Text><Text>₹{tax.amount.toFixed(2)}</Text></div>))}</div>
              <Divider />
              <Statistic title="Grand Total" value={grandTotal} precision={2} prefix="₹" valueStyle={{ color: token.colorSuccess }} />
              <Divider />
              <div className={styles.actionButtons}><Button type="primary" htmlType="submit" loading={submitting} size="large" icon={isEditMode ? <SaveOutlined /> : <PlusOutlined />}>{isEditMode ? 'Update Invoice' : 'Create Invoice'}</Button><Button size="large" icon={<RedoOutlined />} onClick={() => isEditMode ? fetchInvoiceById(invoiceId).then(res => form.setFieldsValue({...res.data, invoiceDate: dayjs(res.data.invoiceDate)})) : form.resetFields()} disabled={submitting}>Reset</Button></div>
            </Card>
          </Col>
        </Row>
      </Form>
      <Modal title="Add New Customer" open={addCustomerModal} onCancel={() => setAddCustomerModal(false)} footer={null} destroyOnClose>
          <Form layout="vertical" onFinish={handleAddCustomer}><Form.Item name="customerName" label="Customer Name" rules={[{ required: true }]}><Input /></Form.Item><Row gutter={16}><Col span={12}><Form.Item name="gstNo" label="GST No."><Input /></Form.Item></Col><Col span={12}><Form.Item name="phoneNo" label="Phone Number"><Input /></Form.Item></Col></Row><Form.Item name="address" label="Address"><Input.TextArea autoSize={{ minRows: 2, maxRows: 4 }} /></Form.Item><Row gutter={16}><Col span={12}><Form.Item name="state" label="State"><Input /></Form.Item></Col><Col span={12}><Form.Item name="pincode" label="Pincode"><Input /></Form.Item></Col></Row><Button type="primary" htmlType="submit" icon={<UserAddOutlined />} block>Add Customer</Button></Form>
      </Modal>
      <Modal title="Add New Product" open={addProductModal.show} onCancel={() => setAddProductModal({ show: false, fieldIndex: null })} footer={null} destroyOnClose>
          <Form layout="vertical" onFinish={handleAddProduct} initialValues={{ productType: 'pc', quantity: 0, price: 0 }}><Form.Item name="productName" label="Product Name" rules={[{ required: true }]}><Input /></Form.Item><Row gutter={16}><Col span={12}><Form.Item name="hsnCode" label="HSN Code"><Input /></Form.Item></Col><Col span={12}><Form.Item name="productType" label="Product Type"><Select placeholder="Select type">{ALLOWED_PRODUCT_TYPES.map(pt =><Option key={pt.value} value={pt.value}>{pt.label}</Option>)}</Select></Form.Item></Col></Row><Row gutter={16}><Col span={12}><Form.Item name="quantity" label="Initial Stock Qty"><InputNumber style={{ width: '100%' }} min={0}/></Form.Item></Col><Col span={12}><Form.Item name="price" label="Price" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} prefix="₹" min={0} /></Form.Item></Col></Row><Button type="primary" htmlType="submit" icon={<PlusSquareOutlined />} block>Add Product</Button></Form>
      </Modal>
    </div>
  );
};

export default KeyboardInvoiceForm;
