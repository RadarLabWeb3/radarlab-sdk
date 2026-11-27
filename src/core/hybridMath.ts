import type { IdlAccounts } from '@coral-xyz/anchor';
import { PublicKey } from '@solana/web3.js';
import type { Theforce } from './generated/theforce';
export type Pool = IdlAccounts<Theforce>['defiPoolState'];
export type Position = IdlAccounts<Theforce>['defiUserState'];
export const EMPTY = 0xffffffff;
export const Q32 = 1n << 32n;
export const Q64 = 1n << 64n;
const Q128 = 1n << 128n;
const MONTH = 30n * 86400n;
export const bi = (value: { toString(): string } | number | bigint) => BigInt(value.toString());
export function le(bytes: ArrayLike<number>, signed = false) {
  let n = 0n;
  for (let i = bytes.length - 1; i >= 0; i--) n = n * 256n + BigInt(bytes[i]);
  return signed && bytes[bytes.length - 1] >= 128 ? n - (1n << BigInt(bytes.length * 8)) : n;
}
/** parseAmount's error for a zero amount: a field reading 0 is usually on its way to 0.x, so pages leave it unflagged. */
export const ZERO_AMOUNT = '数量须大于 0';
export function parseAmount(text: string, decimals: number, limit = (1n << 64n) - 1n) {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 19 || !/^(\d+(\.\d*)?|\.\d+)$/.test(text)) throw new Error('请输入有效数量');
  const [whole = '', fraction = ''] = text.split('.');
  if (fraction.length > decimals) throw new Error(`最多支持 ${decimals} 位小数`);
  const amount = BigInt(whole || '0') * 10n ** BigInt(decimals) + BigInt(fraction.padEnd(decimals, '0') || '0');
  if (amount <= 0n) throw new Error(ZERO_AMOUNT);
  if (amount > limit) throw new Error('可用余额不足');
  return amount;
}
export function units(value: bigint, decimals: number) {
  const scale = 10n ** BigInt(decimals);
  return `${value / scale}${value % scale ? '.' + (value % scale).toString().padStart(decimals, '0').replace(/0+$/, '') : ''}`;
}
/** units() with thousands separators, for display only: parseAmount() would reject the commas. */
export function groupedUnits(value: bigint, decimals: number) {
  return units(value, decimals).replace(/^\d+/, whole => BigInt(whole).toLocaleString('en-US'));
}
export function lpWithdrawalAmount(percent: string, liquidity: bigint) {
  const share = parseAmount(percent, 4);
  if (share > 1000000n) throw new Error('撤回份额不能超过 100%');
  const amount = liquidity * share / 1000000n;
  if (amount === 0n) throw new Error('没有足够的 LP 可供撤回');
  return amount;
}
export function lpDepositShare(added: bigint, currentTotal: bigint) {
  if (added <= 0n) return '0.0000';
  const total = currentTotal + added;
  const rounded = (added * 1000000n + total / 2n) / total;
  return `${rounded / 10000n}.${(rounded % 10000n).toString().padStart(4, '0')}`;
}
// Any amount may be staked or withdrawn; the minimum only decides whether rewards are credited.
export function nextPrincipal(old: bigint, amount: bigint, deposit: boolean) {
  if (amount <= 0n || (!deposit && amount > old)) throw new Error('无效质押数量');
  return deposit ? old + amount : old - amount;
}
// hybrid.rs minimum_principal: whole tokens, at least one, from 1/50M of the supply at launch rising
// linearly with the planned release of the reserve to 1/2M of the supply.
function minimumOf(pool: Pool, monthStartSupplyQ32: bigint) {
  const unit = 10n ** bi(pool.decimals), supply = bi(pool.initialSupply), reserve = bi(pool.launchSupply), tokens = supply / unit;
  const low = tokens / 50000000n > 0n ? tokens / 50000000n : 1n, high = tokens / 2000000n > low ? tokens / 2000000n : low;
  const initial = supply > reserve ? supply - reserve : 0n, circulation = monthStartSupplyQ32 / Q32;
  const released = circulation <= initial ? 0n : circulation - initial < reserve ? circulation - initial : reserve;
  return (low + (reserve > 0n ? (high - low) * released / reserve : 0n)) * unit;
}
/** The reward minimum in effect at `now`, including month boundaries nobody has settled on chain yet. */
export function currentMinimum(pool: Pool, now: bigint) {
  return minimumOf(pool, emission(pool, now).start);
}

