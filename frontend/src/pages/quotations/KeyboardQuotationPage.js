import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, List, Typography, Spin, message} from 'antd';
import { FileTextOutlined, PlusCircleOutlined, EditOutlined, EyeOutlined } from '@ant-design/icons';
import { useKeyboard } from '../../context/useKeyboard';
import { fetchQuotations } from '../../api';
import styles from './Keyboard.module.css'; // Use the same CSS module

const { Title, Text, Paragraph } = Typography;

const KeyboardQuotationPage = () => {
  const [pageState, setPageState] = useState('MAIN_MENU');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedQuotation, setSelectedQuotation] = useState(null);
  const navigate = useNavigate();

  // --- Data Fetching (triggered by state change) ---
  useEffect(() => {
    if (pageState === 'QUOTATION_LIST') {
      setLoading(true);
      fetchQuotations()
        .then(res => setQuotations(res.data))
        .catch(() => message.error('Failed to load quotations.'))
        .finally(() => setLoading(false));
    }
  }, [pageState]);

  // --- Keyboard Handler Logic ---
  const onKey = useCallback((e) => {
    let handled = true;
    switch (e.key) {
      case 'ArrowUp':
        if (pageState === 'MAIN_MENU' || pageState === 'QUOTATION_ACTIONS') {
          setSelectedIndex(prev => (prev === 0 ? 1 : 0));
        } else if (pageState === 'QUOTATION_LIST' && quotations.length > 0) {
          setSelectedIndex(prev => (prev - 1 + quotations.length) % quotations.length);
        }
        break;

      case 'ArrowDown':
        if (pageState === 'MAIN_MENU' || pageState === 'QUOTATION_ACTIONS') {
          setSelectedIndex(prev => (prev === 0 ? 1 : 0));
        } else if (pageState === 'QUOTATION_LIST' && quotations.length > 0) {
          setSelectedIndex(prev => (prev + 1) % quotations.length);
        }
        break;

      case 'Enter':
        if (pageState === 'MAIN_MENU') {
          if (selectedIndex === 0) {
            setPageState('QUOTATION_LIST');
            setSelectedIndex(0);
          } else {
            navigate('new');
          }
        } else if (pageState === 'QUOTATION_LIST' && quotations[selectedIndex]) {
          setSelectedQuotation(quotations[selectedIndex]);
          setPageState('QUOTATION_ACTIONS');
          setSelectedIndex(0);
        } else if (pageState === 'QUOTATION_ACTIONS' && selectedQuotation) {
          if (selectedIndex === 0) {
            navigate(`edit/${selectedQuotation._id}`);
          } else {
            navigate(`view/${selectedQuotation._id}`);
          }
        }
        break;

      case 'Escape':
        if (pageState === 'QUOTATION_LIST') {
          setPageState('MAIN_MENU');
          setSelectedIndex(0);
        } else if (pageState === 'QUOTATION_ACTIONS') {
          setPageState('QUOTATION_LIST');
          setSelectedIndex(quotations.findIndex(q => q._id === selectedQuotation._id) || 0);
          setSelectedQuotation(null);
        } else {
          navigate(-1);
        }
        break;
      
      default:
        handled = false;
    }
    if (handled) e.preventDefault();
  }, [pageState, selectedIndex, quotations, navigate, selectedQuotation]);

  useKeyboard({ onKey });

  // --- Render Logic ---
  const renderMainMenu = () => (
    <Card>
      <Title level={3} style={{ textAlign: 'center', marginBottom: '24px' }}>Quotations Menu</Title>
      <List>
        <List.Item className={selectedIndex === 0 ? styles.activeListItem : styles.listItem}>
          <List.Item.Meta
            avatar={<FileTextOutlined style={{ fontSize: '24px' }} />}
            title={<Title level={5}>View All Quotations</Title>}
            description="Browse, view, or edit existing quotations."
          />
        </List.Item>
        <List.Item className={selectedIndex === 1 ? styles.activeListItem : styles.listItem}>
          <List.Item.Meta
            avatar={<PlusCircleOutlined style={{ fontSize: '24px' }} />}
            title={<Title level={5}>Create a New Quotation</Title>}
            description="Start a new quotation from scratch."
          />
        </List.Item>
      </List>
    </Card>
  );

  const renderQuotationList = () => (
    <Card>
      <div className={styles.listHeader}>
        <Title level={4}>All Quotations</Title>
        <Text type="secondary">Press Esc to go back</Text>
      </div>
      {loading ? <div style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" /></div> :
      <List
        itemLayout="horizontal"
        dataSource={quotations}
        renderItem={(item, index) => (
          <List.Item className={index === selectedIndex ? styles.activeListItem : styles.listItem}>
            <List.Item.Meta
              title={<Text strong>{`#${item._id} - ${item.customerDetails?.name || 'N/A'}`}</Text>}
              description={`Date: ${new Date(item.quotationDate).toLocaleDateString('en-IN')}`}
            />
          </List.Item>
        )}
      />
      }
    </Card>
  );

  const renderQuotationActions = () => (
    <Card>
      <Title level={4} style={{ marginBottom: '4px' }}>Quotation: #{selectedQuotation?._id}</Title>
      <Paragraph type="secondary">Customer: {selectedQuotation?.customerDetails?.name}</Paragraph>
      <List>
        <List.Item className={selectedIndex === 0 ? styles.activeListItem : styles.listItem}>
          <List.Item.Meta avatar={<EditOutlined />} title="Edit Quotation" />
        </List.Item>
        <List.Item className={selectedIndex === 1 ? styles.activeListItem : styles.listItem}>
          <List.Item.Meta avatar={<EyeOutlined />} title="View PDF" />
        </List.Item>
      </List>
    </Card>
  );

  const renderContent = () => {
    switch (pageState) {
      case 'QUOTATION_LIST': return renderQuotationList();
      case 'QUOTATION_ACTIONS': return renderQuotationActions();
      default: return renderMainMenu();
    }
  };

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.mainContainer}>
        {renderContent()}
        <div className={styles.footer}>
          Use <Text code>↑</Text> / <Text code>↓</Text> to navigate, <Text code>Enter</Text> to select, <Text code>Esc</Text> to go back.
        </div>
      </div>
    </div>
  );
};

export default KeyboardQuotationPage;
