import React, { useEffect, useRef, useState } from 'react';
import { Form, Input, Button, Card, Spin, message, Typography } from 'antd';
import { SaveOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { fetchSettings, updateSettings } from '../../api';
import { useKeyboard } from '../../context/useKeyboard';
import styles from './Settings.module.css';

const { Title } = Typography;

// --- Helper functions for caret position in textareas ---
const caretOnFirstLine = (el) => el.value.lastIndexOf('\n', el.selectionStart - 1) === -1;
const caretOnLastLine = (el) => el.value.indexOf('\n', el.selectionStart) === -1;

export default function KeyboardSettingsPage() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // --- Refs for managing focus ---
  const rootRef = useRef(null);
  const elsRef = useRef([]);
  const cursorIndex = useRef(0);

  // Fetch initial settings
  useEffect(() => {
    setLoading(true);
    fetchSettings()
      .then(r => {
        if (r?.data) {
          form.setFieldsValue(r.data);
        }
      })
      .catch(() => message.error('Failed to load settings.'))
      .finally(() => setLoading(false));
  }, [form]);

  // --- Build the list of focusable elements ---
  useEffect(() => {
    if (loading || !rootRef.current) return;
    
    // Find all focusable elements within the form
    elsRef.current = [
      ...rootRef.current.querySelectorAll(
        'input:not([disabled]), textarea:not([disabled]), button:not([disabled])'
      ),
    ];
    // Set initial focus on the first element
    elsRef.current[0]?.focus();
  }, [loading, saving]); // Re-run when loading/saving state changes

  const focusElement = (index) => {
    elsRef.current[index]?.focus();
  };

  const moveFocus = (delta) => {
    if (!elsRef.current.length) return;
    const newIndex = (cursorIndex.current + delta + elsRef.current.length) % elsRef.current.length;
    cursorIndex.current = newIndex;
    focusElement(newIndex);
  };
  
  // --- Restored Keyboard Hook ---
  useKeyboard({
    onKey(e) {
      const activeEl = document.activeElement;
      const tag = activeEl?.tagName;
      
      // Special handling for TextAreas
      if (tag === 'TEXTAREA') {
        if (e.key === 'ArrowUp' && caretOnFirstLine(activeEl)) {
          moveFocus(-1);
          return true;
        }
        if (e.key === 'ArrowDown' && caretOnLastLine(activeEl)) {
          moveFocus(1);
          return true;
        }
        // Let the textarea handle navigation internally if not at the edge
        return false;
      }
      
      // General handling for all other elements
      switch (e.key) {
        case 'ArrowUp':
          moveFocus(-1);
          return true;
        case 'ArrowDown':
          moveFocus(1);
          return true;
        case 'Enter':
          if (activeEl?.type === 'submit') {
            activeEl.click();
          }
          // Note: Antd Form automatically submits on Enter in an input,
          // so we don't need to move focus to the button.
          return true;
        case 'Escape':
          window.history.back();
          return true;
        default:
          return false;
      }
    },
  });

  const onSave = async (values) => {
    setSaving(true);
    try {
      await updateSettings(values);
      message.success('Settings saved successfully!');
    } catch (err) {
      message.error(err.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.pageContainer}>
      <Spin spinning={loading} tip="Loading Settings...">
        <Card>
          <div className={styles.header}>
            <Title level={4} style={{ margin: 0 }}>Company Settings</Title>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => window.history.back()}
            >
              Back to Menu
            </Button>
          </div>
          <p className={styles.subHeader}>
            Use Arrow Up/Down to navigate fields. These details will appear on invoices.
          </p>
          
          <div ref={rootRef}>
            {!loading && (
              <Form form={form} layout="vertical" onFinish={onSave}>
                <Form.Item
                  name="companyName"
                  label="Company Name"
                  rules={[{ required: true, message: 'Company Name is required.' }]}
                >
                  <Input placeholder="e.g., Acme Corp" />
                </Form.Item>
                
                <Form.Item name="gstin" label="GSTIN">
                  <Input placeholder="e.g., 29AAFCC1234A1Z5" />
                </Form.Item>

                <Form.Item name="phoneNo" label="Phone Number">
                  <Input placeholder="e.g., +91 98765 43210" />
                </Form.Item>

                <Form.Item name="address" label="Company Address">
                  <Input.TextArea rows={3} placeholder="Enter the full company address" />
                </Form.Item>

                <Form.Item name="accountDetails" label="Bank Account Details">
                  <Input.TextArea rows={3} placeholder="e.g., Bank Name, Account No, IFSC Code" />
                </Form.Item>

                <Form.Item name="invoiceHeader" label="Custom Invoice Header">
                  <Input.TextArea rows={3} placeholder="Optional text to appear at the top of every invoice" />
                </Form.Item>

                <Form.Item>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={saving}
                    icon={<SaveOutlined />}
                    size="large"
                  >
                    Save Settings
                  </Button>
                </Form.Item>
              </Form>
            )}
          </div>
        </Card>
      </Spin>
    </div>
  );
}
