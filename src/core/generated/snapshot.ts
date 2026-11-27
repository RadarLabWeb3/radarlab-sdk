// Generated from contracts/sdk/snapshot.ts.
import { BN, Program } from "@coral-xyz/anchor";
import { Keypair, PublicKey, SystemProgram } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  NATIVE_MINT,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createCloseAccountInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import {
  CP_AMM_PROGRAM_ID,
  deriveCustomizablePoolAddress,
  derivePositionAddress,
  derivePositionNftAccount,
  derivePoolAuthority,
  deriveTokenVaultAddress,
} from "@meteora-ag/cp-amm-sdk";
import type { Theforce } from "./theforce";
import { CUSTODY_ID, poolDataAddress, poolLookupLaunchAccounts } from "./defi";
import { launchpadConfigAddress, launchRegistration } from "./launchpad";
import { buildSnapshotTree, openSnapshotFileV2, openSnapshotShardV3, toBytes, type SnapshotEntry } from "./snapshot-merkle";
// The existing v0/ALT helpers also accept these instruction/signers bundles.
// packages/core/scripts/sync-contracts.mjs rewrites the next line verbatim; do not reformat or extend it.


/** Fixed distribution, mirrored from programs/theforce/src/snapshot/mod.rs. */
export const SNAPSHOT_TOTAL_SUPPLY = 1_000_000_000_000_000n;
export const SNAPSHOT_SALE_ALLOCATION = 5_000_000_000_000n;
export const SNAPSHOT_AIRDROP_ALLOCATION = 2_000_000_000_000n;
export const SNAPSHOT_LP_ALLOCATION = 3_000_000_000_000n;
/** Liquidity allocation of a pool created without airdrops; paired in proportion to what sold. */
export const SNAPSHOT_LP_ALLOCATION_NO_AIRDROP = 5_000_000_000_000n;
export const SNAPSHOT_MINING_RESERVE = 990_000_000_000_000n;
export const SNAPSHOT_BUYBACK_ROUNDS = 100;
export const SNAPSHOT_BUYBACK_INTERVAL = 24 * 60 * 60;
/** Percent of each payment kept for buybacks when airdrops are on; the rest funds liquidity. */
export const SNAPSHOT_TREASURY_PERCENT = 40n;

/** (liquidity, treasury) shares of one payment to a pool with airdrops; mirrors `split_proceeds`. */
export function splitSnapshotProceeds(lamports: bigint): [bigint, bigint] {
  const treasury = (lamports * SNAPSHOT_TREASURY_PERCENT) / 100n;
  return [lamports - treasury, treasury];
}

const pda = (program: PublicKey, name: string, ...keys: Buffer[]) =>
  PublicKey.findProgramAddressSync([Buffer.from(name), ...keys], program)[0];
const ata = (mint: PublicKey, owner: PublicKey, tokenProgram = TOKEN_2022_PROGRAM_ID) =>
  getAssociatedTokenAddressSync(mint, owner, true, tokenProgram);
const programs = {
  tokenProgram: TOKEN_2022_PROGRAM_ID,
  associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
  systemProgram: SystemProgram.programId,
};

/** Takes the pool account, not its id seed, so callers holding only the account can use it. */
export const snapshotReceiptAddress = (program: PublicKey, pool: PublicKey, wallet: PublicKey) =>
  pda(program, "snapshot_receipt", pool.toBuffer(), wallet.toBuffer());

/** The spendable balance; the receipt above only records what the wallet bought. */
export const snapshotQuotaAddress = (program: PublicKey, pool: PublicKey, wallet: PublicKey) =>
  pda(program, "snapshot_quota", pool.toBuffer(), wallet.toBuffer());

export const snapshotTransferLogAddress = (program: PublicKey, pool: PublicKey, wallet: PublicKey) =>
  pda(program, "snapshot_transfer_log", pool.toBuffer(), wallet.toBuffer());

/** Holds the buyback share (40%) of every payment; spent only by `snapshot_buyback` after launch. */
export const snapshotTreasuryAddress = (program: PublicKey, pool: PublicKey) =>
  pda(program, "snapshot_treasury", pool.toBuffer());

