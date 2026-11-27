import { PublicKey } from '@solana/web3.js';
import idl from './generated/theforce.json';
import custodyIdlJson from './generated/asset_custody.json';
import type { Theforce } from './generated/theforce';
import type { AssetCustody } from './generated/asset_custody';
import { setCustodyProgramId } from './generated/defi';

// The deployment this build talks to. The contracts compile one source into several deployments (a cargo feature per
// deployment picks the program addresses, see contracts/scripts/build-deployment.sh). There is no default: each app
// names both programs in its committed .env, and a missing or empty one stops the app rather than letting it talk to
// another deployment. Each app's vite.config.ts refuses to start or build without them as well.
const required = (name: string, value: string | undefined) => {
  const address = value?.trim();
  if (!address) throw new Error(`缺少 ${name}：请在应用的 .env 中设置本部署的程序地址`);
  return address;
};
export const PROGRAM_ID = required('VITE_PROGRAM_ID', import.meta.env.VITE_PROGRAM_ID);
export const CUSTODY_PROGRAM_ID = required('VITE_CUSTODY_PROGRAM_ID', import.meta.env.VITE_CUSTODY_PROGRAM_ID);
const NOVA_PROGRAM_ID = 'FoRCewzQQQDAAd2pN1XGBF36GQXpsMjXeNZF3YeAdvUL';
setCustodyProgramId(new PublicKey(CUSTODY_PROGRAM_ID));
// Token display metadata; replace with API metadata when available.
// Each app names its own token (VITE_TOKEN_SYMBOL / VITE_TOKEN_NAME); unset, nova's.
export const TOKEN_SYMBOL = import.meta.env.VITE_TOKEN_SYMBOL?.trim() || 'VBC';
export const TOKEN_NAME = import.meta.env.VITE_TOKEN_NAME?.trim() || 'VBC (Radar Coin)';
// SnapshotPool account address (not its id seed); configured when the pool is deployed.
export const SNAPSHOT_POOL = import.meta.env.VITE_SNAPSHOT_POOL?.trim() || '';
/** `[seed, key]` under the program, or '' for a malformed key so a bad setting cannot stop the app from loading. */
const derive = (seed: string, key: string) => {
  try { return PublicKey.findProgramAddressSync([new TextEncoder().encode(seed), new PublicKey(key).toBytes()], new PublicKey(PROGRAM_ID))[0].toBase58(); } catch { return ''; }
};
// The project token and its staking pool follow from the snapshot pool: launch creates the mint at
// ["snapshot_mint", pool] and the pool at ["defi_pool", mint]. VITE_TOKEN_MINT / VITE_DEFI_POOL override them, for
// pools that did not come from a snapshot (the local demo); without either, the built-in demo token.
export const TOKEN_MINT = import.meta.env.VITE_TOKEN_MINT?.trim() || (SNAPSHOT_POOL && derive('snapshot_mint', SNAPSHOT_POOL)) || '7ARasJp7nkV6YoLc2PZZygMvV9G9F5Rg3j2LTdLMffff';
export const DEFI_POOL = import.meta.env.VITE_DEFI_POOL?.trim() || derive('defi_pool', TOKEN_MINT);
/** Orca Whirlpool SOL/USDC (mainnet), read for the SOL price; absent on local chains, where USD values are hidden. */
export const SOL_USD_POOL = 'Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE';
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
/**
 * Meteora DAMM v2 SOL/USDC (mainnet) that an LP withdrawal sold to USDC routes through (ZapRoute::DammV2). Chosen
 * 2026-10-13: ~11.6k SOL + 554k USDC, 0.04% static fee, price range ~$70–$440; a move out of that range needs another pool.
 */
export const USDC_SELL_POOL = '8Pm2kZpnxD3hoMmt4bjStX2Pw2Z9abpbHzZxMPqxPmie';
export const USDT_MINT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB';
/**
 * Raydium CLMM SOL/USDT (mainnet), the USDT leg of router swaps. Chosen 2026-10-18: the deepest SOL/USDT pool among the
 * router's DEXes (100 SOL moved the price ~0.008%), and the pool whose field offsets the contract was checked against.
 */
export const USDT_ROUTE_POOL = '3nMFwZXwY1s1M5s8vYAHqd4wGs4iSxXE4LRoUMMYqEgF';
/**
 * USDC/USDT payments and swaps go through the contract's router_swap. Off unless VITE_ROUTER=1: until the deployment's
 * program has the router, the options stay greyed out instead of failing on send.
 */
