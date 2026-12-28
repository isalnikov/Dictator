// Партизанские рейды и нападения соседей: частота, оборона (силы + везение), отбитие/провал.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PARTISAN_BASE_CHANCE, NEIGHBOR_BASE_CHANCE,
  threatChances, resolveBattle, resolveThreat, resolveThreats,
} from '../../src/js/core/threats.js';
import { createInitialState } from '../../src/js/core/state.js';
import { Rng } from '../../src/js/core/rng.js';
import * as engine from '../../src/js/core/engine.js';

test('угрозы: базовые шансы и рост при слабости/плохих отношениях', () => {
  const st = createInitialState('obama', 'th-ch');
  const c = threatChances(st);
  assert.ok(Math.abs(c.partisans - PARTISAN_BASE_CHANCE) < 1e-9, String(c.partisans));
  assert.ok(Math.abs(c.neighbors - NEIGHBOR_BASE_CHANCE) < 1e-9, String(c.neighbors));
  assert.ok(c.partisans > 0 && c.partisans < 0.15);
  assert.ok(c.neighbors > 0 && c.neighbors < 0.15);
  // слабое государство: низкие стабильность/популярность/армия, плохие отношения, коррупция
  st.month = 30; st.stats.popularity = 10; st.stats.stability = 10; st.stats.army = 15;
  st.stats.corruption = 80; st.stats.usa = 10; st.stats.china = 10; st.stats.eu = 10;
  const w = threatChances(st);
  assert.ok(w.partisans > c.partisans * 2, `${w.partisans} > ${c.partisans}`);
  assert.ok(w.neighbors > c.neighbors * 2, `${w.neighbors} > ${c.neighbors}`);
  assert.ok(w.partisans <= 0.25 && w.neighbors <= 0.20);
});

test('бой: сумма сил (охрана+армия+спецслужбы/репутация) и немного везения', () => {
  const strong = createInitialState('obama', 'th-s');
  strong.month = 12; strong.stats.army = 85; strong.stats.guard = 75; strong.stats.services = 75; strong.stats.reputation = 70;
  const strongP = resolveBattle(strong, 'partisans', 0, 10);
  assert.equal(strongP.repelled, true, 'сильное государство отбивает партизан даже при среднем везении');
  assert.ok(strongP.defense > strongP.attack);
  const strongN = resolveBattle(strong, 'neighbors', 0, 10);
  assert.equal(strongN.repelled, true);

  const weak = createInitialState('obama', 'th-w');
  weak.month = 12; weak.stats.army = 15; weak.stats.guard = 10; weak.stats.services = 15; weak.stats.reputation = 20;
  const weakP = resolveBattle(weak, 'partisans', -10, 20);
  assert.equal(weakP.repelled, false, 'слабое государство проигрывает партизанам');
  const weakN = resolveBattle(weak, 'neighbors', -10, 20);
  assert.equal(weakN.repelled, false);

  // везение влияет: граница между победой и поражением
  const mid = createInitialState('obama', 'th-m');
  mid.month = 10; mid.stats.army = 55; mid.stats.guard = 40; mid.stats.services = 45; mid.stats.reputation = 50;
  const a = resolveBattle(mid, 'partisans', 10, 10);
  const b = resolveBattle(mid, 'partisans', -10, 10);
  assert.ok(a.defense - b.defense === 20, 'везение ±10 меняет силу обороны на 20');
  assert.equal(a.repelled || !b.repelled, true);
});

test('рейд/вторжение: отбитие даёт передышку и престиж, провал бьёт по стране', () => {
  const strong = createInitialState('obama', 'th-r1');
  strong.month = 12; strong.stats.army = 85; strong.stats.guard = 75; strong.stats.services = 75; strong.stats.reputation = 70;
  strong.stats.popularity = 40; strong.stats.stability = 40;
  let ev = null;
  for (let i = 0; i < 30 && !(ev && ev.repelled); i++) ev = resolveThreat(strong, 'partisans', new Rng(100 + i));
  assert.ok(ev && ev.repelled, 'сильные силы отбивают рейд');
  assert.ok(strong.log.some((l) => l.kind === 'threat' && /отбит/i.test(l.text)));
  assert.ok(strong.stats.reputation > 70, 'престиж вырос (репутация)');
  assert.equal(strong.counters.threatsRepelled, 1);

  const weak = createInitialState('obama', 'th-r2');
  weak.month = 12; weak.stats.army = 15; weak.stats.guard = 10; weak.stats.services = 15; weak.stats.reputation = 20;
  weak.stats.popularity = 40; weak.stats.stability = 40; weak.stats.treasury = 200;
  let ev2 = null;
  for (let i = 0; i < 30 && !(ev2 && !ev2.repelled); i++) ev2 = resolveThreat(weak, 'neighbors', new Rng(200 + i));
  assert.ok(ev2 && !ev2.repelled, 'слабые силы проигрывают вторжению');
  assert.ok(weak.log.some((l) => l.kind === 'threat' && /прорвал/i.test(l.text)));
  assert.ok(weak.stats.treasury < 200 && weak.stats.reputation < 20, 'провал бьёт по казне и репутации');
  assert.equal(weak.counters.threatsFailed, 1);
});

test('resolveThreats: детерминирован, частота в разумных пределах, оба типа случаются', () => {
  const a = createInitialState('obama', 'th-freq');
  a.month = 10;
  const b = JSON.parse(JSON.stringify(a));
  const r1 = resolveThreats(a, new Rng(12345));
  const r2 = resolveThreats(b, new Rng(12345));
  assert.deepEqual(r1.map((e) => [e.kind, e.defense, e.attack]), r2.map((e) => [e.kind, e.defense, e.attack]));
  assert.deepEqual(a.stats, b.stats);

  let part = 0, neigh = 0, months = 0;
  for (let i = 0; i < 1000; i++) {
    const st = createInitialState('obama', `freq-${i}`);
    st.month = 10;
    const evs = resolveThreats(st, new Rng(9000 + i));
    months++;
    for (const e of evs) { if (e.kind === 'partisans') part++; else if (e.kind === 'neighbors') neigh++; }
  }
  const total = part + neigh;
  assert.ok(part > 20 && neigh > 10, `партизаны ${part}, соседи ${neigh} на 1000 месяцев`);
  assert.ok(total > 40 && total < 180, `всего угроз ${total} на 1000 месяцев (~${(total / months * 100).toFixed(1)}%/мес)`);
  assert.ok(part > neigh, 'партизанские рейды частят чаще нападений соседей');
});

test('движок: в начале месяца угрозы разрешаются, пишутся в лог и monthReport', () => {
  let found = null;
  for (let i = 0; i < 80 && !found; i++) {
    const st = createInitialState('obama', `th-eng-${i}`);
    st.month = 2;
    st.phase = 'outcome';
    st.stats.popularity = 12; st.stats.stability = 12; st.stats.army = 40; st.stats.guard = 30;
    st.stats.services = 40; st.stats.usa = 20; st.stats.china = 20; st.stats.eu = 20; st.stats.corruption = 75;
    engine.nextMonth(st);
    if (st.log.some((l) => l.kind === 'threat')) found = st;
  }
  assert.ok(found, 'находим seed с угрозой');
  assert.ok(found.monthReport && Array.isArray(found.monthReport.threats) && found.monthReport.threats.length >= 1);
  assert.ok(found.monthReport.threats[0].kind === 'partisans' || found.monthReport.threats[0].kind === 'neighbors');
});