export function snapshotAddresses(program: PublicKey, poolId: PublicKey, user?: PublicKey) {
  const pool = pda(program, "snapshot_pool", poolId.toBuffer());
  const vault = pda(program, "snapshot_vault", pool.toBuffer());
  const mint = pda(program, "snapshot_mint", pool.toBuffer());
  return {
    pool,
    vault,
    treasury: snapshotTreasuryAddress(program, pool),
    mint,
    tokenVault: ata(mint, vault),
    ...(user
      ? {
          receipt: snapshotReceiptAddress(program, pool, user),
          quota: snapshotQuotaAddress(program, pool, user),
          transferLog: snapshotTransferLogAddress(program, pool, user),
          userToken: ata(mint, user),
        }
      : {}),
  };
}

export type SnapshotPoolParams = {
  /** Pool identity; only ever a PDA seed, so it never signs. Generated when omitted. */
  id?: PublicKey;
  name: string;
  symbol: string;
  /** Metadata URI, at most 200 UTF-8 bytes; immutable after creation. */
  uri: string;
  /** Atomic token units priced at `quoteLamports`; 1000 tokens per SOL is 1e9 / 1e9. */
  quoteTokenAmount: BN;
  quoteLamports: BN;
  /** DAMM base fee in basis points: one of LAUNCH_TRADE_FEES_BPS (1%..5% in 0.5% steps). */
  tradeFeeBps: number;
  /**
   * On: 5M sale + 2M airdrop + 3M liquidity; 60% of every payment funds liquidity, 40% buybacks.
   * Off: 5M sale + 5M liquidity, every lamport becomes liquidity, and at launch the liquidity side
   * shrinks with the unsold part so the opening price equals the subscription price.
   */
  airdropEnabled: boolean;
  /** On: selling out closes payments early so the pool can launch at once. Off (default): it waits for the deadline. */
  launchWhenFull?: boolean;
};

/** Anyone may create a pool; the creator then sets its list, opens payments and grants airdrops. */
export async function buildCreateSnapshotPool(program: Program<Theforce>, creator: PublicKey, params: SnapshotPoolParams) {
  const id = params.id ?? Keypair.generate().publicKey;
  const { pool, vault, treasury } = snapshotAddresses(program.programId, id);
  const { registry, entry } = await launchRegistration(program, creator);
  const instruction = await program.methods
    .createSnapshotPool({ ...params, id, launchWhenFull: params.launchWhenFull ?? false })
    .accountsStrict({ creator, pool, vault, treasury, registry, entry, launchpadConfig: launchpadConfigAddress(program.programId), systemProgram: SystemProgram.programId })
    .instruction();
  return { instructions: [instruction], signers: [] as Keypair[], id, pool };
}

const creatorAccounts = (program: Program<Theforce>, creator: PublicKey, poolId: PublicKey) => ({
  creator,
  pool: snapshotAddresses(program.programId, poolId).pool,
});

export async function buildSetSnapshotRoot(
  program: Program<Theforce>,
  creator: PublicKey,
  poolId: PublicKey,
  args: { root: Buffer; entryCount: number; snapshotUri: string }
) {
  return {
    instructions: [
      await program.methods
        .setSnapshotRoot(toBytes(args.root), args.entryCount, args.snapshotUri)
        .accountsStrict(creatorAccounts(program, creator, poolId))
        .instruction(),
    ],
    signers: [] as Keypair[],
  };
}

/** Freezes the list and opens payments for the pool's `paymentWindow` seconds. */
export async function buildOpenSnapshotPayments(program: Program<Theforce>, creator: PublicKey, poolId: PublicKey) {
  return {
    instructions: [await program.methods.openSnapshotPayments().accountsStrict(creatorAccounts(program, creator, poolId)).instruction()],
    signers: [] as Keypair[],
  };
}

