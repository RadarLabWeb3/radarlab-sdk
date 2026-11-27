import { SYSVAR_CLOCK_PUBKEY } from '@solana/web3.js';
import type { AccountInfo, Commitment, Connection, GetAccountInfoConfig, PublicKey, RpcResponseAndContext } from '@solana/web3.js';

type Result = RpcResponseAndContext<AccountInfo<Buffer> | null>;
const connections = new WeakMap<Connection, { fresh: Connection; cached: Connection; clear: () => void }>();

export function clearAccountCache(connection: Connection) {
  connections.get(connection)?.clear();
}

// Page readers reuse account snapshots; transaction clients always use fresh reads.
export function batchedConnection(connection: Connection, reuse = false): Connection {
  const existing = connections.get(connection);
  if (existing) return reuse ? existing.cached : existing.fresh;
  let generation = 0;
  const cache = new Map<string, { promise: Promise<Result>; received: number }>();
  const pending = new Map<string, {
    config: GetAccountInfoConfig;
    accounts: Map<string, { key: PublicKey; resolve: (value: Result) => void; reject: (error: unknown) => void; promise: Promise<Result> }>;
  }>();
  let scheduled = false;
  const flush = () => {
    scheduled = false;
    const groups = [...pending.values()];
    pending.clear();
    for (const group of groups) {
      const entries = [...group.accounts.values()];
      // A dataSlice applies to every account in a getMultipleAccounts, so a sliced read never shares one: send it as
      // a plain getAccountInfo.
      if (group.config.dataSlice) {
        for (const a of entries) connection.getAccountInfoAndContext(a.key, group.config).then(a.resolve, a.reject);
        continue;
      }
      for (let i = 0; i < entries.length; i += 100) {
        const chunk = entries.slice(i, i + 100);
        connection.getMultipleAccountsInfoAndContext(chunk.map(a => a.key), group.config)
          .then(result => chunk.forEach((a, index) => a.resolve({ context: result.context, value: result.value[index] })))
          .catch(error => chunk.forEach(a => a.reject(error)));
      }
    }
  };
  const read = (key: PublicKey, config?: Commitment | GetAccountInfoConfig, reuse = false): Promise<Result> => {
    const options = typeof config === 'string' ? { commitment: config } : config || {};
    const normalized = { ...options, commitment: options.commitment || connection.commitment || 'confirmed' };
    const groupKey = JSON.stringify(Object.entries(normalized).sort(([a], [b]) => a.localeCompare(b)));
    const cacheKey = `${generation}:${groupKey}:${key.toBase58()}`;
    const cached = reuse ? cache.get(cacheKey) : undefined;
    if (cached) return cached.promise.then(result => {
      // Continue local reward projection when a page reuses the chain clock snapshot.
      if (!key.equals(SYSVAR_CLOCK_PUBKEY) || !result.value || result.value.data.length < 40) return result;
      const data = Buffer.from(result.value.data);
      data.writeBigInt64LE(data.readBigInt64LE(32) + BigInt(Math.floor((performance.now() - cached.received) / 1000)), 32);
      return { ...result, value: { ...result.value, data } };
    });
    const pendingKey = `${generation}:${groupKey}`;
    let group = pending.get(pendingKey);
    if (!group) { group = { config: normalized, accounts: new Map() }; pending.set(pendingKey, group); }
    const address = key.toBase58(), found = group.accounts.get(address);
    if (found) return found.promise;
    let resolve!: (value: Result) => void, reject!: (error: unknown) => void;
    const promise = new Promise<Result>((yes, no) => { resolve = yes; reject = no; });
    const entry = { promise, received: 0 };
    cache.set(cacheKey, entry);
    promise.then(() => { entry.received = performance.now(); }, () => { if (cache.get(cacheKey) === entry) cache.delete(cacheKey); });
    group.accounts.set(address, { key, resolve, reject, promise });
    if (!scheduled) { scheduled = true; setTimeout(flush, 0); }
    return promise;
  };
  const wrap = (reuse: boolean) => {
    const get = (key: PublicKey, config?: Commitment | GetAccountInfoConfig) => read(key, config, reuse);
    const overrides = {
      getAccountInfoAndContext: get,
      getAccountInfo: async (key: PublicKey, config?: Commitment | GetAccountInfoConfig) => (await get(key, config)).value,
      getBalance: async (key: PublicKey, config?: Commitment | GetAccountInfoConfig) => (await get(key, config)).value?.lamports || 0,
      getMultipleAccountsInfo: async (keys: PublicKey[], config?: Commitment | GetAccountInfoConfig) => Promise.all(keys.map(async key => (await get(key, config)).value)),
    };
    return new Proxy(connection, {
      get(target, property) {
        if (property in overrides) return overrides[property as keyof typeof overrides];
        const value = Reflect.get(target, property, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
  };
  const state = { fresh: wrap(false), cached: wrap(true), clear: () => { ++generation; cache.clear(); } };
  connections.set(connection, state);
  connections.set(state.fresh, state);
  connections.set(state.cached, state);
  return reuse ? state.cached : state.fresh;
}
