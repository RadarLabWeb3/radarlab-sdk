import { getAssociatedTokenAddressSync } from '@solana/spl-token';
import { AddressLookupTableAccount, ComputeBudgetProgram, Connection, PublicKey, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { DEFI_POOL, PLATFORM_LOOKUP_TABLE, PROGRAM_ID, TOKEN_MINT, TOKEN_SYMBOL } from './core/config';
import { createClient, type Bundle } from './core/hybridClient';
import { createRpcTransport, RPC_NODES } from './core/rpcTransport';
import type { DeFiPages } from './core/generated/defi';

// @radarlab/sdk: RadarLab (nova) for Node.js and agents. Reads a wallet's state and builds unsigned transactions; it
// never holds a key. The frontend's own flow (packages/core execute) builds, simulates, signs and sends; this file
// keeps its build-and-simulate half and hands the transaction back instead.

export type RadarLabOptions = {
  /** An RPC endpoint; by default the frontend's public presets, failing over in order. */
  rpc?: string;
};

/** A transaction for the wallet to sign, already simulated against the current chain state. */
export type UnsignedTransaction = {
  /** Base64 of the serialized v0 transaction, signatures empty. */
  transaction: string;
  /** What the transaction does, in one line. */
  purpose: string;
  /** Rebuild after this (unix seconds): the blockhash inside lasts about a minute. */
  expiresAt: number;
  /** The wallet's balance changes in the simulation, in whole units (negative: spent). */
  changes: Record<string, string>;
  /** Simulated compute units. */
  computeUnits: number | null;
};

export type WalletStatus = {
  wallet: string;
  /** Bound to a referrer (activated): staking needs it. */
  activated: boolean;
  balances: { SOL: string; [symbol: string]: string };
  staked: string;
  /** Pending rewards: staking, community, LP. */
  rewards: { staking: string; community: string; lp: string };
  /** The smallest principal that earns rewards now. */
  minimumStake: string;
  prices: { tokenSol: number | null; solUsd: number | null };
};

const SOL_DECIMALS = 9;

/** Whole units as a decimal string, trailing zeros dropped. */
export function formatUnits(raw: bigint, decimals: number) {
  const negative = raw < 0n, value = negative ? -raw : raw, base = 10n ** BigInt(decimals);
  const fraction = (value % base).toString().padStart(decimals, '0').replace(/0+$/, '');
  return `${negative ? '-' : ''}${value / base}${fraction ? `.${fraction}` : ''}`;
}

/** A decimal string in whole units to raw units; more decimals than the token has is an error, not a rounding. */
export function parseUnits(value: string, decimals: number) {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(value.trim());
  if (!match) throw new Error(`Not an amount: ${value}`);
  const [, whole, fraction = ''] = match;
  if (fraction.length > decimals) throw new Error(`At most ${decimals} decimals: ${value}`);
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(fraction.padEnd(decimals, '0') || '0');
}

/**
 * A wallet address as a key. Only ordinary wallets (ed25519 keys that sign their own transactions) are accepted: a
 * program-derived address such as a token mint, a pool or a multisig vault has no key, so it can neither pay for nor
 * sign the transactions this SDK builds.
 */
export function walletKey(wallet: string) {
  let key: PublicKey;
  try { key = new PublicKey(wallet.trim()); } catch { throw new Error(`Not a Solana address: ${wallet}`); }
  if (!PublicKey.isOnCurve(key.toBytes())) throw new Error(`${wallet} is not a wallet address: it is a program-derived account (such as a token mint, a pool or a multisig vault), which cannot sign. Use the address of a wallet that signs its own transactions.`);
  return key;
}

export function createRadarLab(options: RadarLabOptions = {}) {
  const url = options.rpc ?? RPC_NODES[0].url;
  const connection = new Connection(url, { commitment: 'confirmed', disableRetryOnRateLimit: true, fetch: createRpcTransport(url, () => {}, fetch, !!options.rpc) });
  const client = createClient(connection);
  const tables = PLATFORM_LOOKUP_TABLE?.addresses.length ? [new AddressLookupTableAccount({ key: new PublicKey(PLATFORM_LOOKUP_TABLE.key), state: {
    deactivationSlot: 0xffffffffffffffffn, lastExtendedSlot: 0, lastExtendedSlotStartIndex: 0, authority: undefined, addresses: PLATFORM_LOOKUP_TABLE.addresses.map(a => new PublicKey(a)),
  } })] : [];

  async function snapshot(user: PublicKey) {
    const loaded = await client.load(user);
    if (!loaded.pool) throw new Error('The staking pool is not readable on this RPC.');
    return loaded as Exclude<typeof loaded, { pool: null }>;
  }

  async function status(wallet: string): Promise<WalletStatus> {
    const user = walletKey(wallet), s = await snapshot(user), decimals = Number(s.pool.decimals);
    const units = (raw: bigint) => formatUnits(raw, decimals);
    return {
      wallet, activated: !!s.referral,
      balances: { SOL: formatUnits(s.sol, SOL_DECIMALS), [TOKEN_SYMBOL]: units(s.balance) },
      staked: units(s.user ? BigInt(s.user.principal.toString()) : 0n),
      rewards: { staking: units(s.rewards[0] ?? 0n), community: units(s.rewards[1] ?? 0n), lp: units(s.rewards[2] ?? 0n) },
      minimumStake: units(s.minimum), prices: s.prices,
    };
  }

  /**
   * The frontend's build loop without the send: build, simulate, and on a MissingPoolPage / MissingReferralPage log add
   * that page and rebuild. Bundles that need the user's own lookup table or a temporary signer are not offered here.
   */
  async function prepare(user: PublicKey, purpose: string, build: (pages: DeFiPages) => Promise<Bundle>, initial: DeFiPages, watch: { label: string; account: PublicKey; decimals: number; native?: boolean }[]): Promise<UnsignedTransaction> {
    const pages = { nodePages: [...initial.nodePages], referralPages: [...initial.referralPages] };
    for (let attempt = 0; attempt < 24; attempt++) {
      const bundle = await build(pages);
      if (bundle.signers?.length || bundle.lookupOwner || bundle.prepareLookup) throw new Error('This operation needs a step the SDK does not build yet.');
      const { blockhash } = await connection.getLatestBlockhash('confirmed');
      const message = new TransactionMessage({ payerKey: user, recentBlockhash: blockhash, instructions: [ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }), ...bundle.instructions] });
      const transaction = new VersionedTransaction(message.compileToV0Message([...tables, ...(bundle.lookups ?? [])]));
      const size = 1 + transaction.message.header.numRequiredSignatures * 64 + transaction.message.serialize().length;
      if (size > 1232) throw new Error(`Transaction is ${size} bytes, over the 1232-byte limit.`);
      const before = await Promise.all(watch.map(w => w.native ? connection.getBalance(w.account, 'confirmed').then(BigInt) : connection.getTokenAccountBalance(w.account, 'confirmed').then(r => BigInt(r.value.amount), () => 0n)));
      const simulation = await connection.simulateTransaction(transaction, { sigVerify: false, commitment: 'confirmed', accounts: { encoding: 'base64', addresses: watch.map(w => w.account.toBase58()) } });
      const logs = simulation.value.logs ?? [];
      if (simulation.value.err) {
        const missing = logs.map(line => /Missing(Pool|Referral)Page: (\d+)/.exec(line)).find(Boolean);
        if (!missing) throw new Error(`Simulation failed: ${JSON.stringify(simulation.value.err)}\n${logs.slice(-6).join('\n')}`);
        const list = missing[1] === 'Pool' ? pages.nodePages : pages.referralPages, n = Number(missing[2]);
        if (list.includes(n)) throw new Error('The pool lacks capacity for this account; try again later.');
        list.push(n); list.sort((a, b) => a - b);
        continue;
      }
      const after = (simulation.value.accounts ?? []).map((account, i) => {
        if (!account) return 0n;
        if (watch[i].native) return BigInt(account.lamports);
        const data = Buffer.from(account.data[0], 'base64');
        return data.length >= 72 ? data.readBigUInt64LE(64) : 0n;
      });
      const changes = Object.fromEntries(watch.map((w, i) => [w.label, formatUnits(after[i] - before[i], w.decimals)]).filter(([, v]) => v !== '0'));
      return { transaction: Buffer.from(transaction.serialize()).toString('base64'), purpose, expiresAt: Math.floor(Date.now() / 1000) + 60, changes, computeUnits: simulation.value.unitsConsumed ?? null };
    }
    throw new Error('Could not resolve the accounts this operation needs.');
  }

  /** Stake `amount` whole tokens from the wallet. The wallet must be activated (bound to a referrer). */
  async function buildStake({ wallet, amount }: { wallet: string; amount: string }) {
    const user = walletKey(wallet), s = await snapshot(user), decimals = Number(s.pool.decimals), raw = parseUnits(amount, decimals);
    if (!s.referral) throw new Error('This wallet is not activated: bind a referrer first.');
    if (raw <= 0n) throw new Error('Amount must be positive.');
    if (raw > s.balance) throw new Error(`Balance is ${formatUnits(s.balance, decimals)} ${TOKEN_SYMBOL}.`);
    const first = !s.user || BigInt(s.user.principal.toString()) === 0n;
    const initial = await client.initialPages(user, first);
    const ata = getAssociatedTokenAddressSync(new PublicKey(TOKEN_MINT), user, false, s.mintProgram);
    return prepare(user, `Stake ${amount} ${TOKEN_SYMBOL}`, pages => client.coin(user, 'stake', raw, pages), initial,
      [{ label: TOKEN_SYMBOL, account: ata, decimals }, { label: 'SOL', account: user, decimals: SOL_DECIMALS, native: true }]);
  }

  return { connection, status, buildStake };
}

// Replaced at build time with package.json's version (scripts/build.mjs).
declare const __RADARLAB_SDK_VERSION__: string;
/** This package's version, as published to npm. */
export const VERSION: string = __RADARLAB_SDK_VERSION__;

export const deployment = { program: PROGRAM_ID, pool: DEFI_POOL, mint: TOKEN_MINT, symbol: TOKEN_SYMBOL };
