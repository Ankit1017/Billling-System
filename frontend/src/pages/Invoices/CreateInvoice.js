import React, { useState, useEffect, useCallback } from 'react';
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
} from '../../api';
import { useAppContext } from '../../context/AppContext';
import styles from './Invoice.module.css';

const { Option } = Select;
const { Title, Text } = Typography;
const { Panel } = Collapse;

// REFACTOR: Corrected typo "Bunddle" -> "Bundle"
const ALLOWED_PRODUCT_TYPES = [
  { label: 'Piece', value: 'pc' },
  { label: 'Liter', value: 'liter' },
  { label: 'Meter', value: 'meter' },
  { label: 'Kilogram', value: 'kg' },
  { label: 'Box', value: 'box' },
  { label: 'Pack', value: 'pack' },
  { label: 'Bundle', value: 'bundle' },
];

const CreateInvoice = () => {
  const { id: invoiceId } = useParams();
  const isEditMode = !!invoiceId;
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { taxes } = useAppContext();
  const { token } = theme.useToken();

  // State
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

  // Form watchers for dynamic UI
  const invoiceType = Form.useWatch('invoiceType', form);
  const items = Form.useWatch('items', form);
  const appliedTaxIds = Form.useWatch('appliedTaxIds', form);

  // Debounced search handlers
  const debouncedCustomerSearch = useCallback(
    debounce((value) => {
      if (value) {
        setIsSearchingCustomers(true);
        searchCustomers(value)
          .then(res => setCustomerOptions(res.data))
          .finally(() => setIsSearchingCustomers(false));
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
        searchProducts(value)
          .then(res => setProductOptions(res.data))
          .finally(() => setIsSearchingProducts(false));
      } else {
        setProductOptions([]);
      }
    }, 500),
    []
  );

  // Data initialization on component mount / invoiceId change
  useEffect(() => {
    if (isEditMode) {
      setPageLoading(true);
      fetchInvoiceById(invoiceId)
        .then(res => {
          const invoiceData = res.data;
          setInvoiceNumber(invoiceData.invoiceNumber);
          if (invoiceData.customerDetails) setCustomerOptions([invoiceData.customerDetails]);
          setProductOptions(invoiceData.items.map(item => ({
            _id: item.productId,
            productName: item.productName,
            hsnCode: item.hsnCode,
            price: item.pricePerUnit,
            productType: item.productType,
          })));
          form.setFieldsValue({
            ...invoiceData,
            invoiceDate: dayjs(invoiceData.invoiceDate),
            customerId: invoiceData.customerId,
            appliedTaxIds: invoiceData.appliedTaxes.map(t => t.taxId),
          });
        })
        .catch(() => message.error('Failed to fetch invoice details.'))
        .finally(() => setPageLoading(false));
    } else {
      form.setFieldsValue({
        invoiceDate: dayjs(),
        invoiceType: 'Customer Invoice',
        items: [{ quantity: 1, pricePerUnit: 0 }],
      });
    }
  }, [isEditMode, invoiceId, form]);

  // Live calculations
  useEffect(() => {
    const currentSubTotal = items?.reduce((acc, item) => (
      acc + (parseFloat(item?.quantity || 0) * parseFloat(item?.pricePerUnit || 0))
    ), 0) || 0;
    setSubTotal(currentSubTotal);

    const currentTaxDetails = appliedTaxIds?.map(taxId => {
      const tax = taxes.find(t => t._id === taxId);
      if (!tax) return null;
      return { name: tax.taxName, rate: tax.taxRate, amount: currentSubTotal * (tax.taxRate / 100) };
    }).filter(Boolean) || [];
    setTaxDetails(currentTaxDetails);

    const totalTaxAmount = currentTaxDetails.reduce((acc, tax) => acc + tax.amount, 0);
    setGrandTotal(currentSubTotal + totalTaxAmount);
  }, [items, appliedTaxIds, taxes]);

  // REFACTOR: Clear customer field if switching to Cash Invoice
  useEffect(() => {
    if (invoiceType === 'Cash Invoice') {
      form.setFieldsValue({ customerId: undefined });
    }
  }, [invoiceType, form]);

  // Handlers
  const handleProductSelect = (productId, fieldIndex) => {
    const product = productOptions.find(p => p._id === productId);
    if (product) {
      const currentItems = form.getFieldValue('items');
      currentItems[fieldIndex] = {
        ...currentItems[fieldIndex],
        productId: product._id,
        productName: product.productName,
        hsnCode: product.hsnCode,
        productType: product.productType,
        pricePerUnit: product.price,
      };
      form.setFieldsValue({ items: [...currentItems] });
    }
  };

  const onFinish = async (values) => {
    setSubmitting(true);
    message.loading({ content: isEditMode ? 'Updating Invoice...' : 'Creating Invoice...', key: 'submit' });
    const selectedTaxes = values.appliedTaxIds ? taxes.filter(tax => values.appliedTaxIds.includes(tax._id)) : [];
    const finalValues = {
      ...values,
      appliedTaxes: selectedTaxes.map(t => ({ taxId: t._id, taxName: t.taxName, taxRate: t.taxRate })),
    };
    delete finalValues.appliedTaxIds;

    try {
      if (isEditMode) {
        await updateInvoice(invoiceId, finalValues);
        message.success({ content: 'Invoice Updated Successfully!', key: 'submit', duration: 2 });
      } else {
        await createInvoice(finalValues);
        message.success({ content: 'Invoice Created Successfully!', key: 'submit', duration: 2 });
      }
      navigate('/invoices');
    } catch (error) {
      message.error({ content: `Failed to ${isEditMode ? 'update' : 'create'} invoice.`, key: 'submit', duration: 2 });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    if (isEditMode) {
      fetchInvoiceById(invoiceId).then(res => {
        const invoiceData = res.data;
        form.setFieldsValue({
          ...invoiceData,
          invoiceDate: dayjs(invoiceData.invoiceDate),
          appliedTaxIds: invoiceData.appliedTaxes.map(t => t.taxId)
        });
      });
    } else {
      form.resetFields();
      form.setFieldsValue({ invoiceDate: dayjs(), invoiceType: 'Customer Invoice', items: [{ quantity: 1, pricePerUnit: 0 }] });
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
    } catch (_) {
      message.error('Failed to add customer');
    }
  };

  const handleAddProduct = async (values) => {
    try {
      const res = await createProduct(values);
      const newProduct = res.data;
      setProductOptions(prev => [...prev, newProduct]);
      
      const idx = addProductModal.fieldIndex;
      const itemsVal = form.getFieldValue('items');
      itemsVal[idx] = {
        ...itemsVal[idx],
        productId: newProduct._id,
        productName: newProduct.productName,
        hsnCode: newProduct.hsnCode,
        pricePerUnit: newProduct.price,
        productType: newProduct.productType,
      };
      form.setFieldsValue({ items: [...itemsVal] });
      message.success('Product added!');
      setAddProductModal({ show: false, fieldIndex: null });
    } catch (_) {
      message.error('Failed to add product');
    }
  };

  if (pageLoading) {
    return <Skeleton active round paragraph={{ rows: 12 }} />;
  }

  // Common Dropdown footer for adding new entities
  const renderAddDropdownFooter = (handler, text, icon) => (
    <>
      <Divider style={{ margin: '8px 0' }} />
      <Button icon={icon} type="text" onClick={handler} block>
        {text}
      </Button>
    </>
  );

  return (
    <div className={styles.pageWrapper}>
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Row gutter={[24, 24]}>
          {/* Main Form Area */}
          <Col xs={24} lg={16}>
            <Card>
              <Title level={3} style={{ marginTop: 0 }}>
                {isEditMode ? `Edit Invoice #${invoiceNumber}` : 'Create New Invoice'}
              </Title>
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item name="invoiceType" label="Invoice Type" rules={[{ required: true }]}>
                    <Radio.Group>
                      <Radio.Button value="Customer Invoice">Customer</Radio.Button>
                      <Radio.Button value="Cash Invoice">Cash</Radio.Button>
                    </Radio.Group>
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item label="Customer" name="customerId" rules={[{ required: invoiceType === 'Customer Invoice' }]}>
                    <Select
                      showSearch
                      placeholder="Search customers..."
                      onSearch={debouncedCustomerSearch}
                      loading={isSearchingCustomers}
                      filterOption={false}
                      disabled={invoiceType === 'Cash Invoice'}
                      notFoundContent={isSearchingCustomers ? <Spin size="small" /> : null}
                      dropdownRender={menu => (
                        <>
                          {menu}
                          {renderAddDropdownFooter(() => setAddCustomerModal(true), 'Add New Customer', <UserAddOutlined />)}
                        </>
                      )}
                    >
                      {customerOptions.map(c => (
                        <Option key={c._id} value={c._id}>{c.name || c.customerName}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="invoiceDate" label="Invoice Date" rules={[{ required: true }]}>
                    <DatePicker style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item name="paymentMode" label="Payment Mode" rules={[{ required: true }]}>
                    <Select placeholder="Select mode">
                      <Option value="Cash">Cash</Option>
                      <Option value="Credit">Credit</Option>
                    </Select>
                  </Form.Item>
                </Col>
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
                              <Form.Item {...restField} name={[name, 'hsnCode']} hidden><Input /></Form.Item>
                              <Form.Item {...restField} name={[name, 'productName']} hidden><Input /></Form.Item>
                              <Form.Item {...restField} name={[name, 'productType']} hidden><Input /></Form.Item>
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

              <Collapse ghost style={{ marginTop: 24 }}>
                <Panel header="Advanced Options (Shipping, etc.)" key="1">
                  <Row gutter={16}>
                    <Col xs={24} sm={12}><Form.Item name="shipTo" label="Ship To Address"><Input.TextArea rows={3} /></Form.Item></Col>
                    <Col xs={24} sm={12}><Form.Item name="termsOfDelivery" label="Terms of Delivery"><Input.TextArea rows={3} /></Form.Item></Col>
                    <Col xs={24} sm={12} md={8}><Form.Item name="vehicleNo" label="Vehicle No."><Input /></Form.Item></Col>
                    <Col xs={24} sm={12} md={8}><Form.Item name="through" label="Through / Transporter"><Input /></Form.Item></Col>
                    <Col xs={24} sm={12} md={8}><Form.Item name="deliveryNote" label="Delivery Note"><Input /></Form.Item></Col>
                  </Row>
                </Panel>
              </Collapse>
            </Card>
          </Col>

          {/* Summary Area */}
          <Col xs={24} lg={8}>
            <Card title="Invoice Summary" className={styles.summaryCard}>
              <Statistic title="Subtotal" value={subTotal} precision={2} prefix="₹" />
              <Divider />
              <Form.Item name="appliedTaxIds" label="Apply Taxes">
                <Select mode="multiple" placeholder="Select taxes" style={{ width: '100%' }}>
                  {taxes.map(t => <Option key={t._id} value={t._id}>{`${t.taxName} @ ${t.taxRate}%`}</Option>)}
                </Select>
              </Form.Item>
              <div className={styles.taxDetailsContainer}>
                {taxDetails.map((tax, index) => (
                  <div key={index} className={styles.summaryRow}>
                    <Text>{tax.name} ({tax.rate}%)</Text>
                    <Text>₹{tax.amount.toFixed(2)}</Text>
                  </div>
                ))}
              </div>
              <Divider />
              <Statistic title="Grand Total" value={grandTotal} precision={2} prefix="₹" valueStyle={{ color: token.colorSuccess }} />
              <Divider />
              <div className={styles.actionButtons}>
                <Button type="primary" htmlType="submit" loading={submitting} size="large" icon={isEditMode ? <SaveOutlined /> : <PlusOutlined />}>
                  {isEditMode ? 'Update Invoice' : 'Create Invoice'}
                </Button>
                <Button size="large" icon={<RedoOutlined />} onClick={handleReset} disabled={submitting}>Reset</Button>
              </div>
            </Card>
          </Col>
        </Row>
      </Form>

      {/* Modal for Add Customer */}
      <Modal title="Add New Customer" open={addCustomerModal} onCancel={() => setAddCustomerModal(false)} footer={null} destroyOnClose>
        <Form layout="vertical" onFinish={handleAddCustomer}>
          <Form.Item name="customerName" label="Customer Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="gstNo" label="GST No."><Input /></Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="phoneNo" label="Phone Number"><Input /></Form.Item>
            </Col>
          </Row>
          <Form.Item name="address" label="Address">
            <Input.TextArea autoSize={{ minRows: 2, maxRows: 4 }} />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="state" label="State"><Input /></Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="pincode" label="Pincode"><Input /></Form.Item>
            </Col>
          </Row>
          <Button type="primary" htmlType="submit" icon={<UserAddOutlined />} block>Add Customer</Button>
        </Form>
      </Modal>

      {/* Modal for Add Product */}
      <Modal title="Add New Product" open={addProductModal.show} onCancel={() => setAddProductModal({ show: false, fieldIndex: null })} footer={null} destroyOnClose>
        <Form layout="vertical" onFinish={handleAddProduct} initialValues={{ productType: 'pc', quantity: 0, price: 0 }}>
          <Form.Item name="productName" label="Product Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
           <Row gutter={16}>
             <Col span={12}>
              <Form.Item name="hsnCode" label="HSN Code"><Input /></Form.Item>
             </Col>
             <Col span={12}>
                <Form.Item name="productType" label="Product Type">
                  <Select placeholder="Select type">
                    {ALLOWED_PRODUCT_TYPES.map(pt =>
                      <Option key={pt.value} value={pt.value}>{pt.label}</Option>
                    )}
                  </Select>
                </Form.Item>
             </Col>
           </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="quantity" label="Initial Stock Qty">
                <InputNumber style={{ width: '100%' }} min={0}/>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="price" label="Price" rules={[{ required: true }]}>
                <InputNumber style={{ width: '100%' }} prefix="₹" min={0} />
              </Form.Item>
            </Col>
          </Row>
          <Button type="primary" htmlType="submit" icon={<PlusSquareOutlined />} block>Add Product</Button>
        </Form>
      </Modal>
    </div>
  );
};

export default CreateInvoice;
