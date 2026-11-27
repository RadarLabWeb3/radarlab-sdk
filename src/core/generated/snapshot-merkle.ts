// Generated from contracts/sdk/snapshot-merkle.ts; browser SHA-256 implementation.
import { sha256 as hash } from "@noble/hashes/sha256";
import { PublicKey } from "@solana/web3.js";

// Mirrors programs/theforce/src/snapshot/merkle.rs byte for byte.
export const SNAPSHOT_LEAF_DOMAIN = Buffer.from("theforce:snapshot:v1");
export const SNAPSHOT_MAX_PROOF_DEPTH = 20;
export const SNAPSHOT_DECIMALS = 6;

export type SnapshotEntry = { wallet: PublicKey; tokenAmount: bigint };

const sha256 = (...parts: Buffer[]) => Buffer.from(hash(Buffer.concat(parts)));

export function snapshotLeaf(programId: PublicKey, pool: PublicKey, wallet: PublicKey, tokenAmount: bigint): Buffer {
  if (tokenAmount < 0n || tokenAmount > 0xffffffffffffffffn) throw new Error(`token amount out of u64 range: ${tokenAmount}`);
  const amount = Buffer.alloc(8);
  amount.writeBigUInt64LE(tokenAmount);
  return sha256(Buffer.from([0]), SNAPSHOT_LEAF_DOMAIN, programId.toBuffer(), pool.toBuffer(), wallet.toBuffer(), amount);
}

export function snapshotNode(a: Buffer, b: Buffer): Buffer {
  const [low, high] = Buffer.compare(a, b) <= 0 ? [a, b] : [b, a];
  return sha256(Buffer.from([1]), low, high);
}

export function verifySnapshotProof(root: Buffer, leaf: Buffer, proof: Buffer[]): boolean {
  if (proof.length > SNAPSHOT_MAX_PROOF_DEPTH) return false;
  return proof.reduce(snapshotNode, leaf).equals(root);
}

/** Leaves are ordered by wallet bytes; duplicates are rejected. Odd layers pair the last node with itself. */
export function buildSnapshotTree(programId: PublicKey, pool: PublicKey, entries: SnapshotEntry[]) {
  if (entries.length === 0) throw new Error("snapshot list is empty");
  const sorted = [...entries].sort((x, y) => Buffer.compare(x.wallet.toBuffer(), y.wallet.toBuffer()));
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i - 1].wallet.equals(sorted[i].wallet)) throw new Error(`duplicate address: ${sorted[i].wallet.toBase58()}`);
  }
  const index = new Map(sorted.map((entry, position) => [entry.wallet.toBase58(), position]));
  const layers = treeLayers(sorted.map((entry) => snapshotLeaf(programId, pool, entry.wallet, entry.tokenAmount)));
  const root = layers[layers.length - 1][0];
  function proof(wallet: PublicKey): Buffer[] | null {
    const position = index.get(wallet.toBase58());
    return position === undefined ? null : proofAt(layers, position);
  }
  return { root, sorted, layers, proof };
}

function treeLayers(leaves: Buffer[]): Buffer[][] {
  const layers: Buffer[][] = [leaves];
  while (layers[layers.length - 1].length > 1) {
    const current = layers[layers.length - 1];
    const next: Buffer[] = [];
    for (let i = 0; i < current.length; i += 2) next.push(snapshotNode(current[i], current[i + 1] ?? current[i]));
    layers.push(next);
  }
  return layers;
}

function proofAt(layers: Buffer[][], position: number): Buffer[] {
  const path: Buffer[] = [];
  for (let level = 0; level < layers.length - 1; level++) {
    const layer = layers[level];
    const sibling = position % 2 === 0 ? position + 1 : position - 1;
    path.push(layer[sibling] ?? layer[position]);
    position = Math.floor(position / 2);
  }
  return path;
}

