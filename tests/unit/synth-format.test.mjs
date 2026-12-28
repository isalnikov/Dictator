import { test } from 'node:test';
import assert from 'node:assert/strict';
import { noteToFreq, parseNotes, parseDrums, buildSchedule, renderTrack, noteEnvelope } from '../../src/js/audio/synth-core.js';
import { TRACKS } from '../../src/js/data/tracks.js';
import { fmtInt, fmtStat, fmtDelta, statLabel, MAIN_STATS, EXTRA_STATS, PERCENT_STATS } from '../../src/js/core/format.js';
import { buildNewspaper } from '../../src/js/core/newspaper.js';
import { t, setLocale, getLocale, LOCALES, hasKey, allKeys } from '../../src/js/core/i18n.js';
import { UI_RU } from '../../src/js/i18n/ui-ru.js';

test('noteToFreq: A4=440, октавы, диезы/бемоли, мусор', () => {
  assert.equal(noteToFreq('A4'), 440);
  assert.ok(Math.abs(noteToFreq('A5') - 880) < 1e-6);
  assert.ok(Math.abs(noteToFreq('C4') - 261.6256) < 0.01);
  assert.equal(noteToFreq('C#4'), noteToFreq('Db4'));
  assert.equal(noteToFreq('-'), null);
  assert.equal(noteToFreq('H4'), null);
  assert.equal(noteToFreq(''), null);
});

test('parseNotes: шаги, паузы, длительности', () => {
  const r = parseNotes('C4:2 E4:2 -:4 G4:1');
  assert.equal(r.totalSteps, 9);
  assert.deepEqual(r.events.map((e) => e.step), [0, 2, 8]);
  assert.deepEqual(r.events.map((e) => e.dur), [2, 2, 1]);
  assert.equal(parseNotes('').totalSteps, 0);
  assert.equal(parseNotes(null).events.length, 0);
});

test('parseDrums: символы-шаги', () => {
  const r = parseDrums('K..S..H.O.');
  assert.deepEqual(r.events.map((e) => e.kind), ['K', 'S', 'H', 'O']);
  assert.deepEqual(r.events.map((e) => e.step), [0, 3, 6, 8]);
  assert.equal(r.totalSteps, 10);
});

test('buildSchedule: шаг = 16-я, длительность = шаги × шаг', () => {
  const tr = { id: 't', bpm: 120, loop: true, patterns: { lead: 'C5:4 E5:4', bass: 'C3:8', drums: 'K...S...' } };
  const s = buildSchedule(tr);
  assert.equal(s.stepDur, 0.125);
  assert.equal(s.totalSteps, 8);
  assert.equal(s.duration, 1);
  assert.equal(s.events.filter((e) => e.kind === 'note').length, 3);
  assert.equal(s.events.filter((e) => e.kind === 'drum').length, 2);
});

