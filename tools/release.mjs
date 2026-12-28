// Подготовка релиза к дистрибьюции (T-081): минифицированная одностраничная сборка в final/,
// gzip-версия для хостинга, zip-архив и манифест с размерами/контрольными суммами.
// Запуск: node tools/release.mjs [--no-zip]
//   npm run release
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, unlinkSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAll } from './build.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const r = (...p) => join(root, ...p);
export const FINAL_DIR = 'final';
export const RELEASE_HTML = 'dictator_new_year_edition.html';
export const RELEASE_GZ = `${RELEASE_HTML}.gz`;
export const RELEASE_ZIP = 'dictator_new_year_edition.zip';
export const RELEASE_MANIFEST = 'release.json';
export const RELEASE_README = 'README.txt';

/** Человекочитаемый размер: «123 456 байт (120.6 КБ)». */
const fmt = (n) => `${n} байт (${(n / 1024).toFixed(1)} КБ)`;
/** Доля экономии в процентах от исходного размера. */
const pct = (a, b) => `${(((a - b) / a) * 100).toFixed(1)}%`;
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** Собирает финальный релиз. Возвращает манифест. */
export async function prepareRelease({ outDir = FINAL_DIR, zip = true, quiet = false } = {}) {
  const absOut = r(outDir);
  mkdirSync(absOut, { recursive: true });

  // 1. Эталонная (неминифицированная) сборка в dist/ — для сравнения размеров и отладки
  const dist = await buildAll({ minify: false });
  // 2. Минифицированная релизная сборка → final/dictator_new_year_edition.html
  const relBuild = await buildAll({ minify: true, outPath: r(outDir, RELEASE_HTML) });
  const htmlBuf = readFileSync(relBuild.out);
  const htmlSha = sha256(htmlBuf);

  // 3. gzip для хостинга (детерминированный: mtime=0, фиксированный уровень 9)
  const gzBuf = gzipSync(htmlBuf, { level: 9 });
  writeFileSync(join(absOut, RELEASE_GZ), gzBuf);

  const pkg = JSON.parse(readFileSync(r('package.json'), 'utf8'));
  const manifest = {
    name: 'DICTATOR: New Year Edition',
    version: pkg.version || '1.0.0',
    generatedAt: new Date().toISOString(),
    singleFile: RELEASE_HTML,
    sizes: {
      distHtml: dist.bytes,
      releaseHtml: htmlBuf.length,
      gzip: gzBuf.length,
      js: relBuild.jsBytes,
      css: relBuild.cssBytes,
      htmlSkeleton: relBuild.htmlBytes,
      savingsBytes: dist.bytes - htmlBuf.length,
      savingsPercent: +(((dist.bytes - htmlBuf.length) / dist.bytes) * 100).toFixed(1),
      gzipPercent: +((gzBuf.length / htmlBuf.length) * 100).toFixed(1),
    },
    sha256: { html: htmlSha, gzip: sha256(gzBuf) },
    optimizations: [
      'JS: esbuild minify (идентификаторы, синтаксис, пробелы), комментарии удалены, charset=utf8',
      'CSS: минификация, комментарии удалены, неиспользуемый кириллический сабсет Press Start 2P исключён',
      'HTML-каркас: комментарии и лишние пробелы удалены',
      'Портреты: палитра 16 цветов (PNG-8) вместо 256 — визуально без потерь',
    ],
  };

  // 4. README.txt для человека
  const readme = `DICTATOR: New Year Edition — релизная сборка (v${manifest.version})
====================================================================

Что это: сатирическая ретро-стратегия в одном автономном HTML-файле.
Работает офлайн, без интернета, серверов и внешних библиотек: откройте
${RELEASE_HTML} двойным кликом в браузере (Chrome/Safari/Firefox/Edge).

На iPhone: раздайте папку по Wi-Fi (например, \`npx serve\` или
\`python3 -m http.server\`) и откройте файл в Safari — либо отправьте
${RELEASE_HTML} в «Файлы» и откройте из Safari.

Состав релиза
-------------
- ${RELEASE_HTML} — игра одним файлом (минифицирована).
- ${RELEASE_GZ} — та же сборка в gzip (для хостинга: отдавать с Content-Encoding: gzip).
- ${RELEASE_ZIP} — архив для скачивания: HTML + README + релиз-ноты + скриншоты.
- ${RELEASE_MANIFEST} — манифест: версия, размеры, SHA-256.
- RELEASE_NOTES.md — релиз-ноты с картинками интерфейса и геймплея.
- screenshots/ — скриншоты для публикации (десктоп 1440×900 и iPhone 16 Pro Max).

Размеры
-------
- Исходная сборка (dist, без минификации): ${fmt(dist.bytes)}
- Релизный HTML: ${fmt(htmlBuf.length)} (−${pct(dist.bytes, htmlBuf.length)})
  · JS: ${fmt(relBuild.jsBytes)}
  · CSS: ${fmt(relBuild.cssBytes)}
  · HTML-каркас: ${fmt(relBuild.htmlBytes)}
- gzip: ${fmt(gzBuf.length)} (${pct(htmlBuf.length, gzBuf.length)} от HTML)
- SHA-256 (${RELEASE_HTML}): ${htmlSha}
- SHA-256 (${RELEASE_GZ}): ${manifest.sha256.gzip}

Что сделано для уменьшения размера
----------------------------------
${manifest.optimizations.map((x) => `- ${x}`).join('\n')}

Секретные президенты
--------------------
8 секретных героев (Ленин, Сталин, Бендер, Борат, Вито Корлеоне, Мегамозг,
Планктон, Картман) открываются по одному за каждое переизбрание (48 месяцев).
Супер-секретный Батька (Александр Лукашенко, BATKA.EXE) открывается навсегда
за 5 побед на перевыборах. Для теста/демонстрации: откройте
${RELEASE_HTML}?unlock=all (или ?unlock=batka, ?wins=4) — в шапке экрана
выбора появится кнопка «★ 9/9» («Секретная коллекция»).

Пересборка релиза
-----------------
  npm run build     # обычная сборка в dist/
  npm run release   # минификация, final/, gzip, zip, манифест
  npm run shots     # (опционально) переснять скриншоты в final/screenshots/
  npm run shots && npm run release  # полный цикл: скриншоты → релизный пакет

Лицензии
--------
- Шрифты: Russo One и Press Start 2P — SIL Open Font License 1.1 (docs/licenses/).
- Графика: см. docs/art/CREDITS.md (PD / CC BY / fair use, пародия).
- Игра некоммерческая, сатирическая; все совпадения с реальными странами случайны.
`;
  writeFileSync(join(absOut, RELEASE_README), readme, 'utf8');

  // 3b. SEO/ИИ-файлы для GitHub Pages и архива: llms.txt, robots.txt, sitemap.xml (+ og-cover.png)
  const seoFiles = ['llms.txt', 'robots.txt', 'sitemap.xml'];
  for (const f of seoFiles) {
    if (existsSync(r(f))) writeFileSync(join(absOut, f), readFileSync(r(f)));
  }

  // 4b. Релиз-ноты и скриншоты (если подготовлены): копируем в final/ с локальными путями к картинкам
  const notesSrc = r('RELEASE_NOTES.md');
  let hasNotes = false;
  if (existsSync(notesSrc)) {
    const notes = readFileSync(notesSrc, 'utf8').replaceAll('final/screenshots/', 'screenshots/');
    writeFileSync(join(absOut, 'RELEASE_NOTES.md'), notes, 'utf8');
    hasNotes = true;
  }
  const shotsDir = join(absOut, 'screenshots');
  const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((f) => f.endsWith('.png')).sort() : [];
  if (shots.length) manifest.screenshots = shots;
  if (hasNotes) manifest.notes = 'RELEASE_NOTES.md';

  // 5. zip-архив (если есть системный zip)
  let zipBytes = null;
  const zipPath = join(absOut, RELEASE_ZIP);
  if (existsSync(zipPath)) unlinkSync(zipPath);
  if (!zip) delete manifest.sizes.zip;
  if (zip) {
    try {
      const zipItems = [RELEASE_HTML, RELEASE_README];
      if (hasNotes) zipItems.push('RELEASE_NOTES.md');
      for (const f of [...seoFiles, 'og-cover.png']) if (existsSync(join(absOut, f))) zipItems.push(f);
      if (shots.length) zipItems.push('screenshots');
      execFileSync('zip', ['-r', '-q', '-X', zipPath, ...zipItems], { cwd: absOut, stdio: 'ignore' });
      zipBytes = statSync(zipPath).size;
      manifest.sizes.zip = zipBytes;
      manifest.sha256.zip = sha256(readFileSync(zipPath));
    } catch {
      manifest.sizes.zip = null; // zip недоступен — не критично, HTML+gz самодостаточны
    }
  }
  writeFileSync(join(absOut, RELEASE_MANIFEST), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  if (!quiet) {
    console.log('Релиз подготовлен: ' + outDir + '/');
    console.log(`  dist (без минификации): ${fmt(dist.bytes)}`);
    console.log(`  ${RELEASE_HTML}: ${fmt(htmlBuf.length)}  (−${pct(dist.bytes, htmlBuf.length)})`);
    console.log(`    JS ${fmt(relBuild.jsBytes)} · CSS ${fmt(relBuild.cssBytes)} · HTML ${fmt(relBuild.htmlBytes)}`);
    console.log(`  gzip: ${fmt(gzBuf.length)} (${pct(htmlBuf.length, gzBuf.length)} меньше HTML)`);
    if (zipBytes != null) console.log(`  zip: ${fmt(zipBytes)}`);
    console.log(`  sha256: ${htmlSha}`);
  }
  return manifest;
}

if (process.argv[1] && process.argv[1].endsWith('release.mjs')) {
  const args = process.argv.slice(2);
  const zip = !args.includes('--no-zip');
  const outArgIdx = args.indexOf('--out');
  const outDir = outArgIdx >= 0 && args[outArgIdx + 1] ? args[outArgIdx + 1] : FINAL_DIR;
  prepareRelease({ outDir, zip }).then((m) => {
    if (!(m.sizes.releaseHtml < m.sizes.distHtml)) { console.error('Ошибка: релизная сборка не меньше dist!'); process.exit(1); }
  }).catch((e) => { console.error(e); process.exit(1); });
}

export { sha256, fmt };
