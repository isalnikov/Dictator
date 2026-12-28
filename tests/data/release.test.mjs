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
  // автономность: никаких внешних скриптов, стилей и сетевых URL
  assert.ok(!/<script[^>]+\bsrc=/.test(html), 'нет внешних script src');
  assert.ok(!/<link[^>]+rel=["']?stylesheet/.test(html), 'нет внешних stylesheet');
  assert.ok(!/https?:\/\//.test(html), 'нет http(s)-ссылок в релизе');
  // минификация: нет комментариев исходников и длинных отступов
  assert.ok(!html.includes('/* ===== '), 'CSS-комментарии удалены');
  assert.ok(!html.includes('<!--STYLES-->') && !html.includes('@@STYLES@@'), 'плейсхолдеры заменены');
  assert.ok(Buffer.byteLength(html) < manifest.sizes.distHtml, 'релиз меньше неминифицированного dist');
  assert.ok(Buffer.byteLength(html) <= 700 * 1024, `релиз ≤ 700 КБ (сейчас ${Buffer.byteLength(html)})`);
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
