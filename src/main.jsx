import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ConfigProvider } from './lib/ConfigContext.jsx';
import { AuthProvider } from './lib/AuthContext.jsx';
import './styles/tokens.css';
import './styles/app.css';
import './styles/host.css';
// Last on purpose: media queries add no specificity, so the mobile layer
// only wins if it is loaded after the component layers it overrides.
import './styles/responsive.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ConfigProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ConfigProvider>
    </BrowserRouter>
  </React.StrictMode>
);
