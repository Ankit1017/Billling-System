import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import debounce from 'lodash.debounce';
import dayjs from 'dayjs';

// Ant Design Imports
import {
  Form, Input, Button, Select, DatePicker, Typography, Card, Col, Row, 
  message, Divider, Statistic, Spin, Skeleton, Modal, InputNumber
} from 'antd';
import { 
  SaveOutlined, RedoOutlined, PlusOutlined, MinusCircleOutlined, 
  UserAddOutlined, PlusSquareOutlined 
} from '@ant-design/icons';

// Local API Imports
import { 
  fetchEstimatedInvoiceById, createEstimatedInvoice, updateEstimatedInvoice,
  searchCustomers, createCustomer, 
  searchProducts, createProduct,
  fetchTaxes
} from '../../api';
import { useKeyboard } from '../../context/useKeyboard'; // Import hook
import styles from './EstimatedInvoice.module.css';

const { Option } = Select;
const { Title, Text } = Typography;

const ALLOWED_PRODUCT_TYPES = [
    { label: 'Piece', value: 'pc' }, { label: 'Liter', value: 'liter' },
    { label: 'Meter', value: 'meter' }, { label: 'Kilogram', value: 'kg' },
    { label: 'Box', value: 'box' }, { label: 'Pack', value: 'pack' },
    { label: 'Bundle', value: 'bundle' },
];

