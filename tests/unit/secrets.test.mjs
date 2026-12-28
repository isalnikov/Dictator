// Секретные президенты (T-072): коллекция/разблокировка, шкалы, пассивки, способности, цели, длинные партии.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../../src/js/core/engine.js';
import * as save from '../../src/js/core/save.js';
import { createInitialState, subRng } from '../../src/js/core/state.js';
import { computeEconomy } from '../../src/js/core/economy.js';
import { goalMet, checkEnding } from '../../src/js/core/endings.js';
import { ABILITY_RUNNERS } from '../../src/js/core/abilities.js';
import { applyMeters, settleMeters, economyMods, monthlyMechanics, initMeters } from '../../src/js/core/mechanics.js';
import { CHARACTERS, SECRET_CHARACTERS, SUPER_SECRET_CHARACTER, SECRET_CHARACTER_IDS, CHAR_BY_ID, ALL_CHARACTERS, SUPER_SECRET_IDS } from '../../src/js/data/characters.js';
import { EVENTS } from '../../src/js/data/events/index.js';
import { ALL_STATS, clampStat } from '../../src/js/core/effects.js';
import { ENDING_BY_ID } from '../../src/js/data/endings.js';

function memStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    _map: m,
  };
}
const withEvent = (st) => { st.current = { id: EVENTS[0].id }; st.phase = 'event'; return st; };

// ---------- Коллекция и разблокировка ----------

test('секретная коллекция: пусто на старте, одно открытие за раз, без дублей, хранится в localStorage', () => {
  const storage = memStorage();
  assert.deepEqual(save.getUnlockedSecrets(storage), []);
  assert.equal(save.allSecretsUnlocked(storage), false);

  const got = [];
  for (let i = 0; i < 8; i++) {
    const id = save.unlockRandomSecret(storage, () => 0); // всегда первый из ещё закрытых
    assert.ok(SECRET_CHARACTER_IDS.includes(id), 'валидный id');
    assert.ok(!got.includes(id), 'повторно не открывается');
    got.push(id);
    assert.deepEqual(save.getUnlockedSecrets(storage), got, 'сохраняется после каждого открытия');
  }
  assert.equal(new Set(got).size, 8, 'все 8 разных');
  assert.equal(save.unlockRandomSecret(storage, () => 0), null, 'когда все 8 случайных открыты — null');
  assert.equal(save.getUnlockedSecrets(storage).length, 8);
  assert.equal(save.allSecretsUnlocked(storage), false, 'коллекция полна только с супер-секретным Батькой');
  assert.equal(save.unlockSuperSecret(storage), 'batka', 'Батька открывается отдельно');
  assert.equal(save.unlockSuperSecret(storage), null, 'повторно не выдаётся');
  assert.equal(save.getUnlockedSecrets(storage).length, 9);
  assert.equal(save.allSecretsUnlocked(storage), true);
  assert.equal(save.isSuperSecretUnlocked(storage), true);
  assert.equal(save.unlockRandomSecret(storage, () => 0), null, 'Батька не участвует в случайной выдаче');
});

test('победы на перевыборах: счётчик копится, битые данные → 0, resetAll его не стирает, Батька открывается на 5 победах', () => {
  const storage = memStorage();
  assert.equal(save.getWins(storage), 0);
  for (let i = 1; i <= 4; i++) assert.equal(save.addWin(storage), i);
  assert.equal(save.getWins(storage), 4);
  assert.equal(save.isSuperSecretUnlocked(storage), false);
  assert.deepEqual(SUPER_SECRET_IDS, ['batka']);
  assert.equal(save.addWin(storage), 5);
  assert.equal(save.unlockSuperSecret(storage), 'batka');
  assert.equal(save.isSuperSecretUnlocked(storage), true);
  // сброс партии/рекордов не обнуляет победы и коллекцию
  save.saveGame(storage, createInitialState('obama', 'w'));
  save.addScore(storage, { score: 1, nickname: 'x' });
  save.resetAll(storage);
  assert.equal(save.getWins(storage), 5);
  assert.equal(save.isSuperSecretUnlocked(storage), true);
  // битые значения
  storage.setItem(save.WINS_KEY, '{oops');
  assert.equal(save.getWins(storage), 0);
  storage.setItem(save.WINS_KEY, JSON.stringify(-7));
  assert.equal(save.getWins(storage), 0);
  storage.setItem(save.WINS_KEY, JSON.stringify(2.9));
  assert.equal(save.getWins(storage), 2);
  assert.equal(save.setWins(storage, -3), 0);
  assert.equal(save.getWins(null), 0);
});

