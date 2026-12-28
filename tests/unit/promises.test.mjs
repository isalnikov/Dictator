// Учёт «обещаний» в chooseOption: крупный положительный рост стабильности (≥5)
// или популярности (≥7) считается выполненным обещанием; падениеpopularности — нет.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../../src/js/core/engine.js';
import { createInitialState } from '../../src/js/core/state.js';
import { EVENTS } from '../../src/js/data/events/index.js';
import { scoreBreakdown } from '../../src/js/core/scoring.js';

function findOption(pred) {
  for (const ev of EVENTS) {
    const idx = ev.options.findIndex((o) => pred(o.effects || {}));
    if (idx >= 0) return { ev, idx };
  }
  return null;
}

function choose(seed, found, tweak) {
  const st = createInitialState('obama', seed);
  st.current = { id: found.ev.id };
  st.phase = 'event';
  if (tweak) tweak(st);
  const out = engine.chooseOption(st, found.idx);
  assert.ok(out, 'chooseOption вернул outcome');
  return st;
}

test('обещания: рост только популярности (≥7) засчитывается', () => {
  const found = findOption((e) => (e.popularity || 0) >= 7 && e.stability === undefined);
  assert.ok(found, 'в данных есть вариант с ростом только популярности');
  const st = choose('prom-pop', found);
  assert.equal(st.counters.promisesKept, 1, `${found.ev.id}[${found.idx}]: ${JSON.stringify(found.ev.options[found.idx].effects)}`);
});

test('обещания: малый рост стабильности + сильное падение популярности НЕ засчитывается', () => {
  const found = findOption((e) => (e.stability || 0) > 0 && (e.stability || 0) < 5 && (e.popularity || 0) <= -7);
  assert.ok(found, 'в данных есть вариант stability 1..4 и popularity <= -7');
  const st = choose('prom-trap', found);
  assert.equal(st.counters.promisesKept, 0, 'падение популярности не должно давать обещание через Math.abs: ' + JSON.stringify(found.ev.options[found.idx].effects));
});

test('обещания: сильное падение популярности при положительной, но небольшой стабильности не считается', () => {
  const found = findOption((e) => (e.popularity || 0) <= -7 && (e.stability || 0) > 0 && (e.stability || 0) < 5);
  assert.ok(found);
  const st = choose('prom-trap2', found);
  assert.equal(st.counters.promisesKept, 0);
});

test('обещания: крупный рост стабильности (≥5) засчитывается, даже если популярность упала', () => {
  const found = findOption((e) => (e.stability || 0) >= 5 && (e.popularity || 0) < 0);
  assert.ok(found, 'есть вариант stability >=5 с падением популярности');
  const st = choose('prom-stab', found);
  assert.equal(st.counters.promisesKept, 1, JSON.stringify(found.ev.options[found.idx].effects));
});

test('обещания: отрицательная стабильность и отрицательная популярность не засчитываются', () => {
  const found = findOption((e) => (e.stability || 0) <= -5 || (e.popularity || 0) <= -7);
  assert.ok(found);
  const st = choose('prom-neg', found);
  assert.equal(st.counters.promisesKept, 0);
});

test('обещания: прибавка к очкам — 5 за каждое обещание', () => {
  const found = findOption((e) => (e.popularity || 0) >= 7 && e.stability === undefined);
  const st = choose('prom-score', found);
  assert.equal(scoreBreakdown(st, 'reelection').promises, 5);
});

test('обещания: если показатель уже на 100, фактического роста нет — не засчитываем', () => {
  const found = findOption((e) => (e.stability || 0) >= 5 && e.popularity === undefined);
  if (!found) return;
  const st = choose('prom-cap', found, (s) => { s.stats.stability = 100; });
  assert.equal(st.counters.promisesKept, 0, 'на потолке 100 роста стабильности нет');
});