export async function buildPaySnapshot(
  program: Program<Theforce>,
  poolId: PublicKey,
  user: PublicKey,
  tokenAmount: BN,
  proof: Buffer[]
) {
  const { pool, vault, treasury, receipt, quota, transferLog } = snapshotAddresses(program.programId, poolId, user);
  return {
    instructions: [
      await program.methods
        .paySnapshot(tokenAmount, proof.map(toBytes))
        .accountsStrict({ user, pool, vault, treasury, receipt: receipt!, quota: quota!, transferLog: transferLog!, systemProgram: SystemProgram.programId })
        .instruction(),
    ],
    signers: [] as Keypair[],
  };
}

/**
 * Moves spendable quota to another activated wallet. Refused once the pool has launched.
 * The sender pays for the recipient's quota account and for both transfer-log records.
 */
export async function buildTransferSnapshotQuota(
  program: Program<Theforce>,
  poolId: PublicKey,
  from: PublicKey,
  to: PublicKey,
  amount: BN
) {
  const { pool } = snapshotAddresses(program.programId, poolId);
  return {
    instructions: [
      await program.methods
        .transferSnapshotQuota(amount)
        .accountsStrict({
          from,
          to,
          toReferral: pda(program.programId, "user_referral", to.toBuffer()),
          pool,
          fromQuota: snapshotQuotaAddress(program.programId, pool, from),
          toQuota: snapshotQuotaAddress(program.programId, pool, to),
          fromLog: snapshotTransferLogAddress(program.programId, pool, from),
          toLog: snapshotTransferLogAddress(program.programId, pool, to),
          systemProgram: SystemProgram.programId,
        })
        .instruction(),
    ],
    signers: [] as Keypair[],
  };
}

export async function buildClaimSnapshotTokens(program: Program<Theforce>, poolId: PublicKey, user: PublicKey) {
  const { pool, vault, mint, tokenVault, quota, userToken, transferLog } = snapshotAddresses(program.programId, poolId, user);
  return {
    instructions: [
      await program.methods
        .claimSnapshotTokens()
        .accountsStrict({ user, pool, vault, quota: quota!, mint, tokenVault, userToken: userToken!, transferLog: transferLog!, ...programs })
        .instruction(),
    ],
    signers: [] as Keypair[],
  };
}

/** Grants quota to an activated wallet from the airdrop allocation. Pool creator only, before launch. */
export async function buildAirdropSnapshotQuota(
  program: Program<Theforce>,
  poolId: PublicKey,
  creator: PublicKey,
  to: PublicKey,
  amount: BN
) {
  const { pool } = snapshotAddresses(program.programId, poolId);
  return {
    instructions: [
      await program.methods
        .airdropSnapshotQuota(amount)
        .accountsStrict({
          creator,
          pool,
          to,
          toReferral: pda(program.programId, "user_referral", to.toBuffer()),
          toQuota: snapshotQuotaAddress(program.programId, pool, to),
          toLog: snapshotTransferLogAddress(program.programId, pool, to),
          systemProgram: SystemProgram.programId,
        })
        .instruction(),
    ],
    signers: [] as Keypair[],
  };
}

/** Platform administrator only, never the pool creator. A locked holder can still receive, but can neither transfer out nor redeem. */
export async function buildSetSnapshotQuotaLock(
  program: Program<Theforce>,
  poolId: PublicKey,
  admin: PublicKey,
  owner: PublicKey,
  locked: boolean
) {
  const { pool } = snapshotAddresses(program.programId, poolId);
  return {
    instructions: [
      await program.methods
        .setSnapshotQuotaLock(locked)
        .accountsStrict({
          admin,
          platformAuthority: pda(program.programId, "platform_authority"),
          pool,
          owner,
          quota: snapshotQuotaAddress(program.programId, pool, owner),
        })
        .instruction(),
    ],
    signers: [] as Keypair[],
  };
}

/**
 * Administrator or LP authority, after launch: closes `owner`'s empty quota with its receipt and
 * transfer log and returns the rent to the signer. The receipt and log may be absent. Several owners
 * fit in one transaction by concatenating the instructions.
 */
