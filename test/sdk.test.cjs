// Offline checks of the built package (run `npm run build` first): units, addresses, tokens, version and the CLI's
// JSON contract. Nothing here touches the network.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { join } = require('node:path');
const { PublicKey } = require('@solana/web3.js');
const sdk = require('../dist/index.cjs');

const root = join(__dirname, '..');
const pkg = require('../package.json');
const cli = (...args) => {
  try { return { code: 0, out: JSON.parse(execFileSync('node', [join(root, 'dist/cli.cjs'), ...args], { encoding: 'utf8' })) }; }
  catch (e) { return { code: e.status, out: JSON.parse(e.stdout) }; }
};
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };

test('VERSION is package.json version', () => {
  assert.equal(sdk.VERSION, pkg.version);
  assert.equal(execFileSync('node', [join(root, 'dist/cli.cjs'), '--version'], { encoding: 'utf8' }).trim(), pkg.version);
});

test('parseUnits and formatUnits round-trip whole units', () => {
  assert.equal(sdk.parseUnits('12.5', 6), 12_500_000n);
  assert.equal(sdk.parseUnits('0.000001', 6), 1n);
  assert.equal(sdk.formatUnits(12_500_000n, 6), '12.5');
  assert.equal(sdk.formatUnits(-1_500_000_000n, 9), '-1.5');
  assert.equal(sdk.formatUnits(0n, 9), '0');
  assert.equal(code(() => sdk.parseUnits('1.0000001', 6)), 'INVALID_AMOUNT');
  assert.equal(code(() => sdk.parseUnits('-1', 6)), 'INVALID_AMOUNT');
  assert.equal(code(() => sdk.parseUnits('1e3', 6)), 'INVALID_AMOUNT');
});

test('walletKey accepts wallets only', () => {
  assert.equal(sdk.walletKey('9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM').toBase58(), '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM');
  assert.equal(code(() => sdk.walletKey('not-an-address')), 'INVALID_ADDRESS');
  assert.equal(code(() => sdk.walletKey(sdk.TOKENS[0].mint)), 'NOT_A_WALLET');
});

test('resolveToken: symbols in any case, mints, nothing else', () => {
  const vbc = sdk.TOKENS.find(t => t.symbol === 'VBC');
  assert.ok(vbc);
  assert.equal(sdk.resolveToken('vbc').mint, vbc.mint);
  assert.equal(sdk.resolveToken(vbc.mint).symbol, 'VBC');
  const other = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
  assert.deepEqual(sdk.resolveToken(other), { symbol: other, name: other, mint: other });
  assert.equal(code(() => sdk.resolveToken('FOO')), 'UNKNOWN_TOKEN');
  assert.equal(code(() => sdk.resolveToken('')), 'UNKNOWN_TOKEN');
});

test('each known snapshot-launched token mint is its snapshot pool\'s mint PDA', () => {
  const program = new PublicKey(sdk.deployment.program);
  for (const t of sdk.TOKENS.filter(t => t.snapshotPool)) {
    const [mint] = PublicKey.findProgramAddressSync([Buffer.from('snapshot_mint'), new PublicKey(t.snapshotPool).toBuffer()], program);
    assert.equal(mint.toBase58(), t.mint, t.symbol);
  }
});

test('CLI: JSON errors with codes and exit 1', () => {
  let r = cli('status', '--wallet', '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM');
  assert.equal(r.code, 1);
  assert.deepEqual(r.out, { error: { code: 'INVALID_ARGUMENT', message: 'Missing --token' } });
  r = cli('nonsense');
  assert.equal(r.code, 1);
  assert.equal(r.out.error.code, 'INVALID_ARGUMENT');
  r = cli('status', '--wallet', 'x', '--token', 'VBC');
  assert.equal(r.out.error.code, 'INVALID_ADDRESS');
});

test('CLI: offline commands', () => {
  assert.deepEqual(cli('version').out, { version: pkg.version });
  const info = cli('info').out;
  assert.equal(info.version, pkg.version);
  assert.equal(info.program, sdk.deployment.program);
  assert.ok(cli('tokens').out.tokens.some(t => t.symbol === 'VBC'));
});

