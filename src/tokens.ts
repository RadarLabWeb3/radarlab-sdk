import { PublicKey } from '@solana/web3.js';
import { RadarLabError } from './errors';

/** A token launched on Radar Lab. `snapshotPool`: the snapshot pool it launched from, which runs its buyback. */
export type TokenInfo = { symbol: string; name: string; mint: string; snapshotPool?: string };

/**
 * Tokens known by symbol, so a command can say `VBC` instead of the mint address. Any other launched token works by
 * its mint address. There is no default token: every token operation names one.
 */
export const TOKENS: readonly TokenInfo[] = [
  { symbol: 'VBC', name: 'VBC (Radar Coin)', mint: '6N7aaD1NdJoxXGKVAPdt2Ajbnz862e2dXFt426YPNaKb', snapshotPool: '7jULFK8Jt1qPbKX6veBcrj1aGA8qtUdSuXm7H7RxuDCY' },
];

/** A symbol from TOKENS (any case) or a mint address; anything else is UNKNOWN_TOKEN. */
export function resolveToken(token: string): TokenInfo {
  const text = token?.trim() ?? '';
  if (!text) throw new RadarLabError('UNKNOWN_TOKEN', `No token given. Use a symbol (${TOKENS.map(t => t.symbol).join(', ')}) or a mint address.`);
  const known = TOKENS.find(t => t.symbol.toUpperCase() === text.toUpperCase() || t.mint === text);
  if (known) return known;
  let mint: PublicKey;
  try { mint = new PublicKey(text); } catch {
    throw new RadarLabError('UNKNOWN_TOKEN', `Unknown token: ${text}. Use a symbol (${TOKENS.map(t => t.symbol).join(', ')}) or a mint address.`);
  }
  return { symbol: mint.toBase58(), name: mint.toBase58(), mint: mint.toBase58() };
}
