// Единый гейт качества: build → unit → data → i18n → sim → e2e
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function run(label, cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', stdio: opts.quiet ? 'pipe' : 'inherit', env: { ...process.env, ...(opts.env || {}) } });
  if (r.status !== 0) {
    console.error(`\u2717 ${label} FAILED`);
    if (opts.quiet && r.stdout) console.error(r.stdout.slice(-4000));
    if (opts.quiet && r.stderr) console.error(r.stderr.slice(-4000));
    process.exit(r.status || 1);
  }
  console.log(`\u2713 ${label}`);
}

const only = process.argv.slice(2);
const want = (name) => only.length === 0 || only.includes(name);

if (want('build')) run('build', process.execPath, ['tools/build.mjs']);

if (want('unit')) {
  if (existsSync(join(root, 'tests/unit'))) run('unit tests', process.execPath, ['--test', 'tests/unit/']);
}

if (want('data')) {
  if (existsSync(join(root, 'tests/data'))) run('data tests', process.execPath, ['--test', 'tests/data/']);
}

if (want('i18n')) {
  if (existsSync(join(root, 'tools/check-i18n.mjs'))) run('i18n completeness', process.execPath, ['tools/check-i18n.mjs']);
}

if (want('sim')) {
  if (existsSync(join(root, 'tools/simulate.mjs'))) run('balance simulation', process.execPath, ['tools/simulate.mjs']);
}

if (want('e2e')) {
  if (existsSync(join(root, 'tests/e2e')) && existsSync(join(root, 'playwright.config.js'))) {
    run('e2e (playwright)', 'npx', ['playwright', 'test']);
  }
}

console.log('\nGATE GREEN');