// Every Chinese error the protocol client can throw (src/core) has an English text: literals in throws and Error()
// calls, exported message constants and returned error strings. Progress text (status/onClaimProgress) is not an error.
test('every protocol client error translates to English', () => {
  const { readdirSync, readFileSync, statSync } = require('node:fs');
  const files = [];
  const walk = (dir) => { for (const name of readdirSync(dir)) { const p = join(dir, name); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.ts')) files.push(p); } };
  walk(join(root, 'src/core'));
  const chinese = /[一-鿿]/;
  const errorLine = /Error\(|\bthrow\b|AlreadyActivated\(|TransactionCancelled\(|export const [A-Z_]+ = ['`]|\breturn\b|\|\| ['`]/;
  const progressLine = /\bstatus\(|onClaimProgress\?*\.?\(|\breport\(/;
  const missing = [];
  let checked = 0;
  for (const file of files) {
    readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      const code = line.trim();
      if (code.startsWith('//') || code.startsWith('*') || !chinese.test(line) || !errorLine.test(line) || progressLine.test(line)) return;
      for (const [, , body] of line.matchAll(/(['"`])((?:(?!\1)[^\\]|\\.)*)\1/g)) {
        if (!chinese.test(body)) continue;
        const sample = body.replace(/\$\{[^}]*\}/g, '7');
        const translated = sdk.translateProtocolMessage(sample);
        checked++;
        if (!translated || chinese.test(translated.message)) missing.push(`${file.slice(root.length + 1)}:${i + 1}  ${sample}`);
      }
    });
  }
  assert.ok(checked > 50, `only ${checked} messages found: the scan is broken`);
  assert.deepEqual(missing, []);
});

test('an unknown Chinese message stays out of the English message', () => {
  const e = sdk.toRadarLabError(new Error('某个未知错误'));
  assert.equal(e.code, 'PROTOCOL_ERROR');
  assert.ok(!/[一-鿿]/.test(e.message));
  assert.equal(e.detail, '某个未知错误');
  assert.deepEqual(sdk.translateProtocolMessage('最多支持 6 位小数'), { code: 'INVALID_AMOUNT', message: 'At most 6 decimals.' });
});

// The public IDL copies list only what users call: no administrator, configuration, role-issuing or maintenance
// instruction, and none of the custody program's (it is called by the main program only).
test('the IDLs hold user instructions only', () => {
  const theforce = require('../src/core/generated/theforce.json');
  const custody = require('../src/core/generated/asset_custody.json');
  const names = theforce.instructions.map(i => i.name);
  const privileged = names.filter(n => /^(set_|update_|admin_|withdraw_|grant_|create_(achievement|role)|initialize$|expand_|extend_|resize_|reclaim_|burn_|close_|claim_(referral|snapshot_lp|presale_lp)|defi_(refresh|launch|crank|sync|set_lookup))/.test(n) && n !== 'set_snapshot_root');
  assert.deepEqual(privileged, []);
  for (const used of ['defi_stake', 'defi_unstake', 'defi_compound', 'defi_claim_reward', 'defi_claim_lp_fees', 'defi_create_lp', 'defi_add_lp',
    'defi_remove_lp', 'defi_zap_in', 'defi_zap_out', 'referral_v2', 'router_swap', 'claim_achievement', 'snapshot_buyback']) assert.ok(names.includes(used), used);
  assert.deepEqual(custody.instructions, []);
  for (const i of theforce.instructions) assert.ok(i.accounts.every(a => a.name !== 'admin' || i.name === 'launch_snapshot'), `${i.name} takes an admin signer`);
});

test('the agent skill is at skills/radarlab/SKILL.md, and radarlab skill points at it', () => {
  const { existsSync, readFileSync } = require('node:fs');
  const path = cli('skill').out.path;
  assert.equal(path, join(root, 'skills/radarlab/SKILL.md'));
  assert.ok(existsSync(path));
  assert.match(readFileSync(path, 'utf8'), /^---\nname: radarlab\n/);
  assert.equal(pkg.exports['./SKILL.md'], './skills/radarlab/SKILL.md');
  assert.ok(pkg.files.includes('skills'));
});
