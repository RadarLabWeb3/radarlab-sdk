import { Connection, Transaction, VersionedTransaction, type PublicKey, type SendOptions } from '@solana/web3.js';
import type { Adapter } from '@solana/wallet-adapter-base';
import { SolanaMobileWalletAdapter } from '@solana-mobile/wallet-adapter-mobile';
import { bs58 } from '@coral-xyz/anchor/dist/cjs/utils/bytes';
import { createRpcTransport, loadRpc } from './rpcTransport';

type Tx = Transaction | VersionedTransaction;
export type TransactionWallet = {
  publicKey: PublicKey;
  name?: string;
  adapter?: Adapter;
  signTransaction?: <T extends Tx>(transaction: T) => Promise<T>;
  sendTransaction?: (transaction: Tx, connection: Connection, options?: SendOptions) => Promise<string>;
  signAndSendTransaction?: (transaction: Tx, options: SendOptions) => Promise<string | { signature: string }>;
};

export function transactionErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (Array.isArray(error)) return error.map(transactionErrorMessage).join(', ');
  if (error && typeof error === 'object') return Object.entries(error)
    .map(([key, value]) => `${key}: ${transactionErrorMessage(value)}`).join('; ') || '未知交易错误';
  return error == null ? '未知交易错误' : String(error);
}

// Wallets that declare no v0 support receive legacy messages. (TokenPocket iOS declares legacy/0/1 and fails
// identically for both, so it is not special-cased.)
export function legacyOnlyWallet(wallet: Pick<TransactionWallet, 'name' | 'adapter'>): boolean {
  const versions = wallet.adapter?.supportedTransactionVersions;
  return !!versions && !versions.has(0);
}

// Wallet cancellations are the user's decision, not a fault. Structured codes come first:
// Wallet Standard `WALLET_STANDARD_ERROR__USER__REQUEST_REJECTED`, the EIP-1193 style 4001 used by Phantom and most
// injected wallets, and the Mobile Wallet Adapter's ERROR_AUTHORIZATION_FAILED / ERROR_NOT_SIGNED. wallet-adapter wraps
// the wallet's error as `.error` (standard errors chain through `.cause`), so the chain is inspected. Wallets that send
// no code (TokenPocket answers a bare "Cancel") fall back to the message.
const REJECTED_CODES = new Set<unknown>([4001, '4001', 'ACTION_REJECTED', 4001000]);
const MWA_REJECTED_CODES = new Set<unknown>([-1, -3]);
const REJECTION = /^\s*cancel(l?ed)?\.?\s*$|user (rejected|declined|denied|cancel)|rejected (the )?(request|transaction)|(transaction|request|signature) (was )?(rejected|cancel|declined)|cancel+ed by (the )?user|用户(拒绝|取消)/i;
export function userRejected(error: unknown, depth = 0): boolean {
  if (!error || typeof error !== 'object' || depth > 3) return false;
  const { code, name, message, error: inner, cause } = error as { code?: unknown; name?: unknown; message?: unknown; error?: unknown; cause?: unknown };
  if (REJECTED_CODES.has(code)) return true;
  if (name === 'SolanaMobileWalletAdapterProtocolError' && MWA_REJECTED_CODES.has(code)) return true;
  if (typeof name === 'string' && /UserRejected|UserCancel/i.test(name)) return true;
  if (typeof message === 'string' && REJECTION.test(message)) return true;
  return userRejected(inner, depth + 1) || userRejected(cause, depth + 1);
}
export const REJECTED_NOTICE = '已在钱包中取消，交易未发送。';
/** The user declined to continue from the low-balance prompt; nothing was sent. */
export class TransactionCancelled extends Error {}
/** A simulation failure caused by the fee payer's SOL: fee, rent, or a system transfer out of the wallet. */
export function insufficientSol(err: unknown, logs: string[] | null | undefined): boolean {
  if (err === 'InsufficientFundsForFee' || err === 'AccountNotFound') return true;
  if (err && typeof err === 'object' && 'InsufficientFundsForRent' in err) return true;
  return !!logs?.some(line => /insufficient lamports/i.test(line));
}
export function failureNotice(error: unknown): string {
  return userRejected(error) ? REJECTED_NOTICE : transactionErrorMessage(error);
}

export function isLocal(endpoint: string) {
  const host = new URL(endpoint).hostname.toLowerCase().replace(/\.$/, '');
  return host === 'localhost' || host === 'local' || host.endsWith('.localhost') || host.endsWith('.local') || host === '[::1]' || host === '0.0.0.0'
    || (/^\d+\.\d+\.\d+\.\d+$/.test(host) && /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host));
}

// Transaction requests stay on this endpoint, even when page reads use preset failover. A preset keeps
// its 5 s deadline unless the user entered that URL as their own endpoint.
function httpConnection(connection: Connection) {
  return new Connection(connection.rpcEndpoint, { commitment: 'confirmed', disableRetryOnRateLimit: true,
    fetch: createRpcTransport(connection.rpcEndpoint, () => {}, fetch, true, undefined, !loadRpc().customSelected) });
}

function temporary(error: unknown) {
  return error instanceof TypeError || (error instanceof Error && (error.name === 'AbortError'
    || /^(RPC timeout \(5s\)|RPC temporarily unavailable|RPC HTTP (408|429|5\d\d))$/.test(error.message)));
}