// Version 2 files keep the list out of plain sight. They publish the leaves (hashes that reveal
// neither wallet nor amount) and, per wallet, a lookup key and a masked "leaf position + amount",
// both derived from the pool and the wallet. Anyone who already knows an address can open its
// entry, so this stops casual scraping, not a guess-every-address search. No cipher is needed:
// the opened entry is accepted only if it rebuilds the published leaf at that position.
export const SNAPSHOT_LOOKUP_DOMAIN = Buffer.from("theforce:snapshot:lookup");
export const SNAPSHOT_MASK_DOMAIN = Buffer.from("theforce:snapshot:mask");
export const SNAPSHOT_LOOKUP_BYTES = 8;
const SNAPSHOT_MASKED_BYTES = 12; // u32 leaf position + u64 amount, little-endian
const SNAPSHOT_MAX_ENTRIES = 2 ** SNAPSHOT_MAX_PROOF_DEPTH;

export type SnapshotFileV2 = {
  version: 2;
  programId: string;
  pool: string;
  root: string;
  entryCount: number;
  leaves: string[];
  entries: Record<string, string>;
};

export function snapshotLookupKey(pool: PublicKey, wallet: PublicKey): string {
  return sha256(SNAPSHOT_LOOKUP_DOMAIN, pool.toBuffer(), wallet.toBuffer()).subarray(0, SNAPSHOT_LOOKUP_BYTES).toString("hex");
}

function maskEntry(pool: PublicKey, wallet: PublicKey, data: Buffer): Buffer {
  const mask = sha256(SNAPSHOT_MASK_DOMAIN, pool.toBuffer(), wallet.toBuffer());
  const out = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i++) out[i] = data[i] ^ mask[i];
  return out;
}

/** Leaves are ordered by their own hash, so their order says nothing about the wallets. */
export function buildSnapshotFileV2(programId: PublicKey, pool: PublicKey, entries: SnapshotEntry[]) {
  if (entries.length === 0) throw new Error("snapshot list is empty");
  if (entries.length > SNAPSHOT_MAX_ENTRIES) throw new Error(`snapshot list exceeds ${SNAPSHOT_MAX_ENTRIES} addresses`);
  const seen = new Set<string>();
  const leaves = entries.map((entry) => {
    const wallet = entry.wallet.toBase58();
    if (seen.has(wallet)) throw new Error(`duplicate address: ${wallet}`);
    seen.add(wallet);
    if (entry.tokenAmount <= 0n) throw new Error(`token amount must be positive: ${wallet}`);
    return snapshotLeaf(programId, pool, entry.wallet, entry.tokenAmount);
  });
  const order = leaves.map((_, i) => i).sort((x, y) => Buffer.compare(leaves[x], leaves[y]));
  const position = new Array<number>(entries.length);
  order.forEach((original, sortedAt) => (position[original] = sortedAt));
  const layers = treeLayers(order.map((i) => leaves[i]));
  const root = layers[layers.length - 1][0];
  const masked: [string, string][] = entries.map((entry, i) => {
    const data = Buffer.alloc(SNAPSHOT_MASKED_BYTES);
    data.writeUInt32LE(position[i], 0);
    data.writeBigUInt64LE(entry.tokenAmount, 4);
    return [snapshotLookupKey(pool, entry.wallet), maskEntry(pool, entry.wallet, data).toString("hex")];
  });
  // Keyed in lookup-key order, so the object's order does not follow the leaves either.
  masked.sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0));
  const table: Record<string, string> = {};
  for (const [key, value] of masked) {
    if (key in table) throw new Error("two addresses share a lookup key");
    table[key] = value;
  }
  const file: SnapshotFileV2 = {
    version: 2,
    programId: programId.toBase58(),
    pool: pool.toBase58(),
    root: root.toString("hex"),
    entryCount: entries.length,
    leaves: layers[0].map((leaf) => leaf.toString("hex")),
    entries: table,
  };
  return { root, file };
}

const HEX = (bytes: number) => new RegExp(`^[0-9a-f]{${bytes * 2}}$`);