export async function buildReclaimSnapshotAccounts(program: Program<Theforce>, poolId: PublicKey, admin: PublicKey, owner: PublicKey) {
  const { pool, receipt, quota, transferLog } = snapshotAddresses(program.programId, poolId, owner);
  return {
    instructions: [
      await program.methods
        .reclaimSnapshotAccounts()
        .accountsStrict({
          admin,
          platformAuthority: pda(program.programId, "platform_authority"),
          launchpadConfig: launchpadConfigAddress(program.programId),
          pool,
          owner,
          quota: quota!,
          receipt: receipt!,
          transferLog: transferLog!,
        })
        .instruction(),
    ],
    signers: [] as Keypair[],
  };
}

/** Holders may claim for this long after launch; then the leftovers can be burned and the accounts closed. */
export const SNAPSHOT_CLAIM_PERIOD = 30 * 86_400;
/** Bytes of a current `SnapshotPool` account (SNAPSHOT_POOL_SPACE); pools created before the burn fields have 783. */
export const SNAPSHOT_POOL_SPACE = 927;

const expireAuthority = (program: Program<Theforce>, admin: PublicKey) => ({
  admin,
  platformAuthority: pda(program.programId, "platform_authority"),
  launchpadConfig: launchpadConfigAddress(program.programId),
});

/**
 * Administrator or LP authority: grows a pool account created before the burn fields existed to
 * `newSize` bytes (at least the current layout, at most 10,240 bytes more per call). The signer pays
 * the extra rent. Required before `buildBurnUnclaimedSnapshotPool` on such a pool.
 */
export async function buildResizeSnapshotPool(program: Program<Theforce>, poolId: PublicKey, admin: PublicKey, newSize: number) {
  const { pool } = snapshotAddresses(program.programId, poolId);
  return {
    instructions: [
      await program.methods
        .resizeSnapshotPool(newSize)
        .accountsStrict({ ...expireAuthority(program, admin), pool, systemProgram: SystemProgram.programId })
        .instruction(),
    ],
    signers: [] as Keypair[],
  };
}

/**
 * Administrator or LP authority, SNAPSHOT_CLAIM_PERIOD after launch: burns everything left in the
 * vault and records `burnedAmount` / `burnedAt` on the pool; claiming then fails. Once per pool.
 */
export async function buildBurnUnclaimedSnapshotPool(program: Program<Theforce>, poolId: PublicKey, admin: PublicKey) {
  const { pool, vault, mint, tokenVault } = snapshotAddresses(program.programId, poolId);
  return {
    instructions: [
      await program.methods
        .burnUnclaimedSnapshotPool()
        .accountsStrict({
          ...expireAuthority(program, admin),
          pool,
          poolState: pda(program.programId, "defi_pool", mint.toBuffer()),
          vault,
          mint,
          tokenVault,
          tokenProgram: TOKEN_2022_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        })
        .instruction(),
    ],
    signers: [] as Keypair[],
  };
}

/**
 * Administrator or LP authority, SNAPSHOT_CLAIM_PERIOD after launch: closes `owner`'s quota with its
 * receipt and transfer log whatever the quota still holds, locked or not, and returns the rent to the
 * signer. Several owners fit in one transaction by concatenating the instructions.
 */
export async function buildCloseUnclaimedSnapshotAccounts(program: Program<Theforce>, poolId: PublicKey, admin: PublicKey, owner: PublicKey) {
  const { pool, mint, receipt, quota, transferLog } = snapshotAddresses(program.programId, poolId, owner);
  return {
    instructions: [
      await program.methods
        .closeUnclaimedSnapshotAccounts()
        .accountsStrict({
          ...expireAuthority(program, admin),
          pool,
          poolState: pda(program.programId, "defi_pool", mint.toBuffer()),
          owner,
          quota: quota!,
          receipt: receipt!,
          transferLog: transferLog!,
        })
        .instruction(),
    ],
    signers: [] as Keypair[],
  };
}

/**
 * Spends one buyback round of the treasury on the token and burns what it buys. Anyone may call
 * it after launch, once per SNAPSHOT_BUYBACK_INTERVAL; the first call pays the treasury's two
 * token accounts.
 */
