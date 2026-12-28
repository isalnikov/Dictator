// Усталость избирателей (economy.js): точная формула дрейфов и единый срок партии.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fatigueDrifts, computeEconomy } from '../../src/js/core/economy.js';
import { createInitialState, TERM_MONTHS } from '../../src/js/core/state.js';
import { GAME_META } from '../../src/js/game-meta.js';

test('усталость: формула совпадает с заявленной в коде (месяцы 6, 7, 24, 48)', () => {
  assert.deepEqual(fatigueDrifts(6), { popularity: 0, stability: 0 });
  assert.deepEqual(fatigueDrifts(7), { popularity: -1.59, stability: -0.67 });
  assert.deepEqual(fatigueDrifts(24), { popularity: -3.16, stability: -1.79 });
  assert.deepEqual(fatigueDrifts(48), { popularity: -5.36, stability: -3.37 });
  assert.deepEqual(fatigueDrifts(6, 10), { popularity: 0, stability: 0 });
  assert.deepEqual(fatigueDrifts(11, 10), { popularity: -1.59, stability: -0.67 });
});

test('усталость: computeEconomy применяет её к популярности и стабильности', () => {
  const st = createInitialState('obama', 'fat-econ');
  Object.assign(st.stats, { popularity: 50, stability: 50, economy: 50, inflation: 15, media: 50, army: 50, reputation: 50 });
  st.month = 6;
  let d = computeEconomy(st).drifts;
  assert.equal(d.popularity, 0);
  assert.equal(d.stability, 0);
  st.month = 24;
  d = computeEconomy(st).drifts;
  assert.equal(d.popularity, -3.16);
  assert.equal(d.stability, -1.79);
  st.month = 48;
  d = computeEconomy(st).drifts;
  assert.equal(d.popularity, -5.36);
  assert.equal(d.stability, -3.37);
});

test('усталость: Картман начинает позже (fatigueStart=10), пассивка +0.1 поп./+0.75 стаб.', () => {
  const st = createInitialState('cartman', 'fat-cart');
  Object.assign(st.stats, { popularity: 50, stability: 50, economy: 50, inflation: 15, media: 50, army: 50, reputation: 50 });
  st.month = 10;
  let d = computeEconomy(st).drifts;
  assert.equal(d.popularity, 0.1);
  assert.equal(d.stability, 0.75);
  st.month = 11;
  d = computeEconomy(st).drifts;
  assert.equal(d.popularity, -1.49);
  assert.equal(d.stability, 0.08);
});

test('единый источник срока: TERM_MONTHS = GAME_META.termMonths = 48', () => {
  assert.equal(TERM_MONTHS, 48);
  assert.equal(GAME_META.termMonths, 48);
  assert.equal(GAME_META.termYears, 4);
  assert.equal(TERM_MONTHS, GAME_META.termMonths);
});