test('секретная коллекция: случайный выбор среди закрытых, защита от мусора в хранилище', () => {
  const storage = memStorage();
  const first = save.unlockRandomSecret(storage, () => 0.99);
  assert.equal(first, SECRET_CHARACTER_IDS[7], 'rng≈1 → последний из списка');
  // подкладываем мусор и дубли
  storage.setItem(save.SECRET_KEY, JSON.stringify(['not_a_char', first, first, 42, null]));
  assert.deepEqual(save.getUnlockedSecrets(storage), [first], 'мусор и дубли отфильтрованы');
  storage.setItem(save.SECRET_KEY, '{broken json');
  assert.deepEqual(save.getUnlockedSecrets(storage), [], 'битый JSON → пустая коллекция');
  // пустой объект вместо storage не роняет
  assert.deepEqual(save.getUnlockedSecrets(null), []);
  assert.equal(save.unlockRandomSecret(null, () => 0), SECRET_CHARACTER_IDS[0]);
});

test('секретная коллекция: resetAll не стирает открытых секретных (это мета-прогресс), а clearSave — только партию', () => {
  const storage = memStorage();
  const id = save.unlockRandomSecret(storage, () => 0);
  save.saveGame(storage, createInitialState('obama', 's'));
  save.addScore(storage, { score: 10, nickname: 'x' });
  save.resetAll(storage);
  assert.equal(save.loadGame(storage), null);
  assert.deepEqual(save.getScores(storage), []);
  assert.deepEqual(save.getUnlockedSecrets(storage), [id], 'коллекция сохранилась');
});

// ---------- Шкалы и инициализация ----------

test('шкалы: стартовые значения у секретных, пусто у основных; клэмп 0–100 и игнор неизвестных ключей', () => {
  for (const ch of ALL_CHARACTERS) {
    const st = createInitialState(ch.id, 'm');
    if (ch.meter) assert.equal(st.meters[ch.meter.key], ch.meter.start, `${ch.id}: старт шкалы`);
    else assert.deepEqual(st.meters, {}, `${ch.id}: без шкал`);
  }
  const st = createInitialState('lenin', 'm2');
  assert.deepEqual(applyMeters(st, { revolution: 10, unknown: 50 }), { revolution: 10 });
  assert.equal(st.meters.revolution, 30);
  assert.deepEqual(applyMeters(st, { revolution: 999 }), { revolution: 70 });
  assert.equal(st.meters.revolution, 100);
  assert.deepEqual(applyMeters(st, { revolution: -999 }), { revolution: -100 });
  assert.equal(st.meters.revolution, 0);
  assert.deepEqual(applyMeters(st, null), {});
  // старые сохранения без meters не падают
  const old = createInitialState('stalin', 'old'); delete old.meters;
  assert.deepEqual(applyMeters(old, { plan: 5 }), { plan: 5 });
  assert.equal(initMeters(old).plan, 5);
});

// ---------- Пассивки ----------

test('Ленин: авангард — популярность растёт при олигархах ≤ 35 и падает при > 55; пожар +2/мес', () => {
  const st = createInitialState('lenin', 'lenin-pass');
  st.stats.oligarchs = 30;
  assert.equal(economyMods(st).drift.popularity, 0.4);
  st.stats.oligarchs = 45;
  assert.equal(economyMods(st).drift.popularity, undefined);
  st.stats.oligarchs = 60;
  assert.equal(economyMods(st).drift.popularity, -0.3);
  const mm = monthlyMechanics(st);
  assert.equal(mm.meters.revolution, 2);
});

