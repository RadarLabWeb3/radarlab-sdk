import { batchedConnection, clearAccountCache } from './batchedConnection';
import { insufficientSol, isLocal, legacyOnlyWallet, sendAndConfirmTransaction, staleSeeds, transactionErrorMessage, TransactionCancelled, type TransactionWallet } from './transactions';
import { readDirectReferrals } from './directReferrals';
export type { DirectReferral as Person } from './directReferrals';
import { AnchorProvider, BN, Program } from '@coral-xyz/anchor';
import type { IdlAccounts } from '@coral-xyz/anchor';
import { AddressLookupTableAccount, AddressLookupTableProgram, Connection, PublicKey, SystemProgram, SYSVAR_CLOCK_PUBKEY, SYSVAR_RENT_PUBKEY, Keypair, TransactionMessage, VersionedTransaction, ComputeBudgetProgram } from '@solana/web3.js';
import type { AccountInfo, AccountMeta, TransactionInstruction } from '@solana/web3.js';
import { ACCOUNT_SIZE, NATIVE_MINT, TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID, getAssociatedTokenAddressSync, createAssociatedTokenAccountIdempotentInstruction, createInitializeAccount3Instruction, createCloseAccountInstruction, unpackMint, unpackAccount, getTransferFeeConfig } from '@solana/spl-token';
import type { Mint } from '@solana/spl-token';
import { CpAmm, CP_AMM_PROGRAM_ID, SwapMode, getUnClaimLpFee, getLiquidityHandler, Rounding, derivePoolAuthority, derivePositionAddress, derivePositionNftAccount, deriveCustomizablePoolAddress } from '@meteora-ag/cp-amm-sdk';
import type { PoolState as AmmPool, PositionState } from '@meteora-ag/cp-amm-sdk';
import { programIdl, custodyIdl, TOKEN_MINT, TOKEN_SYMBOL, DEFI_POOL, PLATFORM_LOOKUP_TABLE, SOL_USD_POOL, SNAPSHOT_POOL, USDC_MINT, ROUTER_ENABLED } from './config';
import { DEFAULT_SWAP_FEE_BPS, MEMO_ID, RAYDIUM_CLMM_ID, ROUTER_DECIMALS, ROUTER_TOKENS, isRouterToken, clmmCandidates, clmmHop, clmmPool, clmmSpotOut, dammHop, launchpadConfigAddress, routerFee, routerMint, routerPool, swapFeeAuthority, type ClmmPool, type RouterToken } from './router';
import { buildSnapshotBuyback, nextBuybackAt, snapshotTreasuryAddress, SNAPSHOT_BUYBACK_ROUNDS } from './generated/snapshot';
import type { Theforce } from './generated/theforce';
import type { AssetCustody } from './generated/asset_custody';
import { CUSTODY_ID, claimAccounts, defiAccounts, initialDeFiPages, pageAccounts, poolDataAddress, buildCoinOperation, referralUplines, firstStakeCapacity, firstStakeChain, poolLookupTable } from './generated/defi';
import type { DeFiPages, FirstStakeChain } from './generated/defi';
import { bi, currentMinimum, dammTokenSol, EMPTY, le, whirlpoolSolUsd, rewardSnapshot, optimalStake, stakeTiers, previewStakeLocal, POOL_DATA_HEADER, type Pool, type Position } from './hybridMath';

export const endpoint = import.meta.env.VITE_RPC_URL || 'http://127.0.0.1:8899/';
export { TOKEN_SYMBOL as symbol } from './config';
export const short = (address: string) => `${address.slice(0, 4)}…${address.slice(-4)}`;
export const pda = (program: PublicKey, name: string, ...seeds: Buffer[]) => PublicKey.findProgramAddressSync([Buffer.from(name), ...seeds], program)[0];
const bn = (n: bigint) => new BN(n.toString());
const u32 = (n: number) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
export type Referral = IdlAccounts<Theforce>['userReferralState'];
/** `lookupOwner`: the DefiUserState whose stored ALT should hold this bundle's per-user accounts. */
/** `simulate: false` skips the page-discovery preflight (activation touches no pages; the wallet previews it). */
// `retryStaleSeeds`: the bundle derives a PDA from a shared counter (activation's referral index), so a chain
// ConstraintSeeds failure means someone else landed first; the loop rereads state and asks the wallet again.
// `minimumLamports`: a fixed SOL balance below which the user is asked before sending (bundles that skip simulation).
/** `lookups`: extra tables to compile with, such as the project's own (`poolLookupTable`). */
/** `prepareLookup`: a launch whose project table does not exist yet: it is created first, then the launch is rebuilt. */
export type Bundle = { instructions: TransactionInstruction[]; signers?: Keypair[]; lookupOwner?: PublicKey; simulate?: boolean; retryStaleSeeds?: boolean; minimumLamports?: number;
  lookups?: AddressLookupTableAccount[]; prepareLookup?: { instructions: TransactionInstruction[]; lookupTable: PublicKey } };
/** Activation costs about 0.0083 SOL (referral fee, two new accounts' rent, network fee); 0.01 SOL leaves a margin. */
export const ACTIVATION_MINIMUM_LAMPORTS = 10_000_000;
export const STALE_SEEDS_RETRIES = 3;
/** Activation found the wallet already activated (another tab, or an earlier send whose confirmation was lost); nothing is sent. */
export class AlreadyActivated extends Error {}
/** Activation passes index PDAs N..N+15; the contract creates whichever matches the counter when it lands. */
export const REFERRAL_INDEX_CANDIDATES = 16;
export function referralIndexCandidates(programId: PublicKey, total: number, count = REFERRAL_INDEX_CANDIDATES) {
  return Array.from({ length: count }, (_, i) => pda(programId, 'user_referral_index', u32(total + i)));
}
/** `referral_v2` fee receivers 1..=100; the contract also accepts 0 (the old fee vault), which this app avoids. */
export const REFERRAL_FEE_RECEIVER_COUNT = 100;
export const referralFeeReceiver = (programId: PublicKey, index: number) => pda(programId, 'referral_fee_receiver', Buffer.from([index]));
const randomBelow = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
/** A random receiver and fee in [fee - fee/50, fee], so no single address's balance reveals the activation count. */
export function randomActivationFee(referralFee: bigint) {
  const spread = referralFee / 50n;
  return { receiver: 1 + randomBelow(REFERRAL_FEE_RECEIVER_COUNT), lamports: referralFee - BigInt(randomBelow(Number(spread) + 1)) };
}
export type ClaimStep = 'initialize' | 'claim';
/**
 * Which two-step flow a progress report belongs to: a first LP reward claim, or a buy-and-stake (a SOL swap, then a
 * stake of what it bought).
 */
export type ProgressKind = 'claim' | 'buy';
/** The rank group table with the pool state and clock it belongs to: its tree hangs off that state's root. */
export type RankTable = { pool: Pool; meta: Uint8Array; now: bigint };
/** Rank reward for adding `amount` to `user`'s position. */
export const previewStake = (table: RankTable, user: Position | null, amount: bigint) => previewStakeLocal(table.pool, user, table.meta, amount, table.now);
/** The best stake per token against the table as it stands, the same for every viewer. */
export const optimalPrincipal = (table: RankTable) => optimalStake(table.pool, table.meta, currentMinimum(table.pool, table.now));
export const principalTiers = (table: RankTable) => stakeTiers(table.pool, table.meta, currentMinimum(table.pool, table.now));
export type Snapshot = {
  pool: Pool; user: Position | null; referral: Referral | null;
  mintProgram: PublicKey; balance: bigint; sol: bigint; now: bigint; lpSolFees: bigint | null; lpTokenFees: bigint | null; mintSupply: bigint;
  /** Reward minimum at `now`; the stored pool value lags until the next on-chain update. */
  minimum: bigint;
  /** The rank table this load already read for a ranked position; null otherwise (read it with `rankTable()`). */
  rankTable: RankTable | null;
  lpAmounts: { sol: bigint; token: bigint } | null;
  /** SOL per whole token from the DAMM pool and USD per SOL from SOL_USD_POOL; null when unreadable. */
  prices: { tokenSol: number | null; solUsd: number | null };
  /** Token side of the pool's reference liquidity at the live DAMM price (what the next LP operation would sample). */
  liveBoostTokens: bigint | null;
  /**
   * The launched DAMM pool's liquidity split at the live price: `locked` is the permanently locked launch liquidity,
   * `user` everything else (pool liquidity minus the locked part). Pending fees are excluded; null when unreadable.
   */
  lpTotals: { locked: { sol: bigint; token: bigint }; user: { sol: bigint; token: bigint } } | null;
  rewards: bigint[]; powers: bigint[]; daily: bigint[];
  /** The platform snapshot pool's buyback, read in the load's first batch; null before launch or without one. */
  buyback: Buyback | null;
};
/**
 * The platform snapshot pool's buyback after launch. `next` is the chain time the next round opens (0: now), null once
 * all rounds are spent; `round` is that round's lamports; `spent` counts the full rounds already bought (unit × rounds).
 * The last round's transaction is a separate read (`buybackTx`).
 */
type SnapshotPoolState = IdlAccounts<Theforce>['snapshotPool'];
export type Buyback = { rounds: number; next: number | null; round: bigint; spent: bigint; lastAt: number | null; treasury: string };
export type SwapView = {
  ready: boolean; fetched: number;
  wallet: { sol: bigint; balance: bigint; decimals: number } | null;
  market: { dammPool: PublicKey; state: AmmPool; mintA: Mint; mintB: Mint; programA: PublicKey; programB: PublicKey; clock: { slot: bigint; epoch: number; now: bigint } } | null;
  /** The USDC/USDT legs of router swaps, read in the same round (null while ROUTER_ENABLED is off). */
  router: RouterView | null;
};
/** `balances`: the wallet's USDC and USDT (null without a wallet); a leg is null when its pool could not be read. */
export type RouterView = { feeBps: number; usdc: { state: AmmPool; mintA: Mint; mintB: Mint } | null; usdt: ClmmPool | null; balances: Record<RouterToken, bigint> | null };
/**
 * A router quote: `buy` spends `input` of `token` for the project token, otherwise the project token for `token`.
 * `output` is net of the platform fee (`fee`, in `token`); `exact` when it comes from simulating the swap with the
 * wallet's own accounts, otherwise a local estimate from the pools' state.
 */
export type RouterQuote = { token: RouterToken; buy: boolean; input: bigint; output: bigint; minimum: bigint; fee: bigint; feeBps: number; exact: boolean; slippage: number; inputDecimals: number; outputDecimals: number; created: number };
/** `output` is net of the platform fee (`fee`, in SOL), which the router charges while ROUTER_ENABLED is on; 0 otherwise. */
export type SwapQuote = { input: bigint; inputSol: boolean; slippage: number; output: bigint; minimum: bigint; fee: bigint; feeBps: number; inputDecimals: number; outputDecimals: number; pool: string; created: number };
/** `output`/`out`: a withdrawal sold to one token ('SOL', 'USDC' or 'USDT') and the amount that sale is quoted to return. */
export type LpQuote = { liquidity: bigint; a: bigint; b: bigint; counterpart: bigint; created: number; input: bigint; token: string; method: string; adding: boolean; output?: string; out?: bigint };

/**
 * The token a client works on. Without one, the app's own token from config (TOKEN_MINT, DEFI_POOL, SNAPSHOT_POOL), as the
 * frontends use it. With one, its staking pool is ["defi_pool", mint]; `snapshotPool` names the snapshot pool it launched
 * from, for the buyback (none: the token has no buyback here); `symbol` labels it in messages.
 */
export type Project = { mint: string; snapshotPool?: string; symbol?: string };

