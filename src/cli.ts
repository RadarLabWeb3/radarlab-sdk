import { join } from 'node:path';
import { createRadarLab, deployment, RadarLabError, toRadarLabError, VERSION, type UnsignedTransaction } from './index';

// Bundled as CommonJS (dist/cli.cjs), so the file's directory is __dirname.
declare const __dirname: string;

// radarlab: the SDK as JSON commands for agents. Every answer is one JSON object on stdout; a failure is
// {"error": {"code", "message"}} with exit code 1. Transaction commands print an unsigned transaction and the
// Binance Agentic Wallet (baw) command that previews it.

const USAGE = `radarlab <command> [options]

Every token command takes --token <symbol|mint>: a known symbol (VBC) or a launched token's mint address.
Amounts are whole tokens (12.5), never raw units. --slippage is a percent (default 1, 0.1–20).

Read
  status    --wallet <w> --token <t>                     Balances, stake, rewards, LP position, activation
  referrals --wallet <w> --token <t>                     Referrer, direct referrals and their community stake
  quote     --token <t> --side buy|sell --amount <n> [--with SOL|USDC|USDT] [--slippage <pct>]
  prices    --token <t>                                  Token price in SOL and SOL in USD
  honors    --wallet <w>                                 Honor NFTs: progress and what can be claimed
  buyback   --token <t>                                  The token's buyback rounds
  tx        --signature <sig>                            Whether a sent transaction landed
  tokens                                                 Known token symbols and mints
  info                                                   Version, program and known tokens

Build a transaction (unsigned; the wallet signs and sends it)
  activate  --wallet <w> --referrer <activated wallet>  One-time activation, about 0.008 SOL
  stake     --wallet <w> --token <t> --amount <n|all>    Stake (or --above <n>: everything held beyond n)
  unstake   --wallet <w> --token <t> --amount <n|all>
  claim     --wallet <w> --token <t> [--compound]        Claim rewards and LP fees (--compound: stake the rewards)
  swap      --wallet <w> --token <t> --side buy|sell --amount <n> [--with SOL|USDC|USDT] [--slippage <pct>]
  buy-stake --wallet <w> --token <t> --amount <n> [--with SOL|USDC|USDT] [--slippage <pct>]
  lp-add    --wallet <w> --token <t> --from SOL|<t>|USDC|USDT --amount <n> [--method auto|dual] [--slippage <pct>]
  lp-remove --wallet <w> --token <t> --percent <0-100> [--to SOL|USDC|USDT] [--slippage <pct>]
  honor-claim --wallet <w> --id <n>
  run-buyback --wallet <w> --token <t>

  version   This CLI's version as JSON (--version / -v prints it bare)
  skill     Path of the bundled agent skill (skills/radarlab/SKILL.md)
  --rpc <url>   Use this RPC instead of the public presets`;

const FLAGS = new Set(['compound']);
function options(args: string[]) {
  const out: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    const match = /^--([a-z-]+)$/.exec(args[i]);
    if (!match) throw new RadarLabError('INVALID_ARGUMENT', `Unexpected argument: ${args[i]}`);
    const value = args[i + 1];
    if (FLAGS.has(match[1]) || value === undefined || value.startsWith('--')) { out[match[1]] = 'true'; continue; }
    out[match[1]] = value; i++;
  }
  return out;
}

const need = (o: Record<string, string>, key: string) => {
  if (!o[key] || o[key] === 'true') throw new RadarLabError('INVALID_ARGUMENT', `Missing --${key}`);
  return o[key];
};
const side = (o: Record<string, string>) => {
  const s = need(o, 'side');
  if (s !== 'buy' && s !== 'sell') throw new RadarLabError('INVALID_ARGUMENT', `--side must be buy or sell: ${s}`);
  return s;
};

