// Сборка одного автономного HTML: dist/dictator_new_year_edition.html
// Инлайнит CSS, JS (esbuild IIFE) и ассеты (data URI уже внутри JS).
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const CSS_FILES = [
  'fonts.css', 'tokens.css', 'base.css', 'select.css', 'game.css', 'screens.css', 'responsive.css',
];

export async function bundleJS() {
  const result = await build({
    entryPoints: [join(root, 'src/js/main.js')],
    bundle: true,
    format: 'iife',
    target: ['es2020'],
    write: false,
    charset: 'utf8',
    legalComments: 'none',
    logLevel: 'silent',
  });
  return result.outputFiles[0].text;
}

export function bundleCSS() {
  return CSS_FILES
    .map((f) => join(root, 'src/styles', f))
    .filter((p) => existsSync(p))
    .map((p) => `/* ===== ${p.split('/').pop()} ===== */\n${readFileSync(p, 'utf8')}`)
    .join('\n');
}

export async function buildAll() {
  const template = readFileSync(join(root, 'src/index.html'), 'utf8');
  const css = bundleCSS();
  const js = await bundleJS();
  const html = template
    .replace('<!--STYLES-->', () => `<style>\n${css}\n</style>`)
    .replace('<!--SCRIPT-->', () => `<script>\n${js}\n</script>`);
  mkdirSync(join(root, 'dist'), { recursive: true });
  const out = join(root, 'dist/dictator_new_year_edition.html');
  writeFileSync(out, html, 'utf8');
  const sha256 = createHash('sha256').update(html).digest('hex');
  return { out, bytes: Buffer.byteLength(html), sha256 };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const r = await buildAll();
  console.log(`built ${r.out}\n  size: ${r.bytes} bytes\n  sha256: ${r.sha256}`);
}
