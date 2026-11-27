import { BN, type Program } from '@coral-xyz/anchor';
import { PublicKey } from '@solana/web3.js';
import type { Theforce } from './generated/theforce';
import { poolDataAddress, POOL_DATA_HEADER } from './generated/defi';
import type { Pool } from './hybridMath';

/** `invitedTotal` counts every activated user below this direct referral, on all levels. */
export type DirectReferral = { address: string; invitedTotal: number; stakedTotal: bigint };
/** `downstream` counts activated users on every level below `selfIndex`, not just the direct ones in `people`. */
export type ReferralTeam = { people: DirectReferral[]; downstream: number };
/** Platform referral state, pool user map (null without a pool) and referral record page 0, read in one batch. */
export type ReferralInitial = [Buffer, Buffer | null, Buffer | null];

const recordAddress = (programId: PublicKey, page: number) =>
  PublicKey.findProgramAddressSync([Buffer.from('platform_referral_record'), new BN(page).toArrayLike(Buffer, 'le', 8)], programId)[0];
/** The first batch's keys: platform state, pool user map when the pool exists, and record page 0. */
export const referralInitialKeys = (programId: PublicKey, pool: PublicKey, withPool: boolean) => [
  PublicKey.findProgramAddressSync([Buffer.from('platform_referral_state')], programId)[0],
  ...(withPool ? [poolDataAddress(programId, pool, 0)] : []),
  recordAddress(programId, 0),
];

/**
 * Three reads in all: the caller's first batch (platform state, pool user map, record page 0 — every index below the
 * page capacity, which no deployment has reached), any further record pages, then the direct referrals' wallets
 * together with the whole node pages holding them. Requests are kept to a minimum; the node pages are whole.
 */
export async function readDirectReferrals(program: Program<Theforce>, pool: PublicKey, state: Pool | null, selfIndex: number, initial?: ReferralInitial): Promise<ReferralTeam> {
  const derive = (name: string, seed?: Buffer) => PublicKey.findProgramAddressSync([Buffer.from(name), ...(seed ? [seed] : [])], program.programId)[0];
  const batch = async (keys: PublicKey[]) => {
    const result = [];
    for (let i = 0; i < keys.length; i += 100) {
      const accounts = await program.provider.connection.getMultipleAccountsInfo(keys.slice(i, i + 100), 'confirmed');
      for (const account of accounts) {
        if (!account || !account.owner.equals(program.programId)) throw new Error('推荐数据不完整，请刷新重试');
        result.push(account.data);
      }
    }
    return result;
  };
  const read = async (): Promise<ReferralInitial> => {
    const [platform, ...rest] = await batch(referralInitialKeys(program.programId, pool, !!state));
    return [platform, state ? rest[0] : null, rest[rest.length - 1]];
  };
  const [platformData, map, page0]: ReferralInitial = initial ?? await read();
  const platform = program.coder.accounts.decode('platformReferralState', platformData) as { referralAccountCapacity: number; referralTotalLength: number };
  const { referralAccountCapacity: capacity, referralTotalLength: total } = platform;
  if (capacity <= 0 || (state && (state.nodePageCapacity <= 0 || !map || map.length < POOL_DATA_HEADER + state.treeNodeCount * 8))) throw new Error('推荐索引数据无效');
  if (selfIndex + 1 >= total) return { people: [], downstream: 0 };
  // Relation records pack parent indices into pages: no per-user RPC or wallet balance queries.
  const first = Math.floor((selfIndex + 1) / capacity), last = Math.floor((total - 1) / capacity);
  const missing = Array.from({ length: last - first + 1 }, (_, i) => first + i).filter(page => page !== 0 || !page0);
  const fetched = missing.length ? await batch(missing.map(page => recordAddress(program.programId, page))) : [];
  const records = new Map<number, Buffer>(missing.map((page, i) => [page, fetched[i]]));
  if (page0) records.set(0, page0);
  const direct: number[] = [];
  // Activation assigns self_index = referral_total_length, so a child always ranks after its parent.
  // Scanning indices in order therefore settles the whole subtree in the pass that collects direct referrals.
  // Each member maps to the direct referral heading its branch, which also sizes every direct referral's own team.
  const branch = new Map([[selfIndex, selfIndex]]), invited = new Map<number, number>();
  for (let index = selfIndex + 1; index < total; index++) {
    const data = records.get(Math.floor(index / capacity))!, at = 8 + (index % capacity) * 4;
    if (at + 4 > data.length) throw new Error('推荐记录已变化，请刷新重试');
    const parent = data.readUInt32LE(at), head = branch.get(parent);
    if (head === undefined) continue;
    if (parent === selfIndex) { branch.set(index, index); invited.set(index, 0); direct.push(index); }
    else { branch.set(index, head); invited.set(head, invited.get(head)! + 1); }
  }
  const downstream = branch.size - 1;
  if (!direct.length) return { people: [], downstream };
  const slots = new Map<number, number>();
  const wanted = new Set(direct);
  for (let i = 0; state && i < state.treeNodeCount; i++) {
    const index = map!.readUInt32LE(POOL_DATA_HEADER + i * 8), slot = map!.readUInt32LE(POOL_DATA_HEADER + 4 + i * 8);
    if (wanted.has(index)) {
      if (slot >= state.treeNodeCount) throw new Error('质押节点索引无效');
      slots.set(index, slot);
    }
  }
  // Wallets and whole node pages share one getMultipleAccounts: a dataSlice would apply to every account in it.
  const pages = state ? [...new Set([...slots.values()].map(slot => Math.floor(slot / state.nodePageCapacity)))] : [];
  const keys = direct.map(index => { const seed = Buffer.alloc(4); seed.writeUInt32LE(index); return derive('user_referral_index', seed); });
  const data = await batch([...keys, ...pages.map(page => poolDataAddress(program.programId, pool, 1, page))]);
  const pageData = new Map(pages.map((page, i) => [page, data[direct.length + i]]));
  for (const nodes of pageData.values()) program.coder.accounts.decode('defiPoolNodesState', nodes);
  const people = direct.map((index, i) => {
    const { user } = program.coder.accounts.decode('userReferralIndexState', data[i]) as { user: PublicKey };
    const slot = slots.get(index);
    let stakedTotal = 0n;
    if (state && slot !== undefined) {
      const nodes = pageData.get(Math.floor(slot / state.nodePageCapacity))!;
      const offset = POOL_DATA_HEADER + (slot % state.nodePageCapacity) * 64;
      if (offset + 64 > nodes.length) throw new Error('质押节点数据不完整');
      // tree_balance is already an integer token total, not token base units.
      stakedTotal = nodes.readBigUInt64LE(offset + 24);
    }
    return { address: user.toBase58(), invitedTotal: invited.get(index)!, stakedTotal };
  });
  return { people, downstream };
}
