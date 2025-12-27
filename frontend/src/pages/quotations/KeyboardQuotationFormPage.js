import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import debounce from 'lodash.debounce';
import dayjs from 'dayjs';


// Ant Design Imports
import {
  Form, Input, Button, Select, DatePicker, Card, Col, Row, 
  message, Spin, InputNumber, Modal, Divider, Space
} from 'antd';
import { 
  SaveOutlined, RedoOutlined, PlusOutlined, MinusCircleOutlined, 
} from '@ant-design/icons';


// Local API Imports
import {
  fetchQuotationById, createQuotation, updateQuotation,
  searchProducts, createProduct,
  searchCustomers, createCustomer
} from '../../api';


// Keyboard Navigation Hook
import { useKeyboard } from '../../context/useKeyboard';


const { Option } = Select;


const ALLOWED_PRODUCT_TYPES = ['pc', 'liter', 'meter', 'kg', 'box', 'pack', 'bundle'];


const KeyboardQuotationFormPage = () => {
  const { id: quotationId } = useParams();
  const isEditMode = !!quotationId;
  const [form] = Form.useForm();
  const navigate = useNavigate();


  // --- Refs for Keyboard Navigation ---
  const formContainerRef = useRef(null);
  const focusableElementsRef = useRef([]);


  // State Management
  const [pageLoading, setPageLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [customerOptions, setCustomerOptions] = useState([]);
  const [isSearchingCustomers, setIsSearchingCustomers] = useState(false);
  const [addCustomerModalVisible, setAddCustomerModalVisible] = useState(false);
  const [productOptions, setProductOptions] = useState([]);
  const [isSearchingProducts, setIsSearchingProducts] = useState(false);
  const [addProductModal, setAddProductModal] = useState({ visible: false, fieldIndex: null });
  
  // Watch the dynamic form list to re-scan for focusable elements when it changes
  const itemFields = Form.useWatch('items', form) || [];


  // --- Keyboard Navigation Logic ---
  // Scan for all focusable elements within the form
  useEffect(() => {
    if (formContainerRef.current) {
        const selector = `
            input:not([disabled]), 
            button:not([disabled]), 
            textarea:not([disabled]), 
            .ant-select-selector, 
            [tabindex]:not([tabindex="-1"])`;
            
        const elements = Array.from(formContainerRef.current.querySelectorAll(selector))
            .filter(el => el.offsetParent !== null); // Filter for visible elements
        
        focusableElementsRef.current = elements;
    }
  }, [itemFields, pageLoading, addCustomerModalVisible, addProductModal.visible]); // Re-scan when list or modals change


  const onKey = useCallback((e) => {
    const focusable = focusableElementsRef.current;
    if (!focusable || focusable.length === 0) return false;


    // Helper function to move focus up or down the list of elements
    const moveFocus = (offset) => {
        const active = document.activeElement;
        // Find index of the currently focused element (or its container)
        const currentIndex = focusable.findIndex(el => el === active || el.contains(active));


        if (currentIndex === -1) {
            // If nothing is focused, focus the first element
            focusable[0]?.focus();
        } else {
            const nextIndex = (currentIndex + offset + focusable.length) % focusable.length;
            focusable[nextIndex]?.focus();
        }
        e.preventDefault(); // Prevent default arrow key behavior (like scrolling)
        return true; // Consume the key event
    };


    switch (e.key) {
      case 'Escape':
        navigate(-1);
        return true; // Consume the key event
      
      case 'ArrowDown':
        return moveFocus(1); // Move focus to the next element
        
      case 'ArrowUp':
        return moveFocus(-1); // Move focus to the previous element


      default:
        return false; // Do not consume other keys
    }
  }, [navigate]);


  useKeyboard({ onKey });



  // --- Debounced Search Handlers (Original Logic) ---
  const debouncedCustomerSearch = useCallback(
    debounce((query) => {
      if (!query) return setCustomerOptions([]);
      setIsSearchingCustomers(true);
      searchCustomers(query)
        .then(res => setCustomerOptions(res.data))
        .catch(() => setCustomerOptions([]))
        .finally(() => setIsSearchingCustomers(false));
    }, 500),
    []
  );


  const debouncedProductSearch = useCallback(
    debounce((query) => {
      if (!query) return setProductOptions([]);
      setIsSearchingProducts(true);
      searchProducts(query)
        .then(res => setProductOptions(res.data))
        .catch(() => setProductOptions([]))
        .finally(() => setIsSearchingProducts(false));
    }, 500),
    []
  );


  // --- Data Fetching and Initialization (Original Logic) ---
  useEffect(() => {
    if (isEditMode) {
      setPageLoading(true);
      fetchQuotationById(quotationId)
        .then(res => {
          const data = res.data;
          if (data.customerDetails) setCustomerOptions([data.customerDetails]);
          if (data.items) setProductOptions(data.items.map(item => ({...item, _id: item.productId})));
          
          form.setFieldsValue({
            ...data,
            customerId: data.customerId,
            quotationDate: dayjs(data.quotationDate),
          });
        })
        .catch(() => message.error('Failed to load quotation data.'))
        .finally(() => setPageLoading(false));
    } else {
        form.setFieldsValue({
            quotationDate: dayjs(),
            items: [{}],
        });
    }
  }, [quotationId, isEditMode, form]);


  // --- Event Handlers (Original Logic) ---
  const handleCustomerSelect = (value, option) => {
    form.setFieldsValue({
        customerDetails: {
            name: option.children,
            gstNo: option.gstno,
            address: option.address,
            phoneNo: option.phoneno,
        }
    });
  };


  const handleProductSelect = (value, option, fieldIndex) => {
    const currentItems = form.getFieldValue('items');
    currentItems[fieldIndex] = {
      ...currentItems[fieldIndex],
      productId: option.value,
      productName: option.children,
      hsnCode: option.hsncode,
      pricePerUnit: option.price,
      productType: option.producttype || 'pc',
    };
    form.setFieldsValue({ items: [...currentItems] });
  };
  
  const handleAddCustomer = async (values) => {
    try {
      const res = await createCustomer(values);
      const newCustomer = res.data;
      setCustomerOptions(prev => [...prev, newCustomer]);
      form.setFieldsValue({ customerId: newCustomer._id });
      handleCustomerSelect(null, { 
          children: newCustomer.customerName, 
          gstno: newCustomer.gstNo,
          address: newCustomer.address,
          phoneno: newCustomer.phoneNo
      });
      message.success('Customer added!');
      setAddCustomerModalVisible(false);
    } catch (error) {
      message.error('Failed to add customer.');
    }
  };


  const handleAddProduct = async (values) => {
    try {
      const res = await createProduct(values);
      const newProduct = res.data;
      setProductOptions(prev => [...prev, newProduct]);
      
      const { fieldIndex } = addProductModal;
      handleProductSelect(null, {
          value: newProduct._id,
          children: newProduct.productName,
          hsncode: newProduct.hsnCode,
          price: newProduct.price,
          producttype: newProduct.productType
      }, fieldIndex);
      
      message.success('Product added successfully!');
      setAddProductModal({ visible: false, fieldIndex: null });
    } catch (error) {
      message.error('Failed to add product.');
    }
  };


  const onFinish = async (values) => {
    setSubmitting(true);
    const payload = { ...values };
    try {
      if (isEditMode) {
        await updateQuotation(quotationId, payload);
        message.success('Quotation updated successfully!');
      } else {
        const newId = `QUOT-${Date.now()}`;
        await createQuotation({ ...payload, _id: newId });
        message.success('Quotation created successfully!');
      }
      navigate('/quotations');
    } catch (error) {
      message.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };


  if (pageLoading) return <Card><Spin /></Card>;


  // --- Render (Original Logic with formContainerRef added) ---
  const renderAddDropdownFooter = (handler, text) => (
      <Button icon={<PlusOutlined />} type="text" onClick={handler} block style={{textAlign: 'center'}}>
        {text}
      </Button>
  );


  return (
    <>
      <div ref={formContainerRef}>
        <Card title={isEditMode ? `Edit Quotation` : 'Create New Quotation'}>
           <Form form={form} layout="vertical" onFinish={onFinish}>
            <Row gutter={24}>
              <Col xs={24} md={12}>
                <Form.Item label="Customer" name="customerId" rules={[{ required: true, message: 'Please select a customer.' }]}>
                  <Select
                    showSearch
                    placeholder="Search by customer name..."
                    onSearch={debouncedCustomerSearch}
                    onSelect={handleCustomerSelect}
                    loading={isSearchingCustomers}
                    filterOption={false}
                    notFoundContent={isSearchingCustomers ? <Spin size="small" /> : 'No customer found'}
                    dropdownRender={menu => (
                      <>
                        {menu}
                        <Divider style={{ margin: '8px 0' }} />
                        {renderAddDropdownFooter(() => setAddCustomerModalVisible(true), 'Add New Customer')}
                      </>
                    )}
                  >
                    {customerOptions.map(c => (
                      <Option key={c._id} value={c._id} {...c}>{c.customerName}</Option>
                    ))}
                  </Select>
                </Form.Item>
                <Form.Item name={['customerDetails', 'name']} hidden><Input /></Form.Item>
                <Form.Item name={['customerDetails', 'gstNo']} hidden><Input /></Form.Item>
                <Form.Item name={['customerDetails', 'address']} hidden><Input /></Form.Item>
                <Form.Item name={['customerDetails', 'phoneNo']} hidden><Input /></Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="quotationDate" label="Quotation Date" rules={[{ required: true }]}>
                  <DatePicker format="DD-MM-YYYY" style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>
          
            <Divider>Products / Items</Divider>


            <Form.List name="items">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name, ...restField }, index) => (
                    <Card key={key} size="small" style={{ marginBottom: 16, background: '#fafafa' }}>
                      <Row gutter={16} align="bottom">
                        <Col xs={24} md={12}>
                           <Form.Item {...restField} label="Product" name={[name, 'productId']} rules={[{ required: true, message: 'Select a product'}]}>
                            <Select
                              showSearch
                              placeholder="Search products..."
                              onSearch={debouncedProductSearch}
                              onSelect={(val, opt) => handleProductSelect(val, opt, index)}
                              loading={isSearchingProducts}
                              filterOption={false}
                              notFoundContent={isSearchingProducts ? <Spin size="small" /> : 'No product found'}
                              dropdownRender={menu => (
                                <>
                                  {menu}
                                  <Divider style={{ margin: '8px 0' }} />
                                  {renderAddDropdownFooter(() => setAddProductModal({visible: true, fieldIndex: index}), 'Add New Product')}
                                </>
                              )}
                            >
                              {productOptions.map(p => (
                                <Option key={p._id} value={p._id} {...p}>{p.productName}</Option>
                              ))}
                            </Select>
                           </Form.Item>
                        </Col>
                        <Col xs={12} md={6}>
                          <Form.Item {...restField} label="Unit Type" name={[name, 'productType']} initialValue="pc">
                              <Select style={{width: '100%'}} options={ALLOWED_PRODUCT_TYPES.map(t => ({label: t, value: t}))} />
                          </Form.Item>
                        </Col>
                          <Col xs={12} md={6}>
                          <Form.Item {...restField} label="Price/Unit" name={[name, 'pricePerUnit']} rules={[{ required: true }]}>
                              <InputNumber placeholder="Price" prefix="₹" style={{ width: '100%' }} />
                          </Form.Item>
                        </Col>
                        <Col xs={24} md={2} style={{ textAlign: 'center' }}>
                           <Button danger icon={<MinusCircleOutlined />} onClick={() => remove(name)} />
                        </Col>
                      </Row>
                      <Form.Item {...restField} name={[name, 'productName']} hidden><Input /></Form.Item>
                      <Form.Item {...restField} name={[name, 'hsnCode']} hidden><Input /></Form.Item>
                    </Card>
                  ))}
                  <Form.Item>
                    <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                      Add Item
                    </Button>
                  </Form.Item>
                </>
              )}
            </Form.List>


            <Divider />
          
            <Form.Item>
              <Space>
                <Button type="primary" htmlType="submit" loading={submitting} icon={<SaveOutlined />} size="large">
                  {isEditMode ? 'Update Quotation' : 'Save Quotation'}
                </Button>
                <Button onClick={() => form.resetFields()} icon={<RedoOutlined />} size="large">
                  Reset
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Card>
      </div>


      {/* --- Modals (Original Logic) --- */}
      <Modal title="Add New Customer" open={addCustomerModalVisible} onCancel={() => setAddCustomerModalVisible(false)} footer={null} destroyOnClose>
         <Form layout="vertical" onFinish={handleAddCustomer}>
          <Form.Item name="customerName" label="Customer Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="gstNo" label="GST No."><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="phoneNo" label="Phone No."><Input /></Form.Item></Col>
          </Row>
          <Form.Item name="address" label="Address"><Input.TextArea /></Form.Item>
          <Button type="primary" htmlType="submit" block>Save Customer</Button>
        </Form>
      </Modal>


      <Modal title="Add New Product" open={addProductModal.visible} onCancel={() => setAddProductModal({ visible: false, fieldIndex: null })} footer={null} destroyOnClose>
         <Form layout="vertical" onFinish={handleAddProduct} initialValues={{ productType: 'pc', price: 0 }}>
          <Form.Item name="productName" label="Product Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Row gutter={16}>
             <Col span={12}><Form.Item name="hsnCode" label="HSN Code"><Input /></Form.Item></Col>
             <Col span={12}>
                <Form.Item name="productType" label="Unit Type">
                    <Select options={ALLOWED_PRODUCT_TYPES.map(t => ({label: t, value: t}))} />
                </Form.Item>
             </Col>
          </Row>
          <Form.Item name="price" label="Price" rules={[{ required: true }]}>
            <InputNumber style={{ width: '100%' }} prefix="₹" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block>Save Product</Button>
        </Form>
      </Modal>
    </>
  );
};


export default KeyboardQuotationFormPage;