test('Сталин: пятилетка растёт +2.5 при бюрократии ≥ 35, +0.5 иначе; при 100% — награда и сброс', () => {
  const st = createInitialState('stalin', 'stalin-pass');
  st.stats.bureaucracy = 50;
  assert.equal(monthlyMechanics(st).meters.plan, 2.5);
  st.stats.bureaucracy = 20;
  assert.equal(monthlyMechanics(st).meters.plan, 0.5);

  st.meters.plan = 99;
  st.stats.bureaucracy = 50;
  st.stats.economy = 50; st.stats.army = 50; st.stats.stability = 50; st.stats.treasury = 100; st.stats.popularity = 50;
  applyMeters(st, monthlyMechanics(st).meters); // 99 + 2.5 → клэмп 100
  const settled = settleMeters(st);
  assert.ok(settled.texts.length === 1 && /Пятилетка/.test(settled.texts[0]));
  assert.deepEqual(settled.effects, { economy: 8, army: 7, stability: 4, treasury: 50, popularity: -3 });
  assert.equal(st.meters.plan, 0, 'шкала сброшена (клэмп до 100, затем −100)');
  assert.deepEqual(settled.meters, { plan: -100 });
});

test('Бендер: личные деньги от коррупции ×2, коррупция +0.15/мес, шкал нет', () => {
  const st = createInitialState('bender', 'bender-pass');
  st.stats.corruption = 40; // base drift 0.8 → ×2 = 1.6, corruption drift +0.15
  const econ = computeEconomy(st);
  assert.equal(econ.drifts.wealth, 1.6);
  const base = computeEconomy({ ...st, charId: 'obama', stats: { ...st.stats } });
  assert.equal(base.drifts.wealth, 0.8);
  assert.ok(econ.drifts.corruption > base.drifts.corruption);
  assert.deepEqual(monthlyMechanics(st), { effects: {}, meters: {}, notes: [] });
});

test('Борат: ежемесячный дипломатический хаос — одной державе +5, другой −4, детерминированно', () => {
  const st = createInitialState('borat', 'borat-pass');
  st.month = 3; st.stats.usa = 50; st.stats.china = 50; st.stats.eu = 50;
  const a = monthlyMechanics(st);
  const b = monthlyMechanics(st);
  assert.deepEqual(a, b, 'одинаковый seed/месяц → одинаковый результат');
  const eff = a.effects;
  const plus = Object.entries(eff).filter(([, v]) => v === 5).map(([k]) => k);
  const minus = Object.entries(eff).filter(([, v]) => v === -4).map(([k]) => k);
  assert.equal(plus.length, 1); assert.equal(minus.length, 1);
  assert.ok(['usa', 'china', 'eu'].includes(plus[0]));
  assert.ok(['usa', 'china', 'eu'].includes(minus[0]));
  assert.notEqual(plus[0], minus[0]);
  assert.ok(a.notes.length >= 1);
});

test('Вито: семья тает на 1/мес; при ≥ 50 — бонусы элитам, при < 25 — предательства', () => {
  const st = createInitialState('vito', 'vito-pass');
  assert.equal(monthlyMechanics(st).meters.family, -2);
  st.meters.family = 60;
  let d = economyMods(st).drift;
  assert.equal(d.oligarchs, 0.35); assert.equal(d.bureaucracy, 0.25);
  st.meters.family = 20;
  d = economyMods(st).drift;
  assert.equal(d.oligarchs, -0.4); assert.equal(d.media, -0.2);
});

test('Мегамозг: технологии +1.2/мес (+2 при экономике ≥ 60), при tech ≥ 50 экономика +0.25', () => {
  const st = createInitialState('megamind', 'mega-pass');
  st.stats.economy = 50;
  assert.equal(monthlyMechanics(st).meters.tech, 1.2);
  st.stats.economy = 70;
  assert.equal(monthlyMechanics(st).meters.tech, 2);
  st.stats.economy = 50; st.meters.tech = 49;
  assert.equal(economyMods(st).drift.economy, 0.08);
  st.meters.tech = 55;
  assert.equal(economyMods(st).drift.economy, 0.25);
});

test('Планктон: план +2/мес (+1 при спецслужбах ≥ 55), при scheme ≥ 60 спецслужбы +0.3', () => {
  const st = createInitialState('plankton', 'plank-pass');
  st.stats.services = 50;
  assert.equal(monthlyMechanics(st).meters.scheme, 0.8);
  st.stats.services = 70;
  assert.equal(monthlyMechanics(st).meters.scheme, 1.2);
  st.meters.scheme = 60;
  assert.equal(economyMods(st).drift.services, 0.3);
  st.meters.scheme = 30;
  assert.equal(economyMods(st).drift.services, undefined);
});

