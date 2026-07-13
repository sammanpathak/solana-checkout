import {
  address,
  appendTransactionMessageInstruction,
  assertIsTransactionWithBlockhashLifetime,
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  createTransactionMessage,
  getSignatureFromTransaction,
  lamports,
  pipe,
  sendAndConfirmTransactionFactory,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
} from '@solana/kit';
import { getTransferSolInstruction } from '@solana-program/system';

export const DEVNET_NETWORK = 'devnet';
export const rpc = createSolanaRpc('https://api.devnet.solana.com');
export const rpcSubscriptions = createSolanaRpcSubscriptions('wss://api.devnet.solana.com');
export const sendAndConfirmTransaction = sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions });

export function solToLamports(amount: string) {
  const parsed = Number.parseFloat(amount);
  if (Number.isNaN(parsed) || parsed <= 0) return 0n;
  return BigInt(Math.round(parsed * 1_000_000_000));
}

export function shortenAddress(value: string) {
  return `${value.slice(0, 4)}…${value.slice(-4)}`;
}

export async function buildSignedTransfer(params: {
  signer: Parameters<typeof setTransactionMessageFeePayerSigner>[0];
  recipientAddress: string;
  amountLamports: bigint;
}) {
  const { value: latestBlockhash } = await rpc.getLatestBlockhash({ commitment: 'confirmed' }).send();

  const transactionMessage = pipe(
    createTransactionMessage({ version: 'legacy' }),
    (message) => setTransactionMessageFeePayerSigner(params.signer, message),
    (message) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, message),
    (message) =>
      appendTransactionMessageInstruction(
        getTransferSolInstruction({
          source: params.signer,
          destination: address(params.recipientAddress),
          amount: lamports(params.amountLamports),
        }),
        message,
      ),
  );

  const signedTransaction = await signTransactionMessageWithSigners(transactionMessage);
  assertIsTransactionWithBlockhashLifetime(signedTransaction);

  return {
    signature: getSignatureFromTransaction(signedTransaction),
    signedTransaction,
  };
}