export const ROUTER_ENABLED = import.meta.env.VITE_ROUTER === '1';
/**
 * The generated IDLs name both programs, as address strings and, in PDA seeds, as 32-byte arrays. Every one is swapped
 * for this build's deployment, so neither an SDK sync from another build nor the default addresses leak into it.
 */
function retarget<T>(value: T): T {
  const swaps = ([[idl.address, PROGRAM_ID], [custodyIdlJson.address, CUSTODY_PROGRAM_ID]] as const).filter(([from, to]) => from !== to)
    .map(([from, to]) => ({ from, to, fromBytes: new PublicKey(from).toBytes().join(), toBytes: [...new PublicKey(to).toBytes()] }));
  if (!swaps.length) return value;
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') return swaps.find(s => s.from === v)?.to ?? v;
    if (Array.isArray(v)) {
      const bytes = v.length === 32 && v.every(n => typeof n === 'number') ? swaps.find(s => s.fromBytes === v.join()) : undefined;
      return bytes ? bytes.toBytes : v.map(walk);
    }
    return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
  };
  return walk(value) as T;
}
export const programIdl = retarget(idl) as Theforce;
export const custodyIdl = retarget(custodyIdlJson) as AssetCustody;
// nova's platform address lookup table (mainnet, created 2026-09-26, authority nova). A v0 message
// stores table positions and the table is append-only, so this prefix stays valid as the table grows and costs no read
// at transaction time. After extending the table on chain, append the new entries here; `scripts/check-lookup-table.ts`
// verifies the order. solra has its own copy below; any other deployment reads its table from its platform config.
const NOVA_LOOKUP_TABLE = {
  key: 'HGqekFBzqJaz1bVBk6AunueLGzBruv3K54L5Cw4ah48i',
  addresses: [
    'FoRCewzQQQDAAd2pN1XGBF36GQXpsMjXeNZF3YeAdvUL', 'DssaFFwQwx1PAwfgBeGc74vz38CgmZr2eLhrvpjUpGav', 'cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG',
    '11111111111111111111111111111111', 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
    'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL', 'ComputeBudget111111111111111111111111111111', 'AddressLookupTab1e1111111111111111111111111',
    'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr', 'SysvarC1ock11111111111111111111111111111111', 'SysvarRent111111111111111111111111111111111',
    'Sysvar1nstructions1111111111111111111111111', 'So11111111111111111111111111111111111111112', 'GFuD9Bzp9qcNAZkLrQ3xRefUqAfaiBLng761qCjA8TeV',
    'Hs8BY1hhDraQTPCZf5g1ybHJ8n8KHp811vgNqRUSbUCK', 'AenLncqo1KpVSQNvu4nLsRnzK1CBbWepgwz54bULLJ2U', '8soh9ayLYP9JVhZXd2snbyPwU1RwMfBk3T89s1ieM2VX',
    'J4qKYZx5HA6HBVdVvUEcEaES1NATWpTWH5qN5jcV6fCB', '4YMsJGRHU6y43ed6bFi5dqrfXNa6FuRCZVkhaPDBXHda', '3fXPiz5UZTbW6okbDARkPRKWYs49YXSjB7EXDbAzgcsf',
    '3rmHSu74h1ZcmAisVcWerTCiRDQbUrBKmcwptYGjHfet', 'HLnpSz9h2S4hiLQ43rnSD9XkcUThA7B8hQMKmDaiTLcC',
    // 2026-10-18 router swap: swap_fee PDA, its WSOL/USDC/USDT vaults, launchpad_config, USDC, USDT.
    '9fqGt6TFQxpTh4HchmB99wiQMC7LNr7N12Z1H1DgW1kJ', '6sYL8Q9fty72sykYdX9GHXoR1k4wfxcuDBw47HzYco2w', '2w2ud7cwVRpxRjGgh4FYzr9pDKC2fhpA9L847d74gVc4',
    'DrTCprELwWJiYyGqkVgJ5TBbbXpwwUZwWtkQjk144xsy', 'DVWFEC8s2Ny63twB54ovfLZrNU5eD9urrodtFTNJgwhU', 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    // DEX programs: Orca Whirlpool, Raydium CLMM, Raydium CPMM, Meteora DLMM; DLMM event authority; CPMM authority.
    'whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc', 'CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK', 'CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C',
    'LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo', 'D1ZN9Wj1fRSUQfCjhvnu1hqDMT7hzjzBBpi12nVniYD6', 'GpMZbSM2GgvTKHJirzeGfMFoaZ8UR2X7F4v8vHTvxFbL',
    // Orca SOL/USDT, SOL/USDC, USDC/USDT: pool, vault A, vault B, oracle.
    'FwewVm8u6tFPGewAyHmWAqad9hmF7mvqxK4mJ7iNqqGC', 'BFAWVmF5aoALggQ9Y2RpTijpYKRESxcdNe6JDNZEpoxC', 'B1qD7GDsKN4kz2ehks71eEpVhUzqaTVXaWfCxXykRAA9',
    'C9fdYbm6pohfBWHh9bfkdyum3PCPgNmpUpyMrxXpVN6m', 'Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE', 'EUuUbDcafPrmVTD5M6qoJAoyyNbihBhugADAxRMn5he9',
    '2WLWEuKDgkDUccTpbwYp1GToYktiSB1cXvreHUwiSUVP', 'FoKYKtRpD25TKzBMndysKpgPqbj8AdLXjfpYHXn9PGTX', '4fuUiYxTQ6QCrdSq9ouBYcTM7bqSwYTSyLueGZLTy4T4',
    '4oY1eVHJrt7ywuFoQnAZwto4qcQip1QhYMAhD11PU4QL', '4dSG9tKHZR4CAictyEnH9XuGZyKapodWXq5xyg7uFwE9', '3NxDBWt55DZnEwwQ2bhQ3xWG8Jd18TdUXAG4Zdr7jDai',
    // Raydium CLMM SOL/USDT, SOL/USDC: pool, amm config, vault 0, vault 1, observation, bitmap extension.
    '3nMFwZXwY1s1M5s8vYAHqd4wGs4iSxXE4LRoUMMYqEgF', '9iFER3bpjf1PTTCQCfTRu17EJgvsxo9pVyA9QWwEuX4x', 'AbcuyoPeYnddzFoFQudsiFka8qd6tTwvLgxwtpTKTpKC',
    '2n6fxuD6PA5NYgEnXXYMh2iWD1JBJ1LGf76kFJAayZmX', 'Cqb16WaM7dDDP8koxYASDJLWgan4STDB1R3LiSH8r3GR', '2ncinnTcJxbZ1nUHavBVJ3Ap3R4CE7p2LJ6Jtpd1vLzd',
    '3ucNos4NbumPLZNWztqGHNFFgkHeRMBQAVemeeomsUxv', '3h2e43PunVA5K34vwKCLHWhZF4aZpyaC9RmxvshGAQpL', '4ct7br2vTPzfdmY3S5HLtTxcGSBfn6pnw98hsS6v359A',
    '5it83u57VRrVgc51oNV19TTmAJuffPx5GtGwQr7gQNUo', '3Y695CuQ8AP4anbwAqiEBeQF9KxqHFr8piEwvw3UePnQ', '4NFvUKqknMpoe6CWTzK758B8ojVLzURL5pC6MtiaJ8TQ',
  ],
};
// solra's platform table (created 2026-10-20, authority the solra wallet): nova's 60 entries in the same order, with
// nova's own programs, PDAs and fee vaults swapped for solra's.
const SOLRA_PROGRAM_ID = 'RAYsHPizSf7uTAizsoBZcErbg2No272JqJ1yEfh4m4z';
const SOLRA_LOOKUP_TABLE = {
  key: '6qcCNDrZWUgymxs34P2PdJmr9Bt5j1MouziCcsNVLEah',
  addresses: [
    'RAYsHPizSf7uTAizsoBZcErbg2No272JqJ1yEfh4m4z', 'F9xbzSk2gu7eDvEHcZfXGxT4Ze1iebpFiLh6a8XN5JHs', 'cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG',
    '11111111111111111111111111111111', 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
    'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL', 'ComputeBudget111111111111111111111111111111', 'AddressLookupTab1e1111111111111111111111111',
    'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr', 'SysvarC1ock11111111111111111111111111111111', 'SysvarRent111111111111111111111111111111111',
    'Sysvar1nstructions1111111111111111111111111', 'So11111111111111111111111111111111111111112', 'CG5eSeo99VszRAhZpR9vsBX7Qy3sFmuV7GYpwESDp5wF',
    '4ohUex2ohoaJHdHuWNKmTv7FBThQqExdYC3DG5ot8Dc7', '8YqBfvKo1U78wLWutMzohqa2aZJY1DipeYSPRE2sn4F2', 'GEttiKRVKy4D7Zhy94ViCf7D4LBqJ6KKYui8KBkumt4g',
    '8quw2UdDe16hTUhukpj82fEf6uMMmPZhGL8vzeTwZuVL', 'G5H5XwnEZrmZi75Nc5bT1ZKtovH4rYCMBMQ7bcMTRQmo', 'GKGkeaGVz14biPJa3nSx8r2kUvm9yQ4RrzryL58NNiPM',
    '3rmHSu74h1ZcmAisVcWerTCiRDQbUrBKmcwptYGjHfet', 'HLnpSz9h2S4hiLQ43rnSD9XkcUThA7B8hQMKmDaiTLcC', 'GwGdRRbYoCyjvH73e5YbwMUgmpx4XsduBPfZz7o4q6GT',
    '3GaMUkEK4Qthp2YjheutgGMSXegB2GmjE44vPQDJwQoy', 'be4d7uoEyM3WbigDWaTUjw62VqqXGncwAg17DM8qX5J', '8rAXUsqmPW2aE6x9jNDDctCSLievdrpLpawNyvUFZNiC',
    'AZ22JUqmkBMPeA1781zo8Tp2nbGzhMot86kqUSMUuc19', 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    'whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc', 'CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK', 'CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C',
    'LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo', 'D1ZN9Wj1fRSUQfCjhvnu1hqDMT7hzjzBBpi12nVniYD6', 'GpMZbSM2GgvTKHJirzeGfMFoaZ8UR2X7F4v8vHTvxFbL',
    'FwewVm8u6tFPGewAyHmWAqad9hmF7mvqxK4mJ7iNqqGC', 'BFAWVmF5aoALggQ9Y2RpTijpYKRESxcdNe6JDNZEpoxC', 'B1qD7GDsKN4kz2ehks71eEpVhUzqaTVXaWfCxXykRAA9',
    'C9fdYbm6pohfBWHh9bfkdyum3PCPgNmpUpyMrxXpVN6m', 'Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE', 'EUuUbDcafPrmVTD5M6qoJAoyyNbihBhugADAxRMn5he9',
    '2WLWEuKDgkDUccTpbwYp1GToYktiSB1cXvreHUwiSUVP', 'FoKYKtRpD25TKzBMndysKpgPqbj8AdLXjfpYHXn9PGTX', '4fuUiYxTQ6QCrdSq9ouBYcTM7bqSwYTSyLueGZLTy4T4',
    '4oY1eVHJrt7ywuFoQnAZwto4qcQip1QhYMAhD11PU4QL', '4dSG9tKHZR4CAictyEnH9XuGZyKapodWXq5xyg7uFwE9', '3NxDBWt55DZnEwwQ2bhQ3xWG8Jd18TdUXAG4Zdr7jDai',
    '3nMFwZXwY1s1M5s8vYAHqd4wGs4iSxXE4LRoUMMYqEgF', '9iFER3bpjf1PTTCQCfTRu17EJgvsxo9pVyA9QWwEuX4x', 'AbcuyoPeYnddzFoFQudsiFka8qd6tTwvLgxwtpTKTpKC',
    '2n6fxuD6PA5NYgEnXXYMh2iWD1JBJ1LGf76kFJAayZmX', 'Cqb16WaM7dDDP8koxYASDJLWgan4STDB1R3LiSH8r3GR', '2ncinnTcJxbZ1nUHavBVJ3Ap3R4CE7p2LJ6Jtpd1vLzd',
    '3ucNos4NbumPLZNWztqGHNFFgkHeRMBQAVemeeomsUxv', '3h2e43PunVA5K34vwKCLHWhZF4aZpyaC9RmxvshGAQpL', '4ct7br2vTPzfdmY3S5HLtTxcGSBfn6pnw98hsS6v359A',
    '5it83u57VRrVgc51oNV19TTmAJuffPx5GtGwQr7gQNUo', '3Y695CuQ8AP4anbwAqiEBeQF9KxqHFr8piEwvw3UePnQ', '4NFvUKqknMpoe6CWTzK758B8ojVLzURL5pC6MtiaJ8TQ',
  ],
};
export const PLATFORM_LOOKUP_TABLE: { key: string; addresses: string[] } | null =
  PROGRAM_ID === NOVA_PROGRAM_ID ? NOVA_LOOKUP_TABLE : PROGRAM_ID === SOLRA_PROGRAM_ID ? SOLRA_LOOKUP_TABLE : null;