export async function buildSnapshotBuyback(program: Program<Theforce>, poolId: PublicKey, caller: PublicKey) {
  const { pool, treasury, mint } = snapshotAddresses(program.programId, poolId);
  const dammPool = deriveCustomizablePoolAddress(mint, NATIVE_MINT);
  return {
    instructions: [
      await program.methods
        .snapshotBuyback()
        .accountsStrict({
          caller,
          pool,
          treasury,
          mint,
          wsolMint: NATIVE_MINT,
          treasuryToken: ata(mint, treasury),
          treasuryWsol: ata(NATIVE_MINT, treasury, TOKEN_PROGRAM_ID),
          dammPool,
          dammVaultA: deriveTokenVaultAddress(mint, dammPool),
          dammVaultB: deriveTokenVaultAddress(NATIVE_MINT, dammPool),
          poolAuthority: derivePoolAuthority(),
          eventAuthority: pda(CP_AMM_PROGRAM_ID, "__event_authority"),
          dammProgram: CP_AMM_PROGRAM_ID,
          wsolProgram: TOKEN_PROGRAM_ID,
          ...programs,
        })
        .instruction(),
    ],
    signers: [] as Keypair[],
  };
}

/** Anyone may launch once payments close; the launcher funds the new accounts' rent. */
export async function buildLaunchSnapshot(
  program: Program<Theforce>,
  poolId: PublicKey,
  admin: PublicKey,
  dammRentBudgetLamports: BN,
  nft = Keypair.generate()
) {
  const { pool, vault, treasury, mint, tokenVault } = snapshotAddresses(program.programId, poolId);
  const poolState = pda(program.programId, "defi_pool", mint.toBuffer());
  const data = (index: number) => poolDataAddress(program.programId, poolState, index);
  const dammPool = deriveCustomizablePoolAddress(mint, NATIVE_MINT);
  const source = {
    pool,
    vault,
    treasury,
    platformAuthority: pda(program.programId, "platform_authority"),
    launchpadConfig: launchpadConfigAddress(program.programId),
  };
  const damm = {
    dammPool,
    position: derivePositionAddress(nft.publicKey),
    positionNftMint: nft.publicKey,
    positionNftAccount: derivePositionNftAccount(nft.publicKey),
    poolAuthority: derivePoolAuthority(),
    dammVaultA: deriveTokenVaultAddress(mint, dammPool),
    dammVaultB: deriveTokenVaultAddress(NATIVE_MINT, dammPool),
    eventAuthority: pda(CP_AMM_PROGRAM_ID, "__event_authority"),
    dammProgram: CP_AMM_PROGRAM_ID,
  };
  const rest = {
    admin,
    mint,
    tokenVault,
    // Launch requires the project's lookup table (create_pool_lookup) and stores it in the pool state.
    ...(await poolLookupLaunchAccounts(program, mint)),
    wsolMint: NATIVE_MINT,
    wsolVault: ata(NATIVE_MINT, vault, TOKEN_PROGRAM_ID),
    poolState,
    custodyReserve: pda(CUSTODY_ID, "custody_reserve", pda(CUSTODY_ID, "custody_market", poolState.toBuffer()).toBuffer()),
    reserveVault: pda(CUSTODY_ID, "reserve_vault", pda(CUSTODY_ID, "custody_market", poolState.toBuffer()).toBuffer()),
    poolRecords: data(0),
    poolNodes: data(1),
    poolRankGroupsMeta: data(2),
    poolRankGroupsReward: data(3),
    poolTreeIndex: data(4),
    custodyConfig: pda(CUSTODY_ID, "custody_config"),
    custodyAuthority: pda(program.programId, "asset_custody_authority"),
    custodyMarket: pda(CUSTODY_ID, "custody_market", poolState.toBuffer()),
    custodyProgram: CUSTODY_ID,
    wsolProgram: TOKEN_PROGRAM_ID,
    ...programs,
  };
  return {
    instructions: [
      await program.methods
        .launchSnapshot(dammRentBudgetLamports)
        .accountsStrict({ ...rest, source, damm })
        .instruction(),
    ],
    signers: [nft],
    accounts: { ...rest, ...source, ...damm },
  };
}