/**
 * The full-boost threshold the contract rates with at `now`, bit-for-bit as DefiPoolState::boost_reference_tokens:
 * the last 30 days' time-weighted token side over the coverage fraction, the part of the window before this month
 * carried at the stored value. Month boundaries nobody has settled are rolled first (roll_boost_month), and a pool
 * not yet switched by the upgrade (`boostSliding` 0) keeps the stored value, as its switch does. Same as the
 * generated SDK's `boostThresholdAt`; scripts/check-hybrid-math.ts compares the two. Kept here so this file stays
 * free of runtime imports.
 */
export function boostThreshold(pool: Pool, now: bigint) {
  const coverage = bi(pool.boostCoverageBps), window = MONTH;
  let stored = bi(pool.referenceTokens);
  if (!coverage || !pool.boostSliding) return stored;
  let sample = bi(pool.boostSampleTokens), sampledAt = bi(pool.boostSampleTime);
  let seconds = bi(pool.boostMonthSeconds), tokenSeconds = bi(pool.boostMonthTokenSeconds);
  const at = (t: bigint) => {
    const pending = t > sampledAt ? t - sampledAt : 0n, summed = seconds + pending, s = summed < window ? summed : window;
    const tokens = (stored * (window - s) * coverage + (tokenSeconds + sample * pending) * 10000n) / (window * coverage);
    return tokens > 0n ? tokens : 1n;
  };
  for (let boundary = bi(pool.nextMonthTime), months = 0; now >= boundary && months < 10_000; boundary += window, months++) {
    const pending = boundary > sampledAt ? boundary - sampledAt : 0n;
    tokenSeconds += sample * pending; seconds += pending; if (pending) sampledAt = boundary;
    stored = at(boundary); tokenSeconds = 0n; seconds = 0n;
  }
  return at(now);
}

/**
 * The full-boost threshold the contract rates with at `now` (`boostThreshold`, the sliding 30-day value).
 * `sample` is the token side the coefficient is measured against: `live` (the reference liquidity's
 * token side at the live DAMM price) when known, else the last sample the contract took on an LP
 * operation. `target` is the coefficient (%) the threshold tends to as the window fills with the
 * current price: twice the coverage, 50% at the 25% coverage every pool launches with.
 */
export function boostReference(pool: Pool, now: bigint, live: bigint | null = null) {
  const sample = live && live > 0n ? live : bi(pool.boostSampleTokens);
  return { current: boostThreshold(pool, now), sample, target: Number(pool.boostCoverageBps) * 2 / 100 };
}

