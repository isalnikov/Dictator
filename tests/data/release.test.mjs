// Релизная сборка (T-081): final/ содержит минифицированный автономный HTML, gzip, zip и манифест.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const FINAL = fileURLToPath(new URL('../../final/', import.meta.url));
const HTML = join(FINAL, 'dictator_new_year_edition.html');
const GZ = `${HTML}.gz`;
const ZIP = join(FINAL, 'dictator_new_year_edition.zip');
const README = join(FINAL, 'README.txt');
const MANIFEST = join(FINAL, 'release.json');
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

test('final/: есть HTML, gzip, zip, README и release.json', () => {
  for (const f of [HTML, GZ, README, MANIFEST]) assert.ok(existsSync(f), `нет файла ${f}`);
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  assert.equal(manifest.name, 'DICTATOR: New Year Edition');
  assert.ok(manifest.version);
  if (manifest.sizes.zip != null) assert.ok(existsSync(ZIP), 'нет zip');
});

test('final HTML: автономный (без внешних ссылок), минифицирован, sha256 и размеры совпадают с манифестом', () => {
  const html = readFileSync(HTML, 'utf8');
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  assert.equal(Buffer.byteLength(html, 'utf8'), manifest.sizes.releaseHtml, 'размер HTML = манифест');
  assert.equal(statSync(HTML).size, manifest.sizes.releaseHtml);
  assert.equal(sha256(readFileSync(HTML)), manifest.sha256.html, 'sha256 HTML = манифест');
  assert.ok(/^<!doctype html>/i.test(html), 'есть doctype');
  assert.ok(html.includes('<style>') && html.includes('<script>'), 'инлайн CSS и JS');
  // автономность: никаких внешних ресурсов (скриптов, стилей, картинок, шрифтов, fetch)
  // внешние http(s)-URL допустимы только в SEO-метаданных (canonical/hreflang, og/twitter, JSON-LD, noscript-ссылки)
  assert.ok(!/<script[^>]+\bsrc=/.test(html), 'нет внешних script src');
  assert.ok(!/<link[^>]+rel=["']?stylesheet/.test(html), 'нет внешних stylesheet');
  assert.ok(!/<link[^>]+rel=["']?(?:preload|preconnect|dns-prefetch|icon|manifest)/.test(html) || !/<link[^>]+href=["']https?:/.test(html.replace(/<link[^>]+rel=["']?(?:canonical|alternate)[^>]*>/g, '')), 'нет внешних link-ресурсов, кроме SEO');
  assert.ok(!/<(?:img|iframe|audio|video|source|embed|object)[^>]+(?:src|data)=["']https?:/i.test(html), 'нет внешних медиа');
  assert.ok(!/url\(\s*["']?https?:/i.test(html), 'нет внешних URL в CSS');
  assert.ok(!/@import\s+(?:url\()?["']?https?:/i.test(html), 'нет @import');
  // все http(s)-ссылки в документе — только в метаданных/JSON-LD/noscript (не в исполняемом коде)
  const withoutMeta = html
    .replace(/<meta\b[^>]*>/gi, '')
    .replace(/<link\b[^>]*>/gi, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, '')
    .replace(/<noscript>[\s\S]*?<\/noscript>/gi, '');
  assert.ok(!/https?:\/\//.test(withoutMeta), 'в исполняемом коде нет внешних URL');
  // минификация: нет комментариев исходников и длинных отступов
  assert.ok(!html.includes('/* ===== '), 'CSS-комментарии удалены');
  assert.ok(!html.includes('<!--STYLES-->') && !html.includes('@@STYLES@@'), 'плейсхолдеры заменены');
  assert.ok(Buffer.byteLength(html) < manifest.sizes.distHtml, 'релиз меньше неминифицированного dist');
  assert.ok(Buffer.byteLength(html) <= 1400 * 1024, `релиз ≤ 1400 КБ (сейчас ${Buffer.byteLength(html)})`);
  assert.equal(manifest.sizes.savingsBytes, manifest.sizes.distHtml - manifest.sizes.releaseHtml);
  assert.ok(manifest.sizes.savingsPercent >= 15, 'экономия ≥ 15%');
});

test('gzip: распаковывается в тот же HTML, sha256 и размеры совпадают, gzip меньше HTML', () => {
  const htmlBuf = readFileSync(HTML);
  const gzBuf = readFileSync(GZ);
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  assert.equal(gzBuf.length, manifest.sizes.gzip);
  assert.equal(sha256(gzBuf), manifest.sha256.gzip);
  assert.ok(gzBuf.length < htmlBuf.length, 'gzip меньше HTML');
  assert.ok(manifest.sizes.gzipPercent < 100);
  assert.ok(gunzipSync(gzBuf).equals(htmlBuf), 'gunzip(gz) === HTML');
});

test('zip: архив содержит HTML и README, контрольная сумма совпадает с манифестом', () => {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  if (manifest.sizes.zip == null) return; // zip недоступен в системе — не блокер
  const zipBuf = readFileSync(ZIP);
  assert.equal(zipBuf.length, manifest.sizes.zip);
  assert.equal(sha256(zipBuf), manifest.sha256.zip);
  assert.equal(zipBuf[0], 0x50); assert.equal(zipBuf[1], 0x4b, 'PK-сигнатура zip');
  const s = zipBuf.toString('latin1');
  assert.ok(s.includes('dictator_new_year_edition.html'));
  assert.ok(s.includes('README.txt'));
  assert.ok(s.includes('RELEASE_NOTES.md'), 'в архиве есть релиз-ноты');
  assert.ok(s.includes('screenshots/01-select.png'), 'в архиве есть скриншоты');
});

test('релиз-ноты и скриншоты: RELEASE_NOTES.md с картинками интерфейса и геймплея в репозитории и final/', () => {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  const rootNotes = readFileSync(fileURLToPath(new URL('../../RELEASE_NOTES.md', import.meta.url)), 'utf8');
  const finalNotes = readFileSync(join(FINAL, 'RELEASE_NOTES.md'), 'utf8');
  assert.ok(rootNotes.includes(manifest.sha256.html), 'sha256 релиза указан в релиз-нотах');
  assert.ok(rootNotes.includes('final/screenshots/01-select.png'), 'в корневых нотах картинки из final/screenshots/');
  assert.ok(finalNotes.includes('screenshots/01-select.png'), 'в final/RELEASE_NOTES.md локальные пути к screenshots/');
  assert.ok(!finalNotes.includes('final/screenshots/'), 'в final/ нет путей final/screenshots/');
  for (const topic of ['интерфейс', 'геймплей', 'Секретн', 'Батька', 'Как запустить']) {
    assert.ok(rootNotes.toLowerCase().includes(topic.toLowerCase()), `раздел про «${topic}»`);
  }
  const shots = manifest.screenshots || [];
  assert.ok(shots.length >= 12, `скриншотов ≥ 12 (сейчас ${shots.length})`);
  for (const f of shots) {
    const p = join(FINAL, 'screenshots', f);
    assert.ok(existsSync(p) && statSync(p).size > 20 * 1024, `скриншот ${f} на месте и не пустой`);
    assert.ok(rootNotes.includes(`final/screenshots/${f}`), `скриншот ${f} показан в RELEASE_NOTES.md`);
  }
  for (const f of shots) assert.ok(finalNotes.includes(`screenshots/${f}`), `final/RELEASE_NOTES.md ссылается на ${f}`);
});

test('README.txt: размеры, sha256, секретные президенты и инструкция по пересборке', () => {
  const txt = readFileSync(README, 'utf8');
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  assert.ok(txt.includes(manifest.sha256.html), 'sha256 HTML в README');
  assert.ok(txt.includes(String(manifest.sizes.releaseHtml)));
  assert.ok(/Секретные президенты/.test(txt));
  assert.ok(/npm run release/.test(txt));
  assert.ok(txt.includes('?unlock=all'));
});