// unwrapSol closes the admin's WSOL ATA: its whole balance and rent return to the same admin.
export async function buildClaimSnapshotFees(program: Program<Theforce>, poolId: PublicKey, admin: PublicKey, unwrapSol = false) {
  const { pool, vault, mint } = snapshotAddresses(program.programId, poolId);
  const state = await program.account.snapshotPool.fetch(pool);
  const dammPool = deriveCustomizablePoolAddress(mint, NATIVE_MINT);
  return {
    instructions: [
      await program.methods
        .claimSnapshotLpFees()
        .accountsStrict({
          admin,
          platformAuthority: pda(program.programId, "platform_authority"),
          launchpadConfig: launchpadConfigAddress(program.programId),
          pool,
          vault,
          dammPool,
          position: state.position,
          positionNftAccount: derivePositionNftAccount(state.nftMint),
          mint,
          wsolMint: NATIVE_MINT,
          dammVaultA: deriveTokenVaultAddress(mint, dammPool),
          dammVaultB: deriveTokenVaultAddress(NATIVE_MINT, dammPool),
          adminToken: ata(mint, admin),
          adminWsol: ata(NATIVE_MINT, admin, TOKEN_PROGRAM_ID),
          poolAuthority: derivePoolAuthority(),
          eventAuthority: pda(CP_AMM_PROGRAM_ID, "__event_authority"),
          dammProgram: CP_AMM_PROGRAM_ID,
          wsolProgram: TOKEN_PROGRAM_ID,
          ...programs,
        })
        .instruction(),
      ...(unwrapSol ? [createCloseAccountInstruction(ata(NATIVE_MINT, admin, TOKEN_PROGRAM_ID), admin, admin)] : []),
    ],
    signers: [] as Keypair[],
  };
}

export type SnapshotPhase = "created" | "snapshotSet" | "open" | "closed" | "launched";
type SnapshotPoolAccount = Awaited<ReturnType<Program<Theforce>["account"]["snapshotPool"]["fetch"]>>;

/** When the next buyback round may run, or null once every round is spent (unix seconds). */
export function nextBuybackAt(state: SnapshotPoolAccount): number | null {
  if (!state.launched || state.buybackRounds >= SNAPSHOT_BUYBACK_ROUNDS) return null;
  return state.buybackRounds === 0 ? 0 : Number(state.lastBuybackAt.toString()) + SNAPSHOT_BUYBACK_INTERVAL;
}

/** Same rule as SnapshotPool::phase on chain: time never writes to the account. */
export function snapshotPhase(state: SnapshotPoolAccount, now: number): SnapshotPhase {
  if (state.launched) return "launched";
  const deadline = Number(state.paymentDeadline.toString());
  if (deadline === 0) return state.merkleRoot.every((byte) => byte === 0) ? "created" : "snapshotSet";
  const paid = BigInt(state.paidTokenAmount.toString());
  return now >= deadline || (state.launchWhenFull && paid === SNAPSHOT_SALE_ALLOCATION) ? "closed" : "open";
}

/** Rounds up to the lamport, exactly as the program does. Never uses floating point. */
export function quoteLamports(tokenAmount: bigint, quoteLamportsPerUnit: bigint, quoteTokenAmount: bigint): bigint {
  if (quoteTokenAmount <= 0n) throw new Error("quoteTokenAmount must be positive");
  const numerator = tokenAmount * quoteLamportsPerUnit;
  const lamports = (numerator + quoteTokenAmount - 1n) / quoteTokenAmount;
  if (lamports > 0xffffffffffffffffn) throw new Error("payment exceeds u64 lamports");
  return lamports;
}

export type SnapshotIndex = {
  root: Buffer;
  /** The listed allocation, or null when the wallet is not on the list. */
  amount(wallet: PublicKey): bigint | null;
  proof(wallet: PublicKey): Buffer[] | null;
};

/**
 * Rebuilds the tree from the file and refuses it unless the root matches the chain. Version 1 lists
 * every wallet in the clear; version 2 only lets a known wallet open its own line; version 3 is one
 * shard of a masked list, so `shard` must say which one was requested.
 */
