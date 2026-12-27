// Риски в панели «Ещё»: растут заранее, соответствуют порогам концовок, учитывают охрану и вертолёт.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { riskHints, allFactions, factionState } from '../../src/js/core/factions.js';
import { FACTIONS } from '../../src/js/data/factions.js';
import { createInitialState } from '../../src/js/core/state.js';

test('риски на старте: переворот/революция/банкротство — 0, импичмент небольшой', () => {
  const st = createInitialState('obama', 'r');
  const r = riskHints(st);
  assert.equal(r.coup, 0);
  assert.equal(r.revolution, 0);
  assert.equal(r.bankruptcy, 0);
  assert.ok(r.impeachment >= 0 && r.impeachment <= 8, String(r.impeachment));
  assert.equal(r.defend, false);
  assert.equal(r.helicopter, false);
  for (const k of ['coup', 'revolution', 'impeachment', 'bankruptcy']) assert.ok(r[k] >= 0 && r[k] <= 100);
});

test('переворот: риск появляется заранее (армия < 48) и растёт до 100% на пороге 10', () => {
  const mk = (army) => { const s = createInitialState('obama', 'c'); s.stats.army = army; return riskHints(s).coup; };
  assert.equal(mk(50), 0);
  assert.ok(mk(48) <= 3, 'на 48% армии риск уже чуть заметен (услуги спецслужб ниже 50 добавляют немного)');
  assert.ok(mk(45) > 0);
  assert.ok(mk(40) > mk(45));
  assert.ok(mk(25) > mk(40));
  assert.equal(mk(10), 100);
  assert.equal(mk(5), 100);
});

test('революция: растёт при падении популярности/стабильности; охрана+армия ≥ 110 снижает риск', () => {
  const mk = (pop, stab, guard = 30) => { const s = createInitialState('obama', 'v'); s.stats.popularity = pop; s.stats.stability = stab; s.stats.guard = guard; return riskHints(s); };
  assert.equal(mk(55, 60).revolution, 0);
  assert.ok(mk(40, 60).revolution > 0);
  assert.ok(mk(25, 30).revolution > mk(40, 60).revolution);
  assert.equal(mk(5, 60).revolution, 100);
  assert.equal(mk(60, 5).revolution, 100);
  const weak = mk(25, 30, 30), strong = mk(25, 30, 60);
  assert.ok(strong.revolution < weak.revolution, 'охрана 60 + армия 50 = 110 → штурм отобьют');
  assert.equal(strong.defend, true);
  assert.equal(weak.defend, false);
  // на самом пороге без обороны — 100%; но если охрана+армия ≥ 110, штурм отобьют → риск снижается (100 × 0.55)
  assert.equal(mk(5, 60, 30).revolution, 100);
  assert.equal(mk(5, 60, 60).revolution, 55);
});

test('импичмент: реагирует на медиа/олигархов/бюрократию; 0 при высоких значениях', () => {
  const mk = (media, olig, bureau) => { const s = createInitialState('obama', 'i'); Object.assign(s.stats, { media, oligarchs: olig, bureaucracy: bureau }); return riskHints(s).impeachment; };
  assert.equal(mk(70, 70, 70), 0);
  assert.ok(mk(30, 40, 50) > 10);
  assert.ok(mk(22, 38, 45) > mk(30, 40, 50));
  assert.ok(mk(15, 30, 30) > 50);
});

test('банкротство: предупреждает до нуля, 50% на −250, 100% на −500', () => {
  const mk = (t) => { const s = createInitialState('obama', 'b'); s.stats.treasury = t; return riskHints(s).bankruptcy; };
  assert.equal(mk(500), 0);
  assert.equal(mk(200), 0);
  assert.ok(mk(60) > 0 && mk(60) < 10);
  assert.ok(mk(0) > 0);
  assert.ok(mk(-100) > mk(0));
  assert.equal(mk(-250), 50);
  assert.equal(mk(-500), 100);
});

test('риски: флаги вертолёта и обороны; экстремальные значения не дают NaN', () => {
  const st = createInitialState('obama', 'e');
  st.flags.helicopter = true;
  st.stats.guard = 60;
  const r = riskHints(st);
  assert.equal(r.helicopter, true);
  assert.equal(r.defend, true);

  const z = createInitialState('obama', 'z');
  for (const k of Object.keys(z.stats)) z.stats[k] = 0;
  const rz = riskHints(z);
  for (const k of ['coup', 'revolution', 'impeachment', 'bankruptcy']) assert.ok(Number.isFinite(rz[k]) && rz[k] >= 0 && rz[k] <= 100, k);

  const m = createInitialState('obama', 'm');
  for (const k of Object.keys(m.stats)) m.stats[k] = 100;
  m.stats.treasury = 99999;
  const rm = riskHints(m);
  for (const k of ['coup', 'revolution', 'impeachment', 'bankruptcy']) assert.equal(rm[k], 0, k);
});

test('фракции: сила в 0..100, лояльность = показатель, 7 фракций', () => {
  const st = createInitialState('obama', 'f');
  const list = allFactions(st);
  assert.equal(list.length, FACTIONS.length);
  assert.equal(list.length, 7);
  for (const f of list) {
    assert.ok(f.loyalty >= 0 && f.loyalty <= 100);
    assert.ok(f.power >= 0 && f.power <= 100);
    assert.ok(f.name && f.want);
  }
  const army = factionState(st, FACTIONS.find((x) => x.id === 'army'));
  assert.equal(army.loyalty, Math.round(st.stats.army));
});