/**
 * Checks the file's shape and rebuilds the root from its leaves. `entry` opens one wallet's line:
 * null when the wallet is not listed, an error when its line does not rebuild its leaf.
 */
export function openSnapshotFileV2(json: any, programId: PublicKey, pool: PublicKey) {
  if (json?.version !== 2) throw new Error("unsupported snapshot file version");
  if (json.programId !== programId.toBase58()) throw new Error("snapshot file belongs to another program");
  if (json.pool !== pool.toBase58()) throw new Error("snapshot file belongs to another pool");
  const { leaves, entries, entryCount } = json;
  if (!Array.isArray(leaves) || leaves.length === 0 || leaves.length > SNAPSHOT_MAX_ENTRIES || entryCount !== leaves.length)
    throw new Error("snapshot leaves do not match the entry count");
  if (!entries || typeof entries !== "object" || Array.isArray(entries) || Object.keys(entries).length !== entryCount)
    throw new Error("snapshot entries do not match the entry count");
  const leafHex = HEX(32), keyHex = HEX(SNAPSHOT_LOOKUP_BYTES), valueHex = HEX(SNAPSHOT_MASKED_BYTES);
  for (const leaf of leaves) if (typeof leaf !== "string" || !leafHex.test(leaf)) throw new Error("invalid snapshot leaf");
  for (const [key, value] of Object.entries(entries)) {
    if (!keyHex.test(key) || typeof value !== "string" || !valueHex.test(value)) throw new Error("invalid snapshot entry");
  }
  const layers = treeLayers(leaves.map((leaf: string) => Buffer.from(leaf, "hex")));
  const root = layers[layers.length - 1][0];
  if (root.toString("hex") !== json.root) throw new Error("snapshot leaves do not reproduce the stored root");
  function entry(wallet: PublicKey): { tokenAmount: bigint; proof: Buffer[] } | null {
    const key = snapshotLookupKey(pool, wallet);
    if (!Object.prototype.hasOwnProperty.call(entries, key)) return null;
    const value: string = entries[key];
    const data = maskEntry(pool, wallet, Buffer.from(value, "hex"));
    const position = data.readUInt32LE(0);
    const tokenAmount = data.readBigUInt64LE(4);
    if (position >= layers[0].length || tokenAmount === 0n || !snapshotLeaf(programId, pool, wallet, tokenAmount).equals(layers[0][position]))
      throw new Error("snapshot entry does not match its leaf");
    return { tokenAmount, proof: proofAt(layers, position) };
  }
  return { root, entryCount: entryCount as number, entry };
}

// Version 3 splits a large list into SNAPSHOT_SHARDS files so a wallet downloads only its own share.
// A wallet's shard is the first byte of its lookup key. Each shard is a Merkle tree of its own
// leaves; the on-chain root is the tree over the shard roots, in shard order. A proof is the
// in-shard path followed by the shard's path in the top tree; the program's sorted-pair check
// accepts it unchanged. File names are hashes of the pool and the shard number, so the directory
// cannot be walked as 00..ff, though anyone running the frontend's code can still derive them.
export const SNAPSHOT_SHARD_DOMAIN = Buffer.from("theforce:snapshot:shard");
export const SNAPSHOT_SHARDS = 256;
const SNAPSHOT_TOP_DEPTH = 8; // log2(SNAPSHOT_SHARDS)
const SNAPSHOT_MAX_SHARD_ENTRIES = 2 ** (SNAPSHOT_MAX_PROOF_DEPTH - SNAPSHOT_TOP_DEPTH);
// An empty shard's root. No leaf hashes to it, so it can never anchor a proof.
const EMPTY_SHARD_ROOT = Buffer.alloc(32);

export type SnapshotShardFileV3 = {
  version: 3;
  programId: string;
  pool: string;
  root: string;
  entryCount: number;
  shard: number;
  /** Sibling path of this shard's root in the top tree, bottom first. */
  top: string[];
  leaves: string[];
  entries: Record<string, string>;
};

