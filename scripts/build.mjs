// Builds @radarlab/sdk into dist/ (or the directory given as the first argument):
//   index.js / index.cjs  the library: packages/core inlined, its npm dependencies left to the installer
//   cli.cjs               the radarlab command: everything inlined, Node 20+
// The deployment (program, custody program, token) is nova's mainnet: deployment.json in the standalone repository
// (written by scripts/export.mjs), otherwise apps/nova/.env and .env.production in the monorepo.
import { build } from 'esbuild';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '..'), nova = resolve(root, '../../apps/nova');
const out = resolve(process.argv[2] ?? join(root, 'dist'));

// Only the deployment keys; the chat's Supabase settings stay out of a published package.
// No token keys: the SDK has no default token. Every token operation names one (src/tokens.ts knows VBC by symbol), so
// the protocol client is always created for that token and never falls back to an app's own.
export const KEYS = ['VITE_PROGRAM_ID', 'VITE_CUSTODY_PROGRAM_ID', 'VITE_ROUTER'];
export function novaDeployment() {
  const env = {};
  for (const file of ['.env', '.env.production']) {
    let text = '';
    try { text = readFileSync(join(nova, file), 'utf8'); } catch { continue; }
    for (const line of text.split('\n')) {
      const match = /^\s*(VITE_[A-Z_]+)\s*=\s*(.*?)\s*$/.exec(line);
      if (match && KEYS.includes(match[1])) env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
  return env;
}
const standalone = existsSync(join(root, 'deployment.json'));
const env = standalone ? JSON.parse(readFileSync(join(root, 'deployment.json'), 'utf8')) : novaDeployment();
if (!env.VITE_PROGRAM_ID || !env.VITE_CUSTODY_PROGRAM_ID) throw new Error('No deployment: VITE_PROGRAM_ID and VITE_CUSTODY_PROGRAM_ID are required.');

const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version ?? '')) throw new Error(`package.json has no valid version: ${version}`);

const common = {
  bundle: true, platform: 'node', target: 'node20', logLevel: 'warning',
  // The package version, so the library's VERSION and `radarlab --version` match what npm installed.
  define: { 'import.meta.env': JSON.stringify(env), __RADARLAB_SDK_VERSION__: JSON.stringify(version) },
  // The standalone repository imports ./core directly; the monorepo maps the package name to packages/core.
  alias: standalone ? {} : { '@theforce/core': resolve(root, '../core/src') },
};
// Runs before the bundled dependencies load: their Node warnings (punycode, experimental localStorage, bigint-buffer's
// missing native binding) would otherwise reach the agent reading the output.
const BANNER = `#!/usr/bin/env node
process.removeAllListeners('warning'); process.on('warning', () => {});
{ const warn = console.warn; console.warn = (...a) => { if (!String(a[0]).startsWith('bigint: Failed to load bindings')) warn(...a); }; }`;
const DEPENDENCIES = ['@solana/web3.js', '@solana/spl-token', '@coral-xyz/anchor', '@meteora-ag/cp-amm-sdk', '@noble/hashes'];
// The library leaves its dependencies' entry points to the installer, but bundles deep file imports such as
// @coral-xyz/anchor/dist/cjs/utils/bytes: bundlers take them, Node's ESM loader rejects them.
// The ES module also bundles the dependencies Node can only load as CommonJS whose named exports Node 20–22 cannot
// see (`import { BN } from '@coral-xyz/anchor'` fails there; Node 24 copes). Only the CommonJS build leaves them out.
const ESM_BUNDLED = ['@coral-xyz/anchor'];
const dependencies = (bundled = []) => ({ name: 'dependencies', setup(build) {
  build.onResolve({ filter: /^@(solana|coral-xyz|meteora-ag|noble)\// }, args => DEPENDENCIES.includes(args.path) && !bundled.includes(args.path) ? { path: args.path, external: true } : undefined);
} });

// Imported by scripts/export.mjs for the deployment only.
if (process.argv[1] === fileURLToPath(import.meta.url)) await Promise.all([
  build({ ...common, entryPoints: [join(root, 'src/index.ts')], format: 'esm', outfile: join(out, 'index.js'), plugins: [dependencies(ESM_BUNDLED)],
    // Bundled CommonJS code (qrcode via core) requires Node built-ins; an ES module has no require of its own.
    banner: { js: "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);" } }),
  build({ ...common, entryPoints: [join(root, 'src/index.ts')], format: 'cjs', outfile: join(out, 'index.cjs'), plugins: [dependencies()] }),
  build({ ...common, entryPoints: [join(root, 'src/cli.ts')], format: 'cjs', outfile: join(out, 'cli.cjs'), banner: { js: BANNER } }),
]).then(() => console.log(`built ${out} v${version} (${Object.keys(env).join(', ')})`));
