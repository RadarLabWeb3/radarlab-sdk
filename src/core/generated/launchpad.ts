// Generated from contracts/sdk/launchpad.ts.
import { Program } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import type { Theforce } from "./theforce";

/** Mirrored from programs/theforce/src/launchpad.rs. */
export const LAUNCH_TOTAL_SUPPLY = 1_000_000_000_000_000n;
export const LAUNCH_KIND_SNAPSHOT = 0;
export const LAUNCH_KIND_PRESALE = 1;
/** Trade fees a creator may pick: 1% to 5% in 0.5% steps. */
export const LAUNCH_TRADE_FEES_BPS = [100, 150, 200, 250, 300, 350, 400, 450, 500] as const;

const u32 = (n: number) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n);
  return b;
};

/** Payment window a snapshot pool takes until the administrator configures one. */
export const DEFAULT_SNAPSHOT_PAYMENT_WINDOW = 24 * 60 * 60;
export const MIN_SNAPSHOT_PAYMENT_WINDOW = 60;
export const MAX_SNAPSHOT_PAYMENT_WINDOW = 30 * 24 * 60 * 60;

export const launchpadConfigAddress = (program: PublicKey) =>
  PublicKey.findProgramAddressSync([Buffer.from("launchpad_config")], program)[0];

/**
 * The platform launch settings with their defaults applied: payment window (24 h while unset or 0),
 * platform token and LP authority (null while unset), and whether launching a snapshot pool is
 * limited to the administrator and the pool's creator (false while unset).
 */
export async function readLaunchpadSettings(program: Program<Theforce>) {
  const config = await program.account.launchpadConfig.fetchNullable(launchpadConfigAddress(program.programId));
  const window = config ? Number(config.snapshotPaymentWindow.toString()) : 0;
  const set = (key: PublicKey | undefined) => (key && !key.equals(PublicKey.default) ? key : null);
  return {
    paymentWindow: window > 0 ? window : DEFAULT_SNAPSHOT_PAYMENT_WINDOW,
    platformMint: set(config?.platformMint),
    lpAuthority: set(config?.lpAuthority),
    snapshotLaunchRestricted: config?.snapshotLaunchRestricted ?? false,
    launchGuard: config?.launchGuardSet
      ? {
          activationDelay: config.launchActivationDelay,
          cliffFeeBps: config.launchCliffFeeBps,
          feeDecaySeconds: config.launchFeeDecaySeconds,
        }
      : DEFAULT_LAUNCH_GUARD,
  };
}

/** What a launch applies while the administrator has not written the anti-sniping settings. */
export const DEFAULT_LAUNCH_GUARD = { activationDelay: 3, cliffFeeBps: 8_000, feeDecaySeconds: 3 };

/** Seconds a snapshot pool created now would stay open for payment. */
export async function readSnapshotPaymentWindow(program: Program<Theforce>) {
  return (await readLaunchpadSettings(program)).paymentWindow;
}

export const launchRegistryAddress =(program: PublicKey, creator: PublicKey) =>
  PublicKey.findProgramAddressSync([Buffer.from("launch_registry"), creator.toBuffer()], program)[0];

export const launchEntryAddress = (program: PublicKey, creator: PublicKey, index: number) =>
  PublicKey.findProgramAddressSync([Buffer.from("launch_entry"), creator.toBuffer(), u32(index)], program)[0];

/** Accounts a create instruction passes to record the creator's next launch. */
export async function launchRegistration(program: Program<Theforce>, creator: PublicKey) {
  const registry = launchRegistryAddress(program.programId, creator);
  const found = await program.account.launchRegistry.fetchNullable(registry);
  return { registry, entry: launchEntryAddress(program.programId, creator, found ? found.count : 0) };
}

export type LaunchListing = { index: number; pool: PublicKey; kind: "snapshot" | "presale" };

/**
 * Every launch a wallet created, oldest first. Public RPCs refuse getProgramAccounts, so this reads
 * the creator's counter and then the entries it names: two getMultipleAccounts-sized reads.
 */
export async function listLaunches(program: Program<Theforce>, creator: PublicKey): Promise<LaunchListing[]> {
  const registry = await program.account.launchRegistry.fetchNullable(launchRegistryAddress(program.programId, creator));
  if (!registry || registry.count === 0) return [];
  const addresses = Array.from({ length: registry.count }, (_, index) => launchEntryAddress(program.programId, creator, index));
  const listings: LaunchListing[] = [];
  // getMultipleAccounts takes at most 100 keys per request.
  for (let start = 0; start < addresses.length; start += 100) {
    const entries = await program.account.launchEntry.fetchMultiple(addresses.slice(start, start + 100));
    entries.forEach((entry, offset) => {
      if (entry) listings.push({ index: start + offset, pool: entry.pool, kind: entry.kind === LAUNCH_KIND_PRESALE ? "presale" : "snapshot" });
    });
  }
  return listings;
}
