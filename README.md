# Solana Checkout

A minimal devnet checkout that connects Phantom, lets the user enter a merchant address, and sends a real SOL transfer using `@solana/kit`.

## What it does

- Connects Phantom from a visible wallet button.
- Lets the user enter a merchant address and transfer amount.
- Shows the connected Phantom address as the payer address.
- Sends a devnet transfer directly to the entered merchant address.

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the app:

   ```bash
   npm run dev
   ```

3. Open the local Vite URL shown in the terminal.

## Notes

- The app uses devnet RPC endpoints.
- Users must have Phantom installed and connected.
- Use only a devnet wallet address for the merchant.