// Same integer schedule and remainder rules as DefiPoolState::update_pool_to.
export function emission(pool: Pool, now: bigint) {
  let last = bi(pool.lastUpdateTime), next = bi(pool.nextMonthTime);
  let start = bi(pool.monthStartSupplyQ32), budget = bi(pool.monthRewardQ32), reserve = bi(pool.remainingRewards);
  let rank = bi(pool.accRewardPerPowerRank), tree = bi(pool.accRewardPerPowerTree), lp = le(pool.lpReward.accumulatorLe);
  let rr = bi(pool.rewardRemainderRank), tr = bi(pool.rewardRemainderTree), lr = bi(pool.lpReward.remainder), cursor = Number(pool.rewardRemainderSplit);
  const rankPower = bi(pool.totalRankPower), treePower = bi(pool.totalTreePower), liquidity = bi(pool.totalLiquidity);
  const half = bi(pool.initialSupply) * Q32 / 2n;
  if (now < last) now = last;
  const segment = (end: bigint) => {
    if (end === last) return;
    if (!liquidity && !bi(pool.totalPrincipal)) { rr = tr = 0n; cursor = 0; last = end; return; }
    const entitlement = (t: bigint) => (start + budget * (t - (next - MONTH)) / MONTH) / Q32;
    let released = entitlement(end) - entitlement(last);
    released = released < reserve ? released : reserve;
    reserve -= released;
    const rewards = [released / 5n * 2n, released / 5n * 2n, released / 5n];
    for (let i = 0; i < Number(released % 5n); i++) rewards[[0, 1, 0, 1, 2][(cursor + i) % 5]]++;
    cursor = (cursor + Number(released % 5n)) % 5;
    if (rankPower) { const n = rewards[0] * Q32 + rr; rank += n / rankPower; rr = n % rankPower; } else rr = 0n;
    if (treePower) { const n = rewards[1] * Q32 + tr; tree += n / treePower; tr = n % treePower; } else tr = 0n;
    if (liquidity) { const n = rewards[2] * Q128 + lr; lp += n / liquidity; lr = n % liquidity; } else lr = 0n;
    last = end;
  };
  let months = 0;
  while (now >= next) {
    if (++months > 12000 || next <= 0n) throw new Error('奖励周期数据无效');
    segment(next); start += budget; next += MONTH;
    const month = (next - bi(pool.launchTime)) / MONTH;
    if (month <= 119n) { const bps = month <= 6n ? 1000n : month <= 30n ? 500n : month <= 70n ? 300n : 200n; budget = start * bps / 10000n; if (budget > half - start) budget = half - start; }
    else if (month === 120n) budget = half - start;
    else if (month === 121n) budget = bi(pool.initialSupply) * Q32 / 100n;
    else if ((month - 121n) % 6n === 0n) budget = budget * 88n / 100n;
  }
  segment(now);
  return { rank, tree, lp, reserve, last, next, start, budget, rr, tr, cursor };
}
/** 8-byte discriminator plus the on-chain page identity header. */
export const POOL_DATA_HEADER = 56;
export function rewardSnapshot(pool: Pool, user: Position | null, meta: Uint8Array, offsets: Uint8Array, node: Uint8Array | null, now: bigint) {
  if (!user) return { rewards: [0n, 0n, 0n], powers: [0n, 0n], daily: [0n, 0n, 0n] };
  const acc = emission(pool, now), future = emission(pool, now + 86400n);
  const read = (b: Uint8Array, at: number, length: number, signed = false) => {
    if (at < 0 || at + length > b.length) throw new Error('仓位数据不完整，请刷新');
    return le(b.slice(at, at + length), signed);
  };
  let rank = bi(user.rankPending), social = node ? read(node, 0, 8) : 0n;
  let rp = 0n, sp = 0n;
  // Below the minimum at settlement the whole unsettled interval is forfeited, so nothing accrues.
  const unit = 10n ** bi(pool.decimals), minimum = minimumOf(pool, acc.start), eligible = bi(user.principal) >= minimum;
  if (bi(user.principal) >= unit) {
    let slot = pool.rankGroupRoot, lower = 0n, lazy = 0n, found = false;
    const balance = bi(user.principal) / unit;
    const visited = new Set<number>();
    while (slot !== EMPTY) {
      if (visited.has(slot)) throw new Error('排名数据无效');
      visited.add(slot);
      const at = POOL_DATA_HEADER + slot * 56, groupBalance = read(meta, at, 8);
      const left = Number(read(meta, at + 32, 4)), right = Number(read(meta, at + 36, 4));
      if (balance >= groupBalance && left !== EMPTY) lower += read(meta, POOL_DATA_HEADER + left * 56 + 28, 4);
      if (balance === groupBalance) {
        if (slot !== user.rankGroupSlot) throw new Error('排名快照已变化，请刷新');
        const index = acc.rank * (lower + 1n) + read(offsets, POOL_DATA_HEADER + slot * 32, 16, true) + lazy;
        const delta = index - le(user.rankRewardDebtLe, true);
        if (delta < 0n) throw new Error('奖励快照已变化，请刷新');
        if (eligible) {
          rp = (lower + 1n) * BigInt(user.boostBps);
          rank += (delta * BigInt(user.boostBps) + BigInt(user.rankRemainderQ32)) / Q32;
        }
        found = true; break;
      }
      lazy += read(offsets, POOL_DATA_HEADER + slot * 32 + 16, 16, true);
      if (balance > groupBalance) { lower += read(meta, at + 24, 4); slot = right; } else slot = left;
    }
    if (!found) throw new Error('未找到质押排名');
  }
  // The node keeps its holder's whole-token principal; ancestors are credited on the same rule.
  if (node && read(node, 52, 4) >= minimum / unit) {
    sp = read(node, 8, 8) * read(node, 56, 4);
    const delta = acc.tree - read(node, 32, 12);
    if (delta < 0n) throw new Error('推荐快照已变化，请刷新');
    social += (delta * sp + read(node, 48, 4)) / Q32;
  }
  const lpDelta = acc.lp - le(user.lpReward.checkpointLe);
  if (lpDelta < 0n) throw new Error('LP 快照已变化，请刷新');
  const liquidity = bi(user.liquidity);
  const lp = bi(user.lpReward.pending) + (lpDelta * liquidity + bi(user.lpReward.remainder)) / Q128;
  return { rewards: [rank, social, lp], powers: [rp, sp], daily: [(future.rank - acc.rank) * rp / Q32, (future.tree - acc.tree) * sp / Q32, (future.lp - acc.lp) * liquidity / Q128] };
}

