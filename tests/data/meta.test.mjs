// Единый источник срока партии и отсутствие противоречия 24/48 месяцев в метатегах, llms.txt и README.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GAME_META } from '../../src/js/game-meta.js';
import { renderMetaText } from '../../tools/build.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const html = readFileSync(root + 'dist/dictator_new_year_edition.html', 'utf8');
const head = html.slice(0, html.indexOf('</head>'));
const llms = readFileSync(root + 'llms.txt', 'utf8');

test('срок партии: HTML-метатеги, JSON-LD, FAQ, HowTo и noscript говорят 48 месяцев, не 24', () => {
  assert.equal(GAME_META.termMonths, 48);
  assert.equal(GAME_META.termYears, 4);
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(html), 'в dist не осталось плейсхолдеров');
  assert.match(head, /stay in power for 48 months/);
  assert.match(head, /survive 48 months of absurd decrees/);
  assert.match(head, /survive 48 months in power/);
  assert.match(head, /48-month single-player run/);
  assert.match(head, /A standard run lasts 48 months \(4 years\)/);
  assert.match(head, /Survive 48 months/);
  assert.match(head, /Win re-election every 48 months/);
  assert.ok(!/24 months/i.test(head), 'в head не должно быть устаревшего «24 months»');
  assert.ok(!/24-month/i.test(head), 'в head не должно быть устаревшего «24-month»');
  assert.ok(!/second 24-month term|second 48-month term/i.test(head), 'в FAQ нет несуществующего второго срока');
  const noscript = html.match(/<noscript>([\s\S]*?)<\/noscript>/)[1];
  assert.match(noscript, /survive 48 months in power/);
  assert.match(noscript, /every 48 months/);
  assert.ok(!/24 months/i.test(noscript));
});

test('llms.txt генерируется из src/llms.txt через GAME_META и говорит 48 месяцев', () => {
  const tpl = readFileSync(root + 'src/llms.txt', 'utf8');
  assert.ok(tpl.includes('{{TERM_MONTHS}}'));
  assert.equal(renderMetaText(tpl), llms, 'корневой llms.txt совпадает с отрендеренным шаблоном');
  assert.match(llms, /run of 48 monthly turns \(4 years/);
  assert.match(llms, /Survive 48 months/);
  assert.match(llms, /Run length: 48 months \(4 years\)/);
  assert.ok(!/24 monthly turns/i.test(llms));
  assert.ok(!/24-month run/i.test(llms));
  // газета: честно про первые 24 месяца без повторов и полный срок 48 месяцев
  assert.match(llms, /first 24 months of a run/);
  assert.match(llms, /after that the pool cycles/);
  assert.ok(!/does not repeat a line/i.test(llms));
});

test('README и релиз-ноты: срок 48 месяцев, газета без повторов только первые 24 месяца', () => {
  const readme = readFileSync(root + 'README.md', 'utf8');
  assert.match(readme, /Срок партии — 48 месяцев \(4 года\)/);
  assert.match(readme, /первые 24 месяца заметки не повторяются/);
  assert.match(readme, /полный срок игры — 48 месяцев/);
  assert.ok(!/за 24 месяца заметки не повторяются/.test(readme), 'нет старой формулировки про 24-месячную партию');
  const notes = readFileSync(root + 'RELEASE_NOTES.md', 'utf8');
  assert.match(notes, /полный срок игры — 48 месяцев/);
  assert.match(notes, /Продержитесь 48 месяцев/);
  assert.ok(!/24-месячная партия/.test(notes));
});

test('renderMetaText подставляет параметры из GAME_META', () => {
  assert.equal(renderMetaText('{{TERM_MONTHS}} / {{TERM_YEARS}} / {{NEWS_NO_REPEAT_MONTHS}}'), '48 / 4 / 24');
});