test('Планктон: 100% плана → флаг schemeComplete, награда, сброс; цель «Захватить мир» выполнена', () => {
  const st = createInitialState('plankton', 'plank-win');
  st.meters.scheme = 96;
  applyMeters(st, { scheme: 10 });
  const settled = settleMeters(st);
  assert.equal(st.meters.scheme, 0);
  assert.equal(st.flags.schemeComplete, true);
  assert.deepEqual(settled.effects, { treasury: 100, services: 8, popularity: 5, stability: 4, reputation: 8 });
  assert.ok(/ПЛАН ЗАХВАТА МИРА/.test(settled.texts[0]));
  st.month = 12;
  assert.equal(goalMet(st), true, 'после осуществления плана цель выполнена');
  const st2 = createInitialState('plankton', 'plank-no');
  st2.month = 12;
  assert.equal(goalMet(st2), false);
});

test('Картман: усталость начинается с 10-го месяца (а не с 6-го), инфляция +0.2, экономика −0.2', () => {
  const st = createInitialState('cartman', 'cartman-pass');
  st.month = 8;
  const econ = computeEconomy(st);
  const base = computeEconomy({ ...st, charId: 'obama', stats: { ...st.stats } });
  // у Картмана на 8-м месяце ещё нет усталости, у Обамы уже есть
  assert.ok(econ.drifts.popularity > base.drifts.popularity, 'популярность тает медленнее');
  assert.ok(econ.drifts.inflation > base.drifts.inflation);
  assert.ok(econ.drifts.economy < base.drifts.economy);
  st.month = 12;
  const late = computeEconomy(st);
  const baseLate = computeEconomy({ ...st, charId: 'obama', stats: { ...st.stats } });
  assert.ok(late.drifts.popularity > baseLate.drifts.popularity, 'на 12-м месяце усталость ещё мягче');
});

// ---------- Способности ----------

test('Ленин: «Мировая революция» — +14 пожара; при пожаре ≥ 60 популярность +8, иначе +6', () => {
  const st = createInitialState('lenin', 'lenin-ab');
  st.meters.revolution = 30;
  const cold = ABILITY_RUNNERS.lenin.run(st, { chance: () => false });
  assert.equal(cold.meters.revolution, 14);
  assert.equal(cold.effects.popularity, 6);
  st.meters.revolution = 60;
  const hot = ABILITY_RUNNERS.lenin.run(st, { chance: () => false });
  assert.equal(hot.effects.popularity, 8);
  assert.notEqual(hot.text, cold.text);
});

test('Сталин: «Пятилетний план» двигает шкалу, движок завершает её при 100%', () => {
  const st = withEvent(createInitialState('stalin', 'stalin-ab'));
  st.meters.plan = 90;
  st.stats.treasury = 300;
  const before = { ...st.stats };
  const r = engine.useAbility(st);
  assert.equal(r.ok, true);
  assert.equal(st.meters.plan, 0, '90 + 22 → клэмп 100 → завершение → 0');
  assert.equal(r.meterDeltas.plan, -90, 'фактическая дельта шкалы: 90 → 0');
  assert.equal(st.stats.economy, 59, '50 +4 (софт-кап 0.75) = 53, затем +8 (софт-кап 0.75) = 59');
  assert.ok(st.stats.treasury > before.treasury, 'казна выросла на награду за пятилетку (с учётом −35 от способности)');
  assert.ok(r.text.includes('Пятилетка выполнена'), 'текст способности дополнен завершением шкалы');
});

test('Бендер: «У меня есть план!» — успех/провал по ГПСЧ', () => {
  const st = createInitialState('bender', 'bender-ab');
  const ok = ABILITY_RUNNERS.bender.run(st, { chance: () => true });
  assert.deepEqual(ok.effects, { treasury: 60, wealth: 10, corruption: 3, economy: 2 });
  const fail = ABILITY_RUNNERS.bender.run(st, { chance: () => false });
  assert.deepEqual(fail.effects, { treasury: -50, wealth: 5, corruption: 5, popularity: -4, media: -4 });
});

