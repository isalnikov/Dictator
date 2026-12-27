import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gradeFor, scoreBreakdown, nicknameFor, buildResult } from '../../src/js/core/scoring.js';
import * as save from '../../src/js/core/save.js';
import { createInitialState } from '../../src/js/core/state.js';
import { ENDINGS } from '../../src/js/data/endings.js';

export function memStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    _map: m,
  };
}

test('gradeFor: пороги оценок', () => {
  assert.equal(gradeFor(0), 'D');
  assert.equal(gradeFor(249), 'D');
  assert.equal(gradeFor(250), 'C');
  assert.equal(gradeFor(449), 'C');
  assert.equal(gradeFor(450), 'B');
  assert.equal(gradeFor(699), 'B');
  assert.equal(gradeFor(700), 'A');
  assert.equal(gradeFor(999), 'A');
  assert.equal(gradeFor(1000), 'S');
});

test('scoreBreakdown: сумма частей = total, бонусы за переизбрание/амбицию', () => {
  const st = createInitialState('trump', 'sc');
  st.month = 12; st.stats.wealth = 30; st.stats.treasury = 250; st.counters.promisesKept = 3;
  const p = scoreBreakdown(st, 'coup');
  assert.equal(p.months, 180); // 12 мес × 15 очков
  assert.equal(p.ending, 0);
  assert.equal(p.wealth, 30);
  assert.equal(p.treasury, 25);
  assert.equal(p.promises, 15);
  assert.equal(p.total, 180 + 0 + 30 + 25 + 15);
  assert.equal(scoreBreakdown(st, 'reelection').ending, 400);
  assert.equal(scoreBreakdown(st, 'ambition').ending, 150);
  // отрицательные казна/богатство не уменьшают счёт
  st.stats.treasury = -400; st.stats.wealth = -5;
  const q = scoreBreakdown(st, 'coup');
  assert.equal(q.wealth, 0);
  assert.equal(q.treasury, 0);
});

test('nicknameFor: римский номер по концовке и эпитет', () => {
  const st = createInitialState('trump', 'n');
  const nick = nicknameFor(st, 'reelection');
  assert.match(nick, /^Дональд [IVX]+ «Великий»$/);
  const nick2 = nicknameFor(st, 'coup');
  assert.match(nick2, /«Низложенный»$/);
  assert.notEqual(nick, nick2);
  // у каждой концовки есть эпитет
  for (const e of ENDINGS) {
    assert.ok(e.epithet && e.epithet.length > 2);
    assert.ok(e.music && e.title && e.text && e.tone);
  }
});

test('buildResult: полная структура итога', () => {
  const st = createInitialState('homer', 'b');
  st.month = 7;
  const r = buildResult(st, 'revolution');
  assert.equal(r.endingId, 'revolution');
  assert.equal(r.months, 7);
  assert.ok(r.score > 0);
  assert.ok(typeof r.grade === 'string');
  assert.ok(r.nickname.includes('Гомер'));
  assert.equal(r.stats.popularity, st.stats.popularity);
  assert.equal(r.counters.choices, 0);
});

test('save/load: круговая совместимость состояния', () => {
  const storage = memStorage();
  const st = createInitialState('putin', 'save');
  st.month = 5; st.stats.treasury = 321; st.pending.push({ due: 8, effects: { popularity: -5 }, text: 'x', src: 't' });
  assert.equal(save.saveGame(storage, st), true);
  const loaded = save.loadGame(storage);
  assert.deepEqual(loaded, st);
});

test('loadGame: битый JSON, неверная версия, отсутствие ключа → null', () => {
  const storage = memStorage();
  assert.equal(save.loadGame(storage), null);
  storage.setItem(save.SAVE_KEY, '{broken json');
  assert.equal(save.loadGame(storage), null);
  storage.setItem(save.SAVE_KEY, JSON.stringify({ v: 999, charId: 'obama', month: 1, stats: {}, pending: [], log: [] }));
  assert.equal(save.loadGame(storage), null);
  storage.setItem(save.SAVE_KEY, JSON.stringify({ v: 1, charId: 'obama', month: 1, stats: { treasury: 'NaN', popularity: 1, stability: 1, economy: 1 }, pending: [], log: [] }));
  assert.equal(save.loadGame(storage), null);
});

test('clearSave / resetAll', () => {
  const storage = memStorage();
  const st = createInitialState('obama', 'c');
  save.saveGame(storage, st);
  save.addScore(storage, { key: 'k1', score: 100 });
  save.clearSave(storage);
  assert.equal(save.loadGame(storage), null);
  assert.equal(save.getScores(storage).length, 1);
  save.resetAll(storage);
  assert.equal(save.getScores(storage).length, 0);
});

test('rekordы: сортировка по убыванию и лимит 10', () => {
  const storage = memStorage();
  for (let i = 0; i < 15; i++) save.addScore(storage, { key: 'k' + i, score: i * 10, nickname: 'n' + i });
  const top = save.getScores(storage);
  assert.equal(top.length, 10);
  assert.equal(top[0].score, 140);
  assert.equal(top[9].score, 50);
});

test('настройки: значения по умолчанию, сохранение и слияние', () => {
  const storage = memStorage();
  const d = save.loadSettings(storage);
  assert.equal(d.musicOn, true);
  assert.equal(d.sfxOn, true);
  assert.equal(d.locale, 'ru');
  save.saveSettings(storage, { musicOn: false, musicVolume: 0.3 });
  const s = save.loadSettings(storage);
  assert.equal(s.musicOn, false);
  assert.equal(s.musicVolume, 0.3);
  assert.equal(s.sfxOn, true);
  storage.setItem(save.SETTINGS_KEY, 'not json');
  assert.equal(save.loadSettings(storage).musicOn, true);
});
