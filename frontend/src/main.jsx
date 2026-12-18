import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PublicClientApplication } from '@azure/msal-browser';
import { MsalProvider } from '@azure/msal-react';
import { msalConfig } from './authConfig';
import App from './App';
import './index.css';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from '@/components/ui/ui';
import { DialogHost } from './components/dialogs/DialogHost';

const msalInstance = new PublicClientApplication(msalConfig);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MsalProvider instance={msalInstance}>
      <AuthProvider>
        <ToastProvider>
          <App />          
          <DialogHost />
        </ToastProvider>        
      </AuthProvider>
    </MsalProvider>
  </StrictMode>
);