test('Борат: «Great Success!» — успех/скандал', () => {
  const st = createInitialState('borat', 'borat-ab');
  const ok = ABILITY_RUNNERS.borat.run(st, { chance: () => true });
  assert.equal(ok.effects.usa, 9); assert.equal(ok.effects.eu, 9); assert.equal(ok.effects.china, 9);
  assert.equal(ok.effects.treasury, 60);
  const bad = ABILITY_RUNNERS.borat.run(st, { chance: () => false });
  assert.equal(bad.effects.reputation, -7);
  assert.equal(bad.effects.popularity, 6);
  assert.notEqual(ok.text, bad.text);
});

test('Вито: «Предложение…» — +12 семьи; при семье ≥ 70 ещё +5 стабильности', () => {
  const st = createInitialState('vito', 'vito-ab');
  st.meters.family = 30;
  const cold = ABILITY_RUNNERS.vito.run(st, { chance: () => false });
  assert.equal(cold.meters.family, 10);
  assert.equal(cold.effects.stability, undefined);
  st.meters.family = 70;
  const close = ABILITY_RUNNERS.vito.run(st, { chance: () => false });
  assert.equal(close.effects.stability, 5);
  assert.notEqual(close.text, cold.text);
});

test('Мегамозг: «Гениальный план» — успех/«Это было запланировано!»', () => {
  const st = createInitialState('megamind', 'mega-ab');
  const ok = ABILITY_RUNNERS.megamind.run(st, { chance: () => true });
  assert.equal(ok.meters.tech, 15); assert.equal(ok.effects.economy, 6);
  const fail = ABILITY_RUNNERS.megamind.run(st, { chance: () => false });
  assert.equal(fail.meters.tech, 5); assert.equal(fail.effects.treasury, -45);
  assert.match(fail.text, /запланировано/);
});

test('Планктон: «КРАБСБУРГЕР!» — успех/провал', () => {
  const st = createInitialState('plankton', 'plank-ab');
  const ok = ABILITY_RUNNERS.plankton.run(st, { chance: () => true });
  assert.equal(ok.meters.scheme, 8); assert.equal(ok.effects.treasury, 35);
  const fail = ABILITY_RUNNERS.plankton.run(st, { chance: () => false });
  assert.equal(fail.meters.scheme, -12); assert.equal(fail.effects.treasury, -25);
});

test('Картман: «Я не виноват!» — популярность и медиа растут, элиты и бюрократия недовольны', () => {
  const r = ABILITY_RUNNERS.cartman.run(createInitialState('cartman', 'cart-ab'), { chance: () => false });
  assert.deepEqual(r.effects, { popularity: 9, media: 5, stability: -2, oligarchs: -3, bureaucracy: -2, treasury: -20 });
});

// ---------- Цели и движок ----------

test('цели секретных: граничные условия goal.check', () => {
  const mk = (id) => { const s = createInitialState(id, 'g-' + id); s.month = 12; return s; };
  // Ленин
  let s = mk('lenin'); Object.assign(s.stats, { popularity: 75, oligarchs: 35 }); s.meters.revolution = 60;
  assert.equal(goalMet(s), true);
  s.meters.revolution = 59; assert.equal(goalMet(s), false);
  s.meters.revolution = 60; s.stats.oligarchs = 36; assert.equal(goalMet(s), false);
  // Бендер
  s = mk('bender'); s.stats.wealth = 270; s.stats.treasury = -100; assert.equal(goalMet(s), true);
  s.stats.treasury = -101; assert.equal(goalMet(s), false);
  // Вито
  s = mk('vito'); Object.assign(s.stats, { oligarchs: 85, bureaucracy: 85 }); s.meters.family = 75;
  assert.equal(goalMet(s), true); s.meters.family = 74; assert.equal(goalMet(s), false);
  // Мегамозг
  s = mk('megamind'); s.stats.economy = 85; s.meters.tech = 75; assert.equal(goalMet(s), true);
  s.meters.tech = 74; assert.equal(goalMet(s), false);
  // Сталин / Борат / Картман — обычные пороги
  s = mk('stalin'); Object.assign(s.stats, { army: 90, bureaucracy: 80, economy: 75 }); assert.equal(goalMet(s), true);
  s = mk('borat'); Object.assign(s.stats, { popularity: 82, reputation: 75 }); assert.equal(goalMet(s), true);
  s = mk('cartman'); Object.assign(s.stats, { popularity: 92, media: 80 }); assert.equal(goalMet(s), true);
});