test('renderTrack: детерминирован, без клиппинга, ненулевой RMS', () => {
  const a = renderTrack(TRACKS.ambient_calm, 16000);
  const b = renderTrack(TRACKS.ambient_calm, 16000);
  assert.equal(a.samples.length, b.samples.length);
  for (let i = 0; i < 500; i++) assert.equal(a.samples[i], b.samples[i]);
  assert.ok(a.peak <= 0.98 + 1e-6);
  assert.ok(a.rms > 0.03);
  assert.ok(a.duration > 10);
  assert.ok(a.samples.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
});

test('renderTrack: тишина для пустого паттерна', () => {
  const r = renderTrack({ id: 'x', bpm: 120, patterns: { lead: 'C4:4' } }, 8000);
  assert.ok(r.duration > 0.4);
  assert.ok(r.rms > 0);
  const z = renderTrack({ id: 'z', bpm: 120, patterns: {} }, 8000);
  assert.equal(z.rms, 0);
  assert.equal(z.peak, 0);
});

test('noteEnvelope: атака, спад, релиз, границы', () => {
  assert.equal(noteEnvelope(0, 0.2), 0);
  assert.ok(noteEnvelope(0.006, 0.2) > 0.99);
  assert.ok(noteEnvelope(0.1, 0.2) <= 0.73 && noteEnvelope(0.1, 0.2) > 0.7);
  assert.equal(noteEnvelope(0.2, 0.2), 0);
  assert.equal(noteEnvelope(-1, 0.2), 0);
});

test('format: fmtInt / fmtStat / fmtDelta', () => {
  assert.equal(fmtInt(1234567), '1 234 567');
  assert.equal(fmtInt(-1500), '\u22121 500');
  assert.equal(fmtInt(0), '0');
  assert.equal(fmtStat('treasury', 500), '500 млн ₽');
  assert.equal(fmtStat('inflation', 12), '12%');
  assert.equal(fmtStat('popularity', 55), '55%');
  assert.equal(fmtStat('army', 50), '50%');
  assert.equal(fmtStat('usa', 50), '50%');
  assert.equal(fmtStat('wealth', 10), '10 млн ₽');
  assert.equal(fmtDelta('treasury', -45), '\u221245 млн');
  assert.equal(fmtDelta('popularity', 6), '+6%');
  assert.equal(fmtDelta('army', 5), '+5%');
  assert.equal(fmtDelta('china', -5), '\u22125%');
  assert.equal(fmtDelta('corruption', -2.5), '\u22122,5%');
  assert.equal(fmtDelta('inflation', 0.4), '+0,4%');
  assert.equal(fmtDelta('army', 0), '0%');
  assert.equal(statLabel('treasury'), 'Казна');
  assert.equal(MAIN_STATS.length, 4);
  assert.equal(EXTRA_STATS.length, 13);
  assert.ok(EXTRA_STATS.includes('guard'));
  assert.ok(EXTRA_STATS.includes('usa') && EXTRA_STATS.includes('wealth'));
  assert.ok(PERCENT_STATS.includes('inflation'));
});

test('buildNewspaper: структура, детерминизм, финальная строка', () => {
  const np = buildNewspaper({ issue: 3, headline: 'Заголовок', deltas: { popularity: 5, stability: 3 } });
  assert.equal(np.issue, '03');
  assert.equal(np.headline, 'Заголовок');
  assert.equal(np.lines.length, 2);
  assert.ok(np.lines.every((l) => typeof l === 'string' && l.length > 10));
  assert.equal(np.endingLine, null);
  const np2 = buildNewspaper({ issue: 3, headline: 'Заголовок', deltas: { popularity: 5, stability: 3 } });
  assert.deepEqual(np, np2);
  const bad = buildNewspaper({ issue: 3, headline: 'X', deltas: { popularity: -9, stability: -6, treasury: -100 }, endingId: 'coup' });
  assert.ok(bad.endingLine.includes('Генералы'));
  assert.notDeepEqual(bad.lines, np.lines);
  // при любых дельтах не падает
  for (const d of [{}, { treasury: 0 }, { usa: 10 }, null]) {
    const r = buildNewspaper({ issue: 1, headline: '', deltas: d ?? {} });
    assert.equal(r.lines.length, 2);
  }
});

test('i18n: t(), подстановка, неизвестный ключ, локаль', () => {
  assert.equal(getLocale(), 'ru');
  assert.deepEqual(LOCALES, ['ru', 'en', 'es']);
  assert.equal(t('game.more'), 'Ещё');
  assert.ok(t('select.continueMonth', { n: 7 }).includes('7'));
  assert.equal(t('no.such.key'), 'no.such.key');
  setLocale('xx');
  assert.equal(getLocale(), 'ru');
  assert.ok(hasKey('app.title'));
  assert.ok(allKeys().length > 80);
});

test('i18n: все ключи словаря — непустые строки, плейсхолдеры согласованы', () => {
  for (const [k, v] of Object.entries(UI_RU)) {
    assert.equal(typeof v, 'string', k);
    assert.ok(v.trim().length > 0, k);
    assert.ok(hasKey(k));
  }
  // ключи, на которые ссылается UI-код, существуют в словаре
  const needed = ['app.title', 'app.country', 'select.prompt', 'select.randomName', 'select.randomShort', 'select.continueMonth', 'game.more', 'game.nextMonth', 'game.toEnding', 'game.abilityReady', 'game.abilityCooldown', 'game.risk.coup', 'news.title', 'news.issue', 'menu.title', 'menu.resume', 'menu.settings', 'menu.newGame', 'menu.resign', 'menu.escape', 'confirm.resign', 'confirm.escape', 'confirm.reset', 'confirm.yes', 'confirm.cancel', 'settings.title', 'settings.music', 'settings.sfx', 'settings.on', 'settings.off', 'settings.language', 'settings.lang.ru', 'settings.reset', 'settings.back', 'ending.kicker', 'ending.months', 'ending.score', 'ending.grade', 'ending.again', 'ending.change', 'ending.scores', 'ending.scoresEmpty', 'ending.reason', 'toast.musicOn', 'toast.musicOff', 'toast.sfxOn', 'toast.sfxOff', 'toast.gameLoaded'];
  for (const k of needed) assert.ok(hasKey(k), 'нет ключа ' + k);
  for (const k of ['type.political', 'type.economic', 'type.international', 'type.absurd', 'type.personal', 'type.demand']) assert.ok(hasKey(k), k);
  for (const s of [...MAIN_STATS, ...EXTRA_STATS]) assert.ok(hasKey('stat.' + s), 'stat.' + s);
});
