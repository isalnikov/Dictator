// Дополнительные тесты ветвей: ошибки хранилища, краевые пути движка.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../../src/js/core/engine.js';
import * as save from '../../src/js/core/save.js';
import { createInitialState } from '../../src/js/core/state.js';
import { EVENTS, EVENT_BY_ID } from '../../src/js/data/events/index.js';

const brokenStorage = {
  getItem() { throw new Error('storage disabled'); },
  setItem() { throw new Error('quota'); },
  removeItem() { throw new Error('nope'); },
};

test('save: сломанное/недоступное хранилище не роняет приложение', () => {
  assert.equal(save.saveGame(brokenStorage, createInitialState('obama', 'x')), false);
  assert.equal(save.saveGame(null, createInitialState('obama', 'x')), false);
  assert.equal(save.saveGame(brokenStorage, null), false);
  assert.equal(save.loadGame(brokenStorage), null);
  assert.equal(save.loadGame(null), null);
  assert.doesNotThrow(() => save.clearSave(brokenStorage));
  assert.doesNotThrow(() => save.clearSave(null));
  assert.deepEqual(save.getScores(brokenStorage), []);
  assert.deepEqual(save.getScores(null), []);
  const top = save.addScore(brokenStorage, { key: 'a', score: 10 });
  assert.equal(top.length, 1);
  assert.equal(save.loadSettings(brokenStorage).musicOn, true);
  assert.doesNotThrow(() => save.saveSettings(brokenStorage, { musicOn: false }));
  assert.doesNotThrow(() => save.resetAll(brokenStorage));
});

test('save: getScores игнорирует не-массив; addScore терпит записи без score', () => {
  const m = new Map([['dictator_ny_scores_v1', JSON.stringify({ not: 'array' })]]);
  const storage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  assert.deepEqual(save.getScores(storage), []);
  save.addScore(storage, { key: 'x' });
  save.addScore(storage, { key: 'y', score: 50 });
  const list = save.getScores(storage);
  assert.equal(list.length, 2);
  assert.equal(list[0].score, 50);
});

test('engine: способность у неизвестного персонажа', () => {
  const st = createInitialState('obama', 'x');
  st.charId = 'ghost';
  const r = engine.useAbility(st);
  assert.equal(r.ok, false);
  assert.match(r.reason, /нет способности/);
  assert.equal(engine.abilityCooldownLeft(st), 0);
});

test('engine: способность может сама привести к концовке', () => {
  const st = createInitialState('homer', 'x');
  st.stats.army = 8; // coup-порог ≤ 10; способность Гомера армию не меняет
  st.current = { id: EVENTS[0].id };
  st.phase = 'event';
  const r = engine.useAbility(st);
  assert.equal(r.ok, true);
  assert.equal(r.endingId, 'coup');
  assert.equal(st.phase, 'ended');
  assert.equal(st.ending.id, 'coup');
});

test('engine: chooseOption при отсутствующем/неизвестном текущем событии', () => {
  const st = createInitialState('obama', 'x');
  st.phase = 'event';
  st.current = null;
  assert.equal(engine.chooseOption(st, 0), null);
  st.current = { id: 'ev_does_not_exist' };
  assert.equal(engine.chooseOption(st, 0), null);
  st.current = { id: EVENTS[0].id };
  assert.equal(engine.chooseOption(st, -1), null);
  assert.equal(st.phase, 'event');
});

test('engine: nextMonth/resign/escape в завершённой партии — идемпотентны', () => {
  const st = engine.startGame('obama', 'x');
  engine.resign(st);
  const snap = JSON.stringify(st);
  engine.nextMonth(st);
  engine.resign(st);
  engine.escape(st);
  assert.equal(JSON.stringify(st), snap);
});

test('engine: бегство с пустой/отрицательной казной — без «украденного»', () => {
  const st = engine.startGame('obama', 'x2');
  st.stats.treasury = -100;
  engine.escape(st);
  assert.equal(st.ending.id, 'escape');
  assert.match(st.ending.reason, /пустыми карманами/);
  const st2 = engine.startGame('obama', 'x3');
  st2.stats.treasury = 0; st2.stats.wealth = 10;
  engine.escape(st2);
  assert.equal(st2.stats.wealth, 10);
});

test('engine: обещания засчитываются при крупном росте стабильности', () => {
  let found = null;
  for (const ev of EVENTS) {
    const i = ev.options.findIndex((o) => (o.effects.stability || 0) >= 5);
    if (i >= 0) { found = { ev, i }; break; }
  }
  assert.ok(found, 'есть вариант с ростом стабильности ≥ 5');
  const st = createInitialState('obama', 'x4');
  st.current = { id: found.ev.id };
  st.phase = 'event';
  engine.chooseOption(st, found.i);
  assert.ok(st.counters.promisesKept >= 1);
});

test('engine: outcome хранит eventId/label/result/deltas/delayed', () => {
  const st = engine.startGame('obama', 'x5');
  const ev = engine.currentEvent(st);
  const out = engine.chooseOption(st, 0);
  assert.equal(out.eventId, ev.id);
  assert.equal(out.label, ev.options[0].label);
  assert.equal(out.result, ev.options[0].result ?? '');
  assert.ok(out.deltas && typeof out.deltas === 'object');
  assert.ok(Array.isArray(out.delayed));
  assert.equal(st.outcome, out);
  assert.ok(EVENT_BY_ID[out.eventId]);
});

test('engine: addLog ограничивает длину лога', () => {
  const st = createInitialState('obama', 'x6');
  for (let i = 0; i < 120; i++) engine.addLog(st, 'запись ' + i, 'info');
  assert.ok(st.log.length <= 60);
  assert.ok(st.log[st.log.length - 1].text.includes('119'));
});
