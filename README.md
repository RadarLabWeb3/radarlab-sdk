# @radarlab/sdk

[Radar Lab](https://www.radarlab.dev) is a token launch platform on Solana. Every token launched there comes with its
own social DeFi: staking, community and LP rewards. VBC is the platform token.

This package brings Radar Lab to Node.js and AI agents: everything the Radar Lab app does, for any token launched on
the platform. It reads chain state and builds the same transactions the app sends, then hands them back unsigned for
your wallet. It never holds your keys and never sends anything.

## CLI

Node.js 20 or later.

```bash
npm i -g @radarlab/sdk
radarlab status --wallet <address> --token VBC
radarlab stake  --wallet <address> --token VBC --amount 100
radarlab --help
```

Every token command takes `--token`: a known symbol (`VBC`) or a launched token's mint address. There is no default
token. Each command prints one JSON object; errors are `{"error": {"code", "message"}}` with exit code 1.

| Read | Build a transaction |
| --- | --- |
| `status`, `referrals`, `quote`, `prices`, `honors`, `buyback`, `tx`, `tokens`, `info` | `activate`, `stake`, `unstake`, `claim` (`--compound`), `swap` (SOL, USDC, USDT), `buy-stake`, `lp-add`, `lp-remove`, `honor-claim`, `run-buyback` |

A built transaction comes with its purpose, the wallet's simulated balance changes, notes, and the Binance Agentic
Wallet (`baw`) command that previews it. Temporary accounts the app creates inside a transaction (a WSOL account, an
LP position NFT) are generated and signed by the SDK, as the app does; your wallet signs as fee payer.

`--wallet` must be an ordinary wallet address. Program-derived addresses (token mints, pools, multisig vaults) are
refused, because they cannot sign the transactions the CLI builds.

## Agent skill

The agent skill is [`skills/radarlab/SKILL.md`](skills/radarlab/SKILL.md): the commands, the signing flow and the error
codes. It ships in the npm package too. Install it for Claude Code and other agents:

```bash
npx skills add RadarLabWeb3/radarlab-sdk                  # from this repository
npx skills add https://www.radarlab.dev/skill/SKILL.md    # or from the Radar Lab site
```

## Library

```ts
import { createRadarLab, VERSION, TOKENS } from '@radarlab/sdk';

const radar = createRadarLab();                 // or createRadarLab({ rpc: 'https://...' })
const status = await radar.status({ wallet, token: 'VBC' });
const tx = await radar.buildStake({ wallet, token: 'VBC', amount: '100' });
// tx.transaction: base64 VersionedTransaction, signed by everyone but the wallet (fee payer)
```

Errors are `RadarLabError` with a stable `code`.

## Development

```bash
npm install
npm run build      # dist/index.js, dist/index.cjs, dist/cli.cjs
npm run typecheck
npm test
```

`deployment.json` holds the mainnet program addresses baked into the build. `src/core/` is the protocol client and
contract IDL shared with the Radar Lab app; it is synced from the app's repository, so change it there rather than
here.
