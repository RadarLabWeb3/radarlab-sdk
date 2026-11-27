# @radarlab/sdk

[Radar Lab](https://www.radarlab.dev) is a token launch platform on Solana. Every token launched there comes with its
own social DeFi: staking, community and LP rewards. VBC is the platform token.

This package brings Radar Lab to Node.js and AI agents. It reads a wallet's VBC staking state and builds unsigned
Solana transactions. It never holds keys: you sign with your own wallet.

## CLI

Node.js 20 or later.

```bash
npm i -g @radarlab/sdk
radarlab status --wallet <address>
radarlab stake --wallet <address> --amount 100
radarlab --version
```

Each command prints JSON. `stake` returns a base64 unsigned transaction, the simulated balance changes, and the
Binance Agentic Wallet (`baw`) command that previews it.

`--wallet` must be an ordinary wallet address. Program-derived addresses (token mints, pools, multisig vaults) are
refused, because they cannot sign the transactions the CLI builds.

## Agent skill

The package ships `SKILL.md`. Install it for Claude Code and other agents:

```bash
npx skills add https://www.radarlab.dev/skill/SKILL.md
```

## Library

```ts
import { createRadarLab, VERSION } from '@radarlab/sdk';

const radar = createRadarLab();                 // or createRadarLab({ rpc: 'https://...' })
const status = await radar.status(wallet);
const tx = await radar.buildStake({ wallet, amount: '100' });
// tx.transaction: base64 VersionedTransaction, unsigned
```

## Development

```bash
npm install
npm run build      # dist/index.js, dist/index.cjs, dist/cli.cjs
npm run typecheck
```

`deployment.json` holds the mainnet program, pool and token addresses baked into the build. `src/core/` is the
protocol client and contract IDL shared with the Radar Lab app; it is synced from the app's repository, so change it
there rather than here.
