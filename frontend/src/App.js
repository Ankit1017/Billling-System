import React from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import { ConfigProvider, theme } from 'antd';
import { KeyboardProvider } from './context/KeyboardProvider';
import AppLayout from './components/AppLayout';
import AppRoutes from './routes/AppRoutes'; // Import the main routes component

const App = () => {
  return (
    <KeyboardProvider>
      <ConfigProvider theme={{ algorithm: theme.darkAlgorithm }}>
        <Router>
          <AppLayout>
            <AppRoutes /> 
          </AppLayout>
        </Router>
      </ConfigProvider>
    </KeyboardProvider>
  );
};

export default App;