function signatureOf(value: unknown) {
  if (typeof value === 'string') {
    try { if (bs58.decode(value).length === 64) return value; } catch { /* Report the wallet response, never guess another encoding. */ }
  }
  throw Error('钱包未返回有效交易签名，请在钱包中核查交易状态');
}

export async function submitTransaction(connection: Connection, wallet: TransactionWallet, transaction: Tx, check = () => {}): Promise<string> {
  check();
  const payer = transaction instanceof VersionedTransaction ? transaction.message.staticAccountKeys[0] : transaction.feePayer;
  if (!payer?.equals(wallet.publicKey)) throw Error('钱包或节点已切换，请重新操作');
  if (isLocal(connection.rpcEndpoint)) {
    if (!wallet.signTransaction) throw Error('当前钱包不支持签名交易');
    const signed = await wallet.signTransaction(transaction);
    check();
    const bytes = signed instanceof VersionedTransaction ? signed.signatures[0] : signed.signature;
    if (!bytes || !bytes.some(byte => byte !== 0)) throw Error('钱包未返回有效交易签名，请在钱包中核查交易状态');
    const signature = signatureOf(bs58.encode(bytes));
    try {
      return signatureOf(await httpConnection(connection).sendRawTransaction(signed.serialize(), { skipPreflight: false, preflightCommitment: 'confirmed', maxRetries: 3 }));
    } catch (error) {
      // A lost HTTP response does not mean the signed transaction was rejected.
      if (temporary(error)) return signature;
      throw error;
    }
  }

  // Never pass `maxRetries` to a wallet: TokenPocket iOS converts it with BigInt() before JSON-encoding its
  // bridge message and every send fails with "JSON.stringify cannot serialize BigInt". The wallet's node
  // keeps its default rebroadcast behaviour; confirmation is still polled here.
  const options = { skipPreflight: true };
  if (wallet.signAndSendTransaction) {
    const result = await wallet.signAndSendTransaction(transaction, options);
    return signatureOf(typeof result === 'string' ? result : result?.signature);
  }
  if (!wallet.sendTransaction || !wallet.adapter) throw Error('当前钱包不支持发送交易');
  const adapter = wallet.adapter;
  if ('standard' in adapter && adapter.standard) {
    const account = adapter.wallet.accounts.find(account => account.address === wallet.publicKey.toBase58());
    if (!('solana:signAndSendTransaction' in adapter.wallet.features) || !account?.features.includes('solana:signAndSendTransaction'))
      throw Error('当前钱包不支持发送交易');
  }
  // Both Standard and Mobile adapters can silently sign and broadcast through RPC.
  const walletConnection = new Proxy(connection, { get(target, property) {
    if (property === 'sendTransaction' || property === 'sendRawTransaction') return () => { throw Error('当前钱包不支持发送交易'); };
    const value = Reflect.get(target, property, target);
    return typeof value === 'function' ? value.bind(target) : value;
  } });
  const result = await wallet.sendTransaction(transaction, walletConnection, options);
  // This installed Mobile adapter encodes wallet-send signatures as base64; Standard adapters use base58.
  return signatureOf(adapter instanceof SolanaMobileWalletAdapter ? bs58.encode(Buffer.from(result, 'base64')) : result);
}

async function waitForConfirmation(connection: Connection, signature: string, check: () => void) {
  const deadline = Date.now() + 30_000;
  const timeout = () => Object.assign(Error(`交易确认超时，签名 ${signature}。请刷新页面核查交易状态，确认未成功可重新提交。`), { signature });
  while (Date.now() < deadline) {
    check();
    await new Promise(resolve => setTimeout(resolve, Math.min(3000, deadline - Date.now())));
    check();
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let transaction;
    try {
      transaction = await Promise.race([
        connection.getParsedTransaction(signature, { commitment: 'confirmed', maxSupportedTransactionVersion: 0 }),
        new Promise<never>((_, reject) => { timer = setTimeout(() => reject(timeout()), remaining); }),
      ]);
    } catch (error) { if (temporary(error)) continue; throw error; }
    finally { clearTimeout(timer); }
    check();
    if (transaction?.meta?.err != null) throw Object.assign(Error(`链上交易失败：${transactionErrorMessage(transaction.meta.err)}（签名：${signature}）`), { signature, chainError: transaction.meta.err });
    if (transaction?.meta && transaction.meta.err === null) return signature;
  }
  throw timeout();
}

/** Anchor ConstraintSeeds (2006) on chain: a PDA derived from state that changed between building and landing. */
export function staleSeeds(error: unknown): boolean {
  const chainError = (error as { chainError?: unknown } | null)?.chainError as { InstructionError?: [number, unknown] } | undefined;
  const custom = (chainError?.InstructionError?.[1] as { Custom?: number } | undefined)?.Custom;
  return custom === 2006;
}

export async function sendAndConfirmTransaction(connection: Connection, wallet: TransactionWallet, transaction: Tx, status: (text: string) => void = () => {}, check = () => {}): Promise<string> {
  status('请在钱包中确认交易');
  const signature = await submitTransaction(connection, wallet, transaction, check);
  try {
    check();
    status(`等待链上确认 · ${signature.slice(0, 4)}…${signature.slice(-4)}`);
    return await waitForConfirmation(httpConnection(connection), signature, check);
  } catch (error) {
    if (error instanceof Error && 'signature' in error) throw error;
    throw Object.assign(Error(`交易已提交，签名 ${signature}。未知交易结果，请刷新页面核查交易状态，确认未成功可重新提交。${error instanceof Error ? error.message : ''}`), { signature, cause: error });
  }
}
