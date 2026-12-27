import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Rng, hashSeed } from '../../src/js/core/rng.js';
import { applyEffects, clampStat, mergeDeltas, softCapFactor, STAT_LIMITS, ALL_STATS } from '../../src/js/core/effects.js';

test('Rng детерминирован по seed', () => {
  const a = new Rng(42), b = new Rng(42);
  const seqA = Array.from({ length: 20 }, () => a.next());
  const seqB = Array.from({ length: 20 }, () => b.next());
  assert.deepEqual(seqA, seqB);
  assert.ok(seqA.every((x) => x >= 0 && x < 1));
  const c = new Rng(43);
  assert.notEqual(c.next(), seqA[0]);
});

test('Rng: int/chance/pick/weighted края', () => {
  const r = new Rng(7);
  for (let i = 0; i < 100; i++) {
    const v = r.int(5);
    assert.ok(Number.isInteger(v) && v >= 0 && v < 5);
  }
  assert.equal(r.int(0), 0);
  assert.equal(r.pick([]), undefined);
  assert.equal(r.pick(['x']), 'x');
  assert.equal(r.weighted([], () => 1), null);
  assert.equal(r.weighted([{ id: 'a' }], () => 0)?.id, 'a');
  const items = [{ id: 'a', w: 0 }, { id: 'b', w: 5 }];
  for (let i = 0; i < 30; i++) assert.equal(r.weighted(items, (x) => x.w).id, 'b');
});

test('hashSeed стабилен и различает строки', () => {
  assert.equal(hashSeed('abc'), hashSeed('abc'));
  assert.notEqual(hashSeed('abc'), hashSeed('abd'));
  assert.ok(Number.isInteger(hashSeed('abc')));
});

test('clampStat: границы и NaN', () => {
  assert.equal(clampStat('popularity', 150), 100);
  assert.equal(clampStat('popularity', -50), 0);
  assert.equal(clampStat('treasury', -99999), -9999);
  assert.equal(clampStat('inflation', NaN), 0);
  for (const k of ALL_STATS) assert.ok(Array.isArray(STAT_LIMITS[k]) && STAT_LIMITS[k].length === 2);
});

test('applyEffects применяет дельты, клампит и возвращает фактические изменения', () => {
  const state = { stats: { popularity: 95, treasury: 100, inflation: 10, corruption: 50 } };
  const applied = applyEffects(state, { popularity: 20, treasury: -30, inflation: 2.5, unknown: 5, corruption: -100 });
  // софт-кап: при популярности 95 рост ×0.2 → 95 + 4 = 99
  assert.equal(state.stats.popularity, 99);
  assert.equal(applied.popularity, 4);
  assert.equal(state.stats.treasury, 70);
  assert.equal(applied.treasury, -30);
  assert.equal(state.stats.inflation, 12.5);
  assert.equal(state.stats.corruption, 0);
  assert.equal(applied.corruption, -50);
  assert.equal('unknown' in applied, false);
  assert.equal('unknown' in state.stats, false);
});

test('applyEffects: пустые/нулевые/NaN эффекты безопасны', () => {
  const state = { stats: { popularity: 50 } };
  assert.deepEqual(applyEffects(state, null), {});
  assert.deepEqual(applyEffects(state, {}), {});
  assert.deepEqual(applyEffects(state, { popularity: 0, stability: NaN, foo: 1 }), {});
  assert.equal(state.stats.popularity, 50);
});

test('applyEffects применяет частичные дельты без потери точности', () => {
  const state = { stats: { inflation: 12 } };
  const d = applyEffects(state, { inflation: 0.4 });
  assert.equal(state.stats.inflation, 12.4);
  assert.equal(d.inflation, 0.4);
});

test('mergeDeltas складывает и чистит нули/NaN', () => {
  assert.deepEqual(mergeDeltas({ popularity: 2, treasury: -10 }, null, { popularity: -2, stability: 3 }, { x: NaN }), { popularity: 0, treasury: -10, stability: 3 });
});

test('софт-кап: чем выше показатель, тем труднее его поднять; минусы, деньги и инфляция/коррупция — без капа', () => {
  assert.equal(softCapFactor(40), 1);
  assert.equal(softCapFactor(50), 0.75);
  assert.equal(softCapFactor(64.9), 0.75);
  assert.equal(softCapFactor(65), 0.45);
  assert.equal(softCapFactor(79.9), 0.45);
  assert.equal(softCapFactor(80), 0.2);
  const st = { stats: { popularity: 70, treasury: 100, inflation: 10, corruption: 20, army: 85 } };
  const d = applyEffects(st, { popularity: 10, treasury: 50, inflation: 5, corruption: 5, army: 10 });
  assert.equal(st.stats.popularity, 74.5); // 10 × 0.45
  assert.equal(d.popularity, 4.5);
  assert.equal(st.stats.army, 87); // 10 × 0.2
  assert.equal(st.stats.treasury, 150);
  assert.equal(st.stats.inflation, 15);
  assert.equal(st.stats.corruption, 25);
  // отрицательные дельты не режутся софт-капом
  const st2 = { stats: { popularity: 90 } };
  assert.equal(applyEffects(st2, { popularity: -15 }).popularity, -15);
  assert.equal(st2.stats.popularity, 75);
});