// Display-only projection with snapshot weights held constant; transactions settle on chain.
export function projectedReward(base: bigint, daily: bigint, elapsedMs: number) {
  const elapsed = Number.isFinite(elapsedMs) ? Math.max(0, Math.floor(elapsedMs)) : 0;
  return base + daily * BigInt(elapsed) / 86_400_000n;
}

// Compare rank reward per total staked token, holding other positions and LP boost fixed.
function rankGroups(pool: Pool, user: Position | null, meta: Uint8Array) {
  const groups: { balance: bigint; count: bigint; bps: bigint }[] = [];
  const stack = [pool.rankGroupRoot], visited = new Set<number>();
  while (stack.length) {
    const slot = stack.pop()!;
    if (slot === EMPTY) continue;
    const at = POOL_DATA_HEADER + slot * 56;
    if (visited.has(slot) || at + 56 > meta.length) throw new Error('排名数据无效');
    visited.add(slot);
    const read = (offset: number, length: number) => le(meta.subarray(at + offset, at + offset + length));
    const group = { balance: read(0, 8), bps: read(8, 8), count: read(24, 4) };
    if (user && bi(user.principal) >= 10n ** bi(pool.decimals) && slot === user.rankGroupSlot) {
      group.count--; group.bps -= BigInt(user.boostBps);
    }
    if (group.count < 0n || group.bps < 0n) throw new Error('排名快照已变化，请刷新');
    if (group.count > 0n) groups.push(group);
    stack.push(Number(read(32, 4)), Number(read(36, 4)));
  }
  groups.sort((a, b) => a.balance < b.balance ? -1 : a.balance > b.balance ? 1 : 0);
  return groups;
}

/**
 * The stake with the best rank reward per token against the current rank table as it stands, the same for every
 * viewer: nobody is taken out of it and the newcomer has no LP boost (1×). `minimumPrincipal` is the current reward
 * minimum; smaller totals earn nothing.
 */