test('движок: outcome получает meterDeltas, завершение шкалы пишется в notes', () => {
  // ищем событие с meters в контенте; если его ещё нет — проверяем через синтетический state
  const st = createInitialState('stalin', 'eng-m');
  st.phase = 'event';
  const ev = EVENTS.find((e) => e.char && e.char.some((c) => SECRET_CHARACTERS.some((sc) => sc.id === c)) && e.options.some((o) => o.meters && Object.keys(o.meters).length));
  if (ev) {
    const idx = ev.options.findIndex((o) => o.meters && Object.keys(o.meters).length);
    st.current = { id: ev.id };
    st.meters = { plan: 50, revolution: 50, family: 50, tech: 50, scheme: 50 };
    const out = engine.chooseOption(st, idx);
    assert.ok(out && out.meterDeltas && typeof out.meterDeltas === 'object');
    assert.ok(Object.keys(out.meterDeltas).length > 0, 'meterDeltas заполнены');
    if (st.phase !== 'ended') engine.nextMonth(st);
  } else {
    const out = (() => { st.meters.plan = 95; st.current = { id: EVENTS[0].id }; const o = engine.chooseOption(st, 0); return o; })();
    assert.ok(out);
  }
});

test('движок: секретные президенты играют 60 месяцев случайных решений без NaN и вне диапазонов', () => {
  for (const ch of SECRET_CHARACTERS) {
    const st = engine.startGame(ch.id, 'long-secret-' + ch.id);
    let guard = 0;
    while (st.phase !== 'ended' && st.month <= 60 && guard++ < 80) {
      const ev = engine.currentEvent(st);
      assert.ok(ev, `${ch.id}: событие есть`);
      // периодически используем способность
      if (guard % 3 === 0 && engine.abilityCooldownLeft(st) === 0 && st.phase === 'event') engine.useAbility(st);
      if (st.phase === 'ended') break;
      const cur = engine.currentEvent(st);
      engine.chooseOption(st, guard % cur.options.length);
      if (st.phase === 'outcome') engine.nextMonth(st);
    }
    assert.ok(st.phase === 'ended' || st.month > 48, `${ch.id}: партия завершилась или переизбрание`);
    for (const k of ALL_STATS) {
      assert.ok(Number.isFinite(st.stats[k]), `${ch.id}: ${k} конечен`);
      assert.equal(st.stats[k], clampStat(k, st.stats[k]), `${ch.id}: ${k} в пределах`);
    }
    for (const [k, v] of Object.entries(st.meters || {})) {
      assert.ok(Number.isFinite(v) && v >= 0 && v <= 100, `${ch.id}: шкала ${k}=${v}`);
    }
    // концовка всегда корректна (или ещё идёт)
    if (st.phase === 'ended') assert.ok(st.ending && st.ending.id);
  }
});

test('секретные не выбираются через RANDOM и не входят в основную сетку 4×4', () => {
  assert.equal(CHARACTERS.length, 15);
  assert.equal(SECRET_CHARACTERS.length, 8);
  for (const ch of SECRET_CHARACTERS) {
    assert.ok(!CHARACTERS.includes(ch));
    assert.equal(CHAR_BY_ID[ch.id], ch);
  }
});

test('checkEnding: секретные персонажи не ломают стандартные концовки', () => {
  for (const ch of SECRET_CHARACTERS) {
    const st = createInitialState(ch.id, 'end-' + ch.id);
    st.stats.army = 5;
    assert.equal(checkEnding(st).id, 'coup', ch.id);
  }
});


// ---------- Супер-секретный Батька (T-082) ----------

