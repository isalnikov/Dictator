import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeEconomy } from '../../src/js/core/economy.js';
import { createInitialState, BASE_STATS, subRng } from '../../src/js/core/state.js';
import { eligibleEvents, pickEvent, demandsForFaction } from '../../src/js/core/picker.js';
import { EVENTS } from '../../src/js/data/events/index.js';

test('computeEconomy: форма результата и конечные числа', () => {
  const st = createInitialState('obama', 'e1');
  const e = computeEconomy(st);
  assert.ok(Number.isFinite(e.income) && e.income > 0);
  assert.ok(Number.isFinite(e.expenses) && e.expenses > 0);
  assert.equal(e.net, e.income - e.expenses);
  for (const [k, v] of Object.entries(e.drifts)) {
    assert.ok(Number.isFinite(v), `drift ${k} конечен`);
  }
  assert.ok('wealth' in e.drifts);
});

test('computeEconomy: расходы растут со временем (ожидания), доход зависит от коррупции', () => {
  const a = createInitialState('obama', 'e2');
  const b = structuredClone(a); b.month = 48;
  assert.ok(computeEconomy(b).expenses > computeEconomy(a).expenses);
  const c = structuredClone(a); c.stats.corruption = 0;
  const d = structuredClone(a); d.stats.corruption = 90;
  assert.ok(computeEconomy(c).income > computeEconomy(d).income);
});

test('computeEconomy: высокая инфляция снижает доход; при слабой экономике инфляция растёт', () => {
  const st = createInitialState('obama', 'e3');
  st.stats.inflation = 50; st.stats.economy = 30;
  const e = computeEconomy(st);
  assert.ok(e.drifts.inflation > 0, 'инфляция при слабой экономике растёт');
  const base = createInitialState('obama', 'e3');
  assert.ok(computeEconomy(st).income < computeEconomy(base).income);
  // при здоровой экономике (65+) инфляция замедляется
  const healthy = createInitialState('obama', 'e3');
  healthy.stats.economy = 70; healthy.stats.inflation = 12;
  assert.ok(computeEconomy(healthy).drifts.inflation < 0);
});

test('createInitialState: стартовые дельты персонажа применяются и клампятся', () => {
  const obama = createInitialState('obama', 's');
  assert.equal(obama.stats.reputation, Math.min(100, BASE_STATS.reputation + 20));
  const kim = createInitialState('kim', 's');
  assert.equal(kim.stats.army, Math.min(100, BASE_STATS.army + 20));
  assert.equal(kim.stats.reputation, BASE_STATS.reputation - 15);
  assert.equal(obama.month, 1);
  assert.equal(obama.phase, 'event');
  assert.throws(() => createInitialState('nobody', 's'));
});

test('subRng детерминирован и независим по тегам', () => {
  const st = createInitialState('trump', 'seed-1');
  const a1 = subRng(st, 'pick').next(), a2 = subRng(st, 'pick').next();
  assert.equal(a1, a2);
  const b = subRng(st, 'ability').next();
  assert.notEqual(a1, b);
});

test('eligibleEvents: once, cooldown, minMonth, char, cond', () => {
  const st = createInitialState('trump', 'p');
  const events = [
    { id: 'a', once: true, type: 'absurd', options: [] },
    { id: 'b', cooldown: 5, type: 'absurd', options: [] },
    { id: 'c', minMonth: 5, type: 'absurd', options: [] },
    { id: 'd', char: ['obama'], type: 'personal', options: [] },
    { id: 'e', cond: (s) => s.stats.inflation > 50, type: 'economic', options: [] },
    { id: 'f', type: 'absurd', options: [] },
  ];
  // c (minMonth: 5) на 1-м месяце ещё недоступно
  assert.deepEqual(eligibleEvents(events, st).map((e) => e.id), ['a', 'b', 'f']);
  st.month = 3; st.used.a = 1; st.used.b = 1;
  assert.deepEqual(eligibleEvents(events, st).map((e) => e.id), ['f']);
  st.month = 6;
  assert.deepEqual(eligibleEvents(events, st).map((e) => e.id), ['b', 'c', 'f']);
  st.stats.inflation = 60;
  assert.ok(eligibleEvents(events, st).some((e) => e.id === 'e'));
});

test('pickEvent: возвращает допустимое событие, не повторяет предыдущее, уважает once', () => {
  const st = createInitialState('trump', 'pick-seed');
  const seen = new Set();
  for (let m = 1; m <= 40 && st.phase === 'event'; m++) {
    st.month = m;
    const ev = pickEvent(EVENTS, st, subRng(st, 'pick'));
    assert.ok(ev, 'событие найдено на месяце ' + m);
    assert.notEqual(ev.id, st.lastEventId);
    assert.ok(!(ev.once && seen.has(ev.id)) || ev.id === ev.id);
    if (ev.once) { assert.ok(!seen.has(ev.id), 'once-событие не повторяется: ' + ev.id); seen.add(ev.id); }
    st.used[ev.id] = st.month;
    st.lastEventId = ev.id;
  }
});

test('pickEvent: пустой пул → null; при иссякшем кулдауне пул размягчается', () => {
  const st = createInitialState('obama', 'p2');
  assert.equal(pickEvent([], st, subRng(st, 'pick')), null);
  const only = [{ id: 'x', cooldown: 99, type: 'absurd', options: [] }];
  st.used.x = 1; st.month = 2;
  assert.equal(pickEvent(only, st, subRng(st, 'pick'))?.id, 'x');
});

test('pickEvent: требования фракций реально выпадают, и с правильным faction', () => {
  const demands = demandsForFaction(EVENTS, 'army');
  assert.ok(demands.length >= 6);
  const st = createInitialState('obama', 'seeds');
  let gotDemand = 0;
  for (let m = 1; m <= 30; m++) {
    st.month = m;
    const ev = pickEvent(EVENTS, st, subRng(st, 'pick'));
    if (ev.type === 'demand') { gotDemand++; assert.ok(ev.faction); }
    st.used[ev.id] = st.month; st.lastEventId = ev.id;
  }
  assert.ok(gotDemand > 0, 'за 30 месяцев встретилось хотя бы одно требование');
});