/** The unsigned transaction plus the Binance Agentic Wallet command that previews it. */
const forWallet = (wallet: string, tx: UnsignedTransaction) => ({
  ...tx,
  next: `baw contract-call preview --binanceChainId CT_501 --from ${wallet} --unsignedTx ${tx.transaction} --json`,
});

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === 'help' || command === '--help' || command === '-h') { process.stdout.write(`radarlab ${VERSION}\n\n${USAGE}\n`); return; }
  if (command === '--version' || command === '-v') { process.stdout.write(`${VERSION}\n`); return; }
  const o = options(rest);
  if (command === 'version') return { version: VERSION };
  if (command === 'info') return { version: VERSION, ...deployment };
  if (command === 'tokens') return { tokens: deployment.tokens };
  if (command === 'skill') return { path: join(__dirname, '..', 'skills', 'radarlab', 'SKILL.md') };
  const sdk = createRadarLab({ rpc: o.rpc === 'true' ? undefined : o.rpc });
  const wallet = () => need(o, 'wallet'), token = () => need(o, 'token');
  switch (command) {
    case 'status': return sdk.status({ wallet: wallet(), token: token() });
    case 'referrals': return sdk.referrals({ wallet: wallet(), token: token() });
    case 'quote': return sdk.quoteSwap({ token: token(), side: side(o), with: o.with, amount: need(o, 'amount'), slippage: o.slippage });
    case 'prices': return sdk.prices({ token: token() });
    case 'honors': return sdk.honors({ wallet: wallet() });
    case 'buyback': return sdk.buyback({ token: token() });
    case 'tx': return sdk.transactionStatus({ signature: need(o, 'signature') });
    case 'activate': return forWallet(wallet(), await sdk.buildActivate({ wallet: wallet(), referrer: need(o, 'referrer') }));
    case 'stake': {
      if (o.above !== undefined) return forWallet(wallet(), await sdk.buildStake({ wallet: wallet(), token: token(), above: need(o, 'above') }));
      return forWallet(wallet(), await sdk.buildStake({ wallet: wallet(), token: token(), amount: need(o, 'amount') }));
    }
    case 'unstake': return forWallet(wallet(), await sdk.buildUnstake({ wallet: wallet(), token: token(), amount: need(o, 'amount') }));
    case 'claim': return forWallet(wallet(), await sdk.buildClaim({ wallet: wallet(), token: token(), compound: o.compound === 'true' }));
    case 'swap': return forWallet(wallet(), await sdk.buildSwap({ wallet: wallet(), token: token(), side: side(o), with: o.with, amount: need(o, 'amount'), slippage: o.slippage }));
    case 'buy-stake': {
      const tx = await sdk.buildBuyStake({ wallet: wallet(), token: token(), with: o.with, amount: need(o, 'amount'), slippage: o.slippage });
      return { ...forWallet(wallet(), tx), then: `radarlab stake --wallet ${wallet()} --token ${token()} --above ${tx.balanceBefore}` };
    }
    case 'lp-add': return forWallet(wallet(), await sdk.buildAddLp({ wallet: wallet(), token: token(), from: need(o, 'from'), amount: need(o, 'amount'), method: (o.method ?? 'auto') as 'auto' | 'dual', slippage: o.slippage }));
    case 'lp-remove': return forWallet(wallet(), await sdk.buildRemoveLp({ wallet: wallet(), token: token(), percent: need(o, 'percent'), to: o.to, slippage: o.slippage }));
    case 'honor-claim': return forWallet(wallet(), await sdk.buildHonorClaim({ wallet: wallet(), id: need(o, 'id') }));
    case 'run-buyback': return forWallet(wallet(), await sdk.buildBuyback({ wallet: wallet(), token: token() }));
  }
  throw new RadarLabError('INVALID_ARGUMENT', `Unknown command: ${command}. Run radarlab --help.`);
}

const replacer = (_key: string, value: unknown) => typeof value === 'bigint' ? value.toString() : value;
main().then(result => {
  if (result !== undefined) process.stdout.write(`${JSON.stringify(result, replacer, 2)}\n`);
  process.exit(0);
}, (error: unknown) => {
  const e = toRadarLabError(error);
  process.stdout.write(`${JSON.stringify({ error: { code: e.code, message: e.message, ...(e.detail ? { detail: e.detail } : {}) } }, null, 2)}\n`);
  process.exit(1);
});