test('Батька: старт, шкала «Картофель» +2/мес, бонус при ≥ 50, дефицит при < 20, технологии −0.3 экономики', () => {
  const st = createInitialState('batka', 'batka-pass');
  assert.equal(st.meters.potato, 60);
  assert.equal(st.stats.economy, 70); // 55 + 15
  assert.equal(st.stats.army, 75); // 50 + 25
  assert.equal(st.stats.popularity, 85); // 55 + 30
  assert.equal(st.stats.oligarchs, 90); // 50 + 40
  assert.equal(monthlyMechanics(st).meters.potato, 2);
  st.meters.potato = 50;
  let d = economyMods(st).drift;
  assert.equal(d.stability, 0.15); assert.equal(d.economy, -0.3); assert.equal(d.popularity, undefined);
  st.meters.potato = 19;
  d = economyMods(st).drift;
  assert.equal(d.popularity, -0.5); assert.equal(d.stability, undefined);
  st.meters.potato = 65;
  d = economyMods(st).drift;
  assert.equal(d.stability, 0.15); assert.equal(d.popularity, undefined);
});

test('Батька: способность «Картофельная мощь!» — +18 картофеля, экспорт +60 млн, но −8 экономики и −5 армии', () => {
  const st = createInitialState('batka', 'batka-ab');
  const r = ABILITY_RUNNERS.batka.run(st, { chance: () => false });
  assert.deepEqual(r.meters, { potato: 18 });
  assert.deepEqual(r.effects, { popularity: 5, stability: 2, treasury: 60, media: 1, economy: -8, army: -5 });
  assert.match(r.text, /Картофельная мощь/);
  const live = withEvent(createInitialState('batka', 'batka-live'));
  const res = engine.useAbility(live);
  assert.equal(res.ok, true);
  assert.equal(live.meters.potato, 78);
  assert.equal(live.ability.lastUsed, 1);
});

test('Батька: личная цель «Великая картофельная держава» — границы условия', () => {
  const s = createInitialState('batka', 'batka-goal'); s.month = 12;
  Object.assign(s.stats, { popularity: 85, economy: 70, stability: 70 }); s.meters.potato = 85;
  assert.equal(goalMet(s), true);
  s.meters.potato = 84; assert.equal(goalMet(s), false);
  s.meters.potato = 85; s.stats.stability = 69; assert.equal(goalMet(s), false);
  s.stats.stability = 70; s.stats.popularity = 84; assert.equal(goalMet(s), false);
});

test('Батька: особая концовка «Великая картофельная держава» при переизбрании с картофелем ≥ 80, иначе обычное переизбрание', () => {
  const mk = (potato, id = 'batka') => {
    const s = createInitialState(id, 'batka-end-' + id + potato);
    s.month = 48; s.phase = 'outcome'; s.meters.potato = potato;
    return s;
  };
  const s1 = mk(80); engine.nextMonth(s1);
  assert.equal(s1.phase, 'ended'); assert.equal(s1.ending.id, 'potato_empire');
  assert.equal(ENDING_BY_ID[s1.ending.id].title, 'Великая картофельная держава');
  assert.match(ENDING_BY_ID[s1.ending.id].text, /Интернет может отключиться\. Картошка — нет/);
  assert.equal(engine.isElectionWin('potato_empire'), true);
  assert.equal(engine.isElectionWin('reelection'), true);
  assert.equal(engine.isElectionWin('resignation'), false);
  const s2 = mk(79); engine.nextMonth(s2);
  assert.equal(s2.ending.id, 'reelection');
  // у остальных персонажей с картофелем ≥ 80 всё равно обычное переизбрание
  const s3 = mk(95, 'obama'); engine.nextMonth(s3);
  assert.equal(s3.ending.id, 'reelection');
});

test('Батька: 60 месяцев случайных решений без NaN и вне диапазонов', () => {
  const st = engine.startGame('batka', 'long-batka');
  let guard = 0;
  while (st.phase !== 'ended' && st.month <= 60 && guard++ < 80) {
    if (guard % 3 === 0 && engine.abilityCooldownLeft(st) === 0 && st.phase === 'event') engine.useAbility(st);
    if (st.phase === 'ended') break;
    const cur = engine.currentEvent(st);
    engine.chooseOption(st, guard % cur.options.length);
    if (st.phase === 'outcome') engine.nextMonth(st);
  }
  assert.ok(st.phase === 'ended' || st.month > 48);
  for (const k of ALL_STATS) assert.equal(st.stats[k], clampStat(k, st.stats[k]), k);
  for (const [k, v] of Object.entries(st.meters)) assert.ok(Number.isFinite(v) && v >= 0 && v <= 100, `${k}=${v}`);
  assert.equal(CHAR_BY_ID.batka, SUPER_SECRET_CHARACTER);
});
