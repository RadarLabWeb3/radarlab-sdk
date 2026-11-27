import { join } from 'node:path';
import { createRadarLab, deployment, VERSION, type UnsignedTransaction } from './index';

// Bundled as CommonJS (dist/cli.cjs), so the file's directory is __dirname.
declare const __dirname: string;

// radarlab: the SDK as JSON commands for agents. Every answer is one JSON object on stdout; failures are
// {"error": "..."} with exit code 1. Write commands print an unsigned transaction and the baw command that previews it.

const USAGE = `radarlab <command> [options]

  status  --wallet <address>                    Balances, stake, pending rewards, activation
  stake   --wallet <address> --amount <tokens>  Build an unsigned stake transaction
  info                                          Version, program, pool and token addresses
  skill                                         Path of the bundled SKILL.md
  version                                       This CLI's version as JSON (--version / -v prints it bare)

  --rpc <url>   Use this RPC instead of the public presets`;

function options(args: string[]) {
  const out: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    const match = /^--([a-z-]+)$/.exec(args[i]);
    if (!match) throw new Error(`Unexpected argument: ${args[i]}`);
    const value = args[i + 1];
    if (value === undefined || value.startsWith('--')) { out[match[1]] = 'true'; continue; }
    out[match[1]] = value; i++;
  }
  return out;
}

const need = (o: Record<string, string>, key: string) => {
  if (!o[key] || o[key] === 'true') throw new Error(`Missing --${key}`);
  return o[key];
};

/** The unsigned transaction plus the Binance Agentic Wallet command that previews it. */
const forWallet = (wallet: string, tx: UnsignedTransaction) => ({
  ...tx,
  next: `baw contract-call preview --binanceChainId CT_501 --from ${wallet} --unsignedTx ${tx.transaction} --json`,
});

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === 'help' || command === '--help') { process.stdout.write(`radarlab ${VERSION}\n\n${USAGE}\n`); return; }
  if (command === '--version' || command === '-v') { process.stdout.write(`${VERSION}\n`); return; }
  if (command === 'version') return { version: VERSION };
  const o = options(rest);
  if (command === 'info') return { version: VERSION, ...deployment };
  if (command === 'skill') return { path: join(__dirname, '..', 'SKILL.md') };
  const sdk = createRadarLab({ rpc: o.rpc === 'true' ? undefined : o.rpc });
  if (command === 'status') return sdk.status(need(o, 'wallet'));
  if (command === 'stake') { const wallet = need(o, 'wallet'); return forWallet(wallet, await sdk.buildStake({ wallet, amount: need(o, 'amount') })); }
  throw new Error(`Unknown command: ${command}\n\n${USAGE}`);
}

main().then(result => {
  if (result !== undefined) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  process.exit(0);
}, (error: unknown) => {
  process.stdout.write(`${JSON.stringify({ error: error instanceof Error ? error.message || error.name : String(error) }, null, 2)}\n`);
  process.exit(1);
});