export function loadSnapshotFile(json: any, expected: { programId: PublicKey; pool: PublicKey; root: Buffer; shard?: number }): SnapshotIndex {
  if (json?.version === 3) {
    // One shard of a version 3 list: it answers only for the wallets that hash into it.
    if (expected.shard === undefined) throw new Error("a sharded snapshot file needs its shard number");
    const file = openSnapshotShardV3(json, expected.programId, expected.pool, expected.shard);
    if (!file.root.equals(expected.root)) throw new Error("snapshot file does not reproduce the on-chain root");
    return {
      root: file.root,
      amount: (wallet) => file.entry(wallet)?.tokenAmount ?? null,
      proof: (wallet) => file.entry(wallet)?.proof ?? null,
    };
  }
  if (json?.version === 2) {
    const file = openSnapshotFileV2(json, expected.programId, expected.pool);
    if (!file.root.equals(expected.root)) throw new Error("snapshot file does not reproduce the on-chain root");
    return {
      root: file.root,
      amount: (wallet) => file.entry(wallet)?.tokenAmount ?? null,
      proof: (wallet) => file.entry(wallet)?.proof ?? null,
    };
  }
  if (json?.version !== 1) throw new Error("unsupported snapshot file version");
  if (json.programId !== expected.programId.toBase58()) throw new Error("snapshot file belongs to another program");
  if (json.pool !== expected.pool.toBase58()) throw new Error("snapshot file belongs to another pool");
  const entries: SnapshotEntry[] = json.entries.map((entry: { wallet: string; tokenAmount: string }) => ({
    wallet: new PublicKey(entry.wallet),
    tokenAmount: BigInt(entry.tokenAmount),
  }));
  const tree = buildSnapshotTree(expected.programId, expected.pool, entries);
  if (!tree.root.equals(expected.root)) throw new Error("snapshot file does not reproduce the on-chain root");
  const amounts = new Map(entries.map((entry) => [entry.wallet.toBase58(), entry.tokenAmount]));
  return {
    root: tree.root,
    amount: (wallet) => amounts.get(wallet.toBase58()) ?? null,
    proof: tree.proof,
  };
}

export async function getSnapshotQuote(
  program: Program<Theforce>,
  poolId: PublicKey,
  wallet: PublicKey,
  file: SnapshotIndex,
  now = Math.floor(Date.now() / 1000)
) {
  const { pool, receipt, quota } = snapshotAddresses(program.programId, poolId, wallet);
  const [state, receiptAccount, quotaAccount] = await Promise.all([
    program.account.snapshotPool.fetch(pool),
    program.account.snapshotReceipt.fetchNullable(receipt!),
    program.account.snapshotQuota.fetchNullable(quota!),
  ]);
  if (!Buffer.from(state.merkleRoot).equals(file.root)) throw new Error("snapshot file does not match the pool root");
  const phase = snapshotPhase(state, now);
  const tokenAmount = file.amount(wallet) ?? 0n;
  const proof = file.proof(wallet) ?? [];
  const listed = tokenAmount > 0n;
  const purchased = decodeSnapshotReceipt(receiptAccount);
  const balance = decodeSnapshotQuota(quotaAccount);
  return {
    tokenAmount,
    paymentLamports: listed
      ? quoteLamports(tokenAmount, BigInt(state.quoteLamports.toString()), BigInt(state.quoteTokenAmount.toString()))
      : 0n,
    proof,
    phase,
    purchased,
    ...balance,
    // Only the receipt proves payment; a quota account can come from a transfer or an airdrop.
    canPay: listed && phase === "open" && purchased === 0n,
    canClaim: phase === "launched" && balance.available > 0n && balance.redeemed === 0n && !balance.locked,
    canTransfer: phase !== "launched" && balance.available > 0n && !balance.locked,
  };
}

// Anchor hands u64 fields back as BN, and comparing a BN to a bigint is always false.
/** What the wallet bought; a missing receipt means it never paid. */
export function decodeSnapshotReceipt(account: { purchased: BN } | null) {
  return account ? BigInt(account.purchased.toString()) : 0n;
}

/** The spendable balance; a missing account reads as empty and unlocked. */
export function decodeSnapshotQuota(account: { available: BN; redeemed: BN; locked: boolean } | null) {
  return {
    available: account ? BigInt(account.available.toString()) : 0n,
    redeemed: account ? BigInt(account.redeemed.toString()) : 0n,
    locked: account ? account.locked : false,
  };
}

