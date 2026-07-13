import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';
import { SelectedWalletAccountContextProvider } from '@solana/react';
import type { UiWallet } from '@wallet-standard/react';

const STORAGE_KEY = 'solana-checkout:selected-wallet-account';

const stateSync = {
  deleteSelectedWallet: () => window.localStorage.removeItem(STORAGE_KEY),
  getSelectedWallet: () => window.localStorage.getItem(STORAGE_KEY),
  storeSelectedWallet: (accountKey: string) => window.localStorage.setItem(STORAGE_KEY, accountKey),
};

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <SelectedWalletAccountContextProvider
      filterWallets={(wallet: UiWallet) => wallet.name.toLowerCase().includes('phantom')}
      stateSync={stateSync}
    >
      <App />
    </SelectedWalletAccountContextProvider>
  </React.StrictMode>,
);