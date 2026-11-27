import { AnchorProvider, BN, Program } from '@coral-xyz/anchor';
import { ComputeBudgetProgram, PublicKey, SystemProgram, SYSVAR_CLOCK_PUBKEY, type AccountInfo, type AccountMeta, type Connection } from '@solana/web3.js';
import { getAssociatedTokenAddressSync, TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { batchedConnection } from './batchedConnection';
import { programIdl } from './config';
import type { Theforce } from './generated/theforce';
import { EMPTY_INDEX, NODE_RECORD_SIZE, POOL_DATA_HEADER, poolDataAddress } from './generated/defi';
import type { Bundle } from './hybridClient';

/** Metaplex Core; every honour NFT is a Core asset in a collection the program governs. */
export const CORE_PROGRAM_ID = new PublicKey('CoREENxT6tW1HoK8ypY1SxRMZTcVPm7R94rH4PZNhX7d');

export type AchievementKind =
  | 'stakePrincipal' | 'lpBoost' | 'teamStake' | 'socialPower' | 'directReferrals' | 'stakedReferrals'
  | 'stakeRank' | 'earlyMember' | 'memberDays' | 'tokenHolder' | 'allowList' | 'teamActivations';

/** Why an unowned achievement cannot be claimed now; `null` when it can. */
export type Blocker = 'disabled' | 'notStarted' | 'ended' | 'soldOut' | 'unmet' | 'unsupported' | 'noWallet';

export type AchievementView = {
  id: number; address: PublicKey; kind: AchievementKind; target: PublicKey; threshold: bigint;
  name: string; uri: string; minted: number; maxSupply: number; collection: PublicKey;
  owned: boolean; blocker: Blocker | null;
  /** The wallet's value for the rule (rank, days, tokens…); `null` when not measurable, e.g. not ranked. */
  current: bigint | null;
};
export type RoleView = {
  id: number; address: PublicKey; name: string; uri: string; enabled: boolean;
  owned: boolean; active: boolean; attributes: [string, string][];
};
/** A role as its issuer sees it: the config plus the collection and how many were granted. */
export type RoleConfig = { id: number; address: PublicKey; collection: PublicKey; name: string; uri: string; enabled: boolean; issued: number };
/** Who may grant, edit and revoke role NFTs: the NFT authority (default key = nobody) and the platform administrator. */
export type RoleCatalog = { nftAuthority: PublicKey; platformAuthority: PublicKey | null; roles: RoleConfig[] };
/** One wallet's NFT for one role; `attributes` leaves out `status`, which `active` reports. */
export type RoleHolder = { granted: boolean; active: boolean; attributes: [string, string][] };
export type HonorSnapshot = { available: boolean; achievements: AchievementView[]; roles: RoleView[] };

const DAY = 86_400n;
const kindOf = (value: object) => Object.keys(value)[0] as AchievementKind;
const u32 = (n: number) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
const u64 = (n: number) => new BN(n).toArrayLike(Buffer, 'le', 8);
/** Byte 0 of a live Core AssetV1; a burned one leaves a one-byte tombstone of 0. */
const isAsset = (info: AccountInfo<Buffer> | null) => !!info && info.owner.equals(CORE_PROGRAM_ID) && info.data[0] === 1;

/**
 * The Attributes plugin of a Core asset: plugin tag 6, a u32 count, then key/value strings. The program always writes
 * `status` last, which anchors the search without walking Core's plugin registry.
 */
export function coreAttributes(data: Buffer): [string, string][] {
  for (let at = 0; at + 5 <= data.length; at++) {
    if (data[at] !== 6) continue;
    const count = data.readUInt32LE(at + 1);
    if (count === 0 || count > 64) continue;
    const pairs: [string, string][] = [];
    let cursor = at + 5, ok = true;
    const str = () => {
      if (cursor + 4 > data.length) { ok = false; return ''; }
      const length = data.readUInt32LE(cursor);
      if (length > 4096 || cursor + 4 + length > data.length) { ok = false; return ''; }
      const text = data.subarray(cursor + 4, cursor + 4 + length).toString('utf8');
      cursor += 4 + length;
      return text;
    };
    for (let i = 0; i < count && ok; i++) pairs.push([str(), str()]);
    if (ok && pairs.at(-1)?.[0] === 'status') return pairs;
  }
  return [];
}

/** Rank groups (56 bytes each after the page header): members holding strictly more whole tokens than `balance`. */
export function membersAbove(meta: Buffer, root: number, balance: bigint) {
  const group = (slot: number) => {
    const at = POOL_DATA_HEADER + slot * 56;
    if (at + 56 > meta.length) throw new Error('排名数据不完整');
    return { balance: meta.readBigUInt64LE(at), members: meta.readUInt32LE(at + 24), subtree: meta.readUInt32LE(at + 28), left: meta.readUInt32LE(at + 32), right: meta.readUInt32LE(at + 36) };
  };
  let above = 0, node = root;
  while (node !== EMPTY_INDEX) {
    const g = group(node);
    if (g.balance > balance) {
      above += g.members + (g.right === EMPTY_INDEX ? 0 : group(g.right).subtree);
      node = g.left;
    } else node = g.right;
  }
  return above;
}

type Pool = { address: PublicKey; minPrincipal: bigint; unit: bigint; nodePageCapacity: number; treeNodeCount: number; rankGroupRoot: number };
type Stake = { principal: bigint; boostBps: number; stindex: number; rankGroupSlot: number };
type Referral = { selfIndex: number; refereeCount: number; timestamp: bigint };
/** What a claim needs beyond the achievement: the rule's accounts and, for StakedReferrals and TeamActivations, the evidence. */
type ClaimPlan = { remaining: PublicKey[]; referrals: number[]; referralPages: number[]; teamRanges?: Buffer };

/** Room for `team_ranges` in the claim transaction (the rest of it takes about 600 bytes of the 1,232). */
export const TEAM_RANGE_BYTES = 400;

/** The wallet's whole team in activation order (record index `me` is the wallet; a parent always comes first). */
export function teamMembers(parents: Uint32Array, me: number) {
  const mark = new Uint8Array(parents.length - me);
  mark[0] = 1;
  const members: number[] = [];
  for (let j = me + 1; j < parents.length; j++) {
    const k = parents[j] - me;
    if (k >= 0 && mark[k]) { mark[j - me] = 1; members.push(j); }
  }
  return members;
}

const varint = (out: number[], value: number) => {
  for (; value >= 0x80; value >>>= 7) out.push((value & 0x7f) | 0x80);
  out.push(value);
};

/**
 * `team_ranges` proving the first `want` members (always a connected part of the team): the record ranges holding them,
 * with as many of the longest stretches of other activations skipped as fit in `maxBytes`. The program scans only these.
 */
export function teamRanges(members: number[], me: number, want: number, maxBytes = TEAM_RANGE_BYTES) {
  const first = members.slice(0, want);
  if (first.length < want || !want) return null;
  const gaps = first.slice(1).map((index, i) => ({ length: index - first[i] - 1, at: i + 1 })).filter(g => g.length > 0).sort((x, y) => y.length - x.length);
  const encode = (cuts: number) => {
    const at = gaps.slice(0, cuts).map(g => g.at).sort((x, y) => x - y);
    const ranges: [number, number][] = [];
    let start = first[0];
    for (const cut of at) { ranges.push([start, first[cut - 1] + 1]); start = first[cut]; }
    ranges.push([start, first[first.length - 1] + 1]);
    const bytes: number[] = [];
    let cursor = me + 1;
    for (const [s, e] of ranges) { varint(bytes, s - cursor); varint(bytes, e - s); cursor = e; }
    return { bytes, scanned: ranges.reduce((sum, [s, e]) => sum + e - s, 0) };
  };
  // More cuts never scan more; keep the most that fit (the program takes at most 160 ranges).
  let best = encode(0);
  for (let cuts = 1; cuts <= Math.min(gaps.length, 159); cuts++) {
    const next = encode(cuts);
    if (next.bytes.length > maxBytes) break;
    best = next;
  }
  return { teamRanges: Buffer.from(best.bytes), scanned: best.scanned };
}

export function createHonorClient(connection: Connection, reuse = false) {
  connection = batchedConnection(connection, reuse);
  const program = new Program<Theforce>(programIdl, { connection } as AnchorProvider);
  const id = program.programId;
  const pda = (...seeds: (Buffer | Uint8Array)[]) => PublicKey.findProgramAddressSync(seeds, id)[0];
  const settingsAddress = pda(Buffer.from('honor_settings'));
  const honorAuthority = pda(Buffer.from('honor_authority'));
  const achievementAddress = (n: number) => pda(Buffer.from('achievement'), u32(n));
  const roleAddress = (n: number) => pda(Buffer.from('role'), u32(n));
  const assetOf = (seed: string, config: PublicKey, wallet: PublicKey) => pda(Buffer.from(seed), config.toBuffer(), wallet.toBuffer());
  const referralAddress = (wallet: PublicKey) => pda(Buffer.from('user_referral'), wallet.toBuffer());
  const stakeAddress = (pool: PublicKey, wallet: PublicKey) => pda(Buffer.from('user_stake'), pool.toBuffer(), wallet.toBuffer());
  const recordAddress = (page: number) => pda(Buffer.from('platform_referral_record'), u64(page));
  const many = (keys: PublicKey[]) => connection.getMultipleAccountsInfo(keys, 'confirmed');
  const stateKey = pda(Buffer.from('platform_referral_state'));

  /**
   * What the last load saw (config counts, rule targets), kept in the browser so the next load asks for everything in
   * one getMultipleAccounts; anything that changed since is read after. Absent outside a browser.
   */
  type Layout = { achievements: number; roles: number; pools: string[]; mints: string[]; configsAt?: number; configs?: string[] };
  /** Achievement and role configs (rules, windows, switches) are kept a day; new ones are read as they appear. */
  const CONFIG_TTL_MS = 24 * 3600_000;
  const layoutKey = `nova.honor.layout:${id.toBase58()}`;
  const loadLayout = (): Layout | null => {
    try { const v = JSON.parse(globalThis.localStorage?.getItem(layoutKey) ?? 'null'); return v && Number.isInteger(v.achievements) && Number.isInteger(v.roles) ? v : null; } catch { return null; }
  };
  const saveLayout = (layout: Layout) => { try { globalThis.localStorage?.setItem(layoutKey, JSON.stringify(layout)); } catch { /* storage blocked */ } };
  /** Pools with the wallet's stakes; mints with the wallet's two token accounts (legacy and Token-2022). */
  const targetKeys = (pools: PublicKey[], mints: PublicKey[], wallet: PublicKey | null) => [
    ...pools, ...(wallet ? pools.map(pool => stakeAddress(pool, wallet)) : []),
    ...(wallet ? mints.flatMap(mint => [mint, getAssociatedTokenAddressSync(mint, wallet, true, TOKEN_PROGRAM_ID), getAssociatedTokenAddressSync(mint, wallet, true, TOKEN_2022_PROGRAM_ID)]) : mints),
  ];
  const plans = new Map<string, ClaimPlan>();

  const decodePool = (address: PublicKey, info: AccountInfo<Buffer> | null): Pool | null => {
    if (!info || !info.owner.equals(id)) return null;
    const p = program.coder.accounts.decode('defiPoolState', info.data);
    return {
      address, minPrincipal: BigInt(p.minPrincipal.toString()), unit: 10n ** BigInt(p.decimals.toString()),
      nodePageCapacity: p.nodePageCapacity, treeNodeCount: p.treeNodeCount, rankGroupRoot: p.rankGroupRoot,
    };
  };
  const decodeStake = (info: AccountInfo<Buffer> | null): Stake | null => {
    if (!info || !info.owner.equals(id)) return null;
    const u = program.coder.accounts.decode('defiUserState', info.data);
    return { principal: BigInt(u.principal.toString()), boostBps: u.boostBps, stindex: u.stindex, rankGroupSlot: u.rankGroupSlot };
  };
  // Read by offset like the contract: accounts activated before the reserved tail are shorter than the full layout.
  const decodeReferral = (info: AccountInfo<Buffer> | null): Referral | null => {
    if (!info || !info.owner.equals(id) || info.data.length < 92) return null;
    return { timestamp: info.data.readBigInt64LE(40), selfIndex: info.data.readUInt32LE(48), refereeCount: info.data.readUInt32LE(88) };
  };

  /**
   * Direct referrals whose node principal meets the pool's current minimum, read like the invite page: the platform
   * state, pool user map and record pages, then the whole node pages holding them.
   */
  async function stakedReferrals(pool: Pool, selfIndex: number) {
    const stateKey = pda(Buffer.from('platform_referral_state'));
    const [stateInfo, mapInfo] = await many([stateKey, poolDataAddress(id, pool.address, 0)]);
    if (!stateInfo || !mapInfo) throw new Error('推荐数据不完整，请刷新重试');
    const state = program.coder.accounts.decode('platformReferralState', stateInfo.data) as { referralAccountCapacity: number; referralTotalLength: number };
    const capacity = state.referralAccountCapacity, total = state.referralTotalLength;
    if (selfIndex + 1 >= total) return { referrals: [], referralPages: [], nodePages: [] as number[] };
    const first = Math.floor((selfIndex + 1) / capacity), last = Math.floor((total - 1) / capacity);
    const recordPages = Array.from({ length: last - first + 1 }, (_, i) => first + i);
    const records = await many(recordPages.map(recordAddress));
    const direct: number[] = [];
    for (let index = selfIndex + 1; index < total; index++) {
      const data = records[Math.floor(index / capacity) - first]?.data, at = 8 + (index % capacity) * 4;
      if (!data || at + 4 > data.length) throw new Error('推荐记录已变化，请刷新重试');
      if (data.readUInt32LE(at) === selfIndex) direct.push(index);
    }
    const wanted = new Set(direct), slots = new Map<number, number>();
    for (let i = 0; i < pool.treeNodeCount; i++) {
      const index = mapInfo.data.readUInt32LE(POOL_DATA_HEADER + i * 8);
      if (wanted.has(index)) slots.set(index, mapInfo.data.readUInt32LE(POOL_DATA_HEADER + 4 + i * 8));
    }
    const pages = [...new Set([...slots.values()].map(slot => Math.floor(slot / pool.nodePageCapacity)))].sort((a, b) => a - b);
    const pageData = new Map((await many(pages.map(page => poolDataAddress(id, pool.address, 1, page)))).map((info, i) => [pages[i], info?.data]));
    const minTokens = pool.minPrincipal / pool.unit;
    const referrals = direct.filter(index => {
      const slot = slots.get(index);
      if (slot === undefined) return false;
      const data = pageData.get(Math.floor(slot / pool.nodePageCapacity)), at = POOL_DATA_HEADER + (slot % pool.nodePageCapacity) * NODE_RECORD_SIZE;
      return !!data && at + NODE_RECORD_SIZE <= data.length && BigInt(data.readUInt32LE(at + 52)) >= minTokens;
    });
    const usedPages = [...new Set(referrals.map(index => Math.floor(slots.get(index)! / pool.nodePageCapacity)))].sort((a, b) => a - b);
    const referralPages = [...new Set(referrals.map(index => Math.floor(index / capacity)))].sort((a, b) => a - b);
    return { referrals, referralPages, nodePages: usedPages };
  }

  /**
   * The parents the team count needs: only entries after the wallet's own index can be its team, so the record page
   * is read from there (a slice of the 4-byte entries), never whole (half a megabyte on mainnet). Entries never
   * change once written, so the browser keeps the slice and later loads fetch only the activations since.
   */
  const parentsKey = `nova.honor.parents:${id.toBase58()}`;
  type ParentsCache = { from: number; to: number; data: string };
  async function readTeam(me: number, stateInfo: AccountInfo<Buffer> | null) {
    if (!stateInfo) throw new Error('推荐数据不完整，请刷新重试');
    const state = program.coder.accounts.decode('platformReferralState', stateInfo.data) as { referralAccountCapacity: number; referralTotalLength: number };
    const valid = Math.min(state.referralTotalLength, state.referralAccountCapacity), from = me + 1;
    const parents = new Uint32Array(Math.max(valid, from));
    if (from >= valid) return { parents, valid };
    let cached: ParentsCache | null = null;
    try { cached = JSON.parse(globalThis.localStorage?.getItem(parentsKey) ?? 'null'); } catch { /* storage blocked */ }
    // A stored slice that starts at or before ours covers [from, cached.to); read only the rest.
    let have = from;
    if (cached && cached.from <= from && cached.to > from) {
      const bytes = Buffer.from(cached.data, 'base64');
      const end = Math.min(cached.to, valid);
      for (let j = from; j < end; j++) parents[j] = bytes.readUInt32LE(4 * (j - cached.from));
      have = end;
    }
    if (have < valid) {
      const info = await connection.getAccountInfo(recordAddress(0), { commitment: 'confirmed', dataSlice: { offset: 8 + 4 * have, length: 4 * (valid - have) } });
      if (!info || info.data.length < 4 * (valid - have)) throw new Error('推荐数据不完整，请刷新重试');
      for (let j = have; j < valid; j++) parents[j] = info.data.readUInt32LE(4 * (j - have));
      try { globalThis.localStorage?.setItem(parentsKey, JSON.stringify({ from, to: valid, data: Buffer.from(parents.buffer, parents.byteOffset + 4 * from, 4 * (valid - from)).toString('base64') } satisfies ParentsCache)); } catch { /* full or blocked: next load reads again */ }
    }
    return { parents, valid };
  }

  /** Everything the page shows for `wallet` (or the catalogue alone without one). */
  async function load(wallet: PublicKey | null): Promise<HonorSnapshot> {
    // Reads by address within this load: each account is asked for once, and only what is not yet in hand.
    const seen = new Map<string, AccountInfo<Buffer> | null>();
    const read = async (keys: PublicKey[]) => {
      const need = [...new Map(keys.filter(k => !seen.has(k.toBase58())).map(k => [k.toBase58(), k] as const)).values()];
      if (need.length) (await many(need)).forEach((info, i) => seen.set(need[i].toBase58(), info));
      return keys.map(k => seen.get(k.toBase58()) ?? null);
    };
    // First request: the Clock (day counts and claim windows use chain time, as the program does), the settings, the
    // wallet's referral and the referral state, plus everything the last load needed, so usually nothing is left.
    const layout = loadLayout();
    const guessAchievements = Array.from({ length: layout?.achievements ?? 0 }, (_, n) => achievementAddress(n));
    const guessRoles = Array.from({ length: layout?.roles ?? 0 }, (_, n) => roleAddress(n));
    const keptConfigs = layout?.configs && layout.configsAt && Date.now() - layout.configsAt < CONFIG_TTL_MS && layout.configs.length === guessAchievements.length + guessRoles.length
      ? layout.configs : null;
    if (keptConfigs) [...guessAchievements, ...guessRoles].forEach((key, i) => seen.set(key.toBase58(),
      keptConfigs[i] ? { data: Buffer.from(keptConfigs[i], 'base64'), owner: id, executable: false, lamports: 0 } as AccountInfo<Buffer> : null));
    const [clockInfo, settingsInfo, referralRead] = await read([SYSVAR_CLOCK_PUBKEY, settingsAddress, ...(wallet ? [referralAddress(wallet), stateKey] : []),
      ...guessAchievements, ...guessRoles,
      ...(wallet ? [...guessAchievements.map(a => assetOf('achievement_asset', a, wallet)), ...guessRoles.map(r => assetOf('role_asset', r, wallet))] : []),
      ...targetKeys((layout?.pools ?? []).map(k => new PublicKey(k)), (layout?.mints ?? []).map(k => new PublicKey(k)), wallet)]);
    const referralInfo = wallet ? referralRead : null;
    if (!settingsInfo || !settingsInfo.owner.equals(id)) return { available: false, achievements: [], roles: [] };
    const now = clockInfo ? clockInfo.data.readBigInt64LE(32) : BigInt(Math.floor(Date.now() / 1000));
    const settings = program.coder.accounts.decode('honorSettings', settingsInfo.data);
    const achievementKeys = Array.from({ length: settings.achievementCount }, (_, n) => achievementAddress(n));
    const roleKeys = Array.from({ length: settings.roleCount }, (_, n) => roleAddress(n));
    const configs = await read([...achievementKeys, ...roleKeys]);
    const achievements = achievementKeys.flatMap((address, n) => {
      const info = configs[n];
      if (!info) return [];
      const a = program.coder.accounts.decode('achievement', info.data);
      return [{ address, id: a.id, kind: kindOf(a.kind), target: a.target as PublicKey, threshold: BigInt(a.threshold.toString()), startTime: BigInt(a.startTime.toString()),
        endTime: BigInt(a.endTime.toString()), maxSupply: a.maxSupply, minted: a.minted, enabled: a.enabled, name: a.name, uri: a.uri, collection: a.collection as PublicKey }];
    });
    const roles = roleKeys.flatMap((address, n) => {
      const info = configs[achievementKeys.length + n];
      if (!info) return [];
      const r = program.coder.accounts.decode('role', info.data);
      return [{ address, id: r.id, name: r.name, uri: r.uri, enabled: r.enabled }];
    });

    // Second batch: the wallet's NFTs plus every pool, stake, mint and token account the rules read.
    const pools = [...new Set(achievements.filter(a => !['directReferrals', 'earlyMember', 'memberDays', 'allowList', 'tokenHolder', 'teamActivations'].includes(a.kind)).map(a => a.target.toBase58()))].map(k => new PublicKey(k));
    const mints = [...new Set(achievements.filter(a => a.kind === 'tokenHolder').map(a => a.target.toBase58()))].map(k => new PublicKey(k));
    const assetKeys = wallet ? [...achievements.map(a => assetOf('achievement_asset', a.address, wallet)), ...roles.map(r => assetOf('role_asset', r.address, wallet))] : [];
    const tokenKeys = wallet ? mints.flatMap(mint => [mint, getAssociatedTokenAddressSync(mint, wallet, true, TOKEN_PROGRAM_ID), getAssociatedTokenAddressSync(mint, wallet, true, TOKEN_2022_PROGRAM_ID)]) : mints;
    const stakeKeys = wallet ? pools.map(pool => stakeAddress(pool, wallet)) : [];
    const second = await read([...assetKeys, ...pools, ...stakeKeys, ...tokenKeys]);
    // Kept configs keep their age; a fresh read (or new configs) restarts the day.
    const sameConfigs = !!keptConfigs && settings.achievementCount === layout!.achievements && settings.roleCount === layout!.roles;
    saveLayout({ achievements: settings.achievementCount, roles: settings.roleCount, pools: pools.map(k => k.toBase58()), mints: mints.map(k => k.toBase58()),
      configsAt: sameConfigs ? layout!.configsAt : Date.now(), configs: sameConfigs ? layout!.configs : configs.map(c => c ? Buffer.from(c.data).toString('base64') : '') });
    let cursor = 0;
    const take = (n: number) => second.slice(cursor, (cursor += n));
    const assets = take(assetKeys.length), poolInfos = take(pools.length), stakeInfos = take(stakeKeys.length), tokenInfos = take(tokenKeys.length);
    const poolOf = new Map(pools.map((pool, i) => [pool.toBase58(), decodePool(pool, poolInfos[i])]));
    const stakeOf = new Map(pools.map((pool, i) => [pool.toBase58(), decodeStake(stakeInfos[i] ?? null)]));
    const referral = decodeReferral(referralInfo ?? null);
    const owned = (i: number) => isAsset(assets[i] ?? null);
    // TeamActivations' record read starts now, beside the node and rank reads below.
    // Settled to a value or an Error so a failure meanwhile is not left unhandled; thrown where it is awaited.
    const teamRead = wallet && referral && achievements.some((a, i) => a.kind === 'teamActivations' && !owned(i))
      ? readTeam(referral.selfIndex, seen.get(stateKey.toBase58()) ?? null).catch((e: unknown) => e instanceof Error ? e : new Error(String(e))) : null;

    // Third, only when an unowned rule needs them: the wallet's node and the rank groups of each pool.
    const pending = (kinds: AchievementKind[]) => achievements.filter((a, i) => kinds.includes(a.kind) && !owned(i));
    const nodeOf = new Map<string, Buffer>(), rankOf = new Map<string, Buffer>();
    if (wallet) {
      const nodeWanted = [...new Set(pending(['teamStake', 'socialPower']).map(a => a.target.toBase58()))]
        .filter(k => poolOf.get(k) && stakeOf.get(k) && stakeOf.get(k)!.stindex !== EMPTY_INDEX);
      const rankWanted = [...new Set(pending(['stakeRank']).map(a => a.target.toBase58()))].filter(k => poolOf.get(k) && stakeOf.get(k)?.rankGroupSlot !== EMPTY_INDEX && stakeOf.get(k));
      await Promise.all([
        ...nodeWanted.map(async k => {
          const pool = poolOf.get(k)!, slot = stakeOf.get(k)!.stindex;
          const info = await connection.getAccountInfo(poolDataAddress(id, pool.address, 1, Math.floor(slot / pool.nodePageCapacity)),
            { commitment: 'confirmed', dataSlice: { offset: POOL_DATA_HEADER + (slot % pool.nodePageCapacity) * NODE_RECORD_SIZE, length: NODE_RECORD_SIZE } });
          if (info) nodeOf.set(k, info.data);
        }),
        rankWanted.length ? many(rankWanted.map(k => poolDataAddress(id, new PublicKey(k), 2))).then(infos => infos.forEach((info, i) => info && rankOf.set(rankWanted[i], info.data))) : Promise.resolve(),
      ]);
    }

    plans.clear();
    const views: AchievementView[] = [];
    for (const [i, a] of achievements.entries()) {
      const key = a.target.toBase58(), pool = poolOf.get(key) ?? null, stake = stakeOf.get(key) ?? null;
      let current: bigint | null = null, met = false, plan: ClaimPlan | null = null;
      if (wallet) switch (a.kind) {
        case 'stakePrincipal': case 'lpBoost':
          if (pool && stake) {
            current = a.kind === 'stakePrincipal' ? stake.principal / pool.unit : BigInt(stake.boostBps);
            met = current >= a.threshold;
            plan = { remaining: [pool.address, stakeAddress(pool.address, wallet)], referrals: [], referralPages: [] };
          }
          break;
        case 'teamStake': case 'socialPower': {
          const node = nodeOf.get(key);
          if (pool && stake && node) {
            current = node.readBigUInt64LE(a.kind === 'teamStake' ? 24 : 8);
            met = current >= a.threshold;
            plan = { remaining: [pool.address, stakeAddress(pool.address, wallet), poolDataAddress(id, pool.address, 1, Math.floor(stake.stindex / pool.nodePageCapacity))], referrals: [], referralPages: [] };
          } else if (pool) current = 0n;
          break;
        }
        case 'stakeRank': {
          const meta = rankOf.get(key);
          if (pool && stake && meta && stake.principal / pool.unit > 0n) {
            current = BigInt(membersAbove(meta, pool.rankGroupRoot, stake.principal / pool.unit) + 1);
            met = current <= a.threshold;
            plan = { remaining: [pool.address, stakeAddress(pool.address, wallet), poolDataAddress(id, pool.address, 2)], referrals: [], referralPages: [] };
          }
          break;
        }
        case 'directReferrals': case 'earlyMember': case 'memberDays':
          if (referral) {
            current = a.kind === 'directReferrals' ? BigInt(referral.refereeCount) : a.kind === 'earlyMember' ? BigInt(referral.selfIndex) : (now - referral.timestamp) / DAY;
            met = a.kind === 'earlyMember' ? current < a.threshold : current >= a.threshold;
            plan = { remaining: [referralAddress(wallet)], referrals: [], referralPages: [] };
          }
          break;
        case 'stakedReferrals': case 'teamActivations':
          current = 0n;
          break; // settled below, after the cheap rules
        case 'tokenHolder': {
          const at = mints.findIndex(m => m.equals(a.target)) * 3, mintInfo = tokenInfos[at];
          if (mintInfo) {
            const decimals = mintInfo.data[44];
            const accounts = [1, 2].map(o => ({ key: tokenKeys[at + o], info: tokenInfos[at + o] })).filter(t => t.info && t.info.owner.equals(mintInfo.owner));
            const best = accounts.map(t => ({ key: t.key, amount: t.info!.data.readBigUInt64LE(64) })).sort((x, y) => (y.amount > x.amount ? 1 : -1))[0];
            current = best ? best.amount / 10n ** BigInt(decimals) : 0n;
            met = current >= a.threshold;
            if (best) plan = { remaining: [best.key, a.target], referrals: [], referralPages: [] };
          }
          break;
        }
      }
      views.push({ id: a.id, address: a.address, kind: a.kind, target: a.target, threshold: a.threshold, name: a.name, uri: a.uri, minted: a.minted,
        maxSupply: a.maxSupply, collection: a.collection, owned: owned(i), current, blocker: null });
      const view = views.at(-1)!;
      view.blocker = view.owned ? null : !wallet ? 'noWallet' : !a.enabled ? 'disabled' : a.startTime > 0n && now < a.startTime ? 'notStarted'
        : a.endTime > 0n && now >= a.endTime ? 'ended' : a.maxSupply > 0 && a.minted >= a.maxSupply ? 'soldOut'
        : a.kind === 'allowList' ? 'unsupported' : a.kind === 'stakedReferrals' || a.kind === 'teamActivations' ? 'unmet' : met ? null : 'unmet';
      if (plan && !view.blocker) plans.set(a.address.toBase58(), plan);
    }

    // StakedReferrals needs the heavy record and node reads; skip them unless some tier is in reach.
    const staked = views.filter(v => v.kind === 'stakedReferrals' && !v.owned && wallet && referral && BigInt(referral.refereeCount) >= v.threshold);
    for (const key of new Set(staked.map(v => v.target.toBase58()))) {
      const pool = poolOf.get(key);
      if (!pool || !wallet || !referral) continue;
      const found = await stakedReferrals(pool, referral.selfIndex);
      for (const v of views.filter(v => v.kind === 'stakedReferrals' && v.target.toBase58() === key)) {
        v.current = BigInt(found.referrals.length);
        if (staked.includes(v) && v.current >= v.threshold) {
          v.blocker = null;
          const stateKey = pda(Buffer.from('platform_referral_state'));
          plans.set(v.address.toBase58(), {
            remaining: [pool.address, referralAddress(wallet), stateKey, poolDataAddress(id, pool.address, 0),
              ...found.referralPages.map(recordAddress), ...found.nodePages.map(page => poolDataAddress(id, pool.address, 1, page))],
            referrals: found.referrals, referralPages: found.referralPages,
          });
        }
      }
    }
    // TeamActivations counts the team as the program does, from the first record page (4 bytes per activation).
    const team = views.filter(v => v.kind === 'teamActivations');
    if (teamRead && referral && wallet) {
      const result = await teamRead;
      if (result instanceof Error) throw result;
      const { parents, valid } = result;
      const members = referral.selfIndex < valid ? teamMembers(parents, referral.selfIndex) : [];
      for (const v of team) {
        v.current = BigInt(members.length);
        if (v.owned || v.blocker !== 'unmet' || BigInt(members.length) < v.threshold) continue;
        const proof = teamRanges(members, referral.selfIndex, Number(v.threshold));
        if (!proof) continue;
        v.blocker = null;
        plans.set(v.address.toBase58(), { remaining: [referralAddress(wallet), stateKey, recordAddress(0)], referrals: [], referralPages: [], teamRanges: proof.teamRanges });
      }
    }
    // Shown only when present on the wallet, so a non-holder never sees the catalogue of roles.
    const roleViews = roles.map((r, n) => {
      const info = assets[achievements.length + n] ?? null, attributes = isAsset(info) ? coreAttributes(info!.data) : [];
      return { ...r, owned: isAsset(info), active: attributes.some(([k, v]) => k === 'status' && v === 'active'), attributes: attributes.filter(([k]) => k !== 'status') };
    });
    return { available: true, achievements: views, roles: roleViews };
  }

  /**
   * The metadata URIs of the honours `wallet` holds (roles only while active), for showing them elsewhere (the
   * invitation page). Reads the NFT accounts alone: the configs come from what the honour page keeps for a day, or are
   * read first when it kept none.
   */
  async function held(wallet: PublicKey): Promise<string[]> {
    const layout = loadLayout();
    let achievementCount: number, roleCount: number, configs: (AccountInfo<Buffer> | null)[];
    if (layout?.configs && layout.configsAt && Date.now() - layout.configsAt < CONFIG_TTL_MS && layout.configs.length === layout.achievements + layout.roles) {
      ({ achievements: achievementCount, roles: roleCount } = layout);
      configs = layout.configs.map(c => c ? { data: Buffer.from(c, 'base64'), owner: id, executable: false, lamports: 0 } as AccountInfo<Buffer> : null);
    } else {
      const [settingsInfo] = await many([settingsAddress]);
      if (!settingsInfo?.owner.equals(id)) return [];
      const settings = program.coder.accounts.decode('honorSettings', settingsInfo.data);
      ({ achievementCount, roleCount } = settings);
      configs = await many([...Array.from({ length: achievementCount }, (_, n) => achievementAddress(n)), ...Array.from({ length: roleCount }, (_, n) => roleAddress(n))]);
      // Kept for the day, as the honour page keeps them; its rule targets stay as they were (it reads missing ones itself).
      saveLayout({ achievements: achievementCount, roles: roleCount, pools: layout?.pools ?? [], mints: layout?.mints ?? [],
        configsAt: Date.now(), configs: configs.map(c => c ? Buffer.from(c.data).toString('base64') : '') });
    }
    const keys = [...Array.from({ length: achievementCount }, (_, n) => assetOf('achievement_asset', achievementAddress(n), wallet)),
      ...Array.from({ length: roleCount }, (_, n) => assetOf('role_asset', roleAddress(n), wallet))];
    const assets = await many(keys);
    return configs.flatMap((info, i) => {
      const asset = assets[i] ?? null;
      if (!info?.owner.equals(id) || !isAsset(asset)) return [];
      if (i < achievementCount) return [program.coder.accounts.decode('achievement', info.data).uri as string];
      return coreAttributes(asset!.data).some(([k, v]) => k === 'status' && v === 'active') ? [program.coder.accounts.decode('role', info.data).uri as string] : [];
    });
  }

  /**
   * Metadata URIs of achievement configs by address (base58), for naming a claim seen in a transaction: from the
   * configs the honour page keeps for a day where they cover it, otherwise read in one request.
   */
  async function achievementUris(addresses: PublicKey[]): Promise<Map<string, string>> {
    const uris = new Map<string, string>(), layout = loadLayout();
    const decode = (address: PublicKey, info: AccountInfo<Buffer> | null) => {
      if (info?.owner.equals(id)) try { uris.set(address.toBase58(), program.coder.accounts.decode('achievement', info.data).uri as string); } catch { /* not an achievement */ }
    };
    if (layout?.configs && layout.configsAt && Date.now() - layout.configsAt < CONFIG_TTL_MS)
      for (let n = 0; n < layout.achievements; n++) if (layout.configs[n]) decode(achievementAddress(n), { data: Buffer.from(layout.configs[n], 'base64'), owner: id } as AccountInfo<Buffer>);
    const missing = addresses.filter(a => !uris.has(a.toBase58()));
    if (missing.length) (await many(missing)).forEach((info, i) => decode(missing[i], info));
    return uris;
  }

  /** The claim for an achievement `load` found claimable for `wallet`. */
  async function claim(wallet: PublicKey, view: AchievementView): Promise<Bundle> {
    const plan = plans.get(view.address.toBase58());
    if (!plan) throw new Error('暂不满足领取条件，请刷新后重试');
    const remaining: AccountMeta[] = plan.remaining.map(pubkey => ({ pubkey, isSigner: false, isWritable: false }));
    const instruction = await program.methods
      .claimAchievement({ referrals: plan.referrals, referralPages: plan.referralPages, proof: [], teamRanges: plan.teamRanges ?? Buffer.alloc(0) })
      .accountsStrict({
        wallet, achievement: view.address, collection: view.collection,
        asset: assetOf('achievement_asset', view.address, wallet), honorAuthority, coreProgram: CORE_PROGRAM_ID, systemProgram: SystemProgram.programId,
      })
      .remainingAccounts(remaining)
      .instruction();
    // The team count keeps its membership table in a 256 KiB heap frame.
    return { instructions: plan.teamRanges ? [ComputeBudgetProgram.requestHeapFrame({ bytes: 256 * 1024 }), instruction] : [instruction] };
  }

  /** The roles and their issuers; null before the first achievement or role created the settings. */
  async function roleCatalog(): Promise<RoleCatalog | null> {
    const platformAddress = pda(Buffer.from('platform_authority'));
    const [settingsInfo, platformInfo] = await many([settingsAddress, platformAddress]);
    if (!settingsInfo || !settingsInfo.owner.equals(id)) return null;
    const settings = program.coder.accounts.decode('honorSettings', settingsInfo.data);
    const roleKeys = Array.from({ length: settings.roleCount }, (_, n) => roleAddress(n));
    const configs = roleKeys.length ? await many(roleKeys) : [];
    const roles = roleKeys.flatMap((address, n) => {
      const info = configs[n];
      if (!info) return [];
      const r = program.coder.accounts.decode('role', info.data);
      return [{ id: r.id, address, collection: r.collection as PublicKey, name: r.name, uri: r.uri, enabled: r.enabled, issued: r.issued }];
    });
    const platformAuthority = platformInfo?.owner.equals(id) ? program.coder.accounts.decode('platformAuthorityState', platformInfo.data).authority as PublicKey : null;
    return { nftAuthority: settings.nftAuthority as PublicKey, platformAuthority, roles };
  }

  /** Whether `wallet` holds `role`'s NFT, its status and attributes. */
  async function roleHolder(role: PublicKey, wallet: PublicKey): Promise<RoleHolder> {
    const [info] = await many([assetOf('role_asset', role, wallet)]);
    if (!isAsset(info ?? null)) return { granted: false, active: false, attributes: [] };
    const attributes = coreAttributes(info!.data);
    return { granted: true, active: attributes.some(([k, v]) => k === 'status' && v === 'active'), attributes: attributes.filter(([k]) => k !== 'status') };
  }

  /**
   * The issuer's transaction for `wallet`'s NFT of `role`: a grant when `active` is null (the wallet has none yet),
   * otherwise the holder's new attributes with the status (false revokes, true keeps or reinstates).
   */
  async function issueRole(issuer: PublicKey, role: RoleConfig, wallet: PublicKey, attributes: [string, string][], active: boolean | null): Promise<Bundle> {
    const pairs = attributes.map(([key, value]) => ({ key, value }));
    const accounts = {
      issuer, platformAuthority: pda(Buffer.from('platform_authority')), settings: settingsAddress, role: role.address, collection: role.collection,
      wallet, asset: assetOf('role_asset', role.address, wallet), honorAuthority, coreProgram: CORE_PROGRAM_ID, systemProgram: SystemProgram.programId,
    };
    const instruction = active === null
      ? await program.methods.grantRole(pairs).accountsStrict(accounts).instruction()
      : await program.methods.setRoleHolder(pairs, active).accountsStrict(accounts).instruction();
    return { instructions: [instruction] };
  }

  return { program, load, held, achievementUris, claim, roleCatalog, roleHolder, issueRole };
}
