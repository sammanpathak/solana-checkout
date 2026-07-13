import { useState } from 'react';
import { useSelectedWalletAccount, useWalletAccountTransactionSigner } from '@solana/react';
import { StandardConnect, StandardDisconnect } from '@wallet-standard/core';
import type { UiWallet, UiWalletAccount } from '@wallet-standard/react';
import {
  uiWalletAccountBelongsToUiWallet,
  uiWalletAccountsAreSame,
  useConnect,
  useDisconnect,
} from '@wallet-standard/react';

import { buildSignedTransfer, DEVNET_NETWORK, sendAndConfirmTransaction, shortenAddress, solToLamports } from './lib/solana';

function PhantomConnectButton() {
  const [selectedWalletAccount, setSelectedWalletAccount, wallets] = useSelectedWalletAccount();
  const phantomWallet = wallets.find(wallet => wallet.name.toLowerCase().includes('phantom'));

  if (!phantomWallet) {
    return <p className="wallet-note">Install Phantom to connect your wallet.</p>;
  }

  if (!phantomWallet.features.includes(StandardConnect) || !phantomWallet.features.includes(StandardDisconnect)) {
    return <p className="wallet-note">Phantom is installed but does not expose standard connect features.</p>;
  }

  return (
    <PhantomConnectControl
      selectedWalletAccount={selectedWalletAccount}
      setSelectedWalletAccount={setSelectedWalletAccount}
      wallet={phantomWallet}
    />
  );
}

function PhantomConnectControl({
  selectedWalletAccount,
  setSelectedWalletAccount,
  wallet,
}: {
  selectedWalletAccount: UiWalletAccount | undefined;
  setSelectedWalletAccount: ReturnType<typeof useSelectedWalletAccount>[1];
  wallet: UiWallet;
}) {
  const [isConnecting, connect] = useConnect(wallet);
  const [isDisconnecting, disconnect] = useDisconnect(wallet);

  const connectedAccount =
    selectedWalletAccount && uiWalletAccountBelongsToUiWallet(selectedWalletAccount, wallet)
      ? selectedWalletAccount
      : undefined;

  async function handleConnect() {
    const existingAccounts = [...wallet.accounts];
    const nextAccounts = await connect();

    for (const nextAccount of nextAccounts) {
      if (!existingAccounts.some(existingAccount => uiWalletAccountsAreSame(nextAccount, existingAccount))) {
        setSelectedWalletAccount(nextAccount);
        return;
      }
    }

    if (nextAccounts[0]) {
      setSelectedWalletAccount(nextAccounts[0]);
    }
  }

  async function handleDisconnect() {
    await disconnect();
    setSelectedWalletAccount(undefined);
  }

  return connectedAccount ? (
    <button className="wallet-button" disabled={isDisconnecting} type="button" onClick={handleDisconnect}>
      {isDisconnecting ? 'Disconnecting…' : `Connected ${shortenAddress(connectedAccount.address)}`}
    </button>
  ) : (
    <button className="wallet-button" disabled={isConnecting} type="button" onClick={handleConnect}>
      {isConnecting ? 'Connecting…' : 'Connect Phantom'}
    </button>
  );
}

function PaymentControls({ walletAccount }: { walletAccount: UiWalletAccount }) {
  const transactionSigner = useWalletAccountTransactionSigner(walletAccount, 'solana:devnet');
  const [amountSol, setAmountSol] = useState('0.25');
  const [merchantAddress, setMerchantAddress] = useState('');
  const [status, setStatus] = useState('Ready');
  const [signature, setSignature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const merchantAddressIsReady = merchantAddress.trim().length > 0;
  const paymentReady = Boolean(transactionSigner && merchantAddressIsReady);

  async function pay() {
    const trimmedMerchantAddress = merchantAddress.trim();
    if (!transactionSigner || !trimmedMerchantAddress) return;

    setError(null);
    setSignature(null);

    try {
      const amountLamports = solToLamports(amountSol);
      if (amountLamports <= 0n) {
        throw new Error('Enter a valid SOL amount.');
      }

      setStatus('Signing in Phantom...');
      const { signature: plannedSignature, signedTransaction } = await buildSignedTransfer({
        signer: transactionSigner,
        recipientAddress: trimmedMerchantAddress,
        amountLamports,
      });

      setStatus('Sending to devnet...');
      await sendAndConfirmTransaction(signedTransaction, { commitment: 'confirmed' });
      setSignature(plannedSignature);
      setStatus('Payment confirmed');
    } catch (caughtError) {
      setStatus('Payment failed');
      setError(caughtError instanceof Error ? caughtError.message : 'Failed to send the payment.');
    }
  }

  return (
    <>
      <label className="field">
        <span>Merchant address</span>
        <input
          value={merchantAddress}
          placeholder="Enter your devnet merchant address"
          onChange={event => setMerchantAddress(event.target.value)}
        />
      </label>

      <div className="merchant-row compact">
        <div>
          <span>Your connected address</span>
          <strong>{shortenAddress(walletAccount.address)}</strong>
        </div>
        <button
          className="ghost-button"
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(walletAccount.address);
          }}
        >
          Copy
        </button>
      </div>

      <label className="field">
        <span>Amount in SOL</span>
        <input value={amountSol} inputMode="decimal" placeholder="0.25" onChange={event => setAmountSol(event.target.value)} />
      </label>

      <div className="button-row">
        <button className="primary-button" type="button" disabled={!paymentReady} onClick={pay}>
          Pay merchant
        </button>
      </div>

      <div className="status-chip">
        {merchantAddressIsReady ? `${DEVNET_NETWORK} ready` : 'Set your merchant address to continue'}
      </div>
      <div className="status-chip">{status}</div>
      {signature ? <p className="signature-line">Signature: {signature}</p> : null}
      {error ? <p className="error-banner">{error}</p> : null}
    </>
  );
}

function CheckoutForm() {
  const [selectedWalletAccount] = useSelectedWalletAccount();
  const supportsDevnet = selectedWalletAccount?.chains.includes('solana:devnet') ?? false;

  return (
    <section className="checkout-card">
      <p className="eyebrow">Devnet checkout</p>
      <h1>Connect Phantom and pay the merchant.</h1>
      <p className="hero-text">Enter a merchant address, connect Phantom, and send a devnet transfer from your connected wallet.</p>

      <div className="button-row">
        <PhantomConnectButton />
      </div>

      {!selectedWalletAccount ? <p className="wallet-note">Connect Phantom before paying.</p> : null}
      {selectedWalletAccount && !supportsDevnet ? (
        <p className="wallet-note">Select a Phantom account that supports devnet to continue.</p>
      ) : null}
      {selectedWalletAccount && supportsDevnet ? <PaymentControls walletAccount={selectedWalletAccount} /> : null}
    </section>
  );
}

export default function App() {
  return (
    <main className="page-shell simplified-shell">
      <div className="ambient ambient-a" />
      <div className="ambient ambient-b" />
      <CheckoutForm />
    </main>
  );
}