const KeyboardEstimatedInvoiceFormPage = () => {
  const { id: invoiceId } = useParams();
  const isEditMode = !!invoiceId;
  const [form] = Form.useForm();
  const navigate = useNavigate();
  
  // --- Refs and state for Keyboard Navigation ---
  const formContainerRef = useRef(null);
  const focusableElementsRef = useRef([]);
  const itemFields = Form.useWatch('items', form) || [];

  // --- Original State ---
  const [taxes, setTaxes] = useState([]);
  const [customerOptions, setCustomerOptions] = useState([]);
  const [productOptions, setProductOptions] = useState([]);
  const [isSearchingCustomers, setIsSearchingCustomers] = useState(false);
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);
  const [addCustomerModal, setAddCustomerModal] = useState(false);
  const [addProductModal, setAddProductModal] = useState({ show: false, fieldIndex: null });
  const [submitting, setSubmitting] = useState(false);
  const [pageLoading, setPageLoading] = useState(isEditMode);
  const [subTotal, setSubTotal] = useState(0);
  const [taxDetails, setTaxDetails] = useState([]);
  const [grandTotal, setGrandTotal] = useState(0);
  const appliedTaxIds = Form.useWatch('appliedTaxIds', form);
  const items = Form.useWatch('items', form);

  // --- Keyboard Navigation Logic ---
  useEffect(() => {
    if (formContainerRef.current) {
        const selector = `
            input:not([disabled]), 
            button:not([disabled]), 
            textarea:not([disabled]), 
            .ant-select-selector, 
            [tabindex]:not([tabindex="-1"])`;
            
        const elements = Array.from(formContainerRef.current.querySelectorAll(selector))
            .filter(el => el.offsetParent !== null); // Filter for only visible elements
        
        focusableElementsRef.current = elements;
    }
  }, [itemFields, pageLoading, addCustomerModal, addProductModal.show]); // Re-scan when dynamic content changes

  const onKey = useCallback((e) => {
    const focusable = focusableElementsRef.current;
    // Don't interfere if a modal is open
    if (!focusable.length || addCustomerModal || addProductModal.show) return false;

    const moveFocus = (offset) => {
        const active = document.activeElement;
        const currentIndex = focusable.findIndex(el => el === active || el.contains(active));

        if (currentIndex === -1) {
            focusable[0]?.focus();
        } else {
            const nextIndex = (currentIndex + offset + focusable.length) % focusable.length;
            focusable[nextIndex]?.focus();
        }
        e.preventDefault();
        return true;
    };

    switch (e.key) {
      case 'Escape': 
        navigate(-1); 
        return true;
      case 'ArrowDown': 
        return moveFocus(1);
      case 'ArrowUp': 
        return moveFocus(-1);
      default: 
        return false;
    }
  }, [navigate, addCustomerModal, addProductModal.show]);

  useKeyboard({ onKey });

  // --- Debounced Search Handlers ---
  const debouncedCustomerSearch = useCallback(
    debounce((value) => {
      if (value) {
        setIsSearchingCustomers(true);
        searchCustomers(value).then(res => setCustomerOptions(res.data)).finally(() => setIsSearchingCustomers(false));
      } else {
        setCustomerOptions([]);
      }
    }, 500),
    []
  );

  const debouncedProductSearch = useCallback(
    debounce((value) => {
      if (value) {
        setIsSearchingProducts(true);
        searchProducts(value).then(res => setProductOptions(res.data)).finally(() => setIsSearchingProducts(false));
      } else {
        setProductOptions([]);
      }
    }, 500),
    []
  );

  // --- Data Initialization ---
  useEffect(() => {
    fetchTaxes().then(res => setTaxes(res.data || []));

    if (isEditMode) {
      setPageLoading(true);
      fetchEstimatedInvoiceById(invoiceId)
        .then(res => {
          const data = res.data;
          if (data.customerDetails) setCustomerOptions([{ ...data.customerDetails, _id: data.customerId, customerName: data.customerDetails.name }]);
          const initialProducts = data.items ? data.items.map(item => ({...item, _id: item.productId, productName: item.productName, price: item.pricePerUnit})) : [];
          setProductOptions(initialProducts);
          
          form.setFieldsValue({
            ...data,
            estimatedInvoiceDate: dayjs(data.estimatedInvoiceDate),
            customerId: data.customerId,
            appliedTaxIds: data.appliedTaxes?.map(t => t.taxId) || [],
          });
        })
        .catch(() => message.error('Failed to fetch invoice details.'))
        .finally(() => setPageLoading(false));
    } else {
      form.setFieldsValue({
        estimatedInvoiceDate: dayjs(),
        items: [{ quantity: 1, pricePerUnit: 0 }],
      });
    }
  }, [isEditMode, invoiceId, form]);

  // --- Live Calculations ---
  useEffect(() => {
    const currentSubTotal = (items || []).reduce((acc, item) => acc + (parseFloat(item?.quantity || 0) * parseFloat(item?.pricePerUnit || 0)), 0);
    setSubTotal(currentSubTotal);

    const currentTaxDetails = (appliedTaxIds || []).map(taxId => {
      const tax = taxes.find(t => t._id === taxId);
      if (!tax) return null;
      return { name: tax.taxName, rate: tax.taxRate, amount: currentSubTotal * (tax.taxRate / 100) };
    }).filter(Boolean);
    setTaxDetails(currentTaxDetails);

    const totalTaxAmount = currentTaxDetails.reduce((acc, tax) => acc + tax.amount, 0);
    setGrandTotal(currentSubTotal + totalTaxAmount);
  }, [items, appliedTaxIds, taxes]);

  // --- Event Handlers ---
  const handleProductSelect = (productId, fieldIndex) => {
    const product = productOptions.find(p => p._id === productId);
    if (product) {
      const currentItems = form.getFieldValue('items');
      currentItems[fieldIndex] = {
        ...currentItems[fieldIndex],
        pricePerUnit: product.price,
      };
      form.setFieldsValue({ items: [...currentItems] });
    }
  };

  const handleAddCustomer = async (values) => {
    try {
      const res = await createCustomer(values);
      const newCustomer = res.data;
      setCustomerOptions(prev => [...prev, newCustomer]);
      form.setFieldsValue({ customerId: newCustomer._id });
      message.success('Customer added!');
      setAddCustomerModal(false);
    } catch (error) {
      message.error('Failed to add customer');
    }
  };

  const handleAddProduct = async (values) => {
    try {
      const res = await createProduct(values);
      const newProduct = res.data;
      setProductOptions(prev => [...prev, newProduct]);
      const { fieldIndex } = addProductModal;
      const currentItems = form.getFieldValue('items');
      currentItems[fieldIndex] = { ...currentItems[fieldIndex], productId: newProduct._id, pricePerUnit: newProduct.price };
      form.setFieldsValue({ items: [...currentItems] });
      message.success('Product added!');
      setAddProductModal({ show: false, fieldIndex: null });
    } catch (error) {
      message.error('Failed to add product');
    }
  };
  
  const onFinish = async (formValues) => {
    setSubmitting(true);
    message.loading({ content: isEditMode ? 'Updating Invoice...' : 'Creating Invoice...', key: 'submit' });
    
    const selectedCustomer = customerOptions.find(c => c._id === formValues.customerId);
    const selectedTaxes = (formValues.appliedTaxIds || []).map(taxId => {
        const tax = taxes.find(t => t._id === taxId);
        return tax ? { taxId: tax._id, taxName: tax.taxName, taxRate: tax.taxRate } : null;
    }).filter(Boolean);
    
    const finalItems = (formValues.items || []).map(item => {
      const product = productOptions.find(p => p._id === item.productId);
      return {
        productId: item.productId,
        quantity: item.quantity,
        pricePerUnit: item.pricePerUnit,
        productName: product?.productName || '',
        hsnCode: product?.hsnCode || '',
        productType: product?.productType || 'pc',
        itemTotal: (item.quantity || 0) * (item.pricePerUnit || 0),
      };
    });

    const finalValues = {
      ...formValues,
      items: finalItems,
      customerDetails: selectedCustomer ? { name: selectedCustomer.customerName, gstNo: selectedCustomer.gstNo, address: selectedCustomer.address, phoneNo: selectedCustomer.phoneNo } : {},
      appliedTaxes: selectedTaxes,
      subTotal: subTotal,
      totalTaxAmount: taxDetails.reduce((acc, tax) => acc + tax.amount, 0),
      totalAmount: grandTotal,
    };
    delete finalValues.appliedTaxIds;

    try {
      if (isEditMode) {
        await updateEstimatedInvoice(invoiceId, finalValues);
        message.success({ content: 'Invoice Updated!', key: 'submit', duration: 2 });
      } else {
        await createEstimatedInvoice(finalValues);
        message.success({ content: 'Invoice Created!', key: 'submit', duration: 2 });
      }
      navigate('/estimated-invoices');
    } catch (error) {
      const errorMessage = error.response?.data?.message || `Operation failed.`;
      message.error({ content: errorMessage, key: 'submit', duration: 3 });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => { form.resetFields() };
  const renderAddDropdownFooter = (handler, text, icon) => (
    <><Divider style={{ margin: '8px 0' }} /><Button icon={icon} type="text" onClick={handler} block>{text}</Button></>
  );

  if (pageLoading) return <Skeleton active round paragraph={{ rows: 12 }} />;

  return (
    <div className={styles.pageWrapper} ref={formContainerRef}>
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Row gutter={[24, 24]}>
          <Col xs={24} lg={16}>
            <Card>
              <Title level={3} style={{ marginTop: 0 }}>
                {isEditMode ? `Edit Invoice #${form.getFieldValue('estimatedInvoiceNumber')}` : 'Create Estimated Invoice'}
              </Title>
              <Row gutter={16}>
                <Col xs={24} md={8}><Form.Item label="Invoice #" name="estimatedInvoiceNumber" rules={[{ required: true }]}><InputNumber style={{width: '100%'}} /></Form.Item></Col>
                <Col xs={24} md={8}>
                  <Form.Item label="Customer" name="customerId">
                    <Select
                        showSearch
                        placeholder="Search customers..."
                        onSearch={debouncedCustomerSearch}
                        loading={isSearchingCustomers}
                        filterOption={false}
                        notFoundContent={isSearchingCustomers ? <Spin size="small" /> : null}
                        dropdownRender={menu => (
                            <>
                                {menu}
                                {renderAddDropdownFooter(() => setAddCustomerModal(true), 'Add New Customer', <UserAddOutlined />)}
                            </>
                        )}
                    >
                      {customerOptions.map(c => (
                        <Option key={c._id} value={c._id}>{c.customerName}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}><Form.Item name="estimatedInvoiceDate" label="Date" rules={[{ required: true }]}><DatePicker format="DD-MM-YYYY" style={{ width: '100%' }} /></Form.Item></Col>
              </Row>
              <Divider>Items</Divider>
              <Form.List name="items">
                {(fields, { add, remove }) => (
                <>
                    <Row gutter={[0, 16]}>
                    {fields.map(({ key, name, ...restField }, idx) => {
                            const itemValue = items?.[idx] || {};
                            const lineTotal = (itemValue.quantity || 0) * (itemValue.pricePerUnit || 0);
                            return (
                                <Col span={24} key={key}>
                                    <Card size="small" className={styles.itemCard}>
                                        <Row gutter={16} align="middle">
                                            <Col xs={24} md={10}>
                                                <Form.Item {...restField} name={[name, 'productId']} rules={[{ required: true, message: 'Required' }]} noStyle>
                                                    <Select
                                                        showSearch
                                                        placeholder="Search products..."
                                                        onSearch={debouncedProductSearch}
                                                        loading={isSearchingProducts}
                                                        filterOption={false}
                                                        onSelect={(val) => handleProductSelect(val, idx)}
                                                        dropdownRender={menu => (
                                                            <>
                                                                {menu}
                                                                {renderAddDropdownFooter(() => setAddProductModal({ show: true, fieldIndex: idx }), 'Add New Product', <PlusSquareOutlined />)}
                                                            </>
                                                        )}
                                                    >
                                                      {productOptions.map(p => (
                                                          <Option key={p._id} value={p._id}>{p.productName}</Option>
                                                      ))}
                                                    </Select>
                                                </Form.Item>
                                            </Col>
                                            <Col xs={8} md={4}>
                                                <Form.Item {...restField} name={[name, 'quantity']} rules={[{ required: true, message: 'Qty' }]} noStyle>
                                                    <InputNumber placeholder="Qty" min={1} style={{ width: '100%' }} />
                                                </Form.Item>
                                            </Col>
                                            <Col xs={8} md={4}>
                                                <Form.Item {...restField} name={[name, 'pricePerUnit']} rules={[{ required: true, message: 'Price' }]} noStyle>
                                                    <InputNumber placeholder="Price" prefix="₹" min={0} style={{ width: '100%' }} />
                                                </Form.Item>
                                            </Col>
                                            <Col xs={8} md={4} style={{ textAlign: 'right' }}>
                                                <Text strong>₹{lineTotal.toFixed(2)}</Text>
                                            </Col>
                                            <Col xs={24} md={2} style={{ textAlign: 'center' }}>
                                                <MinusCircleOutlined className={styles.removeItemButton} onClick={() => remove(name)} />
                                            </Col>
                                        </Row>
                                    </Card>
                                </Col>
                            );
                          })}
                    </Row>
                    <Form.Item style={{ marginTop: 16 }}>
                        <Button type="dashed" onClick={() => add({ quantity: 1, pricePerUnit: 0 })} block icon={<PlusOutlined />}>Add Item</Button>
                    </Form.Item>
                  </>
                )}
              </Form.List>
            </Card>
          </Col>
          <Col xs={24} lg={8}>
            <Card title="Summary" className={styles.summaryCard}>
              <Statistic title="Subtotal" value={subTotal} precision={2} prefix="₹" />
              <Divider />
              <Form.Item name="appliedTaxIds" label="Taxes">
                <Select mode="multiple" placeholder="Select taxes" style={{ width: '100%' }}>
                  {taxes.map(t => <Option key={t._id} value={t._id}>{`${t.taxName} @ ${t.taxRate}%`}</Option>)}
                </Select>
              </Form.Item>
              <div className={styles.taxDetailsContainer}>
                {taxDetails.map((tax, index) => (
                  <div key={index} className={styles.summaryRow}><Text>{tax.name} ({tax.rate}%)</Text><Text>₹{tax.amount.toFixed(2)}</Text></div>
                ))}
              </div>
              <Divider />
              <Statistic title="Grand Total" value={grandTotal} precision={2} prefix="₹" />
              <Divider />
              <div className={styles.actionButtons}>
                <Button type="primary" htmlType="submit" loading={submitting} size="large" icon={<SaveOutlined />}>{isEditMode ? 'Update Invoice' : 'Create Invoice'}</Button>
                <Button size="large" icon={<RedoOutlined />} onClick={handleReset} disabled={submitting}>Reset</Button>
              </div>
            </Card>
          </Col>
        </Row>
      </Form>
      <Modal title="Add Customer" open={addCustomerModal} onCancel={() => setAddCustomerModal(false)} footer={null} destroyOnClose>
        <Form layout="vertical" onFinish={handleAddCustomer}><Form.Item name="customerName" label="Name" rules={[{ required: true }]}><Input /></Form.Item><Row gutter={16}><Col span={12}><Form.Item name="gstNo" label="GST No."><Input /></Form.Item></Col><Col span={12}><Form.Item name="phoneNo" label="Phone"><Input /></Form.Item></Col></Row><Form.Item name="address" label="Address"><Input.TextArea /></Form.Item><Button type="primary" htmlType="submit" block icon={<UserAddOutlined />}>Save Customer</Button></Form>
      </Modal>
      <Modal title="Add Product" open={addProductModal.show} onCancel={() => setAddProductModal({ show: false, fieldIndex: null })} footer={null} destroyOnClose>
        <Form layout="vertical" onFinish={handleAddProduct} initialValues={{ productType: 'pc', price: 0 }}><Form.Item name="productName" label="Name" rules={[{ required: true }]}><Input /></Form.Item><Row gutter={16}><Col span={12}><Form.Item name="hsnCode" label="HSN"><Input /></Form.Item></Col><Col span={12}><Form.Item name="productType" label="Unit"><Select options={ALLOWED_PRODUCT_TYPES} /></Form.Item></Col></Row><Form.Item name="price" label="Price" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} prefix="₹" min={0} /></Form.Item><Button type="primary" htmlType="submit" block icon={<PlusSquareOutlined />}>Save Product</Button></Form>
      </Modal>
    </div>
  );
};

export default KeyboardEstimatedInvoiceFormPage;
