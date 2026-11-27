import { getAssociatedTokenAddressSync, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import {
  AddressLookupTableAccount, AddressLookupTableProgram, ComputeBudgetProgram, Connection, Keypair, PublicKey,
  TransactionMessage, VersionedTransaction, type TransactionInstruction,
} from '@solana/web3.js';
import { PLATFORM_LOOKUP_TABLE, PROGRAM_ID, ROUTER_ENABLED } from './core/config';
import { ACTIVATION_MINIMUM_LAMPORTS, AlreadyActivated, createClient, readMarketPrices, type Bundle, type Client, type LpQuote, type Snapshot } from './core/hybridClient';
import { createHonorClient, type AchievementView } from './core/honorClient';
import { lpWithdrawalAmount } from './core/hybridMath';
import { createRpcTransport, RPC_NODES } from './core/rpcTransport';
import { ROUTER_TOKENS, routerMint, type RouterToken } from './core/router';
import type { DeFiPages } from './core/generated/defi';
import { SNAPSHOT_BUYBACK_ROUNDS } from './core/generated/snapshot';
import { RadarLabError, toRadarLabError } from './errors';
import { resolveToken, TOKENS, type TokenInfo } from './tokens';

export { RadarLabError, toRadarLabError, type ErrorCode } from './errors';
export { resolveToken, TOKENS, type TokenInfo } from './tokens';

// @radarlab/sdk: Radar Lab for Node.js and agents. It reads chain state and builds the same transactions the Radar Lab
// app sends, then hands them back for the user's wallet to sign: the wallet is the fee payer and the only signer the
// SDK leaves open. Temporary accounts the app creates inside a transaction (a WSOL account for a swap, an LP position
// NFT) are generated and signed here, exactly as the app signs them before passing the transaction to the wallet.

// Replaced at build time with package.json's version (scripts/build.mjs).
declare const __RADARLAB_SDK_VERSION__: string;
/** This package's version, as published to npm. */
export const VERSION: string = __RADARLAB_SDK_VERSION__;

export const deployment = { program: PROGRAM_ID, tokens: TOKENS };

export type RadarLabOptions = {
  /** An RPC endpoint; by default the app's public presets, failing over in order. */
  rpc?: string;
};

/** What a token operation names: a symbol from TOKENS (`VBC`) or a launched token's mint address. */
export type TokenArg = { token: string };
export type Quote = 'SOL' | RouterToken;

/** A transaction for the wallet to sign, built and simulated against the current chain state. */
export type UnsignedTransaction = {
  /** Base64 of the serialized v0 transaction. The wallet's signature (fee payer) is still empty. */
  transaction: string;
  /** What the transaction does, in one line. */
  purpose: string;
  /**
   * `transaction`: the operation itself. `lookup-table`: a one-time preparation that creates or extends the wallet's
   * address lookup table, which this operation needs to fit; send it, wait for confirmation, then run the same
   * operation again.
   */
  stage: 'transaction' | 'lookup-table';
  /** Rebuild after this (unix seconds): the blockhash inside lasts about a minute. */
  expiresAt: number;
  /** The wallet's simulated balance changes in whole units (negative: spent); null when the operation is not simulated. */
  changes: Record<string, string> | null;
  /** Simulated compute units; null when not simulated. */
  computeUnits: number | null;
  /** Temporary accounts the SDK generated and already signed for (the wallet signs only as fee payer). */
  presigned: string[];
  /** Things the user should know before signing. */
  notes: string[];
};

export type WalletStatus = {
  wallet: string;
  token: { symbol: string; mint: string; decimals: number };
  /** Bound to a referrer (activated): every token operation needs it. */
  activated: boolean;
  referrer: string | null;
  balances: Record<string, string>;
  staked: string;
  /** The smallest principal that earns staking and community rewards now. */
  minimumStake: string;
  /** Pending rewards, claimable now. */
  rewards: { staking: string; community: string; lp: string };
  /** Estimated rewards per day at the current rates. */
  dailyRewards: { staking: string; community: string; lp: string };
  /** The wallet's LP position in the token/SOL pool: underlying amounts and fees waiting to be claimed. */
  lp: { liquidity: string; sol: string; token: string; pendingFees: { sol: string; token: string } } | null;
  prices: { tokenSol: number | null; solUsd: number | null };
};

const SOL_DECIMALS = 9, STABLE_DECIMALS = 6;
const DEFAULT_SLIPPAGE_PERCENT = 1;
/** The app keeps this much SOL back when it offers "max": fees and rent for the accounts an operation creates. */
const SOL_RESERVE = 10_000_000n;

/** Whole units as a decimal string, trailing zeros dropped. */
export function formatUnits(raw: bigint, decimals: number) {
  const negative = raw < 0n, value = negative ? -raw : raw, base = 10n ** BigInt(decimals);
  const fraction = (value % base).toString().padStart(decimals, '0').replace(/0+$/, '');
  return `${negative ? '-' : ''}${value / base}${fraction ? `.${fraction}` : ''}`;
}

/** A decimal string in whole units to raw units; more decimals than the token has is an error, not a rounding. */
export function parseUnits(value: string, decimals: number) {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(String(value).trim());
  if (!match) throw new RadarLabError('INVALID_AMOUNT', `Not an amount: ${value}`);
  const [, whole, fraction = ''] = match;
  if (fraction.length > decimals) throw new RadarLabError('INVALID_AMOUNT', `At most ${decimals} decimals: ${value}`);
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(fraction.padEnd(decimals, '0') || '0');
}

/**
 * A wallet address as a key. Only ordinary wallets (ed25519 keys that sign their own transactions) are accepted: a
 * program-derived address such as a token mint, a pool or a multisig vault has no key, so it can neither pay for nor
 * sign the transactions this SDK builds.
 */
export function walletKey(wallet: string) {
  let key: PublicKey;
  try { key = new PublicKey(String(wallet).trim()); } catch { throw new RadarLabError('INVALID_ADDRESS', `Not a Solana address: ${wallet}`); }
  if (!PublicKey.isOnCurve(key.toBytes())) throw new RadarLabError('NOT_A_WALLET', `${wallet} is not a wallet address: it is a program-derived account (such as a token mint, a pool or a multisig vault), which cannot sign. Use the address of a wallet that signs its own transactions.`);
  return key;
}

function slippagePercent(value: number | string | undefined) {
  const n = value === undefined ? DEFAULT_SLIPPAGE_PERCENT : Number(value);
  if (!Number.isFinite(n) || n < 0.1 || n > 20) throw new RadarLabError('INVALID_ARGUMENT', `Slippage must be 0.1–20 (percent): ${value}`);
  return n;
}
function quoteToken(value: string | undefined, label: string): Quote {
  const q = (value ?? 'SOL').toUpperCase();
  if (q === 'SOL' || (ROUTER_TOKENS as string[]).includes(q)) return q as Quote;
  throw new RadarLabError('INVALID_ARGUMENT', `${label} must be SOL, USDC or USDT: ${value}`);
}

export function createRadarLab(options: RadarLabOptions = {}) {
  const url = options.rpc ?? RPC_NODES[0].url;
  const connection = new Connection(url, { commitment: 'confirmed', disableRetryOnRateLimit: true, fetch: createRpcTransport(url, () => {}, fetch, !!options.rpc) });
  const platformTables = PLATFORM_LOOKUP_TABLE?.addresses.length ? [new AddressLookupTableAccount({ key: new PublicKey(PLATFORM_LOOKUP_TABLE.key), state: {
    deactivationSlot: 0xffffffffffffffffn, lastExtendedSlot: 0, lastExtendedSlotStartIndex: 0, authority: undefined, addresses: PLATFORM_LOOKUP_TABLE.addresses.map(a => new PublicKey(a)),
  } })] : [];
  // One protocol client per token; the platform client serves what belongs to no token (activation, referrer checks).
  const clients = new Map<string, { info: TokenInfo; client: Client }>();
  let platformClient: Client | null = null;
  const platform = () => platformClient ??= createClient(connection);
  function tokenClient(token: string) {
    const info = resolveToken(token);
    let entry = clients.get(info.mint);
    if (!entry) clients.set(info.mint, entry = { info, client: createClient(connection, false, { mint: info.mint, snapshotPool: info.snapshotPool, symbol: info.symbol }) });
    return entry;
  }
  const honor = createHonorClient(connection);

  async function snapshot(client: Client, info: TokenInfo, user: PublicKey | null) {
    let loaded: Awaited<ReturnType<Client['load']>>;
    try { loaded = await client.load(user); } catch (error) { throw toRadarLabError(error); }
    if (!loaded.pool) throw new RadarLabError('TOKEN_NOT_LAUNCHED', `${info.symbol} has no Radar Lab staking pool (not launched on Radar Lab, or not readable on this RPC).`);
    return loaded as Snapshot;
  }
  const decimalsOf = (s: Snapshot) => Number(s.pool.decimals);

  // ---------------------------------------------------------------- building

  type Watch = { label: string; account: PublicKey; decimals: number; native?: boolean };
  /** SOL, the token and both stablecoins: every balance an operation here can move. */
  function watchList(user: PublicKey, info: TokenInfo, s: Snapshot): Watch[] {
    const list: Watch[] = [
      { label: 'SOL', account: user, decimals: SOL_DECIMALS, native: true },
      { label: info.symbol, account: getAssociatedTokenAddressSync(new PublicKey(info.mint), user, false, s.mintProgram), decimals: decimalsOf(s) },
    ];
    if (ROUTER_ENABLED) for (const t of ROUTER_TOKENS) list.push({ label: t, account: getAssociatedTokenAddressSync(routerMint(t), user, false, TOKEN_PROGRAM_ID), decimals: STABLE_DECIMALS });
    return list;
  }

  function compile(user: PublicKey, instructions: TransactionInstruction[], blockhash: string, lookups: AddressLookupTableAccount[]) {
    const message = new TransactionMessage({ payerKey: user, recentBlockhash: blockhash, instructions: [ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }), ...instructions] });
    let transaction: VersionedTransaction, size: number;
    try {
      transaction = new VersionedTransaction(message.compileToV0Message(lookups));
      size = 1 + transaction.message.header.numRequiredSignatures * 64 + transaction.message.serialize().length;
    } catch (e) {
      if (e instanceof RangeError) return { transaction: null, size: Infinity };
      throw e;
    }
    return { transaction, size };
  }

  async function simulate(transaction: VersionedTransaction, watch: Watch[]) {
    const before = await Promise.all(watch.map(w => w.native ? connection.getBalance(w.account, 'confirmed').then(BigInt)
      : connection.getTokenAccountBalance(w.account, 'confirmed').then(r => BigInt(r.value.amount), () => 0n)));
    const result = await connection.simulateTransaction(transaction, { sigVerify: false, commitment: 'confirmed', accounts: { encoding: 'base64', addresses: watch.map(w => w.account.toBase58()) } });
    const after = (result.value.accounts ?? []).map((account, i) => {
      if (!account) return 0n;
      if (watch[i].native) return BigInt(account.lamports);
      const data = Buffer.from(account.data[0], 'base64');
      return data.length >= 72 ? data.readBigUInt64LE(64) : 0n;
    });
    const changes = Object.fromEntries(watch.map((w, i) => [w.label, formatUnits((after[i] ?? 0n) - before[i], w.decimals)]).filter(([, v]) => v !== '0'));
    return { err: result.value.err, logs: result.value.logs ?? [], changes, computeUnits: result.value.unitsConsumed ?? null };
  }

  /**
   * The wallet's own lookup table, as the app uses it for bundles that name a `lookupOwner` (claims with LP fees):
   * the lookups to compile with, or a preparation transaction that creates or extends the table first.
   */
  async function userLookups(client: Client, user: PublicKey, bundle: Bundle, base: AddressLookupTableAccount[]): Promise<{ lookups: AddressLookupTableAccount[] } | { prepare: TransactionInstruction[]; created: boolean }> {
    if (!bundle.lookupOwner) return { lookups: base };
    const stored = (await client.program.account.defiUserState.fetch(bundle.lookupOwner)).lookupTable;
    let table = stored.equals(PublicKey.default) ? null : (await connection.getAddressLookupTable(stored)).value;
    if (table && (!table.isActive() || !table.state.authority?.equals(user))) table = null;
    if (table && await connection.getSlot('confirmed') <= table.state.lastExtendedSlot)
      throw new RadarLabError('LOOKUP_TABLE_PENDING', 'The wallet\'s address lookup table was just updated and is not usable yet. Run the same command again in a few seconds.');
    const lookups = table ? [...base, table] : base;
    const { transaction, size } = compile(user, bundle.instructions, PublicKey.default.toBase58(), lookups);
    if (transaction && size <= 1232) return { lookups };
    const message = transaction?.message ?? new TransactionMessage({ payerKey: user, recentBlockhash: PublicKey.default.toBase58(), instructions: bundle.instructions }).compileToV0Message(lookups);
    const invoked = new Set(message.compiledInstructions.map(ix => ix.programIdIndex));
    const missing = message.staticAccountKeys.filter((_, index) => index >= message.header.numRequiredSignatures && !invoked.has(index));
    if (!missing.length) return { lookups };
    const prepare: TransactionInstruction[] = [];
    let address = table?.key;
    if (!address) {
      const [create, created] = AddressLookupTableProgram.createLookupTable({ authority: user, payer: user, recentSlot: await connection.getSlot('finalized') });
      prepare.push(create);
      address = created;
    }
    prepare.push(AddressLookupTableProgram.extendLookupTable({ lookupTable: address, authority: user, payer: user, addresses: missing.slice(0, 20) }));
    if (!table) prepare.push(await client.program.methods.defiSetLookupTable().accountsStrict({ payer: user, userStakeState: bundle.lookupOwner, addressLookupTable: address }).instruction());
    return { prepare, created: !table };
  }

  /**
   * The app's build loop (core execute) without the send: build, add the pages a simulation reports missing, and
   * hand back the first transaction the wallet has to sign: the operation, or the lookup-table preparation before it.
   */
  async function prepare(client: Client, info: TokenInfo | null, s: Snapshot | null, user: PublicKey, purpose: string,
    build: (pages: DeFiPages) => Promise<Bundle>, initial: DeFiPages, notes: string[] = []): Promise<UnsignedTransaction> {
    const pages = { nodePages: [...initial.nodePages], referralPages: [...initial.referralPages] };
    const watch: Watch[] = info && s ? watchList(user, info, s) : [{ label: 'SOL', account: user, decimals: SOL_DECIMALS, native: true }];
    for (let attempt = 0; attempt < 24; attempt++) {
      let bundle: Bundle;
      try { bundle = await build(pages); } catch (error) {
        if (error instanceof AlreadyActivated) throw new RadarLabError('ALREADY_ACTIVATED', 'This wallet is already activated.');
        throw toRadarLabError(error);
      }
      if (bundle.prepareLookup) throw new RadarLabError('PROTOCOL_ERROR', 'This operation needs a project lookup table first, which the SDK does not create.');
      const user_ = await userLookups(client, user, bundle, [...platformTables, ...(bundle.lookups ?? [])]);
      const { blockhash } = await connection.getLatestBlockhash('confirmed');
      if ('prepare' in user_) {
        const { transaction } = compile(user, user_.prepare, blockhash, platformTables);
        if (!transaction) throw new RadarLabError('TRANSACTION_TOO_LARGE', 'The lookup-table preparation does not fit in one transaction.');
        const sim = await simulate(transaction, watch.slice(0, 1));
        if (sim.err) throw new RadarLabError('SIMULATION_FAILED', `Simulation failed: ${JSON.stringify(sim.err)}\n${sim.logs.slice(-6).join('\n')}`);
        return {
          transaction: Buffer.from(transaction.serialize()).toString('base64'), stage: 'lookup-table',
          purpose: `${user_.created ? 'Create' : 'Extend'} the wallet's address lookup table, needed once before: ${purpose}`,
          expiresAt: Math.floor(Date.now() / 1000) + 60, changes: sim.changes, computeUnits: sim.computeUnits, presigned: [],
          notes: ['After this transaction confirms, run the same command again to build the operation itself.'],
        };
      }
      const { transaction, size } = compile(user, bundle.instructions, blockhash, user_.lookups);
      if (!transaction || size > 1232) throw new RadarLabError('TRANSACTION_TOO_LARGE', `The transaction is ${Number.isFinite(size) ? `${size} bytes` : 'too large'}, over the 1232-byte limit.`);
      if (bundle.minimumLamports !== undefined) {
        const balance = BigInt(await connection.getBalance(user, 'confirmed'));
        if (balance < BigInt(bundle.minimumLamports)) throw new RadarLabError('INSUFFICIENT_BALANCE', `This needs at least ${formatUnits(BigInt(bundle.minimumLamports), SOL_DECIMALS)} SOL; the wallet holds ${formatUnits(balance, SOL_DECIMALS)} SOL.`);
      }
      let changes: Record<string, string> | null = null, computeUnits: number | null = null;
      if (bundle.simulate !== false) {
        const sim = await simulate(transaction, watch);
        if (sim.err) {
          const missing = sim.logs.map(line => /Missing(Pool|Referral)Page: (\d+)/.exec(line)).find(Boolean);
          if (!missing) throw new RadarLabError('SIMULATION_FAILED', `Simulation failed: ${JSON.stringify(sim.err)}\n${sim.logs.slice(-6).join('\n')}`);
          const list = missing[1] === 'Pool' ? pages.nodePages : pages.referralPages, n = Number(missing[2]);
          if (list.includes(n)) throw new RadarLabError('POOL_CAPACITY', 'The pool lacks capacity for this account; try again later.');
          list.push(n); list.sort((a, b) => a - b);
          continue;
        }
        ({ changes, computeUnits } = sim);
      }
      const presigned = (bundle.signers ?? []).map(k => k.publicKey.toBase58());
      if (bundle.signers?.length) transaction.sign(bundle.signers);
      return {
        transaction: Buffer.from(transaction.serialize()).toString('base64'), purpose, stage: 'transaction',
        expiresAt: Math.floor(Date.now() / 1000) + 60, changes, computeUnits, presigned,
        notes: [...notes, ...(bundle.retryStaleSeeds ? ['If it fails because another activation landed first, build it again.'] : [])],
      };
    }
    throw new RadarLabError('PROTOCOL_ERROR', 'Could not resolve the accounts this operation needs.');
  }

  /** Token operations need an activated wallet and a launched token. */
  async function tokenContext(wallet: string, token: string) {
    const user = walletKey(wallet), { info, client } = tokenClient(token);
    client.prefetch(user);
    const s = await snapshot(client, info, user);
    if (!s.referral) throw new RadarLabError('NOT_ACTIVATED', 'This wallet is not activated: activate it with a referrer first (radarlab activate).');
    return { user, info, client, s, decimals: decimalsOf(s) };
  }
  const principalOf = (s: Snapshot) => s.user ? BigInt(s.user.principal.toString()) : 0n;
  /** The wallet's USDC or USDT, raw (6 decimals); 0 without a token account. */
  const stableBalance = (user: PublicKey, t: RouterToken) => connection.getTokenAccountBalance(getAssociatedTokenAddressSync(routerMint(t), user, false, TOKEN_PROGRAM_ID), 'confirmed').then(r => BigInt(r.value.amount), () => 0n);
  async function requireStable(user: PublicKey, t: RouterToken, raw: bigint) {
    const held = await stableBalance(user, t);
    if (raw > held) throw new RadarLabError('INSUFFICIENT_BALANCE', `The wallet holds ${formatUnits(held, STABLE_DECIMALS)} ${t}.`);
  }
  const liquidityOf = (s: Snapshot) => s.user ? BigInt(s.user.liquidity.toString()) : 0n;

  // ---------------------------------------------------------------- reads

  async function status({ wallet, token }: { wallet: string } & TokenArg): Promise<WalletStatus> {
    const user = walletKey(wallet), { info, client } = tokenClient(token), s = await snapshot(client, info, user), d = decimalsOf(s);
    const units = (raw: bigint) => formatUnits(raw, d);
    const balances: Record<string, string> = { SOL: formatUnits(s.sol, SOL_DECIMALS), [info.symbol]: units(s.balance) };
    if (ROUTER_ENABLED) {
      const values = await Promise.all(ROUTER_TOKENS.map(t => stableBalance(user, t)));
      ROUTER_TOKENS.forEach((t, i) => { balances[t] = formatUnits(values[i], STABLE_DECIMALS); });
    }
    const liquidity = liquidityOf(s);
    return {
      wallet, token: { symbol: info.symbol, mint: info.mint, decimals: d },
      activated: !!s.referral, referrer: s.referral ? s.referral.referral.toBase58() : null,
      balances, staked: units(principalOf(s)), minimumStake: units(s.minimum),
      rewards: { staking: units(s.rewards[0] ?? 0n), community: units(s.rewards[1] ?? 0n), lp: units(s.rewards[2] ?? 0n) },
      dailyRewards: { staking: units(s.daily[0] ?? 0n), community: units(s.daily[1] ?? 0n), lp: units(s.daily[2] ?? 0n) },
      lp: liquidity > 0n ? {
        liquidity: liquidity.toString(), sol: formatUnits(s.lpAmounts?.sol ?? 0n, SOL_DECIMALS), token: units(s.lpAmounts?.token ?? 0n),
        pendingFees: { sol: formatUnits(s.lpSolFees ?? 0n, SOL_DECIMALS), token: units(s.lpTokenFees ?? 0n) },
      } : null,
      prices: s.prices,
    };
  }

  /** The wallet's referrer and direct referrals; each direct referral's community stake is counted in `token`. */
  async function referrals({ wallet, token }: { wallet: string } & TokenArg) {
    const user = walletKey(wallet), { info, client } = tokenClient(token), s = await snapshot(client, info, user), d = decimalsOf(s);
    if (!s.referral) return { wallet, activated: false, referrer: null, direct: [], directCount: 0, team: 0 };
    let team: Awaited<ReturnType<Client['referrals']>>;
    try { team = await client.referrals(user, s); } catch (error) { throw toRadarLabError(error); }
    return {
      wallet, activated: true, referrer: s.referral.referral.toBase58(), token: info.symbol,
      directCount: team.people.length, team: team.downstream,
      direct: team.people.map(p => ({ wallet: p.address, invited: p.invitedTotal, communityStake: formatUnits(p.stakedTotal, d) })),
    };
  }

  /** A swap quote: `side` buy spends `amount` of `with` for the token, sell spends `amount` of the token for `with`. */
  async function quoteSwap({ token, side, with: pay, amount, slippage }: TokenArg & { side: 'buy' | 'sell'; with?: string; amount: string; slippage?: number | string }) {
    const { info, client } = tokenClient(token), q = quoteToken(pay, 'with'), pct = slippagePercent(slippage);
    if (side !== 'buy' && side !== 'sell') throw new RadarLabError('INVALID_ARGUMENT', `side must be buy or sell: ${side}`);
    try {
      if (q === 'SOL') {
        const view = await client.swapView(null), m = view.market;
        if (!m) throw new RadarLabError('TOKEN_NOT_LAUNCHED', `${info.symbol} has no trading pool.`);
        const tokenDecimals = (m.state.tokenAMint.toBase58() === info.mint ? m.mintA : m.mintB).decimals;
        const raw = parseUnits(amount, side === 'buy' ? SOL_DECIMALS : tokenDecimals);
        const r = await client.swapQuote(raw, side === 'buy', pct);
        return { token: info.symbol, side, with: q, input: formatUnits(r.input, r.inputDecimals), output: formatUnits(r.output, r.outputDecimals), minimumOutput: formatUnits(r.minimum, r.outputDecimals), slippage: pct };
      }
      const view = await client.swapView(null), m = view.market;
      if (!m) throw new RadarLabError('TOKEN_NOT_LAUNCHED', `${info.symbol} has no trading pool.`);
      const tokenDecimals = (m.state.tokenAMint.toBase58() === info.mint ? m.mintA : m.mintB).decimals;
      const raw = parseUnits(amount, side === 'buy' ? STABLE_DECIMALS : tokenDecimals);
      const r = await client.routerQuote(null, q, side === 'buy', raw, pct);
      return { token: info.symbol, side, with: q, input: formatUnits(r.input, r.inputDecimals), output: formatUnits(r.output, r.outputDecimals), minimumOutput: formatUnits(r.minimum, r.outputDecimals), platformFee: formatUnits(r.fee, side === 'buy' ? STABLE_DECIMALS : r.outputDecimals), slippage: pct, estimate: !r.exact };
    } catch (error) { throw toRadarLabError(error); }
  }

  /** Honor NFTs: every achievement with the wallet's progress and whether it can be claimed now. */
  async function honors({ wallet }: { wallet: string }) {
    const user = walletKey(wallet);
    let loaded: Awaited<ReturnType<typeof honor.load>>;
    try { loaded = await honor.load(user); } catch (error) { throw toRadarLabError(error); }
    return {
      wallet,
      achievements: loaded.achievements.map((a: AchievementView) => ({
        id: a.id, name: a.name, kind: a.kind, threshold: a.threshold.toString(), current: a.current === null ? null : a.current.toString(),
        owned: a.owned, claimable: !a.owned && a.blocker === null, blocker: a.blocker, minted: a.minted, maxSupply: a.maxSupply, uri: a.uri,
      })),
    };
  }

  /** The token's buyback: rounds left, the next round's time and size; null when the token has none configured here. */
  async function buyback({ token }: TokenArg) {
    const { info, client } = tokenClient(token);
    let state: Awaited<ReturnType<Client['buyback']>>;
    try { state = await client.buyback(); } catch (error) { throw toRadarLabError(error); }
    if (!state) return { token: info.symbol, buyback: null };
    return { token: info.symbol, buyback: {
      roundsDone: state.rounds, roundsTotal: SNAPSHOT_BUYBACK_ROUNDS, roundsLeft: SNAPSHOT_BUYBACK_ROUNDS - state.rounds,
      /** Unix seconds the next round opens; 0: due now; null: every round is done. */
      nextAt: state.next, nextRoundSol: formatUnits(state.round, SOL_DECIMALS), spentSol: formatUnits(state.spent, SOL_DECIMALS), treasury: state.treasury,
    } };
  }

  /** Whether a sent transaction landed: confirmed, finalized, failed (with the error) or not found yet. */
  async function transactionStatus({ signature }: { signature: string }) {
    if (!/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(String(signature).trim())) throw new RadarLabError('INVALID_ARGUMENT', `Not a transaction signature: ${signature}`);
    const { value } = await connection.getSignatureStatuses([signature.trim()], { searchTransactionHistory: true });
    const s = value[0];
    if (!s) return { signature, status: 'not-found' as const };
    if (s.err) return { signature, status: 'failed' as const, error: JSON.stringify(s.err), slot: s.slot };
    return { signature, status: (s.confirmationStatus === 'finalized' ? 'finalized' : s.confirmationStatus === 'confirmed' ? 'confirmed' : 'processed') as 'finalized' | 'confirmed' | 'processed', slot: s.slot };
  }

  // ---------------------------------------------------------------- transactions

  /** Activates the wallet under `referrer` (an activated wallet). About 0.008 SOL; covers every token on the platform. */
  async function buildActivate({ wallet, referrer }: { wallet: string; referrer: string }) {
    const user = walletKey(wallet), client = platform();
    const target = walletKey(referrer);
    if (target.equals(user)) throw new RadarLabError('INVALID_ARGUMENT', 'A wallet cannot refer itself.');
    const known = await client.program.account.userReferralState.fetchNullable(PublicKey.findProgramAddressSync([Buffer.from('user_referral'), target.toBuffer()], client.program.programId)[0]);
    if (!known) throw new RadarLabError('REFERRER_NOT_ACTIVATED', `The referrer ${referrer} is not activated.`);
    return prepare(client, null, null, user, `Activate this wallet with referrer ${target.toBase58()}`, () => client.activation(user, target.toBase58()), { nodePages: [], referralPages: [] },
      ['Activation is not simulated (the app does not either): it costs about 0.008 SOL (platform fee, network fee, account rent).']);
  }

  /** `amount` whole tokens, `all` (the wallet's balance), or with `above`, everything held beyond that balance. */
  async function buildStake({ wallet, token, amount, above }: { wallet: string; amount?: string; above?: string } & TokenArg) {
    const { user, info, client, s, decimals } = await tokenContext(wallet, token);
    let raw: bigint;
    if (above !== undefined) {
      raw = s.balance - parseUnits(above, decimals);
      if (raw <= 0n) throw new RadarLabError('INSUFFICIENT_BALANCE', `The wallet holds ${formatUnits(s.balance, decimals)} ${info.symbol}, not more than ${above}: the purchase may not have landed yet.`);
    } else if (amount === 'all') raw = s.balance;
    else raw = parseUnits(amount ?? '', decimals);
    if (raw <= 0n) throw new RadarLabError('INVALID_AMOUNT', 'Amount must be positive.');
    if (raw > s.balance) throw new RadarLabError('INSUFFICIENT_BALANCE', `Balance is ${formatUnits(s.balance, decimals)} ${info.symbol}.`);
    const first = principalOf(s) === 0n, after = principalOf(s) + raw;
    const notes = after < s.minimum ? [`The stake after this is ${formatUnits(after, decimals)} ${info.symbol}, below the ${formatUnits(s.minimum, decimals)} minimum: it earns no staking or community rewards until topped up.`] : [];
    const initial = await client.initialPages(user, first);
    return prepare(client, info, s, user, `Stake ${formatUnits(raw, decimals)} ${info.symbol}`, pages => client.coin(user, 'stake', raw, pages), initial, notes);
  }

  async function buildUnstake({ wallet, token, amount }: { wallet: string; amount: string } & TokenArg) {
    const { user, info, client, s, decimals } = await tokenContext(wallet, token);
    const principal = principalOf(s);
    if (principal === 0n) throw new RadarLabError('NOTHING_STAKED', `Nothing is staked in ${info.symbol}.`);
    const raw = amount === 'all' ? principal : parseUnits(amount, decimals);
    if (raw <= 0n) throw new RadarLabError('INVALID_AMOUNT', 'Amount must be positive.');
    if (raw > principal) throw new RadarLabError('INSUFFICIENT_BALANCE', `Staked is ${formatUnits(principal, decimals)} ${info.symbol}.`);
    const after = principal - raw;
    const notes = after > 0n && after < s.minimum ? [`The stake left is below the ${formatUnits(s.minimum, decimals)} minimum: it earns no staking or community rewards.`] : [];
    const initial = await client.initialPages(user, false);
    return prepare(client, info, s, user, `Unstake ${formatUnits(raw, decimals)} ${info.symbol}`, pages => client.coin(user, 'unstake', raw, pages), initial, notes);
  }

  /** Claims every pending reward and the LP position's trading fees, as the app's claim does; `compound` stakes the rewards instead. */
  async function buildClaim({ wallet, token, compound = false }: { wallet: string; compound?: boolean } & TokenArg) {
    const { user, info, client, s } = await tokenContext(wallet, token);
    const pending = s.rewards.reduce((a, b) => a + b, 0n), fees = (s.lpSolFees ?? 0n) + (s.lpTokenFees ?? 0n);
    if (pending === 0n && fees === 0n) throw new RadarLabError('NOT_CLAIMABLE', `No ${info.symbol} rewards or LP fees are pending.`);
    const first = compound && principalOf(s) === 0n;
    const initial = await client.initialPages(user, first);
    const native = Keypair.generate();
    return prepare(client, info, s, user, compound ? `Compound ${info.symbol} rewards into the stake, and claim LP fees` : `Claim ${info.symbol} rewards and LP fees`,
      pages => client.claimAll(user, pages, compound, native), initial);
  }

  /** Swaps on the token's own pool (SOL) or through the router (USDC/USDT). `side` buy: `amount` is what is paid. */
  async function buildSwap({ wallet, token, side, with: pay, amount, slippage }: { wallet: string; side: 'buy' | 'sell'; with?: string; amount: string; slippage?: number | string } & TokenArg) {
    const { user, info, client, s, decimals } = await tokenContext(wallet, token);
    const q = quoteToken(pay, 'with'), pct = slippagePercent(slippage);
    if (side !== 'buy' && side !== 'sell') throw new RadarLabError('INVALID_ARGUMENT', `side must be buy or sell: ${side}`);
    const raw = parseUnits(amount, side === 'sell' ? decimals : q === 'SOL' ? SOL_DECIMALS : STABLE_DECIMALS);
    if (raw <= 0n) throw new RadarLabError('INVALID_AMOUNT', 'Amount must be positive.');
    if (side === 'sell' && raw > s.balance) throw new RadarLabError('INSUFFICIENT_BALANCE', `Balance is ${formatUnits(s.balance, decimals)} ${info.symbol}.`);
    if (side === 'buy' && q === 'SOL' && raw + SOL_RESERVE > s.sol) throw new RadarLabError('INSUFFICIENT_BALANCE', `The wallet holds ${formatUnits(s.sol, SOL_DECIMALS)} SOL; keep about 0.01 SOL for fees and rent.`);
    if (side === 'buy' && q !== 'SOL') await requireStable(user, q, raw);
    const what = side === 'buy' ? `Buy ${info.symbol} with ${amount} ${q}` : `Sell ${amount} ${info.symbol} for ${q}`;
    return prepare(client, info, s, user, what, async () => q === 'SOL'
      ? client.swap(user, await client.swapQuote(raw, side === 'buy', pct))
      : client.routerSwap(user, await client.routerQuote(user, q, side === 'buy', raw, pct)), { nodePages: [], referralPages: [] });
  }

  /**
   * Buy and stake, as the app does it in two transactions: this returns the purchase; once it confirms, stake what it
   * added with `buildStake({ above: balanceBefore })`.
   */
  async function buildBuyStake(args: { wallet: string; with?: string; amount: string; slippage?: number | string } & TokenArg) {
    const { s, decimals, info } = await tokenContext(args.wallet, args.token);
    const tx = await buildSwap({ ...args, side: 'buy' });
    const balanceBefore = formatUnits(s.balance, decimals);
    return { ...tx, balanceBefore, notes: [...tx.notes, `After the purchase confirms, stake what it added: stake with --above ${balanceBefore} (${info.symbol} held beyond the balance before buying).`] };
  }

  /**
   * Adds liquidity to the token/SOL pool. `from` is what is paid in: SOL, the token, or (auto only) USDC/USDT.
   * `method` auto pays with one asset and balances it inside the transaction; dual pays both sides at the pool price.
   */
  async function buildAddLp({ wallet, token, from, amount, method = 'auto', slippage }: { wallet: string; from: string; amount: string; method?: 'auto' | 'dual'; slippage?: number | string } & TokenArg) {
    const { user, info, client, s, decimals } = await tokenContext(wallet, token);
    const pct = slippagePercent(slippage);
    if (method !== 'auto' && method !== 'dual') throw new RadarLabError('INVALID_ARGUMENT', `method must be auto or dual: ${method}`);
    const source = from?.toUpperCase() === info.symbol.toUpperCase() || from === info.mint ? info.symbol : quoteToken(from, 'from');
    if (source !== 'SOL' && source !== info.symbol && method !== 'auto') throw new RadarLabError('INVALID_ARGUMENT', 'USDC and USDT add liquidity with method auto only.');
    const raw = parseUnits(amount, source === 'SOL' ? SOL_DECIMALS : source === info.symbol ? decimals : STABLE_DECIMALS);
    if (raw <= 0n) throw new RadarLabError('INVALID_AMOUNT', 'Amount must be positive.');
    if (source === info.symbol && raw > s.balance) throw new RadarLabError('INSUFFICIENT_BALANCE', `Balance is ${formatUnits(s.balance, decimals)} ${info.symbol}.`);
    if (source === 'SOL' && raw + SOL_RESERVE > s.sol) throw new RadarLabError('INSUFFICIENT_BALANCE', `The wallet holds ${formatUnits(s.sol, SOL_DECIMALS)} SOL; keep about 0.01 SOL for fees and rent.`);
    if (source === 'USDC' || source === 'USDT') await requireStable(user, source, raw);
    let q: LpQuote;
    try { q = await client.quote(raw, source, method, true); } catch (error) { throw toRadarLabError(error); }
    const keys = { native: Keypair.generate(), nft: Keypair.generate() }, bps = Math.round(pct * 100);
    const initial = await client.initialPages(user, false);
    return prepare(client, info, s, user, `Add liquidity to ${info.symbol}/SOL with ${amount} ${source} (${method})`, pages => client.lp(user, q, bps, pages, keys), initial,
      method === 'dual' ? [`Dual add also pays about ${source === 'SOL' ? formatUnits(q.counterpart, decimals) + ' ' + info.symbol : formatUnits(q.counterpart, SOL_DECIMALS) + ' SOL'} at the pool price.`] : []);
  }

  /** Withdraws `percent` (0–100, up to 4 decimals) of the LP position; `to` SOL/USDC/USDT sells the withdrawn token side into it. */
  async function buildRemoveLp({ wallet, token, percent, to, slippage }: { wallet: string; percent: string; to?: string; slippage?: number | string } & TokenArg) {
    const { user, info, client, s } = await tokenContext(wallet, token);
    const pct = slippagePercent(slippage), liquidity = liquidityOf(s);
    if (liquidity === 0n) throw new RadarLabError('NO_LP_POSITION', `No ${info.symbol}/SOL LP position.`);
    const output = to === undefined ? '' : quoteToken(to, 'to');
    const share = Number(percent);
    if (!/^\d+(\.\d{1,4})?$/.test(String(percent)) || !(share > 0) || share > 100) throw new RadarLabError('INVALID_AMOUNT', `percent must be above 0 and at most 100, with up to 4 decimals: ${percent}`);
    let raw: bigint, q: LpQuote;
    try {
      raw = lpWithdrawalAmount(String(percent), liquidity);
      q = await client.quote(raw, info.symbol, 'dual', false, output);
    } catch (error) { throw new RadarLabError('INVALID_AMOUNT', toRadarLabError(error).message); }
    const keys = { native: Keypair.generate(), nft: Keypair.generate() }, bps = Math.round(pct * 100);
    const initial = await client.initialPages(user, false);
    return prepare(client, info, s, user, `Withdraw ${percent}% of the ${info.symbol}/SOL LP position${output ? `, sold to ${output}` : ''}`, pages => client.lp(user, q, bps, pages, keys), initial);
  }

  /** Mints an honor NFT the wallet qualifies for (see honors()). */
  async function buildHonorClaim({ wallet, id }: { wallet: string; id: number | string }) {
    const user = walletKey(wallet), n = Number(id);
    let loaded: Awaited<ReturnType<typeof honor.load>>;
    try { loaded = await honor.load(user); } catch (error) { throw toRadarLabError(error); }
    const view = loaded.achievements.find(a => a.id === n);
    if (!view) throw new RadarLabError('NOT_FOUND', `No honor with id ${id}.`);
    if (view.owned) throw new RadarLabError('NOT_CLAIMABLE', `Honor ${view.name} is already owned.`);
    if (view.blocker) throw new RadarLabError('NOT_CLAIMABLE', `Honor ${view.name} cannot be claimed now: ${view.blocker}.`);
    return prepare(platform(), null, null, user, `Claim the honor NFT ${view.name}`, () => honor.claim(user, view), { nodePages: [], referralPages: [] });
  }

  /** Runs the token's buyback round that is due (anyone may; the caller pays only the network fee). */
  async function buildBuyback({ wallet, token }: { wallet: string } & TokenArg) {
    const user = walletKey(wallet), { info, client } = tokenClient(token);
    let state: Awaited<ReturnType<Client['buyback']>>;
    try { state = await client.buyback(); } catch (error) { throw toRadarLabError(error); }
    if (!state) throw new RadarLabError('NOT_FOUND', `${info.symbol} has no buyback known to the SDK (not launched, or not a snapshot launch in TOKENS).`);
    if (state.next === null) throw new RadarLabError('NOT_CLAIMABLE', `Every ${info.symbol} buyback round is done.`);
    const now = Math.floor(Date.now() / 1000);
    if (state.next > now) throw new RadarLabError('NOT_DUE', `The next ${info.symbol} buyback round opens at ${new Date(state.next * 1000).toISOString()} (in ${Math.ceil((state.next - now) / 60)} minutes).`);
    return prepare(client, null, null, user, `Run the ${info.symbol} buyback round that is due`, () => client.runBuyback(user), { nodePages: [], referralPages: [] },
      ['The buyback is not simulated (the app does not either); the wallet pays only the network fee.']);
  }

  async function prices({ token }: TokenArg) {
    const { info } = tokenClient(token);
    return { token: info.symbol, ...(await readMarketPrices(connection, info.mint)) };
  }

  return {
    connection, status, referrals, quoteSwap, honors, buyback, prices, transactionStatus,
    buildActivate, buildStake, buildUnstake, buildClaim, buildSwap, buildBuyStake, buildAddLp, buildRemoveLp, buildHonorClaim, buildBuyback,
  };
}

export type RadarLab = ReturnType<typeof createRadarLab>;
