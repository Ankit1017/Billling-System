// AppLayout.jsx

import React, { useState, useEffect, useRef } from 'react';
import { Layout, Menu, Typography, ConfigProvider, theme, Switch, Drawer, Button, Tooltip } from 'antd';
import {
  DashboardOutlined, FileDoneOutlined, CalculatorOutlined, SolutionOutlined,
  ShoppingCartOutlined, UserOutlined, PercentageOutlined, SettingOutlined,
  BookOutlined, AppstoreAddOutlined, MenuOutlined, SunOutlined, MoonOutlined, CodeOutlined,
} from '@ant-design/icons';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import styles from './AppLayout.module.css';

// Destructure components from Ant Design for cleaner usage
const { Sider, Content, Header } = Layout;
const { Title } = Typography;
const { defaultAlgorithm, darkAlgorithm } = theme;

// --- Data Constants ---
// Menu items are defined as a constant array of objects.
// This separates the navigation data from the component's rendering logic.
const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: <Link to="/">Dashboard</Link> },
  { key: '/invoices', icon: <FileDoneOutlined />, label: <Link to="/invoices">Invoices</Link> },
  { key: '/estimated-invoices', icon: <CalculatorOutlined />, label: <Link to="/estimated-invoices">Estimated Invoices</Link> },
  { key: '/quotations', icon: <SolutionOutlined />, label: <Link to="/quotations">Quotation</Link> },
  { key: '/ledger', icon: <BookOutlined />, label: <Link to="/ledger">Sales Book</Link> },
  { key: '/products', icon: <ShoppingCartOutlined />, label: <Link to="/products">Products</Link> },
  { key: '/customers', icon: <UserOutlined />, label: <Link to="/customers">Customers</Link> },
  { key: '/taxes', icon: <PercentageOutlined />, label: <Link to="/taxes">Taxes</Link> },
  { key: '/settings', icon: <SettingOutlined />, label: <Link to="/settings">Settings</Link> },
];

// --- Custom Hooks for Logic Encapsulation ---

/**
 * Custom hook to manage responsive state.
 * @returns {boolean} - True if the viewport is considered mobile size.
 */
const useResponsive = () => {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return isMobile;
};

/**
 * Custom hook to manage keyboard navigation mode.
 * @returns {object} - Contains keyboard mode state and a toggle function.
 */
const useKeyboardMode = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const lastNormalPath = useRef('/'); // Remembers the last non-keyboard path

  const isCurrentlyInKeyboardPath = location.pathname.startsWith('/keyboard');
  
  // Update ref with the last valid path when not in keyboard mode
  useEffect(() => {
    if (!isCurrentlyInKeyboardPath) {
      lastNormalPath.current = location.pathname;
    }
  }, [location.pathname, isCurrentlyInKeyboardPath]);

  // Handler to switch between keyboard and normal modes
  const handleKeyboardModeChange = (checked) => {
    if (checked) {
      navigate('/keyboard'); // Enter keyboard mode
    } else {
      navigate(lastNormalPath.current || '/'); // Exit and return to the last page
    }
  };

  return { 
    isKeyboardMode: isCurrentlyInKeyboardPath, 
    handleKeyboardModeChange 
  };
};

// --- Child Components ---

/**
 * Renders the content of the Sider/Drawer menu.
 * Extracted to a separate component to improve readability and separation of concerns.
 */
const MenuContent = ({ collapsed, theme, currentPath, onItemClick }) => (
  <>
    <div className={styles.logoContainer}>
      <AppstoreAddOutlined className={styles.logoIcon} />
      {!collapsed && <Title level={4} className={styles.logoTitle}>Billing System</Title>}
    </div>
    <Menu
      theme={theme}
      selectedKeys={[currentPath]}
      mode="inline"
      items={menuItems}
      className={styles.menu}
      onClick={onItemClick}
    />
  </>
);

// --- Main Layout Component ---

/**
 * AppLayout component provides the main structure for the application,
 * including the header, sider, and content area. It handles theme switching,
 * responsive behavior, and keyboard mode.
 */
const AppLayout = ({ children }) => {
  const location = useLocation();
  const isMobile = useResponsive();
  const { isKeyboardMode, handleKeyboardModeChange } = useKeyboardMode();

  const [collapsed, setCollapsed] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  
  // Effect to automatically collapse the Sider on mobile viewports
  useEffect(() => {
    if (isMobile) {
      setCollapsed(true);
    }
  }, [isMobile]);

  // Event handlers for theme and drawer visibility
  const handleThemeChange = (checked) => setIsDarkMode(checked);
  const showDrawer = () => setDrawerVisible(true);
  const onDrawerClose = () => setDrawerVisible(false);

  // Flags to simplify conditional rendering in the JSX
  const showDesktopSider = !isMobile && !isKeyboardMode;
  const showMobileDrawer = isMobile && !isKeyboardMode;

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? darkAlgorithm : defaultAlgorithm,
        token: { colorPrimary: '#1677ff' },
      }}
    >
      <Layout className={`${styles.appLayout} ${isDarkMode ? 'darkTheme' : 'lightTheme'}`}>
        
        {/* Sider for Desktop (Hidden on mobile and in keyboard mode) */}
        {showDesktopSider && (
          <Sider
            collapsible
            collapsed={collapsed}
            onCollapse={setCollapsed}
            className={`${styles.sider} ${collapsed ? styles.siderCollapsed : ''}`}
            width={250}
            theme={isDarkMode ? "dark" : "light"}
          >
            <MenuContent
              collapsed={collapsed}
              theme={isDarkMode ? "dark" : "light"}
              currentPath={location.pathname}
            />
          </Sider>
        )}

        {/* Drawer for Mobile (Hidden in keyboard mode) */}
        {showMobileDrawer && (
          <Drawer
            title="Menu"
            placement="left"
            onClose={onDrawerClose}
            open={drawerVisible}
            bodyStyle={{ padding: 0 }}
            className="mobile-nav-drawer"
          >
            <MenuContent
              collapsed={false} // Drawer is never in a "collapsed" state
              theme={isDarkMode ? "dark" : "light"}
              currentPath={location.pathname}
              onItemClick={onDrawerClose} // Close drawer on item click
            />
          </Drawer>
        )}

        <Layout>
          <Header className={styles.header}>
            <div className={styles.headerLeft}>
              {/* Show menu button only on mobile and when not in keyboard mode */}
              {showMobileDrawer && (
                  <Button
                    type="text"
                    icon={<MenuOutlined className={styles.headerIcon} />}
                    onClick={showDrawer}
                    className={styles.mobileMenuButton}
                  />
              )}
            </div>

            <div className={styles.headerRight}>
              <Tooltip title="Toggle Keyboard Mode">
                <Switch
                  checkedChildren={<CodeOutlined />}
                  unCheckedChildren={<CodeOutlined />}
                  checked={isKeyboardMode}
                  onChange={handleKeyboardModeChange}
                />
              </Tooltip>
              <Tooltip title={`Switch to ${isDarkMode ? 'Light' : 'Dark'} Mode`}>
                <Switch
                  checkedChildren={<MoonOutlined />}
                  unCheckedChildren={<SunOutlined />}
                  checked={isDarkMode}
                  onChange={handleThemeChange}
                />
              </Tooltip>
            </div>
          </Header>
          
          <Content className={styles.content}>
            <div className={styles.contentWrapper}>
              {children}
            </div>
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
};

export default AppLayout;