export function optimalStake(pool: Pool, meta: Uint8Array, minimumPrincipal: bigint): bigint {
  const unit = 10n ** bi(pool.decimals), minimum = (minimumPrincipal + unit - 1n) / unit;
  const boost = 10000n;
  const groups = rankGroups(pool, null, meta);
  let lower = 0n, basePower = 0n, allBps = 0n;
  for (const g of groups) { basePower += (lower + 1n) * g.bps; lower += g.count; allBps += g.bps; }
  const candidates = [...new Set([minimum, ...groups.flatMap(g => [g.balance, g.balance + 1n])])]
    .filter(n => n >= minimum && n > 0n && n * unit <= (1n << 64n) - 1n)
    .sort((a, b) => a < b ? -1 : 1);
  let index = 0, below = 0n, belowBps = 0n, best = minimum, bestPower = 0n, bestCost = 1n;
  for (const amount of candidates) {
    while (index < groups.length && groups[index].balance < amount) {
      below += groups[index].count; belowBps += groups[index].bps; index++;
    }
    const equalBps = groups[index]?.balance === amount ? groups[index].bps : 0n;
    const power = (below + 1n) * boost;
    const cost = (basePower + power + allBps - belowBps - equalBps) * amount;
    if (power * bestCost > bestPower * cost) { best = amount; bestPower = power; bestCost = cost; }
  }
  return best * unit;
}

/**
 * The rank reward per token a new stake earns across amounts, on the same terms as `optimalStake`. Each segment starts
 * where the stake passes one more holder and runs to the next holder's balance; within it the power stays put while the
 * cost grows with the amount, so the yield at `amount` is `peak * start / amount`. `peak` is relative to the best
 * segment (1 = the optimum); `below` is how many holders the stake passes. Amounts are whole tokens.
 */
export function stakeTiers(pool: Pool, meta: Uint8Array, minimumPrincipal: bigint) {
  const unit = 10n ** bi(pool.decimals), minimum = (minimumPrincipal + unit - 1n) / unit || 1n;
  const boost = 10000n;
  const groups = rankGroups(pool, null, meta);
  let lower = 0n, basePower = 0n, allBps = 0n;
  for (const g of groups) { basePower += (lower + 1n) * g.bps; lower += g.count; allBps += g.bps; }
  const raw: { start: bigint; end: bigint | null; below: bigint; power: bigint; cost: bigint }[] = [];
  let below = 0n, belowBps = 0n;
  for (let i = 0; i <= groups.length; i++) {
    const start = i === 0 ? 1n : groups[i - 1].balance + 1n, end = i < groups.length ? groups[i].balance : null;
    if (i > 0) { below += groups[i - 1].count; belowBps += groups[i - 1].bps; }
    if (end !== null && end < minimum) continue;
    const from = start < minimum ? minimum : start;
    const power = (below + 1n) * boost;
    // Cost per token of the stake: every holder above moves up one rank.
    raw.push({ start: from, end, below, power, cost: basePower + power + allBps - belowBps });
  }
  // Yield at a segment's start: power / (cost * start).
  const yieldAt = (s: typeof raw[number]) => Number(s.power) / (Number(s.cost) * Number(s.start));
  const best = Math.max(...raw.map(yieldAt));
  return raw.map(s => ({ start: s.start, end: s.end, below: Number(s.below), peak: yieldAt(s) / best }));
}

export function nextProductionAdjustment(launchTime: bigint, now: bigint) {
  const elapsed = now > launchTime ? (now - launchTime) / MONTH : 0n;
  const nextMonth = elapsed < 120n ? elapsed + 1n : 120n + ((elapsed - 120n) / 6n + 1n) * 6n;
  return launchTime + nextMonth * MONTH;
}

