// Сборка одного автономного HTML: dist/dictator_new_year_edition.html
// Инлайнит CSS, JS (esbuild IIFE) и ассеты (data URI уже внутри JS).
// Запуск: node tools/build.mjs. Экспорт: bundleJS / bundleCSS / buildAll (используются тестами и gate).
import { build, transform } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { GAME_META } from '../src/js/game-meta.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const CSS_FILES = [
  'fonts.css', 'tokens.css', 'base.css', 'select.css', 'game.css', 'screens.css', 'responsive.css',
];

/** Подставляет параметры игры из единого источника GAME_META в HTML/llms-шаблоны. */
export function renderMetaText(text) {
  return String(text)
    .replaceAll('{{TERM_MONTHS}}', String(GAME_META.termMonths))
    .replaceAll('{{TERM_YEARS}}', String(GAME_META.termYears))
    .replaceAll('{{NEWS_NO_REPEAT_MONTHS}}', String(GAME_META.newspaperNoRepeatMonths));
}

/** Собирает весь JS (src/js/main.js + зависимости) одним IIFE-блоком через esbuild.
 *  Возвращает текст бандла (на диск ничего не пишет); target es2020, кодировка utf8. */
export async function bundleJS({ minify = false } = {}) {
  const result = await build({
    entryPoints: [join(root, 'src/js/main.js')],
    bundle: true,
    format: 'iife',
    target: ['es2020'],
    write: false,
    charset: 'utf8', // важно: без utf8 esbuild экранирует кириллицу в \uXXXX и файл растёт
    legalComments: 'none',
    minify,
    logLevel: 'silent',
  });
  return result.outputFiles[0].text;
}

/** Склеивает CSS-файлы из src/styles в порядке CSS_FILES, пропуская отсутствующие.
 *  Перед каждым — разделитель-комментарий с именем файла. Возвращает одну строку. */
export function bundleCSS() {
  return CSS_FILES
    .map((f) => join(root, 'src/styles', f))
    .filter((p) => existsSync(p))
    .map((p) => `/* ===== ${p.split('/').pop()} ===== */\n${readFileSync(p, 'utf8')}`)
    .join('\n');
}

/** Минифицирует CSS для релиза (убирает комментарии, пробелы; data:URI шрифтов сохраняются). */
async function minifyCSS(css) {
  const res = await transform(css, { loader: 'css', minify: true, legalComments: 'none' });
  return res.code;
}

/** Полная сборка: подставляет CSS и JS в шаблон src/index.html (плейсхолдеры
 *  <!--STYLES--> и <!--SCRIPT-->) и пишет автономный HTML (по умолчанию dist/dictator_new_year_edition.html).
 *  opts.minify=true — релизный режим: минификация JS/CSS и HTML-каркаса (нужен для final/).
 *  opts.outPath — альтернативный путь (используется tools/release.mjs).
 *  Возвращает { out, bytes, sha256, jsBytes, cssBytes, htmlBytes } — для контроля артефакта. */
export async function buildAll({ minify = false, outPath } = {}) {
  const template = readFileSync(join(root, 'src/index.html'), 'utf8');
  const css = minify ? await minifyCSS(bundleCSS()) : bundleCSS();
  const js = await bundleJS({ minify });
  const styleHtml = minify ? `<style>${css}</style>` : `<style>\n${css}\n</style>`;
  const scriptHtml = minify ? `<script>${js}</script>` : `<script>\n${js}\n</script>`;
  // Плейсхолдеры заменяем токенами, чтобы минификация каркаса не съела их как HTML-комментарии
  let skeleton = renderMetaText(template)
    .replace('<!--STYLES-->', '@@STYLES@@')
    .replace('<!--SCRIPT-->', '@@SCRIPT@@');
  if (minify) {
    skeleton = skeleton
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/>\s+</g, '><')
      .trim();
  }
  const html = skeleton.replace('@@STYLES@@', () => styleHtml).replace('@@SCRIPT@@', () => scriptHtml);
  const out = outPath || join(root, 'dist/dictator_new_year_edition.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html, 'utf8');
  // llms.txt тоже генерируется из шаблона с единым GAME_META (чтобы не расходились 24/48 месяцев)
  const llmsTpl = join(root, 'src/llms.txt');
  if (existsSync(llmsTpl)) writeFileSync(join(root, 'llms.txt'), renderMetaText(readFileSync(llmsTpl, 'utf8')), 'utf8');
  const sha256 = createHash('sha256').update(html).digest('hex');
  return {
    out, bytes: Buffer.byteLength(html), sha256,
    jsBytes: Buffer.byteLength(js), cssBytes: Buffer.byteLength(css),
    htmlBytes: Buffer.byteLength(html) - Buffer.byteLength(js) - Buffer.byteLength(css),
  };
}

// CLI-точка входа: выполняется только при прямом запуске, не при импорте.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const r = await buildAll();
  console.log(`built ${r.out}\n  size: ${r.bytes} bytes\n  sha256: ${r.sha256}`);
}
