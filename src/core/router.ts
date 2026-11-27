// Router swap pieces for USDC/USDT (contracts' swap_router.rs): each stablecoin reaches the project token through SOL,
// USDC over the Meteora DAMM v2 sell pool and USDT over a Raydium CLMM pool, then the project's own DAMM pool.
import { PublicKey, type AccountMeta } from '@solana/web3.js';
import { CP_AMM_PROGRAM_ID, derivePoolAuthority } from '@meteora-ag/cp-amm-sdk';
import type { PoolState as AmmPool } from '@meteora-ag/cp-amm-sdk';
import { USDC_MINT, USDC_SELL_POOL, USDT_MINT, USDT_ROUTE_POOL } from './config';

export type RouterToken = 'USDC' | 'USDT';
export const ROUTER_TOKENS: RouterToken[] = ['USDC', 'USDT'];
export const isRouterToken = (token: string): token is RouterToken => token === 'USDC' || token === 'USDT';
/** Both stablecoins have 6 decimals. */
export const ROUTER_DECIMALS = 6;
/** The contract's rate while the administrator has not set one. */
export const DEFAULT_SWAP_FEE_BPS = 50;
export const RAYDIUM_CLMM_ID = new PublicKey('CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK');
export const MEMO_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');

export const routerMint = (token: RouterToken) => new PublicKey(token === 'USDC' ? USDC_MINT : USDT_MINT);
export const routerPool = (token: RouterToken) => new PublicKey(token === 'USDC' ? USDC_SELL_POOL : USDT_ROUTE_POOL);
export const swapFeeAuthority = (program: PublicKey) => PublicKey.findProgramAddressSync([Buffer.from('swap_fee')], program)[0];
export const launchpadConfigAddress = (program: PublicKey) => PublicKey.findProgramAddressSync([Buffer.from('launchpad_config')], program)[0];

const meta = (pubkey: PublicKey, isWritable = false): AccountMeta => ({ pubkey, isWritable, isSigner: false });
const key = (data: Uint8Array, offset: number) => new PublicKey(data.subarray(offset, offset + 32));
const u128 = (data: Uint8Array, offset: number) => { let n = 0n; for (let i = 15; i >= 0; i--) n = (n << 8n) | BigInt(data[offset + i]); return n; };
const dammEventAuthority = PublicKey.findProgramAddressSync([Buffer.from('__event_authority')], CP_AMM_PROGRAM_ID)[0];

/** A DAMM v2 hop's accounts in the contract's order (the zap bridge layout). */
export function dammHop(pool: PublicKey, state: AmmPool): AccountMeta[] {
  return [meta(pool, true), meta(derivePoolAuthority()), meta(state.tokenAVault, true), meta(state.tokenBVault, true), meta(state.tokenAMint), meta(state.tokenBMint), meta(dammEventAuthority), meta(CP_AMM_PROGRAM_ID)];
}

/** Raydium CLMM pool fields at the offsets the contract reads. */
export type ClmmPool = { config: PublicKey; mint0: PublicKey; mint1: PublicKey; vault0: PublicKey; vault1: PublicKey; observation: PublicKey; spacing: number; sqrtPrice: bigint; tick: number };
export function clmmPool(data: Uint8Array): ClmmPool {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return { config: key(data, 9), mint0: key(data, 73), mint1: key(data, 105), vault0: key(data, 137), vault1: key(data, 169), observation: key(data, 201),
    spacing: view.getUint16(235, true), sqrtPrice: u128(data, 253), tick: view.getInt32(269, true) };
}

/**
 * Tick arrays a CLMM swap may cross, nearest first in the swap's direction (Raydium reads them in that order), and the
 * bitmap extension. The caller keeps the ones that exist.
 */
export function clmmCandidates(pool: PublicKey, state: ClmmPool, zeroForOne: boolean) {
  const span = state.spacing * 60, first = Math.floor(state.tick / span) * span;
  const arrays = Array.from({ length: 12 }, (_, i) => {
    const start = Buffer.alloc(4); start.writeInt32BE(first + (zeroForOne ? -i : i) * span);
    return PublicKey.findProgramAddressSync([Buffer.from('tick_array'), pool.toBuffer(), start], RAYDIUM_CLMM_ID)[0];
  });
  const extension = PublicKey.findProgramAddressSync([Buffer.from('pool_tick_array_bitmap_extension'), pool.toBuffer()], RAYDIUM_CLMM_ID)[0];
  return { arrays, extension };
}

/** A Raydium CLMM hop's accounts in the contract's order; `arrays` are the existing tick arrays, nearest first. */
export function clmmHop(pool: PublicKey, state: ClmmPool, arrays: PublicKey[], extension: PublicKey | null): AccountMeta[] {
  return [meta(pool, true), meta(state.config), meta(state.mint0), meta(state.mint1), meta(state.vault0, true), meta(state.vault1, true), meta(state.observation, true),
    extension ? meta(extension, true) : meta(RAYDIUM_CLMM_ID), meta(RAYDIUM_CLMM_ID), ...arrays.map(a => meta(a, true))];
}

/** A CLMM output at the pool's current price, without the pool fee or price movement: an estimate only. */
export function clmmSpotOut(state: ClmmPool, amount: bigint, zeroForOne: boolean) {
  const square = state.sqrtPrice * state.sqrtPrice;
  if (square === 0n) return 0n;
  return zeroForOne ? amount * square >> 128n : (amount << 128n) / square;
}

/** The fee is rounded down, as the contract does. */
export const routerFee = (amount: bigint, bps: number) => amount * BigInt(bps) / 10_000n;