export function createClient(connection: Connection, reuse = false, project?: Project) {
  connection = batchedConnection(connection, reuse);
  let projectMint = TOKEN_MINT, configured = DEFI_POOL, projectSnapshotPool = SNAPSHOT_POOL, projectSymbol = TOKEN_SYMBOL;
  if (project) {
    let mint: PublicKey;
    try { mint = new PublicKey(project.mint); } catch { throw new Error(`Not a token mint address: ${project.mint}`); }
    projectMint = mint.toBase58();
    configured = pda(new PublicKey(programIdl.address), 'defi_pool', mint.toBuffer()).toBase58();
    projectSnapshotPool = project.snapshotPool ?? '';
    projectSymbol = project.symbol ?? projectMint;
  }
  let pool: PublicKey = PublicKey.default;
  try { if (configured) pool = new PublicKey(configured); } catch { throw new Error('质押池配置异常，请联系项目维护者。'); }
  const provider = { connection } as AnchorProvider;
  const program = new Program<Theforce>(programIdl, provider);
  const custody = new Program<AssetCustody>(custodyIdl as AssetCustody, provider);
  const userAddress = (user: PublicKey) => pda(program.programId, 'user_stake', pool.toBuffer(), user.toBuffer());
  const referralAddress = (user: PublicKey) => pda(program.programId, 'user_referral', user.toBuffer());
  const marketAddress = () => pda(CUSTODY_ID, 'custody_market', pool.toBuffer());
  /**
   * Starts an operation: drops every cached account, then reads in one request what building a stake, unstake, claim
   * or swap needs, so the builders' many awaited reads resolve from that batch. The DAMM pool is the address a
   * launched project's pool takes; a pool elsewhere is only a wasted key.
   */
  function prefetch(user: PublicKey) {
    clearAccountCache(connection);
    const mint = new PublicKey(projectMint), market = marketAddress();
    // The clock completes what a swap reads (`swapView`), so a swap builds from this batch alone.
    const keys = [user, mint, NATIVE_MINT, SYSVAR_RENT_PUBKEY, SYSVAR_CLOCK_PUBKEY, deriveCustomizablePoolAddress(mint, NATIVE_MINT), referralAddress(user),
      ...(pool.equals(PublicKey.default) ? [] : [pool, userAddress(user), market, pda(CUSTODY_ID, 'custody_asset', market.toBuffer(), user.toBuffer())]),
      // Only a local validator, or a deployment without a built-in copy, reads its lookup table from the platform config.
      ...(isLocal(connection.rpcEndpoint) || !PLATFORM_LOOKUP_TABLE ? [pda(program.programId, 'defi_platform_config')] : [])];
    void connection.getMultipleAccountsInfo(keys, 'confirmed').catch(() => {});
  }
  /** getMinimumBalanceForRentExemption from the Rent sysvar, so it rides the batched reads instead of its own request. */
  async function rentExempt(bytes: number) {
    const info = await connection.getAccountInfo(SYSVAR_RENT_PUBKEY, 'confirmed');
    if (!info || info.data.length < 16) return connection.getMinimumBalanceForRentExemption(bytes);
    return Math.floor(Number(BigInt(128 + bytes) * info.data.readBigUInt64LE(0)) * info.data.readDoubleLE(8));
  }
  /** A wallet's LP fee uplines never change once it is bound, so the walk up the chain is kept in the browser. */
  async function uplines(user: PublicKey) {
    const key = `nova.uplines:${program.programId.toBase58()}:${user.toBase58()}`;
    try {
      const stored = localStorage.getItem(key);
      if (stored) return (JSON.parse(stored) as { k: string; w: boolean }[]).map(a => ({ pubkey: new PublicKey(a.k), isSigner: false, isWritable: a.w }));
    } catch { /* Storage may be unavailable or the entry corrupt: walk the chain again. */ }
    const accounts = await referralUplines(program, user);
    // An empty walk may be a wallet not bound yet; it is one read, so only a real chain is kept.
    if (accounts.length) try { localStorage.setItem(key, JSON.stringify(accounts.map(a => ({ k: a.pubkey.toBase58(), w: a.isWritable })))); } catch { /* Keep the walk for this call only. */ }
    return accounts;
  }
  async function resolvePool(required = true) {
    if (!pool.equals(PublicKey.default)) return;
    const mint = new PublicKey(projectMint);
    const sale = await program.account.presale.fetchNullable(pda(program.programId, 'presale', mint.toBuffer()));
    if (!sale || !sale.launched) {
      if (required) throw new Error('质押池尚未开放');
      return;
    }
    pool = pda(program.programId, 'defi_pool', mint.toBuffer());
  }
  const amm = new CpAmm(connection);
  // The project's lookup table, stored in the pool state at launch. Its canonical addresses follow from the mint, so
  // compiling with it reads nothing more; a pool launched without one (none on mainnet) compiles without it.
  let projectLookups: Promise<AddressLookupTableAccount[]> | null = null;
  const projectTables = () => projectLookups ??= (async () => {
    await resolvePool();
    const state = await program.account.defiPoolState.fetch(pool);
    return state.lookupTable.equals(PublicKey.default) ? [] : [poolLookupTable(program.programId, state.tokenMint, state.lookupTable)];
  })().catch(error => { projectLookups = null; throw error; });
  const withProject = <A extends unknown[]>(build: (...args: A) => Promise<Bundle>) => async (...args: A): Promise<Bundle> => {
    const [bundle, lookups] = await Promise.all([build(...args), projectTables()]);
    return { ...bundle, lookups: [...(bundle.lookups ?? []), ...lookups] };
  };
  async function readOwned(address: PublicKey, owner: PublicKey) {
    const account = await connection.getAccountInfo(address, 'confirmed');
    if (!account || !account.owner.equals(owner)) throw new Error('未找到当前版本的链上账户，请核对 RPC 网络与池地址。');
    return account;
  }
  async function loadEmission() {
    await resolvePool();
    const [poolInfo, mintInfo, clock] = await Promise.all([
      readOwned(pool, program.programId), readOwnedMint(new PublicKey(projectMint)),
      connection.getAccountInfo(SYSVAR_CLOCK_PUBKEY, 'confirmed'),
    ]);
    const state = program.coder.accounts.decode<Pool>('defiPoolState', poolInfo.data);
    if (state.tokenMint.toBase58() !== projectMint) throw new Error('质押池代币与当前项目不匹配');
    const mint = unpackMint(state.tokenMint, mintInfo, mintInfo.owner);
    if (mint.decimals !== Number(state.decimals)) throw new Error('代币精度与池配置不匹配');
    return { pool: state, mintSupply: mint.supply, now: clock ? le(clock.data.subarray(32, 40), true) : bi(state.lastUpdateTime) };
  }
  async function loadReferral(user: PublicKey | null, includePeople: boolean) {
    if (!user) return { referral: null, people: [], downstream: 0 };
    if (includePeople) await resolvePool(false);
    const withPool = includePeople && !pool.equals(PublicKey.default);
    // One batch: record page 0 rides along whole, so the invite list needs only one more read (wallets and node pages).
    const [referral, poolInfo, platform, map, record] = await Promise.all([
      program.account.userReferralState.fetchNullable(referralAddress(user)),
      withPool ? connection.getAccountInfo(pool, 'confirmed') : null,
      includePeople ? readOwned(pda(program.programId, 'platform_referral_state'), program.programId) : null,
      withPool ? connection.getAccountInfo(poolDataAddress(program.programId, pool, 0), 'confirmed') : null,
      includePeople ? connection.getAccountInfo(pda(program.programId, 'platform_referral_record', Buffer.alloc(8)), 'confirmed') : null,
    ]);
    if (!referral || !platform) return { referral, people: [], downstream: 0 };
    // Invitation accounts are global and exist before a project launches its staking pool.
    if (poolInfo && (!poolInfo.owner.equals(program.programId) || !map?.owner.equals(program.programId))) {
      throw new Error('未找到当前版本的链上账户，请核对 RPC 网络与池地址。');
    }
    const state = poolInfo ? program.coder.accounts.decode<Pool>('defiPoolState', poolInfo.data) : null;
    if (state && state.tokenMint.toBase58() !== projectMint) throw new Error('质押池代币与当前项目不匹配');
    const { people, downstream } = await readDirectReferrals(program, pool, state, referral.selfIndex, [platform.data, map?.data ?? null, record?.owner.equals(program.programId) ? record.data : null]);
    return { referral, people, downstream };
  }
  /**
   * What the last load learnt about a wallet's position, kept per program, pool and wallet: the tree slot never
   * changes once assigned, so the next load can read that node and, for a ranked position, the rank tables at once;
   * the LP position stays the same while the wallet holds liquidity.
   */
  type PositionHint = { stindex: number | null; capacity: number; ranked: boolean; lp: string | null };
  const hintKey = (user: PublicKey) => `nova.position:${program.programId.toBase58()}:${pool.toBase58()}:${user.toBase58()}`;
  function readHint(user: PublicKey): PositionHint | null {
    try {
      const hint = JSON.parse(localStorage.getItem(hintKey(user)) || 'null');
      if (!hint || !Number.isInteger(hint.capacity) || hint.capacity <= 0) return null;
      const lp = typeof hint.lp === 'string' ? new PublicKey(hint.lp).toBase58() : null;
      return { stindex: Number.isInteger(hint.stindex) && hint.stindex >= 0 ? hint.stindex : null, capacity: hint.capacity, ranked: hint.ranked === true, lp };
    } catch { return null; }
  }
  function writeHint(user: PublicKey, hint: PositionHint | null) {
    try { if (hint) localStorage.setItem(hintKey(user), JSON.stringify(hint)); else localStorage.removeItem(hintKey(user)); } catch { /* Storage may be unavailable: the next load reads in two rounds. */ }
  }
  async function load(user: PublicKey | null): Promise<Snapshot | { pool: null; referral: Referral | null }> {
    await resolvePool(false);
    const hint = user && !pool.equals(PublicKey.default) ? readHint(user) : null;
    const keys = [pool, SYSVAR_CLOCK_PUBKEY, new PublicKey(projectMint),
      ...(user ? [userAddress(user), referralAddress(user), user] : []),
      // Shared page metadata and wallet ATAs fit in the existing first batch. Referral pages and the pool user map grow
      // with every user, so the invite page reads them itself rather than every staking load.
      ...(reuse ? [pda(program.programId, 'presale', new PublicKey(projectMint).toBuffer()), ...(user ? [
        ...[TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID].map(tokenProgram => getAssociatedTokenAddressSync(new PublicKey(projectMint), user, false, tokenProgram)),
      ] : [])] : [])];
    // Prices ride along: the LP market names the DAMM pool (read in the second batch), and the SOL/USDC pool is fixed.
    const marketIndex = keys.push(marketAddress(), new PublicKey(SOL_USD_POOL)) - 2;
    // The buyback card rides along too: the snapshot pool and its treasury.
    const snapshotKeys = buybackKeys(), buybackIndex = snapshotKeys.length ? keys.push(...snapshotKeys) - 2 : -1;
    // Guesses join the first batch: the rank tables a ranked position needed last time, and the DAMM pool at the address
    // a launched project's pool takes. The node is a sliced read, so it is a request of its own, sent alongside.
    // A wrong guess only costs the second round it would have taken anyway.
    const rankGuessIndex = hint?.ranked ? keys.push(poolDataAddress(program.programId, pool, 2), poolDataAddress(program.programId, pool, 3)) - 2 : -1;
    // lpFees reads the LP position after the custody asset that names it; the remembered one is served from this batch.
    if (hint?.lp) keys.push(new PublicKey(hint.lp));
    const dammGuess = deriveCustomizablePoolAddress(new PublicKey(projectMint), NATIVE_MINT);
    const dammGuessIndex = keys.push(dammGuess) - 1;
    const nodeRead = (stindex: number, capacity: number) => connection.getAccountInfo(poolDataAddress(program.programId, pool, 1, Math.floor(stindex / capacity)),
      { commitment: 'confirmed', dataSlice: { offset: POOL_DATA_HEADER + (stindex % capacity) * 64, length: 64 } });
    const guessedNode = hint && hint.stindex !== null ? nodeRead(hint.stindex, hint.capacity).catch(() => null) : null;
    const feesPromise = user ? lpFees(user).catch(() => null) : Promise.resolve(null);
    const infos = await connection.getMultipleAccountsInfo(keys, 'confirmed');
    const decode = <T,>(name: string, info: AccountInfo<Buffer> | null | undefined): T | null => {
      if (!info) return null;
      if (!info.owner.equals(program.programId)) throw new Error('链上账户所属程序不匹配');
      return program.coder.accounts.decode<T>(name, info.data);
    };
    const referral = decode<Referral>('userReferralState', user ? infos[4] : null);
    if (pool.equals(PublicKey.default) || !infos[0]) return { pool: null, referral };
    const state = decode<Pool>('defiPoolState', infos[0])!;
    const position = decode<Position>('defiUserState', user ? infos[3] : null);
    if (position && !position.address.equals(user!)) throw new Error('质押账户与当前钱包不匹配');
    if (state.tokenMint.toBase58() !== projectMint) throw new Error('质押池代币与当前项目不匹配');
    const mintInfo = infos[2];
    if (!mintInfo || ![TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID].some(p => mintInfo.owner.equals(p))) throw new Error('代币账户无效');
    const mint = unpackMint(state.tokenMint, mintInfo, mintInfo.owner);
    if (mint.decimals !== Number(state.decimals)) throw new Error('代币精度与池配置不匹配');
    const now = infos[1] ? le(infos[1].data.subarray(32, 40), true) : bi(state.lastUpdateTime);
    const extra: PublicKey[] = [];
    // The rank table and its reward offsets grow with every distinct balance. Only a ranked position needs them for its
    // rewards here; everyone else gets the table in one later read (`rankTable`) once this load has settled.
    const ranked = !!position && bi(position.principal) >= 10n ** bi(state.decimals);
    const rankIndex = ranked && rankGuessIndex < 0 ? extra.push(poolDataAddress(program.programId, pool, 2), poolDataAddress(program.programId, pool, 3)) - 2 : -1;
    const hasNode = !!position && position.stindex !== EMPTY;
    // A node page holds every staker in it; read only this user's 64-byte node, beside the second batch.
    const guessed = hasNode && hint?.stindex === position.stindex && hint.capacity === state.nodePageCapacity;
    const nodePromise = !hasNode ? null : guessed ? guessedNode : nodeRead(position.stindex, state.nodePageCapacity);
    const ata = user ? getAssociatedTokenAddressSync(state.tokenMint, user, false, mintInfo.owner) : null;
    if (ata) extra.push(ata);
    const ataIndex = extra.length - 1;
    // Prices are decoration: an unreadable market or pool hides the USD values, never fails the load.
    const marketInfo = infos[marketIndex];
    let dammIndex = -1, dammFirst: AccountInfo<Buffer> | null = null;
    try {
      if (marketInfo?.owner.equals(CUSTODY_ID)) {
        const market = custody.coder.accounts.decode<IdlAccounts<AssetCustody>['custodyMarket']>('custodyMarket', marketInfo.data);
        if (market.mainPool.equals(pool)) {
          if (market.dammPool.equals(dammGuess)) dammFirst = infos[dammGuessIndex];
          else dammIndex = extra.push(market.dammPool) - 1;
        }
      }
    } catch { /* no market, no token price */ }
    const [data, nodeInfo] = await Promise.all([extra.length ? connection.getMultipleAccountsInfo(extra, 'confirmed') : [], nodePromise]);
    const [rankMeta, rankReward] = !ranked ? [null, null] : rankIndex >= 0 ? [data[rankIndex], data[rankIndex + 1]] : [infos[rankGuessIndex], infos[rankGuessIndex + 1]];
    const prices = { tokenSol: null as number | null, solUsd: null as number | null };
    let liveBoostTokens: bigint | null = null;
    let lpTotals: Snapshot['lpTotals'] = null;
    try {
      prices.solUsd = whirlpoolSolUsd(infos[marketIndex + 1]);
      const dammInfo = dammIndex >= 0 ? data[dammIndex] : dammFirst;
      if (dammInfo?.owner.equals(CP_AMM_PROGRAM_ID)) {
        // The SDK program's coder, camel-cased like fetchPoolState's result.
        const damm = amm._program.coder.accounts.decode<AmmPool>('pool', dammInfo.data);
        const solIsA = damm.tokenAMint.equals(NATIVE_MINT);
        if ((solIsA ? damm.tokenBMint : damm.tokenAMint).equals(state.tokenMint) && (solIsA || damm.tokenBMint.equals(NATIVE_MINT))) {
          prices.tokenSol = dammTokenSol(bi(damm.sqrtPrice), solIsA, mint.decimals);
          const [a, b] = getLiquidityHandler(damm).getAmountsForModifyLiquidity(state.referenceLiquidity, Rounding.Down);
          liveBoostTokens = bi(solIsA ? b : a);
          const side = (liquidity: BN) => {
            const [x, y] = getLiquidityHandler(damm).getAmountsForModifyLiquidity(liquidity, Rounding.Down);
            return { sol: bi(solIsA ? x : y), token: bi(solIsA ? y : x) };
          };
          lpTotals = { locked: side(damm.permanentLockLiquidity), user: side(damm.liquidity.sub(damm.permanentLockLiquidity)) };
        }
      }
    } catch { /* hide the USD values */ }
    if (ranked && (!rankMeta?.owner.equals(program.programId) || !rankReward?.owner.equals(program.programId))) throw new Error('质押池排名数据尚未就绪');
    if (hasNode && (!nodeInfo?.owner.equals(program.programId) || nodeInfo.data.length !== 64)) throw new Error('质押池排名数据尚未就绪');
    const node = hasNode ? nodeInfo!.data : null;
    // Below one whole token the position has no rank group, and rewardSnapshot reads neither table.
    const rewards = rewardSnapshot(state, position, ranked ? rankMeta!.data : new Uint8Array(), ranked ? rankReward!.data : new Uint8Array(), node, now);
    const tokenAccount = ata ? data[ataIndex] : null;
    const balance = ata && tokenAccount ? unpackAccount(ata, tokenAccount, mintInfo.owner).amount : 0n;
    const fees = await feesPromise;
    // A failed fee read keeps the remembered LP position rather than forgetting it.
    const lp = fees ? fees.position?.toBase58() ?? null : hint?.lp ?? null;
    if (user) writeHint(user, hasNode || lp ? { stindex: hasNode ? position.stindex : null, capacity: state.nodePageCapacity, ranked, lp } : null);
    const lpSolFees = fees?.sol ?? null, lpTokenFees = fees?.token ?? null;
    const minimum = currentMinimum(state, now);
    return { rankTable: ranked ? { pool: state, meta: rankMeta!.data, now } : null, pool: state, user: position, referral, lpSolFees, lpTokenFees, lpAmounts: fees?.amounts ?? null, mintSupply: mint.supply, minimum, mintProgram: mintInfo.owner, balance, sol: BigInt(infos[5]?.lamports || 0), now, prices, liveBoostTokens, lpTotals, ...rewards,
      buyback: buybackIndex < 0 ? null : (() => { try { return buybackState(infos[buybackIndex], infos[buybackIndex + 1], snapshotKeys[1]); } catch { return null; } })() };
  }
  /**
   * The position's reward figures re-read for the page's periodic correction: pool state, clock and the position in one
   * read, the rank tables only for a ranked position, and the position's own 64-byte node beside it. Null when the
   * position has changed shape since `last` (rank or node), which a full load handles.
   * With `fees` (the claim dialog) the LP fee accounts join the same batch: custody asset and market, and the LP
   * position the last load remembered with the DAMM pool at its derived address. Null too when either has moved.
   */
  async function rewards(user: PublicKey, last: Snapshot, fees = false): Promise<{ rewards: bigint[]; daily: bigint[]; fees?: { sol: bigint; token: bigint } } | null> {
    await resolvePool(false);
    if (pool.equals(PublicKey.default) || !last.user) return null;
    clearAccountCache(connection);
    const ranked = bi(last.user.principal) >= 10n ** bi(last.pool.decimals), stindex = last.user.stindex, capacity = last.pool.nodePageCapacity;
    const keys = [pool, SYSVAR_CLOCK_PUBKEY, userAddress(user), ...(ranked ? [poolDataAddress(program.programId, pool, 2), poolDataAddress(program.programId, pool, 3)] : [])];
    const marketKey = marketAddress(), lp = fees ? readHint(user)?.lp ?? null : null, dammKey = deriveCustomizablePoolAddress(new PublicKey(projectMint), NATIVE_MINT);
    const feeIndex = fees ? keys.push(pda(CUSTODY_ID, 'custody_asset', marketKey.toBuffer(), user.toBuffer()), marketKey, ...(lp ? [new PublicKey(lp), dammKey] : [])) - (lp ? 4 : 2) : -1;
    const [infos, nodeInfo] = await Promise.all([connection.getMultipleAccountsInfo(keys, 'confirmed'),
      stindex === EMPTY ? null : connection.getAccountInfo(poolDataAddress(program.programId, pool, 1, Math.floor(stindex / capacity)),
        { commitment: 'confirmed', dataSlice: { offset: POOL_DATA_HEADER + (stindex % capacity) * 64, length: 64 } })]);
    const [poolInfo, clock, userInfo, meta, offsets] = infos;
    if (!poolInfo?.owner.equals(program.programId) || !userInfo?.owner.equals(program.programId)) return null;
    const state = program.coder.accounts.decode<Pool>('defiPoolState', poolInfo.data);
    const position = program.coder.accounts.decode<Position>('defiUserState', userInfo.data);
    if (!position.address.equals(user) || position.stindex !== stindex || state.nodePageCapacity !== capacity || (bi(position.principal) >= 10n ** bi(state.decimals)) !== ranked) return null;
    if (ranked && (!meta?.owner.equals(program.programId) || !offsets?.owner.equals(program.programId))) return null;
    if (stindex !== EMPTY && (!nodeInfo?.owner.equals(program.programId) || nodeInfo.data.length !== 64)) return null;
    const now = clock ? le(clock.data.subarray(32, 40), true) : bi(state.lastUpdateTime);
    const { rewards, daily } = rewardSnapshot(state, position, ranked ? meta!.data : new Uint8Array(), ranked ? offsets!.data : new Uint8Array(), nodeInfo?.data ?? null, now);
    if (!fees) return { rewards, daily };
    // The same checks as lpFees, against the accounts read above.
    const [assetInfo, marketInfo, positionInfo, dammInfo] = infos.slice(feeIndex);
    if (!assetInfo) return { rewards, daily, fees: { sol: 0n, token: 0n } };
    if (!assetInfo.owner.equals(CUSTODY_ID) || !marketInfo?.owner.equals(CUSTODY_ID)) return null;
    const asset = custody.coder.accounts.decode<IdlAccounts<AssetCustody>['custodyAsset']>('custodyAsset', assetInfo.data);
    if (asset.position.equals(PublicKey.default)) return { rewards, daily, fees: { sol: 0n, token: 0n } };
    const market = custody.coder.accounts.decode<IdlAccounts<AssetCustody>['custodyMarket']>('custodyMarket', marketInfo.data);
    if (!asset.user.equals(user) || !asset.market.equals(marketKey) || !market.mainPool.equals(pool) || market.mint.toBase58() !== projectMint) return null;
    if (asset.position.toBase58() !== lp || !market.dammPool.equals(dammKey) || !positionInfo?.owner.equals(CP_AMM_PROGRAM_ID) || !dammInfo?.owner.equals(CP_AMM_PROGRAM_ID)) return null;
    const damm = amm._program.coder.accounts.decode<AmmPool>('pool', dammInfo.data);
    const lpPosition = amm._program.coder.accounts.decode<PositionState>('position', positionInfo.data);
    if (!lpPosition.pool.equals(market.dammPool) || !lpPosition.nftMint.equals(asset.nftMint)) return null;
    const nativeA = damm.tokenAMint.equals(NATIVE_MINT);
    if (!(nativeA ? damm.tokenBMint : damm.tokenAMint).equals(market.mint) || !(nativeA ? damm.tokenAMint : damm.tokenBMint).equals(NATIVE_MINT) || damm.collectFeeMode !== 0) return null;
    const unclaimed = getUnClaimLpFee(damm, lpPosition);
    return { rewards, daily, fees: { sol: bi(nativeA ? unclaimed.feeTokenA : unclaimed.feeTokenB), token: bi(nativeA ? unclaimed.feeTokenB : unclaimed.feeTokenA) } };
  }
  /** Rent-exempt minimum of the treasury, a zero-data System account, at the default rent (as Rent::minimum_balance(0)). */
  const TREASURY_RENT = 890_880n;
  function snapshotPoolKey() {
    try { return projectSnapshotPool ? new PublicKey(projectSnapshotPool) : null; } catch { return null; }
  }
  /** The buyback card's figures: pool and treasury in one read, then the treasury's recent signatures for the last round. */
  /** The buyback figures from the snapshot pool and its treasury, null before launch or without a configured pool. */
  function buybackState(info: AccountInfo<Buffer> | null | undefined, treasuryInfo: AccountInfo<Buffer> | null | undefined, treasury: PublicKey): Buyback | null {
    if (!info?.owner.equals(program.programId)) return null;
    const state = program.coder.accounts.decode<SnapshotPoolState>('snapshotPool', info.data);
    if (!state.launched) return null;
    const rounds = state.buybackRounds, unit = bi(state.buybackUnit);
    const lamports = BigInt(treasuryInfo?.lamports ?? 0), spendable = lamports > TREASURY_RENT ? lamports - TREASURY_RENT : 0n;
    // Same split as round_amount on chain: the last round, or a treasury too small for rounds, takes everything.
    const round = rounds >= SNAPSHOT_BUYBACK_ROUNDS ? 0n : rounds + 1 === SNAPSHOT_BUYBACK_ROUNDS || unit === 0n ? spendable : unit < spendable ? unit : spendable;
    return { rounds, next: nextBuybackAt(state), round, spent: unit * BigInt(rounds), lastAt: rounds > 0 ? Number(state.lastBuybackAt.toString()) : null, treasury: treasury.toBase58() };
  }
  /** Snapshot pool and treasury, which the staking load reads in its first batch. */
  const buybackKeys = () => {
    const key = snapshotPoolKey();
    return key ? [key, snapshotTreasuryAddress(program.programId, key)] : [];
  };
  /** A fresh read of the buyback figures alone, for the minute checks while a round is due. */
  async function buyback(): Promise<Buyback | null> {
    const keys = buybackKeys();
    if (!keys.length) return null;
    clearAccountCache(connection);
    const [info, treasuryInfo] = await connection.getMultipleAccountsInfo(keys, 'confirmed');
    return buybackState(info, treasuryInfo, keys[1]);
  }
  /** The last round's transaction: after launch only buybacks spend from the treasury, so the one at its time. */
  async function buybackTx(lastAt: number) {
    const keys = buybackKeys();
    if (!keys.length) return null;
    const signatures = await connection.getSignaturesForAddress(keys[1], { limit: 10 }, 'confirmed');
    return signatures.find(s => !s.err && s.blockTime != null && Math.abs(s.blockTime - lastAt) <= 60)?.signature ?? null;
  }
  /** Spends the round that is due; the contract checks the interval and pays the caller nothing. */
  async function runBuyback(user: PublicKey): Promise<Bundle> {
    const key = snapshotPoolKey();
    if (!key) throw new Error('未配置快照池');
    const [info, clock] = await connection.getMultipleAccountsInfo([key, SYSVAR_CLOCK_PUBKEY], 'confirmed');
    if (!info?.owner.equals(program.programId)) throw new Error('快照池不存在');
    const state = program.coder.accounts.decode<SnapshotPoolState>('snapshotPool', info.data);
    if (!state.launched) throw new Error('发射后才能回购');
    const next = nextBuybackAt(state);
    if (next === null) throw new Error('回购已全部完成');
    if (clock && next > Number(le(clock.data.subarray(32, 40), true))) throw new Error('下一轮回购尚未到时间');
    const built = await buildSnapshotBuyback(program, state.id, user);
    // No DeFi pages to discover; the wallet previews the swap.
    return { instructions: built.instructions, simulate: false };
  }
  /** Pool state, rank table and clock in one read, so the table matches the root it hangs from. */
  async function rankTable(): Promise<RankTable> {
    await resolvePool(false);
    const [poolInfo, metaInfo, clock] = await connection.getMultipleAccountsInfo([pool, poolDataAddress(program.programId, pool, 2), SYSVAR_CLOCK_PUBKEY], 'confirmed');
    if (!poolInfo?.owner.equals(program.programId) || !metaInfo?.owner.equals(program.programId)) throw new Error('质押池排名数据尚未就绪');
    const state = program.coder.accounts.decode<Pool>('defiPoolState', poolInfo.data);
    return { pool: state, meta: metaInfo.data, now: clock ? le(clock.data.subarray(32, 40), true) : bi(state.lastUpdateTime) };
  }
  async function readOwnedMint(mint: PublicKey) {
    const info = await connection.getAccountInfo(mint, 'confirmed');
    if (!info || ![TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID].some(p => info.owner.equals(p))) throw new Error('代币账户无效');
    return info;
  }
  async function lpFees(user: PublicKey) {
    await resolvePool();
    const marketKey = marketAddress();
    const [asset, market] = await Promise.all([
      custody.account.custodyAsset.fetchNullable(pda(CUSTODY_ID, 'custody_asset', marketKey.toBuffer(), user.toBuffer())),
      custody.account.custodyMarket.fetch(marketKey),
    ]);
    if (!asset || asset.position.equals(PublicKey.default)) return { sol: 0n, token: 0n, amounts: { sol: 0n, token: 0n }, position: null };
    if (!asset.user.equals(user) || !asset.market.equals(marketKey)) throw new Error('LP 托管仓位不匹配');
    if (!market.mainPool.equals(pool) || market.mint.toBase58() !== projectMint) throw new Error('LP 市场不匹配');
    const [state, position] = await Promise.all([amm.fetchPoolState(market.dammPool), amm.fetchPositionState(asset.position)]);
    if (!position.pool.equals(market.dammPool) || !position.nftMint.equals(asset.nftMint)) throw new Error('LP 仓位不匹配');
    const nativeA = state.tokenAMint.equals(NATIVE_MINT);
    if (!(nativeA ? state.tokenBMint : state.tokenAMint).equals(market.mint) || !(nativeA ? state.tokenAMint : state.tokenBMint).equals(NATIVE_MINT) || state.collectFeeMode !== 0) throw new Error('LP 交易对或手续费模式不匹配');
    const fees = getUnClaimLpFee(state, position);
    // Underlying assets at the current pool price, excluding unclaimed fees.
    const [a, b] = getLiquidityHandler(state).getAmountsForModifyLiquidity(position.unlockedLiquidity, Rounding.Down);
    return { sol: bi(nativeA ? fees.feeTokenA : fees.feeTokenB), token: bi(nativeA ? fees.feeTokenB : fees.feeTokenA), amounts: { sol: bi(nativeA ? a : b), token: bi(nativeA ? b : a) }, position: asset.position };
  }
  async function walletBalance(user: PublicKey) {
    const mintAddress = new PublicKey(projectMint);
    const atas = [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID].map(owner => getAssociatedTokenAddressSync(mintAddress, user, false, owner));
    const [mintInfo, wallet, legacyAccount, token2022Account] = await connection.getMultipleAccountsInfo([mintAddress, user, ...atas], 'confirmed');
    if (!mintInfo || ![TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID].some(p => mintInfo.owner.equals(p))) throw new Error('代币账户无效');
    const mint = unpackMint(mintAddress, mintInfo, mintInfo.owner);
    const legacy = mintInfo.owner.equals(TOKEN_PROGRAM_ID);
    const account = legacy ? legacyAccount : token2022Account, ata = atas[legacy ? 0 : 1];
    return { sol: BigInt(wallet?.lamports || 0), balance: account ? unpackAccount(ata, account, mintInfo.owner).amount : 0n, decimals: mint.decimals };
  }
  async function lpState() {
    await resolvePool();
    const market = await custody.account.custodyMarket.fetch(marketAddress());
    if (!market.mainPool.equals(pool)) throw new Error('LP 市场与质押池不匹配');
    const state = await amm.fetchPoolState(market.dammPool);
    if (!state.tokenAMint.equals(NATIVE_MINT) && !state.tokenBMint.equals(NATIVE_MINT)) throw new Error(`当前 LP 池不是 ${projectSymbol} / SOL 池`);
    const [a, b] = await Promise.all([readOwnedMint(state.tokenAMint), readOwnedMint(state.tokenBMint)]);
    const mintA = unpackMint(state.tokenAMint, a, a.owner), mintB = unpackMint(state.tokenBMint, b, b.owner);
    const forcePool = await program.account.defiPoolState.fetch(pool);
    if (![state.tokenAMint, state.tokenBMint].some(m => m.equals(forcePool.tokenMint))) throw new Error(`LP ${projectSymbol} 不匹配`);
    return { market, state, mintA, mintB, programA: a.owner, programB: b.owner };
  }
  /**
   * Everything the swap page shows and quotes from, in one fresh read: whether the token trades yet (before launch
   * the mint and LP market are absent), the wallet's balances, and the DAMM pool with its mints and the clock. The
   * DAMM pool sits at the address a launch gives it; only a market naming another pool costs a second read.
   * `fresh: false` reads through the operation's cache instead, which a transaction's prefetch has just filled.
   */
  async function swapView(user: PublicKey | null, fresh = true): Promise<SwapView> {
    await resolvePool(false);
    if (fresh) clearAccountCache(connection);
    const mint = new PublicKey(projectMint), dammGuess = deriveCustomizablePoolAddress(mint, NATIVE_MINT);
    const atas = user ? [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID].map(owner => getAssociatedTokenAddressSync(mint, user, false, owner)) : [];
    const launched = !pool.equals(PublicKey.default);
    const base = [mint, NATIVE_MINT, SYSVAR_CLOCK_PUBKEY, dammGuess, ...(launched ? [marketAddress(), pool] : []), ...(user ? [user, ...atas] : [])];
    const routerKeys = ROUTER_ENABLED ? [routerPool('USDC'), routerPool('USDT'), new PublicKey(USDC_MINT), launchpadConfigAddress(program.programId), ...(user ? ROUTER_TOKENS.map(t => getAssociatedTokenAddressSync(routerMint(t), user)) : [])] : [];
    const keys = [...base, ...routerKeys];
    const infos = await connection.getMultipleAccountsInfo(keys, 'confirmed');
    const router = ROUTER_ENABLED ? readRouter(infos.slice(base.length), infos[1], user) : null;
    const fetched = Date.now();
    const [mintInfo, wsolInfo, clockInfo, guessInfo] = infos, marketInfo = launched ? infos[4] : null, poolInfo = launched ? infos[5] : null;
    const own = launched ? 6 : 4;
    const tokenProgram = mintInfo && [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID].find(p => mintInfo.owner.equals(p));
    const tokenMint = mintInfo && tokenProgram ? unpackMint(mint, mintInfo, tokenProgram) : null;
    let wallet: SwapView['wallet'] = null;
    if (user && tokenMint) {
      const legacy = tokenProgram!.equals(TOKEN_PROGRAM_ID), account = infos[own + (legacy ? 1 : 2)];
      wallet = { sol: BigInt(infos[own]?.lamports || 0), balance: account ? unpackAccount(atas[legacy ? 0 : 1], account, tokenProgram!).amount : 0n, decimals: tokenMint.decimals };
    }
    if (!tokenMint || !marketInfo?.owner.equals(CUSTODY_ID)) return { ready: false, wallet, market: null, fetched, router };
    const market = custody.coder.accounts.decode<IdlAccounts<AssetCustody>['custodyMarket']>('custodyMarket', marketInfo.data);
    if (!market.mainPool.equals(pool)) throw new Error('LP 市场与质押池不匹配');
    const dammInfo = market.dammPool.equals(dammGuess) ? guessInfo : await connection.getAccountInfo(market.dammPool, 'confirmed');
    if (!dammInfo?.owner.equals(CP_AMM_PROGRAM_ID)) throw new Error('LP 池不存在');
    const state = amm._program.coder.accounts.decode<AmmPool>('pool', dammInfo.data);
    if (!state.tokenAMint.equals(NATIVE_MINT) && !state.tokenBMint.equals(NATIVE_MINT)) throw new Error(`当前 LP 池不是 ${projectSymbol} / SOL 池`);
    if (![state.tokenAMint, state.tokenBMint].some(m => m.equals(mint))) throw new Error(`LP ${projectSymbol} 不匹配`);
    if (!poolInfo?.owner.equals(program.programId) || !program.coder.accounts.decode<Pool>('defiPoolState', poolInfo.data).tokenMint.equals(mint)) throw new Error(`LP ${projectSymbol} 不匹配`);
    if (!wsolInfo?.owner.equals(TOKEN_PROGRAM_ID)) throw new Error('代币账户无效');
    if (!clockInfo || clockInfo.data.length < 40) throw new Error('无法读取链上报价时间');
    const wsol = unpackMint(NATIVE_MINT, wsolInfo, TOKEN_PROGRAM_ID), solIsA = state.tokenAMint.equals(NATIVE_MINT);
    const clock = { slot: clockInfo.data.readBigUInt64LE(0), epoch: Number(clockInfo.data.readBigUInt64LE(16)), now: clockInfo.data.readBigInt64LE(32) };
    return { ready: true, wallet, fetched, router, market: { dammPool: market.dammPool, state, clock,
      mintA: solIsA ? wsol : tokenMint, mintB: solIsA ? tokenMint : wsol, programA: solIsA ? TOKEN_PROGRAM_ID : tokenProgram!, programB: solIsA ? tokenProgram! : TOKEN_PROGRAM_ID } };
  }
  /** Slippage in percent, 0.1%–20% in steps of 0.01%, as basis points. */
  function slippageBps(slippage: number) {
    const bps = Math.round(slippage * 100);
    if (!Number.isFinite(slippage) || Math.abs(slippage * 100 - bps) > 1e-6 || bps < 10 || bps > 2000) throw new Error('滑点应为 0.1%–20%');
    return BigInt(bps);
  }
  /**
   * A quote from a swap view, computed locally; `created` is when the view was read. With the router on, the platform
   * fee comes off the SOL side as the contract takes it: from the input when buying, from the output when selling.
   */
  function quoteSwap(view: SwapView, input: bigint, inputSol: boolean, slippage: number): SwapQuote {
    if (input <= 0n || input > (1n << 64n) - 1n) throw new Error('请输入有效的兑换数量');
    const bps = slippageBps(slippage);
    const m = view.market;
    if (!m) throw new Error('质押池尚未开放');
    const { state, mintA, mintB, clock } = m;
    const inputMint = inputSol ? NATIVE_MINT : new PublicKey(projectMint);
    const isA = state.tokenAMint.equals(inputMint);
    const feeBps = view.router?.feeBps ?? 0;
    let fee: bigint, output: bigint;
    if (inputSol) { fee = routerFee(input, feeBps); output = dammOut(state, mintA, mintB, clock, inputMint, input - fee); }
    else { const gross = dammOut(state, mintA, mintB, clock, inputMint, input); fee = routerFee(gross, feeBps); output = gross - fee; }
    const minimum = output * (10_000n - bps) / 10_000n;
    if (minimum <= 0n) throw new Error('兑换数量太小或池内流动性不足');
    return { input, inputSol, slippage, output, minimum, fee, feeBps, outputDecimals: (isA ? mintB : mintA).decimals, inputDecimals: (isA ? mintA : mintB).decimals, pool: m.dammPool.toBase58(), created: view.fetched };
  }
  async function swapQuote(input: bigint, inputSol: boolean, slippage: number): Promise<SwapQuote> {
    return quoteSwap(await swapView(null), input, inputSol, slippage);
  }
  async function swap(user: PublicKey, q: SwapQuote): Promise<Bundle> {
    if (Date.now() - q.created > 30000) throw new Error('报价已过期，请重新报价');
    const view = await swapView(null, false), fresh = quoteSwap(view, q.input, q.inputSol, q.slippage);
    if (fresh.pool !== q.pool || fresh.output < q.minimum) throw new Error('池内价格已变化，请确认新报价后重试');
    if (ROUTER_ENABLED) return routedSolSwap(user, view, q);
    const { dammPool, state, programA, programB } = view.market!;
    const project = new PublicKey(projectMint), inputMint = q.inputSol ? NATIVE_MINT : project, outputMint = q.inputSol ? project : NATIVE_MINT;
    const tx = await amm.swap2({ payer: user, pool: dammPool, inputTokenMint: inputMint, outputTokenMint: outputMint, tokenAMint: state.tokenAMint, tokenBMint: state.tokenBMint, tokenAVault: state.tokenAVault, tokenBVault: state.tokenBVault, tokenAProgram: programA, tokenBProgram: programB, referralTokenAccount: null, poolState: state, swapMode: SwapMode.ExactIn, amountIn: bn(q.input), minimumAmountOut: bn(q.minimum) });
    const swaps = tx.instructions.filter(ix => ix.programId.equals(CP_AMM_PROGRAM_ID));
    if (swaps.length !== 1) throw new Error('兑换指令异常');
    // Isolate SOL wrapping so an existing wallet WSOL account is never closed.
    const native = Keypair.generate(), nativeAta = getAssociatedTokenAddressSync(NATIVE_MINT, user);
    const ix = swaps[0];
    ix.keys = ix.keys.map(k => k.pubkey.equals(nativeAta) ? { ...k, pubkey: native.publicKey } : k);
    const rent = await rentExempt(ACCOUNT_SIZE);
    const funding = BigInt(rent) + (q.inputSol ? q.input : 0n);
    if (funding > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('SOL 数量超出交易构造范围');
    const projectProgram = state.tokenAMint.equals(project) ? programA : programB;
    return { signers: [native], instructions: [
      SystemProgram.createAccount({ fromPubkey: user, newAccountPubkey: native.publicKey, lamports: Number(funding), space: ACCOUNT_SIZE, programId: TOKEN_PROGRAM_ID }),
      createInitializeAccount3Instruction(native.publicKey, NATIVE_MINT, user),
      createAssociatedTokenAccountIdempotentInstruction(user, getAssociatedTokenAddressSync(project, user, false, projectProgram), user, project, projectProgram),
      ix, createCloseAccountInstruction(native.publicKey, user, user),
    ] };
  }
  /**
   * A SOL swap through the contract's router_swap: one DAMM v2 hop over the project pool, with the platform fee on the
   * SOL side going to the swap_fee PDA's WSOL vault. SOL passes through a fresh WSOL account, as the direct swap does,
   * so an existing wallet WSOL account is never closed.
   */
  async function routedSolSwap(user: PublicKey, view: SwapView, q: SwapQuote): Promise<Bundle> {
    const { dammPool, state, programA, programB } = view.market!;
    const project = new PublicKey(projectMint), projectProgram = state.tokenAMint.equals(project) ? programA : programB;
    const native = Keypair.generate(), projectAta = getAssociatedTokenAddressSync(project, user, false, projectProgram);
    const feeAuthority = swapFeeAuthority(program.programId), charged = q.feeBps > 0, feeVault = getAssociatedTokenAddressSync(NATIVE_MINT, feeAuthority, true);
    const [input, output] = q.inputSol ? [native.publicKey, projectAta] : [projectAta, native.publicKey];
    const swap = await program.methods.routerSwap(bn(q.input), bn(q.minimum), [{ dammV2: {} }] as never)
      .accountsStrict({ user, inputAccount: input, outputAccount: output, tokenProgram: TOKEN_PROGRAM_ID, token2022Program: TOKEN_2022_PROGRAM_ID, memoProgram: MEMO_ID,
        launchpadConfig: launchpadConfigAddress(program.programId), feeAuthority, feeMint: charged ? NATIVE_MINT : feeAuthority, feeVault: charged ? feeVault : feeAuthority })
      .remainingAccounts(dammHop(dammPool, state))
      .instruction();
    const funding = BigInt(await rentExempt(ACCOUNT_SIZE)) + (q.inputSol ? q.input : 0n);
    if (funding > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('SOL 数量超出交易构造范围');
    return { signers: [native], instructions: [
      SystemProgram.createAccount({ fromPubkey: user, newAccountPubkey: native.publicKey, lamports: Number(funding), space: ACCOUNT_SIZE, programId: TOKEN_PROGRAM_ID }),
      createInitializeAccount3Instruction(native.publicKey, NATIVE_MINT, user),
      createAssociatedTokenAccountIdempotentInstruction(user, projectAta, user, project, projectProgram),
      // The contract needs the fee vault to exist; on mainnet it already does, so this costs nothing there.
      ...(charged ? [createAssociatedTokenAccountIdempotentInstruction(user, feeVault, feeAuthority, NATIVE_MINT)] : []),
      swap, createCloseAccountInstruction(native.publicKey, user, user),
    ] };
  }
  /** The router legs from swapView's batch: the USDC pool, the USDT pool, the USDC mint, the platform config, the wallet's stablecoins. */
  function readRouter(infos: (AccountInfo<Buffer> | null)[], wsolInfo: AccountInfo<Buffer> | null, user: PublicKey | null): RouterView {
    const [usdcInfo, usdtInfo, usdcMintInfo, configInfo, ...atas] = infos;
    let feeBps = DEFAULT_SWAP_FEE_BPS;
    if (configInfo?.owner.equals(program.programId)) {
      const config = program.coder.accounts.decode<IdlAccounts<Theforce>['launchpadConfig']>('launchpadConfig', configInfo.data);
      if (config.swapFeeSet) feeBps = config.swapFeeBps;
    }
    let usdc: RouterView['usdc'] = null;
    try {
      const state = usdcPool(usdcInfo), usdcMint = new PublicKey(USDC_MINT);
      if (usdcMintInfo && wsolInfo) {
        const stable = unpackMint(usdcMint, usdcMintInfo, TOKEN_PROGRAM_ID), wsol = unpackMint(NATIVE_MINT, wsolInfo, TOKEN_PROGRAM_ID);
        usdc = state.tokenAMint.equals(NATIVE_MINT) ? { state, mintA: wsol, mintB: stable } : { state, mintA: stable, mintB: wsol };
      }
    } catch { /* The USDC leg stays unavailable. */ }
    const usdt = usdtInfo?.owner.equals(RAYDIUM_CLMM_ID) ? clmmPool(usdtInfo.data) : null;
    const balances = user ? Object.fromEntries(ROUTER_TOKENS.map((t, i) => [t, atas[i] ? unpackAccount(getAssociatedTokenAddressSync(routerMint(t), user), atas[i]!, TOKEN_PROGRAM_ID).amount : 0n])) as Record<RouterToken, bigint> : null;
    return { feeBps, usdc, usdt, balances };
  }
  function dammOut(state: AmmPool, mintA: Mint, mintB: Mint, clock: { slot: bigint; epoch: number; now: bigint }, inputMint: PublicKey, amount: bigint) {
    if (amount <= 0n) return 0n;
    const isA = state.tokenAMint.equals(inputMint), now = state.activationType === 0 ? clock.slot : clock.now;
    const q = amm.getQuote2({ poolState: state, inputTokenMint: inputMint, slippage: 0, currentPoint: bn(now), inputTokenInfo: { mint: isA ? mintA : mintB, currentEpoch: clock.epoch }, outputTokenInfo: { mint: isA ? mintB : mintA, currentEpoch: clock.epoch }, tokenADecimal: mintA.decimals, tokenBDecimal: mintB.decimals, hasReferral: false, swapMode: SwapMode.ExactIn, amountIn: bn(amount) });
    return bi(q.outputAmount);
  }
  /** One stablecoin leg (to SOL when `toSol`), from the pool's state: exact for the DAMM leg, spot price for the CLMM one. */
  function stableLeg(view: SwapView, token: RouterToken, toSol: boolean, amount: bigint) {
    const r = view.router!, clock = view.market!.clock, stable = routerMint(token);
    if (token === 'USDC') {
      if (!r.usdc) throw new Error('USDC 兑换池不可用');
      return dammOut(r.usdc.state, r.usdc.mintA, r.usdc.mintB, clock, toSol ? stable : NATIVE_MINT, amount);
    }
    if (!r.usdt) throw new Error('USDT 兑换池不可用');
    return clmmSpotOut(r.usdt, amount, r.usdt.mint0.equals(toSol ? stable : NATIVE_MINT));
  }
  /** A local estimate of a router swap: the platform fee comes off the stablecoin side, as the contract takes it. */
  function routerEstimate(view: SwapView, token: RouterToken, buy: boolean, input: bigint) {
    const m = view.market, r = view.router;
    if (!m || !r) throw new Error('兑换池尚未开放');
    const project = new PublicKey(projectMint);
    if (buy) {
      const fee = routerFee(input, r.feeBps);
      return { output: dammOut(m.state, m.mintA, m.mintB, m.clock, NATIVE_MINT, stableLeg(view, token, true, input - fee)), fee };
    }
    const gross = stableLeg(view, token, false, dammOut(m.state, m.mintA, m.mintB, m.clock, project, input)), fee = routerFee(gross, r.feeBps);
    return { output: gross - fee, fee };
  }
  /**
   * A router swap through SOL: stablecoin → SOL → project token when buying, the reverse when selling. SOL passes through
   * the wallet's WSOL account, which is closed afterwards (any WSOL already in it comes back as SOL).
   */
  async function routerInstructions(user: PublicKey, view: SwapView, token: RouterToken, buy: boolean, amountIn: bigint, minOut: bigint) {
    const m = view.market, r = view.router;
    if (!m || !r) throw new Error('兑换池尚未开放');
    const project = new PublicKey(projectMint), stable = routerMint(token), pool = routerPool(token);
    const projectProgram = m.state.tokenAMint.equals(project) ? m.programA : m.programB;
    const stableAta = getAssociatedTokenAddressSync(stable, user), wsolAta = getAssociatedTokenAddressSync(NATIVE_MINT, user), projectAta = getAssociatedTokenAddressSync(project, user, false, projectProgram);
    let stableHop: AccountMeta[], stableArg: object;
    if (token === 'USDC') {
      if (!r.usdc) throw new Error('USDC 兑换池不可用');
      stableHop = dammHop(pool, r.usdc.state); stableArg = { dammV2: {} };
    } else {
      if (!r.usdt) throw new Error('USDT 兑换池不可用');
      const candidates = clmmCandidates(pool, r.usdt, r.usdt.mint0.equals(buy ? stable : NATIVE_MINT));
      const found = await connection.getMultipleAccountsInfo([...candidates.arrays, candidates.extension], 'confirmed');
      const arrays = candidates.arrays.filter((_, i) => found[i]).slice(0, 3);
      if (!arrays.length) throw new Error('USDT 兑换池流动性不足');
      stableHop = clmmHop(pool, r.usdt, arrays, found[candidates.arrays.length] ? candidates.extension : null);
      stableArg = { raydiumClmm: { tickArrays: arrays.length } };
    }
    const projectHop = dammHop(m.dammPool, m.state);
    const feeAuthority = swapFeeAuthority(program.programId), charged = r.feeBps > 0, feeVault = getAssociatedTokenAddressSync(stable, feeAuthority, true);
    const [input, output] = buy ? [stableAta, projectAta] : [projectAta, stableAta];
    const swap = await program.methods.routerSwap(bn(amountIn), bn(minOut), (buy ? [stableArg, { dammV2: {} }] : [{ dammV2: {} }, stableArg]) as never)
      .accountsStrict({ user, inputAccount: input, outputAccount: output, tokenProgram: TOKEN_PROGRAM_ID, token2022Program: TOKEN_2022_PROGRAM_ID, memoProgram: MEMO_ID,
        launchpadConfig: launchpadConfigAddress(program.programId), feeAuthority, feeMint: charged ? stable : feeAuthority, feeVault: charged ? feeVault : feeAuthority })
      .remainingAccounts([{ pubkey: wsolAta, isWritable: true, isSigner: false }, ...(buy ? [...stableHop, ...projectHop] : [...projectHop, ...stableHop])])
      .instruction();
    return { output, instructions: [
      createAssociatedTokenAccountIdempotentInstruction(user, wsolAta, user, NATIVE_MINT),
      buy ? createAssociatedTokenAccountIdempotentInstruction(user, projectAta, user, project, projectProgram) : createAssociatedTokenAccountIdempotentInstruction(user, stableAta, user, stable),
      // The contract needs the fee vault to exist; the first payer of each stablecoin creates it.
      ...(charged ? [createAssociatedTokenAccountIdempotentInstruction(user, feeVault, feeAuthority, stable)] : []),
      swap,
      createCloseAccountInstruction(wsolAta, user, user),
    ] };
  }
  /** The platform table, as `execute` compiles with it (the frontend copy on mainnet, the config's table elsewhere). */
  async function platformTables() {
    if (!isLocal(connection.rpcEndpoint) && PLATFORM_LOOKUP_TABLE) return PLATFORM_LOOKUP_TABLE.addresses.length ? [new AddressLookupTableAccount({ key: new PublicKey(PLATFORM_LOOKUP_TABLE.key), state: {
      deactivationSlot: 0xffffffffffffffffn, lastExtendedSlot: 0, lastExtendedSlotStartIndex: 0, authority: undefined, addresses: PLATFORM_LOOKUP_TABLE.addresses.map(address => new PublicKey(address)) } })] : [];
    const config = await program.account.defiPlatformConfigState.fetchNullable(pda(program.programId, 'defi_platform_config'));
    if (!config || config.addressLookupTable.equals(PublicKey.default)) return [];
    const value = await connection.getAccountInfo(config.addressLookupTable, 'confirmed');
    return value ? [new AddressLookupTableAccount({ key: config.addressLookupTable, state: AddressLookupTableAccount.deserialize(value.data) })] : [];
  }
  /**
   * A router quote. With a wallet that holds the input it simulates the swap itself and reads what reaches the output
   * account (net of the platform fee); otherwise, or if the simulation fails, it estimates from the pools' state.
   */
  async function routerQuote(user: PublicKey | null, token: RouterToken, buy: boolean, input: bigint, slippage: number): Promise<RouterQuote> {
    if (input <= 0n || input > (1n << 64n) - 1n) throw new Error('请输入有效的兑换数量');
    const bps = slippageBps(slippage);
    const view = await swapView(user);
    if (!view.market || !view.router) throw new Error('兑换池尚未开放');
    const r = view.router, estimate = routerEstimate(view, token, buy, input);
    let output = estimate.output, fee = estimate.fee, exact = false;
    const held = buy ? r.balances?.[token] ?? 0n : view.wallet?.balance ?? 0n;
    if (user && held >= input) {
      try {
        const { instructions, output: account } = await routerInstructions(user, view, token, buy, input, 1n);
        const tables = [...await platformTables(), ...await projectTables()];
        const message = new TransactionMessage({ payerKey: user, recentBlockhash: PublicKey.default.toBase58(), instructions: [ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }), ...instructions] }).compileToV0Message(tables);
        const simulation = await connection.simulateTransaction(new VersionedTransaction(message), { sigVerify: false, replaceRecentBlockhash: true, commitment: 'confirmed', accounts: { encoding: 'base64', addresses: [account.toBase58()] } });
        const after = simulation.value.accounts?.[0];
        if (!simulation.value.err && after) {
          const before = buy ? view.wallet?.balance ?? 0n : r.balances?.[token] ?? 0n;
          output = Buffer.from(after.data[0], 'base64').readBigUInt64LE(64) - before;
          fee = buy ? routerFee(input, r.feeBps) : output * BigInt(r.feeBps) / BigInt(10_000 - r.feeBps);
          exact = true;
        }
      } catch { /* The estimate stands. */ }
    }
    const minimum = output * (10_000n - bps) / 10_000n;
    if (minimum <= 0n) throw new Error('兑换数量太小或池内流动性不足');
    const projectDecimals = (view.market.state.tokenAMint.equals(new PublicKey(projectMint)) ? view.market.mintA : view.market.mintB).decimals;
    return { token, buy, input, output, minimum, fee, feeBps: r.feeBps, exact, slippage, inputDecimals: buy ? ROUTER_DECIMALS : projectDecimals, outputDecimals: buy ? projectDecimals : ROUTER_DECIMALS, created: view.fetched };
  }
  /** Sends a router quote with its minimum; the contract refuses the swap if the output falls below it. */
  async function routerSwap(user: PublicKey, q: RouterQuote): Promise<Bundle> {
    if (Date.now() - q.created > 30000) throw new Error('报价已过期，请重新报价');
    const view = await swapView(user, false);
    return { instructions: (await routerInstructions(user, view, q.token, q.buy, q.input, q.minimum)).instructions };
  }
  /** An LP quote from the swap view's single fresh read of the pool, its mints and the clock. */
  /** The USDC sell pool's state, checked to be the SOL/USDC pair the route expects. */
  function usdcPool(info: AccountInfo<Buffer> | null) {
    if (!info?.owner.equals(CP_AMM_PROGRAM_ID)) throw new Error('USDC 兑换池不可用');
    const state = amm._program.coder.accounts.decode<AmmPool>('pool', info.data), usdc = new PublicKey(USDC_MINT);
    if (!((state.tokenAMint.equals(NATIVE_MINT) && state.tokenBMint.equals(usdc)) || (state.tokenBMint.equals(NATIVE_MINT) && state.tokenAMint.equals(usdc)))) throw new Error('USDC 兑换池不可用');
    return state;
  }
  async function quote(input: bigint, token: string, method: string, adding: boolean, output = ''): Promise<LpQuote> {
    const selling = !adding && !!output;
    const [view, bridgeInfo] = await Promise.all([swapView(null), selling && isRouterToken(output) ? connection.getAccountInfo(routerPool(output), 'confirmed') : null]);
    const market = view.market;
    if (!market) throw new Error('质押池尚未开放');
    const { state: s, mintA, mintB, clock } = market;
    // Auto-adding from USDC or USDT: the zap first sells it into SOL through the stablecoin's pool, then balances that SOL
    // as a SOL zap would. The leg is exact for USDC's DAMM pool and a spot estimate for USDT's CLMM pool (as zap-out's).
    const stable = adding && isRouterToken(token) ? token : null;
    if (stable && method !== 'auto') throw new Error('USDC/USDT 仅支持自动换算添加');
    if (stable && !view.router) throw new Error('暂不支持该币种添加LP');
    const zapInput = stable ? stableLeg(view, stable, true, input) : input;
    const isA = token === 'SOL' || stable ? s.tokenAMint.equals(NATIVE_MINT) : !s.tokenAMint.equals(NATIVE_MINT);
    const epoch = clock.epoch;
    const params = { minSqrtPrice: s.sqrtMinPrice, maxSqrtPrice: s.sqrtMaxPrice, sqrtPrice: s.sqrtPrice, collectFeeMode: s.collectFeeMode, tokenAAmount: s.tokenAAmount, tokenBAmount: s.tokenBAmount, liquidity: s.liquidity };
    let liquidity: bigint, a: bigint, b: bigint, counterpart = 0n;
    if (!adding) {
      const q = amm.getWithdrawQuote({ ...params, liquidityDelta: bn(input), tokenATokenInfo: { mint: mintA, currentEpoch: epoch }, tokenBTokenInfo: { mint: mintB, currentEpoch: epoch } });
      liquidity = input; a = bi(q.outAmountA); b = bi(q.outAmountB);
      if (selling) {
        // Zap-out sells the project side into this pool after the removal, so the swap sees the reduced liquidity;
        // to USDC or USDT, all the SOL then sells into that stablecoin's pool (USDT's CLMM at its current price: an estimate).
        const projectA = !s.tokenAMint.equals(NATIVE_MINT);
        const sold = amm.getQuote2({ poolState: { ...s, liquidity: s.liquidity.sub(bn(input)) }, inputTokenMint: projectA ? s.tokenAMint : s.tokenBMint, currentPoint: bn(s.activationType === 0 ? clock.slot : clock.now), slippage: 0, tokenADecimal: mintA.decimals, tokenBDecimal: mintB.decimals, hasReferral: false, swapMode: SwapMode.ExactIn, amountIn: bn(projectA ? a : b) });
        let out = (projectA ? b : a) + bi(sold.outputAmount);
        if (output === 'USDT') {
          if (!bridgeInfo?.owner.equals(RAYDIUM_CLMM_ID)) throw new Error('USDT 兑换池不可用');
          const c = clmmPool(bridgeInfo.data);
          out = clmmSpotOut(c, out, c.mint0.equals(NATIVE_MINT));
        } else if (output === 'USDC') {
          const u = usdcPool(bridgeInfo), solA = u.tokenAMint.equals(NATIVE_MINT);
          out = bi(amm.getQuote2({ poolState: u, inputTokenMint: NATIVE_MINT, currentPoint: bn(u.activationType === 0 ? clock.slot : clock.now), slippage: 0, tokenADecimal: solA ? 9 : 6, tokenBDecimal: solA ? 6 : 9, hasReferral: false, swapMode: SwapMode.ExactIn, amountIn: bn(out) }).outputAmount);
        } else if (output !== 'SOL') throw new Error('暂不支持卖出为该币种');
        if (out <= 0n) throw new Error('数量不足以卖出');
        return { liquidity, a: projectA ? a : b, b: projectA ? b : a, counterpart, created: Date.now(), input, token, method, adding, output, out };
      }
    } else if (method === 'dual') {
      const q = amm.getDepositQuote({ ...params, inAmount: bn(input), isTokenA: isA, inputTokenInfo: { mint: isA ? mintA : mintB, currentEpoch: epoch }, outputTokenInfo: { mint: isA ? mintB : mintA, currentEpoch: epoch } });
      liquidity = bi(q.liquidityDelta); counterpart = bi(q.outputAmount);
      a = isA ? bi(q.consumedInputAmount) : counterpart; b = isA ? counterpart : bi(q.consumedInputAmount);
    } else {
      // Mirrors the contract's bounded balancing search; the final on-chain minimum protects price movement.
      if (s.collectFeeMode >= 2 || getTransferFeeConfig(mintA) || getTransferFeeConfig(mintB)) throw new Error('此代币或池不支持自动换算，请使用双币添加。');
      const capacity = (price: bigint, aa: bigint, bb: bigint) => [price === bi(s.sqrtMaxPrice) ? (1n << 512n) - 1n : aa * price * bi(s.sqrtMaxPrice) / (bi(s.sqrtMaxPrice) - price), price === bi(s.sqrtMinPrice) ? (1n << 512n) - 1n : (bb << 128n) / (price - bi(s.sqrtMinPrice))];
      const atEdge = capacity(bi(s.sqrtPrice), isA ? zapInput : 0n, isA ? 0n : zapInput);
      liquidity = atEdge[0] < atEdge[1] ? atEdge[0] : atEdge[1]; a = isA ? zapInput : 0n; b = isA ? 0n : zapInput;
      if (liquidity === 0n) {
        let low = 0n, high = zapInput;
        for (let n = 0; n < 20; n++) {
          const mid = low + (high - low) / 2n;
          if (mid === low) break;
          const q = amm.getQuote2({ poolState: s, inputTokenMint: isA ? s.tokenAMint : s.tokenBMint, currentPoint: bn(s.activationType === 0 ? clock.slot : clock.now), slippage: 0, tokenADecimal: mintA.decimals, tokenBDecimal: mintB.decimals, hasReferral: false, swapMode: SwapMode.ExactIn, amountIn: bn(mid) });
          const aa = isA ? zapInput - mid : bi(q.outputAmount), bb = isA ? bi(q.outputAmount) : zapInput - mid;
          const [la, lb] = capacity(bi(q.nextSqrtPrice), aa, bb), l = la < lb ? la : lb;
          if (l > liquidity) { liquidity = l; a = aa; b = bb; }
          if ((la > lb ? la - lb : lb - la) * 2000n < la + lb) break;
          if ((la > lb) === isA) low = mid; else high = mid;
        }
      }
    }
    if (liquidity <= 0n || liquidity >= (1n << 128n)) throw new Error('数量不足以获得 LP');
    return { liquidity, a: s.tokenAMint.equals(NATIVE_MINT) ? b : a, b: s.tokenAMint.equals(NATIVE_MINT) ? a : b, counterpart, created: Date.now(), input, token, method, adding };
  }
  let walked: { user: string; chain: FirstStakeChain } | null = null;
  async function coin(user: PublicKey, operation: 'stake' | 'unstake' | 'compound', amount: bigint, pages: DeFiPages): Promise<Bundle> {
    // A compound with no principal yet is a first stake as well. Read in the same tick as the operation's own reads,
    // so the batched connection serves both together.
    // The chain initialPages just walked serves the first build only; rebuilds after a failed simulation read it fresh.
    const known = walked?.user === user.toBase58() ? walked.chain : undefined;
    walked = null;
    const [bundle, capacity] = await Promise.all([buildCoinOperation(program, pool, user, operation, bn(amount), pages), operation !== 'unstake' ? firstStakeCapacity(program, pool, user, known) : null]);
    const a = bundle.accounts;
    // A deep wallet's first stake in a young pool grows the pool in the same transaction, ahead of the stake: each
    // instruction may grow an account by 10 KiB, and nobody else's stake can use the capacity in between.
    return { ...bundle, instructions: [createAssociatedTokenAccountIdempotentInstruction(user, a.payerTokenAta, user, a.tokenMint, a.tokenProgram),
      ...(capacity?.instructions ?? []), ...bundle.instructions] };
  }
  async function claim(user: PublicKey, pages: DeFiPages): Promise<Bundle> {
    const state = await program.account.defiPoolState.fetch(pool), mint = await readOwnedMint(state.tokenMint);
    // Rewards are paid out of the pool's mining reserve in custody, under its emission cap.
    const a = claimAccounts(program.programId, pool, state.tokenMint, user, mint.owner);
    const ix = await program.methods.defiClaimReward(pages).accountsStrict(a).remainingAccounts(pageAccounts(program.programId, pool, pages)).instruction();
    return { instructions: [createAssociatedTokenAccountIdempotentInstruction(user, a.payerTokenAta, user, a.tokenMint, a.tokenProgram), ix] };
  }
  async function claimAll(user: PublicKey, pages: DeFiPages, compound: boolean, native: Keypair): Promise<Bundle> {
    await resolvePool();
    const marketKey = marketAddress(), assetKey = pda(CUSTODY_ID, 'custody_asset', marketKey.toBuffer(), user.toBuffer());
    const asset = await custody.account.custodyAsset.fetchNullable(assetKey);
    const bundle = compound ? await coin(user, 'compound', 0n, pages) : await claim(user, pages);
    if (!asset || asset.position.equals(PublicKey.default)) return bundle;
    if (!asset.user.equals(user) || !asset.market.equals(marketKey)) throw new Error('LP 托管仓位不匹配');
    const { market, state: s, programA, programB } = await lpState();
    const project = new PublicKey(projectMint), nativeA = s.tokenAMint.equals(NATIVE_MINT);
    const projectProgram = nativeA ? programB : programA;
    const a = defiAccounts(program.programId, pool, project, user, projectProgram);
    const rent = await rentExempt(ACCOUNT_SIZE);
    // The program closes the temporary WSOL account and pays the uplines' SOL shares.
    bundle.instructions.push(
      SystemProgram.createAccount({ fromPubkey: user, newAccountPubkey: native.publicKey, lamports: rent, space: ACCOUNT_SIZE, programId: TOKEN_PROGRAM_ID }),
      createInitializeAccount3Instruction(native.publicKey, NATIVE_MINT, user),
      createAssociatedTokenAccountIdempotentInstruction(user, a.payerTokenAta, user, project, projectProgram),
      await program.methods.defiClaimLpFees().accountsStrict({
        poolState: pool, authority: a.authority,
        lp: { payer: user, custody: { custodyMarket: marketKey, custodyAsset: assetKey, lpPosition: asset.position }, dammPool: market.dammPool,
          positionNftAccount: derivePositionNftAccount(asset.nftMint), mintA: s.tokenAMint, mintB: s.tokenBMint,
          vaultA: s.tokenAVault, vaultB: s.tokenBVault, userA: nativeA ? native.publicKey : a.payerTokenAta,
          userB: nativeA ? a.payerTokenAta : native.publicKey, poolAuthority: derivePoolAuthority(),
          tokenAProgram: programA, tokenBProgram: programB, eventAuthority: pda(CP_AMM_PROGRAM_ID, '__event_authority'),
          dammProgram: CP_AMM_PROGRAM_ID },
        burnMint: project, userReferralState: referralAddress(user), systemProgram: SystemProgram.programId,
      }).remainingAccounts(await uplines(user)).instruction(),
    );
    return { instructions: bundle.instructions, signers: [...(bundle.signers || []), native], lookupOwner: userAddress(user) };
  }
  async function lp(user: PublicKey, q: LpQuote, slippageBps: number, pages: DeFiPages, keys: { native: Keypair; nft: Keypair }): Promise<Bundle> {
    if (!Number.isInteger(slippageBps) || slippageBps < 10 || slippageBps > 2000) throw new Error('滑点应为 0.1%–20%');
    const { market, state: s, programA, programB } = await lpState();
    const project = s.tokenAMint.equals(NATIVE_MINT) ? s.tokenBMint : s.tokenAMint;
    const projectProgram = s.tokenAMint.equals(NATIVE_MINT) ? programB : programA;
    const a = defiAccounts(program.programId, pool, project, user, projectProgram);
    const asset = await custody.account.custodyAsset.fetchNullable(a.custodyAsset);
    const instructions: TransactionInstruction[] = [], signers: Keypair[] = [];
    const eventAuthority = pda(CP_AMM_PROGRAM_ID, '__event_authority');
    let position = asset?.position, nft = asset?.nftMint;
    if (!position || position.equals(PublicKey.default)) {
      if (!q.adding) throw new Error('尚无 LP 仓位');
      const newNft = keys.nft; signers.push(newNft); nft = newNft.publicKey; position = derivePositionAddress(nft);
      instructions.push(await program.methods.defiCreateLp().accountsStrict({ payer: user, poolState: pool, userStakeState: a.accounting.userStakeState, authority: a.authority, custodyMarket: marketAddress(), custodyAsset: a.custodyAsset, dammPool: market.dammPool, lpPosition: position, positionNftMint: nft, positionNftAccount: derivePositionNftAccount(nft), poolAuthority: derivePoolAuthority(), tokenProgram: TOKEN_2022_PROGRAM_ID, systemProgram: SystemProgram.programId, eventAuthority, dammProgram: CP_AMM_PROGRAM_ID }).instruction());
    }
    const native = keys.native; signers.push(native);
    const rent = await rentExempt(ACCOUNT_SIZE);
    const up = (n: bigint) => (n * BigInt(10000 + slippageBps) + 9999n) / 10000n;
    const down = (n: bigint) => n * BigInt(10000 - slippageBps) / 10000n;
    const fund = q.adding ? q.method === 'auto' ? q.token === 'SOL' ? q.input : 0n : q.token === 'SOL' ? q.input : up(q.b) : 0n;
    if (fund + BigInt(rent) > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('SOL 数量超出交易构造范围');
    instructions.push(SystemProgram.createAccount({ fromPubkey: user, newAccountPubkey: native.publicKey, lamports: Number(fund) + rent, space: ACCOUNT_SIZE, programId: TOKEN_PROGRAM_ID }), createInitializeAccount3Instruction(native.publicKey, NATIVE_MINT, user), createAssociatedTokenAccountIdempotentInstruction(user, a.payerTokenAta, user, project, projectProgram));
    const lpAccounts = { payer: user, custody: { custodyMarket: marketAddress(), custodyAsset: a.custodyAsset, lpPosition: position }, dammPool: market.dammPool, positionNftAccount: derivePositionNftAccount(nft!), mintA: s.tokenAMint, mintB: s.tokenBMint, vaultA: s.tokenAVault, vaultB: s.tokenBVault, userA: s.tokenAMint.equals(NATIVE_MINT) ? native.publicKey : a.payerTokenAta, userB: s.tokenBMint.equals(NATIVE_MINT) ? native.publicKey : a.payerTokenAta, poolAuthority: derivePoolAuthority(), tokenAProgram: programA, tokenBProgram: programB, eventAuthority, dammProgram: CP_AMM_PROGRAM_ID };
    const base = { accounting: a.accounting, authority: a.authority, lp: lpAccounts, systemProgram: SystemProgram.programId };
    const add = { ...base, bufferA: pda(CUSTODY_ID, 'lp_buffer', a.custodyAsset.toBuffer(), s.tokenAMint.toBuffer()), bufferB: pda(CUSTODY_ID, 'lp_buffer', a.custodyAsset.toBuffer(), s.tokenBMint.toBuffer()) };
    const aa = s.tokenAMint.equals(NATIVE_MINT) ? q.b : q.a, bb = s.tokenAMint.equals(NATIVE_MINT) ? q.a : q.b;
    const inputA = q.token === 'SOL' ? s.tokenAMint.equals(NATIVE_MINT) : !s.tokenAMint.equals(NATIVE_MINT);
    /**
     * The bridge a zap takes between SOL (the temporary WSOL account) and a stablecoin, in either direction: USDC's DAMM
     * pool, or USDT's Raydium CLMM pool, which the zap reaches with the memo and Token-2022 programs ahead of the pool
     * accounts. `ataExists` is only known (and only needed) for USDT, whose tick-array read includes the wallet's ATA.
     */
    async function stableBridge(stable: RouterToken) {
      const stableMint = routerMint(stable), stableAta = getAssociatedTokenAddressSync(stableMint, user);
      const key = routerPool(stable), info = await connection.getAccountInfo(key, 'confirmed');
      const route: AccountMeta[] = [];
      if (stable === 'USDC') { route.push(...dammHop(key, usdcPool(info))); return { route, bridge: { dammV2: {} } as object, stableMint, stableAta, ataExists: false }; }
      if (!info?.owner.equals(RAYDIUM_CLMM_ID)) throw new Error('USDT 兑换池不可用');
      const c = clmmPool(info.data), candidates = clmmCandidates(key, c, c.mint0.equals(NATIVE_MINT));
      const found = await connection.getMultipleAccountsInfo([...candidates.arrays, candidates.extension, stableAta], 'confirmed');
      // Three tick arrays, as the router passes: with the platform table (which holds this pool's fixed accounts) a
      // mainnet withdrawal sold to USDT compiled to ~997 B on 2026-10-19, well under the 1232-byte limit.
      const arrays = candidates.arrays.filter((_, i) => found[i]).slice(0, 3);
      if (!arrays.length) throw new Error('USDT 兑换池流动性不足');
      const meta = (pubkey: PublicKey) => ({ pubkey, isSigner: false, isWritable: false });
      route.push(meta(MEMO_ID), meta(TOKEN_2022_PROGRAM_ID), ...clmmHop(key, c, arrays, found[candidates.arrays.length] ? candidates.extension : null));
      return { route, bridge: { raydiumClmm: { tickArrays: arrays.length } } as object, stableMint, stableAta, ataExists: !!found[candidates.arrays.length + 1]?.owner.equals(TOKEN_PROGRAM_ID) };
    }
    if (!q.adding && q.output) {
      // Zap-out: the removal's project side sells into this pool and lands, with the SOL side, in the temporary WSOL
      // account (closed to the wallet below); to USDC or USDT, that SOL then sells through the stablecoin's bridge into
      // the wallet's ATA.
      const stable = isRouterToken(q.output) ? q.output : null;
      if (!stable && q.output !== 'SOL') throw new Error('暂不支持卖出为该币种');
      const out = stable ? await stableBridge(stable) : null;
      const stableMint = out?.stableMint ?? NATIVE_MINT, stableAta = out?.stableAta ?? native.publicKey;
      const route = out?.route ?? [], bridge = out?.bridge ?? { direct: {} };
      if (out && !out.ataExists) instructions.push(createAssociatedTokenAccountIdempotentInstruction(user, stableAta, user, stableMint));
      const ix = await program.methods.defiZapOut(bn(q.liquidity), bn(down(q.out!) || 1n), bridge as never, pages)
        .accountsStrict({ remove: base, output: { mint: stableMint, account: stableAta, tokenProgram: TOKEN_PROGRAM_ID } })
        .remainingAccounts([...route, ...pageAccounts(program.programId, pool, pages)]).instruction();
      instructions.push(ix, createCloseAccountInstruction(native.publicKey, user, user));
      return { instructions, signers };
    }
    // A dual add caps the typed side at what was typed, and custody rounds each side up from the liquidity: asking
    // the quoted liquidity left that side no room, so any price move against it failed (custody lp.rs InvalidAsset).
    // Asking liquidity / (1 + slippage) gives both sides the slippage; the rest of the typed amount stays in the wallet.
    const dualLiquidity = q.liquidity * 10000n / BigInt(10000 + slippageBps);
    // Zap-in from USDC or USDT (no platform fee): the zap sells it into the temporary WSOL account through the
    // stablecoin's bridge, then balances and adds that SOL like a SOL zap. The wallet's ATA already holds the input.
    const zapStable = q.adding && q.method === 'auto' && isRouterToken(q.token) ? await stableBridge(q.token) : null;
    const zapInput = zapStable ? { mint: zapStable.stableMint, account: zapStable.stableAta, tokenProgram: TOKEN_PROGRAM_ID }
      : { mint: q.token === 'SOL' ? NATIVE_MINT : project, account: q.token === 'SOL' ? native.publicKey : a.payerTokenAta, tokenProgram: q.token === 'SOL' ? TOKEN_PROGRAM_ID : projectProgram };
    const method = !q.adding ? program.methods.defiRemoveLp(bn(q.liquidity), bn(down(aa)), bn(down(bb)), pages).accountsStrict(base)
      : q.method === 'auto' ? program.methods.defiZapIn(bn(q.input), bn(down(q.liquidity) || 1n), (zapStable?.bridge ?? { direct: {} }) as never, pages).accountsStrict({ add, input: zapInput })
      : program.methods.defiAddLp(bn(dualLiquidity || 1n), bn(inputA ? q.input : up(aa)), bn(inputA ? up(bb) : q.input), pages).accountsStrict(add);
    instructions.push(await method.remainingAccounts([...(zapStable?.route ?? []), ...pageAccounts(program.programId, pool, pages)]).instruction(), createCloseAccountInstruction(native.publicKey, user, user));
    return { instructions, signers };
  }
  async function referrer(address: string) {
    let target: PublicKey;
    try { target = new PublicKey(address); } catch { throw new Error('请输入有效的钱包地址'); }
    const found = await program.account.userReferralState.fetchNullable(referralAddress(target));
    if (!found) throw new Error('此推荐人尚未激活');
    return target;
  }
  async function activation(user: PublicKey, walletAddress: string): Promise<Bundle> {
    let target: PublicKey;
    try { target = new PublicKey(walletAddress); } catch { throw new Error('请输入有效的钱包地址'); }
    if (target.equals(user)) throw new Error('不能绑定自己');
    const address = pda(program.programId, 'platform_referral_state');
    // Issued in one tick so the batched connection reads all three (and the platform config) in a single request.
    const [own, referral, state] = await Promise.all([program.account.userReferralState.fetchNullable(referralAddress(user)),
      program.account.userReferralState.fetchNullable(referralAddress(target)), program.account.platformReferralState.fetch(address)]);
    if (own) throw new AlreadyActivated('该钱包已激活');
    if (!referral) throw new Error('此推荐人尚未激活');
    const instructions: TransactionInstruction[] = [];
    // A page with records on it exists; only the first slot of a page needs to check whether the page was created.
    if (state.referralTotalLength % state.referralAccountCapacity === 0 && !(await connection.getAccountInfo(state.currentReferralAccount))) {
      const page = Math.floor(state.referralTotalLength / state.referralAccountCapacity);
      instructions.push(await program.methods.referralRecordAccountInit(new BN(page)).accountsStrict({ payer: user, referralRecordAccount: state.currentReferralAccount, systemProgram: SystemProgram.programId }).instruction());
    }
    const candidates = referralIndexCandidates(program.programId, state.referralTotalLength);
    const fee = randomActivationFee(bi(state.referralFee));
    instructions.push(await program.methods.referralV2(referral.selfIndex, fee.receiver, bn(fee.lamports)).accountsStrict({ payer: user, platformReferralState: address, platformAuthority: pda(program.programId, 'platform_authority'), platformFeeVault: referralFeeReceiver(program.programId, fee.receiver), currentReferralRecord: state.currentReferralAccount, payerReferralState: referralAddress(user), payerReferralIndexState: candidates[0], referralState: referralAddress(target), referral: target, tokenWsolMint: NATIVE_MINT, tokenProgram: TOKEN_PROGRAM_ID, systemProgram: SystemProgram.programId })
      .remainingAccounts(candidates.slice(1).map(pubkey => ({ pubkey, isWritable: true, isSigner: false }))).instruction());
    return { instructions, simulate: false, retryStaleSeeds: true, minimumLamports: ACTIVATION_MINIMUM_LAMPORTS };
  }
  async function referrals(_user: PublicKey, snapshot: Snapshot) {
    return snapshot.referral ? readDirectReferrals(program, pool, snapshot.pool, snapshot.referral.selfIndex) : { people: [], downstream: 0 };
  }
  return { connection, program, clearCache: () => clearAccountCache(connection), prefetch, get pool() { return pool; }, load, rewards, buyback, buybackTx, runBuyback, rankTable, loadEmission, loadReferral, lpFees, walletBalance, quote, swapView, quoteSwap, swapQuote, swap: withProject(swap), routerQuote, routerSwap: withProject(routerSwap), coin: withProject(coin), claim: withProject(claim), claimAll: withProject(claimAll), lp: withProject(lp), referrer, activation, referrals,
    initialPages: async (user: PublicKey, first = false) => {
      walked = null;
      if (!first) return initialDeFiPages(program, pool, user);
      // The walk reads the whole pool user map and the record pages up the referral chain: keep it for coin().
      const chain = await firstStakeChain(program, pool, user);
      walked = { user: user.toBase58(), chain };
      return initialDeFiPages(program, pool, user, true, chain);
    },
    referralFee: async () => bi((await program.account.platformReferralState.fetch(pda(program.programId, 'platform_referral_state'))).referralFee),
  };
}
export type Client = ReturnType<typeof createClient>;

// Only called from a user action. Uses the platform ALT; a bundle with `lookupOwner` also uses the user's
// own ALT and, when it lacks this bundle's accounts, first sends one preparation transaction to fill it.
/** Custody refusals that users can act on get a sentence instead of raw program logs. */
function reserveMessage(logs: string[] | null | undefined) {
  const text = (logs || []).join('\n');
  if (text.includes('Error Code: ReservePaused')) return '奖励发放已暂停，请稍后再试。';
  if (text.includes('Error Code: ReserveNeedsCrank')) return '奖励储备需要先同步进度，请稍后再试或联系项目管理员。';
  return null;
}

export async function execute(client: Pick<Client, 'connection'>, wallet: TransactionWallet, build: (pages: DeFiPages) => Promise<Bundle>, initial: DeFiPages, status: (text: string) => void, check = () => {}, onClaimProgress?: (step: ClaimStep, message: string, kind: ProgressKind) => void, confirmLowBalance?: (lamports: number) => Promise<boolean>) {
  check();
  const { connection } = client, user = wallet.publicKey;
  // Issued in the same tick as the bundle's reads, so the wallet balance joins their getMultipleAccounts.
  const balanceRead = connection.getBalance(user, 'confirmed');
  let balance = 0, lowBalanceAccepted = false;
  // Asks once per operation; a decline ends it without sending anything.
  const acceptLowBalance = async () => {
    if (lowBalanceAccepted || !confirmLowBalance) return;
    status('SOL 余额可能不足，请确认是否继续');
    if (!(await confirmLowBalance(balance))) throw new TransactionCancelled('交易已取消');
    check();
    lowBalanceAccepted = true;
  };
  const tables: AddressLookupTableAccount[] = [];
  // Wallets that declare no v0 support get a legacy message without lookups whenever the bundle fits.
  const legacyOnly = legacyOnlyWallet(wallet);
  // Set once a two-step flow starts: its reports drive the progress dialog until the operation ends.
  let progress: ProgressKind | null = null;
  const program = new Program<Theforce>(programIdl, { connection } as AnchorProvider);
  // The platform config, the bundle's own account reads and the blockhash start in the same tick, so the batched
  // connection serves the reads with one getMultipleAccounts; the lookup table then rides the bundle's second round.
  // The read's own context slot replaces a separate getSlot for the warm-up check.
  // Mainnet compiles against the frontend copy of the platform table (append-only, so a prefix is always right) and
  // reads nothing; local validators, and deployments without a copy, read their table from the on-chain config.
  const platformTables = (async () => {
    if (!isLocal(connection.rpcEndpoint) && PLATFORM_LOOKUP_TABLE) {
      if (PLATFORM_LOOKUP_TABLE.addresses.length) tables.push(new AddressLookupTableAccount({ key: new PublicKey(PLATFORM_LOOKUP_TABLE.key), state: {
        deactivationSlot: 0xffffffffffffffffn, lastExtendedSlot: 0, lastExtendedSlotStartIndex: 0, authority: undefined, addresses: PLATFORM_LOOKUP_TABLE.addresses.map(address => new PublicKey(address)),
      } }));
      return;
    }
    const config = await program.account.defiPlatformConfigState.fetchNullable(pda(program.programId, 'defi_platform_config'));
    if (!config || config.addressLookupTable.equals(PublicKey.default)) return;
    const { context, value } = await connection.getAccountInfoAndContext(config.addressLookupTable, 'confirmed');
    const table = value && new AddressLookupTableAccount({ key: config.addressLookupTable, state: AddressLookupTableAccount.deserialize(value.data) });
    if (!table || !table.isActive()) throw new Error('合约配置的地址查找表不可用，请联系项目管理员。');
    if (context.slot <= table.state.lastExtendedSlot) throw new Error('地址查找表刚更新，请稍后重试。');
    tables.push(table);
  })();
  const compile = (bundle: Bundle, blockhash: string, lookups = tables) => {
    const message = new TransactionMessage({ payerKey: user, recentBlockhash: blockhash, instructions: [ComputeBudgetProgram.setComputeUnitLimit({ units: 1400000 }), ...bundle.instructions] });
    return new VersionedTransaction(legacyOnly ? message.compileToLegacyMessage() : message.compileToV0Message([...lookups, ...(bundle.lookups ?? [])]));
  };
  // A transaction the loop already compiled and checked is sent as is; preparation sends build their own.
  // `preparing`: which preparation this is (pool capacity before a first stake, or the user's lookup table before a claim).
  const send = async (bundle: Bundle, lookups = tables, preparing: false | 'lookup' | 'lookup-extend' | 'project' = false, prepared?: VersionedTransaction) => {
    let transaction = prepared;
    if (!transaction) {
      const latest = await connection.getLatestBlockhash('confirmed');
      transaction = compile(bundle, latest.blockhash, lookups);
      const simulation = await connection.simulateTransaction(transaction, { sigVerify: false, commitment: 'confirmed' });
      if (simulation.value.err && confirmLowBalance && insufficientSol(simulation.value.err, simulation.value.logs)) await acceptLowBalance();
      else if (simulation.value.err) throw new Error(reserveMessage(simulation.value.logs) ?? `交易预检失败：${(simulation.value.logs || []).slice(-5).join('\n') || transactionErrorMessage(simulation.value.err)}`);
    }
    if (bundle.signers?.length) transaction.sign(bundle.signers);
    const transactionStatus = (text: string) => {
      if (progress) onClaimProgress?.(preparing ? 'initialize' : 'claim', text, progress);
      status(preparing === 'project' ? `发射准备（完成后还需确认发射） · ${text}` : preparing === 'lookup' ? `创建 AddressLookupTable（完成后还需确认交易） · ${text}` : preparing ? `更新 AddressLookupTable（完成后还需确认交易） · ${text}` : bundle.lookupOwner ? `领取奖励 · ${text}` : text);
    };
    try { return await sendAndConfirmTransaction(connection, wallet, transaction, transactionStatus, check); }
    finally { clearAccountCache(connection); }
  };
  // Extended addresses are usable only after the slot that extended them.
  const usableTable = async (address: PublicKey) => {
    for (let n = 0; n < 50; n++) {
      const fresh = (await connection.getAddressLookupTable(address)).value;
      if (fresh && await connection.getSlot('confirmed') > fresh.state.lastExtendedSlot) return;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  };
  // Returns the lookups to use, or null after sending a preparation transaction (the caller rebuilds).
  const userLookups = async (bundle: Bundle) => {
    if (!bundle.lookupOwner || legacyOnly) return tables;
    const stored = (await program.account.defiUserState.fetch(bundle.lookupOwner)).lookupTable;
    let table = stored.equals(PublicKey.default) ? null : (await connection.getAddressLookupTable(stored)).value;
    if (table && (!table.isActive() || !table.state.authority?.equals(user))) table = null;
    const lookups = table ? [...tables, table] : tables;
    // The compiler merges signer flags across instructions; temporary WSOL signers and invoked programs stay static.
    const message = compile(bundle, PublicKey.default.toBase58(), lookups).message;
    // Sized locally, no RPC: the user's own table is created or extended only when the transaction would not fit.
    let fits: boolean;
    try { fits = 1 + message.header.numRequiredSignatures * 64 + message.serialize().length <= 1232; }
    catch (e) { if (!(e instanceof RangeError)) throw e; fits = false; }
    if (fits) return lookups;
    const invoked = new Set(message.compiledInstructions.map(ix => ix.programIdIndex));
    const missing = message.staticAccountKeys.filter((_, index) => index >= message.header.numRequiredSignatures && !invoked.has(index)).map(String);
    if (!missing.length) return lookups;
    const instructions: TransactionInstruction[] = [];
    let address = table?.key;
    if (!address) {
      progress ??= 'claim';
      onClaimProgress?.('initialize', '检查账户与交易…', progress);
      const [create, created] = AddressLookupTableProgram.createLookupTable({ authority: user, payer: user, recentSlot: await connection.getSlot('finalized') });
      instructions.push(create);
      address = created;
    }
    instructions.push(AddressLookupTableProgram.extendLookupTable({ lookupTable: address, authority: user, payer: user, addresses: missing.slice(0, 20).map(k => new PublicKey(k)) }));
    if (!table) instructions.push(await program.methods.defiSetLookupTable().accountsStrict({ payer: user, userStakeState: bundle.lookupOwner, addressLookupTable: address }).instruction());
    status(table ? '需要更新 AddressLookupTable 才能完成此交易，请按钱包提示分次确认。' : '需要创建 AddressLookupTable 才能完成此交易，请按钱包提示分次确认。');
    await send({ instructions }, tables, table ? 'lookup-extend' : 'lookup');
    status('AddressLookupTable 已确认，等待生效后继续交易…');
    if (progress) onClaimProgress?.('initialize', 'AddressLookupTable 已确认，等待生效后继续交易…', progress);
    await usableTable(address);
    return null;
  };
  let pages = { nodePages: [...initial.nodePages], referralPages: [...initial.referralPages] };
  const report = status;
  let retries = 0;
  status = text => report(retries ? `网络繁忙，正在重试（${retries}/${STALE_SEEDS_RETRIES}） · ${text}` : text);
  // Sends a checked transaction; false means the bundle lost a race on its seeds and must be rebuilt from fresh state.
  const finish = async (bundle: Bundle, lookups: AddressLookupTableAccount[], transaction: VersionedTransaction) => {
    try { return await send(bundle, lookups, false, transaction); } catch (error) {
      if (!bundle.retryStaleSeeds || !staleSeeds(error) || retries >= STALE_SEEDS_RETRIES) throw error;
      retries++;
      status('正在读取最新数据…');
      return false;
    }
  };
  // First attempt only: the early blockhash and config reads are awaited together with the bundle so no rejection
  // goes unobserved. A preparation send restarts the loop and fetches a fresh blockhash.
  let startup: [Promise<void>, Promise<{ blockhash: string }>, Promise<number>] | null = [platformTables, connection.getLatestBlockhash('confirmed'), balanceRead];
  for (let attempt = 0; attempt < 24; attempt++) {
    status('检查账户与交易…');
    const [bundle, , early, lamports] = await Promise.all([build(pages), ...(startup ?? [Promise.resolve(), Promise.resolve(null), Promise.resolve(balance)])]);
    startup = null;
    balance = lamports;
    // A launch whose project table is missing: create it, wait until its addresses resolve, then rebuild the launch.
    if (bundle.prepareLookup) {
      status('发射前需先创建项目地址查找表，再确认发射交易。请按钱包提示分次确认。');
      await send({ instructions: bundle.prepareLookup.instructions }, tables, 'project');
      status('发射准备已确认，等待生效后继续发射…');
      await usableTable(bundle.prepareLookup.lookupTable);
      continue;
    }
    const lookups = await userLookups(bundle);
    if (!lookups) continue;
    if (progress) onClaimProgress?.('claim', '检查账户与交易…', progress);
    const latest = early ?? await connection.getLatestBlockhash('confirmed');
    // Serialize fails with a RangeError past the fixed 1232-byte buffer, so the size comes from the message itself.
    let transaction: VersionedTransaction, size: number;
    try {
      transaction = compile(bundle, latest.blockhash, lookups);
      size = 1 + transaction.message.header.numRequiredSignatures * 64 + transaction.message.serialize().length;
    } catch (e) { if (e instanceof RangeError) throw new Error('交易过大，无法交易，请稍后再试。'); throw e; }
    if (size > 1232) throw new Error(legacyOnly ? `交易大小 ${size} 字节，当前钱包仅支持旧版交易，无法交易，请改用支持 v0 交易的钱包。` : `交易大小 ${size} 字节，超过 1232 字节上限，无法交易，请稍后再试。`);
    if (bundle.minimumLamports !== undefined && balance < bundle.minimumLamports) await acceptLowBalance();
    const simulation = bundle.simulate === false ? null : await connection.simulateTransaction(transaction, { sigVerify: false, commitment: 'confirmed' });
    const short = !!simulation?.value.err && !!confirmLowBalance && insufficientSol(simulation.value.err, simulation.value.logs);
    if (short) await acceptLowBalance();
    if (!simulation || !simulation.value.err || short) {
      const signature = await finish(bundle, lookups, transaction);
      if (signature) return signature;
      continue;
    }
    const logs = simulation.value.logs || [];
    const missing = logs.map(line => /Missing(Pool|Referral)Page: (\d+)/.exec(line)).find(Boolean);
    if (!missing) throw new Error(reserveMessage(logs) ?? `交易预检失败：${logs.slice(-6).join('\n') || transactionErrorMessage(simulation.value.err)}`);
    const list = missing[1] === 'Pool' ? pages.nodePages : pages.referralPages, n = Number(missing[2]);
    if (list.includes(n)) throw new Error('池账户容量尚未准备，请联系池维护者扩容后重试。');
    list.push(n); list.sort((a, b) => a - b);
  }
  throw new Error('账户解析超过重试次数，请刷新后重试');
}

/**
 * The two prices the staking load reads, on their own in one request: SOL per whole token from the token's DAMM v2 pool
 * with SOL (at its canonical address) and USD per SOL from SOL_USD_POOL; null where unreadable.
 */
export async function readMarketPrices(connection: Connection, tokenMint = TOKEN_MINT): Promise<{ tokenSol: number | null; solUsd: number | null }> {
  const mint = new PublicKey(tokenMint), damm = deriveCustomizablePoolAddress(mint, NATIVE_MINT);
  const [dammInfo, solUsdInfo, mintInfo] = await connection.getMultipleAccountsInfo([damm, new PublicKey(SOL_USD_POOL), mint], 'confirmed');
  let tokenSol: number | null = null;
  try {
    if (dammInfo?.owner.equals(CP_AMM_PROGRAM_ID) && mintInfo) {
      const pool = new CpAmm(connection)._program.coder.accounts.decode<AmmPool>('pool', dammInfo.data);
      const solIsA = pool.tokenAMint.equals(NATIVE_MINT);
      // Mint layout: decimals at byte 44 (SPL and Token-2022 alike).
      if ((solIsA ? pool.tokenBMint : pool.tokenAMint).equals(mint)) tokenSol = dammTokenSol(bi(pool.sqrtPrice), solIsA, mintInfo.data[44]);
    }
  } catch { /* no token price */ }
  return { tokenSol, solUsd: whirlpoolSolUsd(solUsdInfo) };
}