/**
 * Every holder of one pool: Σ(available) + Σ(redeemed) must equal paid plus airdropped, until the
 * administrator reclaims emptied quotas after launch; from then on the sum only falls short.
 */
export async function listSnapshotQuotas(program: Program<Theforce>, pool: PublicKey) {
  const found = await program.account.snapshotQuota.all([{ memcmp: { offset: 8, bytes: pool.toBase58() } }]);
  return found.map((entry) => ({
    address: entry.publicKey,
    owner: entry.account.owner,
    ...decodeSnapshotQuota(entry.account),
  }));
}

/** Account sizes, for pricing rent at runtime instead of hard-coding a cluster's constants. */
export const SNAPSHOT_RECEIPT_BYTES = 145;
export const SNAPSHOT_QUOTA_BYTES = 154;
export const SNAPSHOT_TRANSFER_LOG_HEADER = 81;
export const SNAPSHOT_TRANSFER_RECORD_SIZE = 65;
export const SNAPSHOT_TRANSFER_LOG_MAX = 256;
/** Counterparty written on airdrop records: the all-ones System Program address. */
export const SNAPSHOT_AIRDROP_SOURCE = SystemProgram.programId;

export type SnapshotTransferRecord = {
  counterparty: PublicKey;
  amount: bigint;
  /** This side's spendable balance after the move. */
  balanceAfter: bigint;
  slot: bigint;
  timestamp: number;
  /** "redeem": the holder claimed tokens; counterparty is the receiving token account. */
  kind: "in" | "out" | "redeem";
  /** An incoming grant from the administrator rather than a transfer from another wallet. */
  airdrop: boolean;
  /** The quota bought by paying for the snapshot allocation. */
  snapshot: boolean;
};

/**
 * Decodes a transfer log. The account grows past a fixed size, so it is not an Anchor `Account`
 * and the layout below is the one the program writes by hand in snapshot/mod.rs.
 * Returns newest first; a full log has wrapped, so `head` marks the oldest entry.
 */
export function decodeSnapshotTransferLog(data: Buffer | null): SnapshotTransferRecord[] {
  if (!data || data.length < SNAPSHOT_TRANSFER_LOG_HEADER) return [];
  const count = data.readUInt32LE(72);
  const head = data.readUInt32LE(76);
  if (count === 0) return [];
  // A paid subscription names the pool itself as its counterparty; the header says which pool.
  const pool = new PublicKey(data.subarray(8, 40));
  const records: SnapshotTransferRecord[] = [];
  for (let i = 0; i < count; i += 1) {
    // Walk backwards from the newest slot, the one written just before `head`. While the log is
    // still filling, head equals count, so the same modulo covers both the partial and wrapped cases.
    const index = (((head - 1 - i) % count) + count) % count;
    const start = SNAPSHOT_TRANSFER_LOG_HEADER + index * SNAPSHOT_TRANSFER_RECORD_SIZE;
    if (start + SNAPSHOT_TRANSFER_RECORD_SIZE > data.length) continue;
    const counterparty = new PublicKey(data.subarray(start, start + 32));
    const kind = data[start + 64] === 2 ? "redeem" : data[start + 64] === 1 ? "out" : "in";
    records.push({
      counterparty,
      amount: data.readBigUInt64LE(start + 32),
      balanceAfter: data.readBigUInt64LE(start + 40),
      slot: data.readBigUInt64LE(start + 48),
      timestamp: Number(data.readBigInt64LE(start + 56)),
      kind,
      airdrop: kind === "in" && counterparty.equals(SNAPSHOT_AIRDROP_SOURCE),
      snapshot: kind === "in" && counterparty.equals(pool),
    });
  }
  return records;
}

export async function readSnapshotTransferLog(program: Program<Theforce>, pool: PublicKey, wallet: PublicKey) {
  const address = snapshotTransferLogAddress(program.programId, pool, wallet);
  const info = await program.provider.connection.getAccountInfo(address);
  return decodeSnapshotTransferLog(info ? info.data : null);
}