// Staking (rank) rewards after an additional deposit, including the existing principal.
export function previewStakeLocal(pool: Pool, user: Position | null, meta: Uint8Array, amount: bigint, now: bigint) {
  const old = user ? bi(user.principal) : 0n, principal = nextPrincipal(old, amount, true);
  const unit = 10n ** bi(pool.decimals), liquidity = user ? bi(user.liquidity) : 0n;
  // The contract rates the boost against the sliding threshold at the time of the operation.
  const coverage = liquidity && principal ? liquidity * boostThreshold(pool, now) * 10000n / (bi(pool.referenceLiquidity) * principal) : 0n;
  const boost = 10000n + (coverage > 10000n ? 10000n : coverage);
  const groups = rankGroups(pool, user, meta);
  const balance = principal / unit;
  // One whole token joins a rank group; below the minimum it holds power but earns nothing.
  if (balance > 0n) {
    const equal = groups.find(g => g.balance === balance);
    if (equal) { equal.count++; equal.bps += boost; } else groups.push({ balance, count: 1n, bps: boost });
  }
  groups.sort((a, b) => a.balance < b.balance ? -1 : a.balance > b.balance ? 1 : 0);
  // Settle the old snapshot first, then apply the new weights, as the contract does.
  const acc = emission(pool, now), eligible = principal >= minimumOf(pool, acc.start);
  let lower = 0n, totalRank = 0n, ownRank = 0n;
  for (const group of groups) {
    totalRank += (lower + 1n) * group.bps;
    if (eligible && group.balance === balance) ownRank = (lower + 1n) * boost;
    lower += group.count;
  }
  const after = { ...pool, totalPrincipal: bi(pool.totalPrincipal) - old + principal,
    totalRankPower: totalRank,
    lastUpdateTime: acc.last, nextMonthTime: acc.next, monthStartSupplyQ32: acc.start, monthRewardQ32: acc.budget,
    remainingRewards: acc.reserve, accRewardPerPowerRank: acc.rank, accRewardPerPowerTree: acc.tree,
    rewardRemainderRank: acc.rr, rewardRemainderTree: acc.tr, rewardRemainderSplit: acc.cursor,
  } as unknown as Pool;
  const future = emission(after, now + 86400n);
  const rank = (future.rank - acc.rank) * ownRank / Q32;
  const daily = Number(rank) / Number(unit);
  return { daily, apr: daily * 365 / (Number(principal) / Number(unit)) * 100, rank, totalRank, boost };
}

const Q64_NUMBER = 2 ** 64;
/** A Q64.64 square-root price as the raw ratio (quote atomic units per base atomic unit). */
const sqrtPriceRatio = (sqrtPrice: bigint) => (Number(sqrtPrice) / Q64_NUMBER) ** 2;

const WHIRLPOOL_PROGRAM = 'whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc';
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
/**
 * USD per SOL from an Orca Whirlpool SOL/USDC account: sqrt_price is the u128 at byte 65, mint A
 * at 101 and mint B at 181. Anything else (missing account, another pool) gives null.
 */
export function whirlpoolSolUsd(info: { owner: { toBase58(): string }; data: Uint8Array } | null | undefined) {
  if (!info || info.owner.toBase58() !== WHIRLPOOL_PROGRAM || info.data.length < 213) return null;
  const mint = (at: number) => new PublicKey(info.data.subarray(at, at + 32)).toBase58();
  if (mint(101) !== 'So11111111111111111111111111111111111111112' || mint(181) !== USDC_MINT) return null;
  const usd = sqrtPriceRatio(le(info.data.subarray(65, 81))) * 1e9 / 1e6;
  return Number.isFinite(usd) && usd > 0 ? usd : null;
}

/** SOL per whole token from a DAMM v2 token/SOL pool's sqrt price, whichever side SOL is on. */
export function dammTokenSol(sqrtPrice: bigint, solIsA: boolean, tokenDecimals: number) {
  const ratio = sqrtPriceRatio(sqrtPrice);
  if (!(ratio > 0) || !Number.isFinite(ratio)) return null;
  // ratio is B atomic per A atomic.
  const solPerToken = solIsA ? 10 ** tokenDecimals / (ratio * 1e9) : ratio * 10 ** tokenDecimals / 1e9;
  return Number.isFinite(solPerToken) && solPerToken > 0 ? solPerToken : null;
}