export function snapshotShardOf(pool: PublicKey, wallet: PublicKey): number {
  return sha256(SNAPSHOT_LOOKUP_DOMAIN, pool.toBuffer(), wallet.toBuffer())[0];
}

export function snapshotShardName(pool: PublicKey, shard: number): string {
  if (!Number.isInteger(shard) || shard < 0 || shard >= SNAPSHOT_SHARDS) throw new Error(`invalid snapshot shard: ${shard}`);
  return sha256(SNAPSHOT_SHARD_DOMAIN, pool.toBuffer(), Buffer.from([shard])).subarray(0, 16).toString("hex");
}

/** Every shard is written, empty ones included, so a missing file always means a hosting problem. */
export function buildSnapshotShardsV3(programId: PublicKey, pool: PublicKey, entries: SnapshotEntry[]) {
  if (entries.length === 0) throw new Error("snapshot list is empty");
  const seen = new Set<string>();
  const groups: SnapshotEntry[][] = Array.from({ length: SNAPSHOT_SHARDS }, () => []);
  for (const entry of entries) {
    const wallet = entry.wallet.toBase58();
    if (seen.has(wallet)) throw new Error(`duplicate address: ${wallet}`);
    seen.add(wallet);
    if (entry.tokenAmount <= 0n) throw new Error(`token amount must be positive: ${wallet}`);
    groups[snapshotShardOf(pool, entry.wallet)].push(entry);
  }
  const shards = groups.map((group, shard) => {
    if (group.length > SNAPSHOT_MAX_SHARD_ENTRIES) throw new Error(`snapshot shard ${shard} exceeds ${SNAPSHOT_MAX_SHARD_ENTRIES} addresses`);
    if (group.length === 0) return { root: EMPTY_SHARD_ROOT, leaves: [] as Buffer[], entries: {} as Record<string, string> };
    const leaves = group.map((entry) => snapshotLeaf(programId, pool, entry.wallet, entry.tokenAmount));
    const order = leaves.map((_, i) => i).sort((x, y) => Buffer.compare(leaves[x], leaves[y]));
    const position = new Array<number>(group.length);
    order.forEach((original, sortedAt) => (position[original] = sortedAt));
    const layers = treeLayers(order.map((i) => leaves[i]));
    const masked: [string, string][] = group.map((entry, i) => {
      const data = Buffer.alloc(SNAPSHOT_MASKED_BYTES);
      data.writeUInt32LE(position[i], 0);
      data.writeBigUInt64LE(entry.tokenAmount, 4);
      return [snapshotLookupKey(pool, entry.wallet), maskEntry(pool, entry.wallet, data).toString("hex")];
    });
    masked.sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0));
    const table: Record<string, string> = {};
    for (const [key, value] of masked) {
      if (key in table) throw new Error("two addresses share a lookup key");
      table[key] = value;
    }
    return { root: layers[layers.length - 1][0], leaves: layers[0], entries: table };
  });
  const top = treeLayers(shards.map((shard) => shard.root));
  const root = top[top.length - 1][0];
  const files = shards.map((shard, index) => {
    const file: SnapshotShardFileV3 = {
      version: 3,
      programId: programId.toBase58(),
      pool: pool.toBase58(),
      root: root.toString("hex"),
      entryCount: entries.length,
      shard: index,
      top: proofAt(top, index).map((node) => node.toString("hex")),
      leaves: shard.leaves.map((leaf) => leaf.toString("hex")),
      entries: shard.entries,
    };
    return { name: snapshotShardName(pool, index), file };
  });
  return { root, files };
}

/**
 * Checks one shard's shape and that its leaves plus its top path reproduce the stored root.
 * `entry` opens a wallet of this shard (null when unlisted); a wallet of another shard is an error.
 */
export function openSnapshotShardV3(json: any, programId: PublicKey, pool: PublicKey, shard: number) {
  if (json?.version !== 3) throw new Error("unsupported snapshot file version");
  if (json.programId !== programId.toBase58()) throw new Error("snapshot file belongs to another program");
  if (json.pool !== pool.toBase58()) throw new Error("snapshot file belongs to another pool");
  if (json.shard !== shard) throw new Error("snapshot file is another shard");
  const { leaves, entries, entryCount, top } = json;
  if (!Number.isInteger(entryCount) || entryCount <= 0 || entryCount > SNAPSHOT_MAX_ENTRIES) throw new Error("invalid snapshot entry count");
  if (!Array.isArray(leaves) || leaves.length > SNAPSHOT_MAX_SHARD_ENTRIES || leaves.length > entryCount)
    throw new Error("snapshot leaves do not match the entry count");
  if (!entries || typeof entries !== "object" || Array.isArray(entries) || Object.keys(entries).length !== leaves.length)
    throw new Error("snapshot entries do not match the leaves");
  if (!Array.isArray(top) || top.length !== SNAPSHOT_TOP_DEPTH) throw new Error("invalid snapshot top path");
  const leafHex = HEX(32), keyHex = HEX(SNAPSHOT_LOOKUP_BYTES), valueHex = HEX(SNAPSHOT_MASKED_BYTES);
  for (const node of [...leaves, ...top]) if (typeof node !== "string" || !leafHex.test(node)) throw new Error("invalid snapshot leaf");
  for (const [key, value] of Object.entries(entries)) {
    if (!keyHex.test(key) || parseInt(key.slice(0, 2), 16) !== shard || typeof value !== "string" || !valueHex.test(value))
      throw new Error("invalid snapshot entry");
  }
  const layers = leaves.length ? treeLayers(leaves.map((leaf: string) => Buffer.from(leaf, "hex"))) : [[EMPTY_SHARD_ROOT]];
  const path = top.map((node: string) => Buffer.from(node, "hex"));
  const root = path.reduce(snapshotNode, layers[layers.length - 1][0]);
  if (root.toString("hex") !== json.root) throw new Error("snapshot shard does not reproduce the stored root");
  function entry(wallet: PublicKey): { tokenAmount: bigint; proof: Buffer[] } | null {
    if (snapshotShardOf(pool, wallet) !== shard) throw new Error("wallet belongs to another snapshot shard");
    const key = snapshotLookupKey(pool, wallet);
    if (!Object.prototype.hasOwnProperty.call(entries, key)) return null;
    const data = maskEntry(pool, wallet, Buffer.from(entries[key], "hex"));
    const position = data.readUInt32LE(0);
    const tokenAmount = data.readBigUInt64LE(4);
    if (position >= leaves.length || tokenAmount === 0n || !snapshotLeaf(programId, pool, wallet, tokenAmount).equals(layers[0][position]))
      throw new Error("snapshot entry does not match its leaf");
    return { tokenAmount, proof: [...proofAt(layers, position), ...path] };
  }
  return { root, entryCount: entryCount as number, entry };
}

/** Decimal token string to atomic units. Never goes through Number, so no float rounding. */
export function parseTokenAmount(text: string): bigint {
  const trimmed = text.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) throw new Error(`invalid token amount: ${text}`);
  const [whole, fraction = ""] = trimmed.split(".");
  if (fraction.length > SNAPSHOT_DECIMALS) throw new Error(`more than ${SNAPSHOT_DECIMALS} decimals: ${text}`);
  const amount = BigInt(whole + fraction.padEnd(SNAPSHOT_DECIMALS, "0"));
  if (amount <= 0n) throw new Error(`token amount must be positive: ${text}`);
  if (amount > 0xffffffffffffffffn) throw new Error(`token amount out of u64 range: ${text}`);
  return amount;
}

/** Anchor's TS client wants plain number arrays for fixed-size byte arrays. */
export const toBytes = (buffer: Buffer): number[] => Array.from(buffer);
