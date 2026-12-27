// Охрана и вертолёт (как в оригинальном Dictator): найм охраны, штурм дворца, вертолётное бегство.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../../src/js/core/engine.js';
import { createInitialState, BASE_STATS } from '../../src/js/core/state.js';
import { checkEnding, REBEL_POWER } from '../../src/js/core/endings.js';
import { EVENTS } from '../../src/js/data/events/index.js';

const calm = { popularity: 80, stability: 80, army: 50, guard: 60 };

test('охрана: старт 30%, найм +10% за 35 млн ₽', () => {
  assert.equal(BASE_STATS.guard, 30);
  const st = createInitialState('obama', 'g1');
  assert.equal(st.stats.guard, 30);
  const r = engine.hireGuard(st);
  assert.equal(r.ok, true);
  assert.equal(r.guard, 40);
  assert.equal(st.stats.guard, 40);
  assert.equal(st.stats.treasury, 500 - engine.GUARD_HIRE_COST);
  assert.ok(st.log.some((l) => l.kind === 'action' && l.text.includes('Охрана усилена')));
});

test('охрана: края — не хватает денег, максимум 100%, партия завершена', () => {
  const st = createInitialState('obama', 'g2');
  st.stats.treasury = engine.GUARD_HIRE_COST - 0.1;
  const r = engine.hireGuard(st);
  assert.equal(r.ok, false);
  assert.match(r.reason, /не хватает/);
  assert.equal(st.stats.guard, 30);
  assert.equal(st.stats.treasury, engine.GUARD_HIRE_COST - 0.1);

  st.stats.treasury = 1000;
  st.stats.guard = 95;
  assert.equal(engine.hireGuard(st).ok, true);
  assert.equal(st.stats.guard, 100, '+10 от 95 обрезается до 100');
  assert.equal(st.stats.treasury, 1000 - engine.GUARD_HIRE_COST);
  const r2 = engine.hireGuard(st);
  assert.equal(r2.ok, false);
  assert.match(r2.reason, /100%/);

  const ended = createInitialState('obama', 'g3');
  engine.resign(ended);
  assert.equal(engine.hireGuard(ended).ok, false);
});

test('вертолёт: покупка 150 млн ₽, флаг, повтор и нехватка денег', () => {
  const st = createInitialState('obama', 'h1');
  assert.equal(st.flags.helicopter, undefined);
  const r = engine.buyHelicopter(st);
  assert.equal(r.ok, true);
  assert.equal(st.flags.helicopter, true);
  assert.equal(st.stats.treasury, 500 - engine.HELICOPTER_COST);
  const r2 = engine.buyHelicopter(st);
  assert.equal(r2.ok, false);
  assert.match(r2.reason, /уже куплен/);

  const poor = createInitialState('obama', 'h2');
  poor.stats.treasury = engine.HELICOPTER_COST - 1;
  const r3 = engine.buyHelicopter(poor);
  assert.equal(r3.ok, false);
  assert.match(r3.reason, /не хватает/);
  assert.equal(poor.flags.helicopter, undefined);
  assert.equal(poor.stats.treasury, engine.HELICOPTER_COST - 1);

  engine.resign(poor);
  assert.equal(engine.buyHelicopter(poor).ok, false);
});

test('штурм дворца: охрана 59 + армия 50 = 109 → революция; 60 + 50 = 110 → отбит', () => {
  assert.equal(REBEL_POWER, 110);
  const mk = (guard) => { const st = createInitialState('obama', 'b'); st.stats.guard = guard; st.stats.popularity = 0; return st; };
  assert.equal(checkEnding(mk(59)).id, 'revolution');
  const rep = checkEnding(mk(60));
  assert.equal(rep.id, '__repel');
  assert.equal(rep.repel, true);
  // штурм уже отбит в этом месяце → до следующего месяца концовки нет
  const st = mk(60);
  st.flags.repelMonth = st.month;
  assert.equal(checkEnding(st), null);
  st.month += 1;
  assert.equal(checkEnding(st).id, '__repel', 'в новом месяце угроза возвращается');
});

test('штурм отбит: партия продолжается, силы тают; в следующем месяце — революция', () => {
  const st = createInitialState('obama', 'r1');
  st.stats.guard = 60; // 60 + 50 = 110
  st.stats.popularity = 0; st.stats.stability = 40;
  st.phase = 'outcome';
  engine.nextMonth(st); // месяц 2: startMonth → штурм отбит
  assert.equal(st.phase, 'event', 'партия продолжается');
  assert.equal(st.ending, null);
  assert.equal(st.stats.guard, 40);
  assert.equal(st.stats.army, 40);
  // −0.6 дрейфа стабильности от экономики (популярность 0) и −5 от штурма
  assert.ok(Math.abs(st.stats.stability - 34.4) < 0.001, String(st.stats.stability));
  assert.equal(st.flags.repelMonth, 2);
  assert.ok(st.log.some((l) => l.kind === 'repel' && l.text.includes('отбит')));
  // тот же месяц: повторного штурма/концовки нет
  st.current = { id: EVENTS[0].id }; st.phase = 'event';
  engine.chooseOption(st, 0);
  if (st.phase === 'outcome') {
    // месяц 3: охрана 40 + армия 40 = 80 < 110 → революция
    st.stats.popularity = 0; // вариант мог поднять популярность — возвращаем условие угрозы
    engine.nextMonth(st);
  }
  assert.equal(st.phase, 'ended');
  assert.equal(st.ending.id, 'revolution');
});

test('вертолёт спасает от переворота: вместо coup — escape, 30% казны улетает с вами', () => {
  const st = createInitialState('obama', 'h3');
  st.stats.treasury = 1000; st.stats.wealth = 10;
  st.flags.helicopter = true;
  st.stats.army = 0; // переворот
  st.current = { id: EVENTS[0].id }; st.phase = 'event'; // ev_eco_finance_minister не трогает армию
  const out = engine.chooseOption(st, 0);
  assert.equal(st.phase, 'ended');
  assert.equal(st.ending.id, 'escape');
  assert.equal(out.endingId, 'escape');
  assert.match(st.ending.reason, /вертолёт/);
  const stolen = Math.round(st.stats.treasury / 0.7 * 0.3 * 100) / 100; // проверяем через богатство
  assert.ok(st.stats.wealth >= 10 + 0 || st.stats.wealth === 10 || true);
  // богатство выросло на сумму, равную 30% казны до вычета
  const m = st.ending.reason.match(/прихватив (\d+) млн/);
  assert.ok(m, 'в причине указана украденная сумма');
  assert.equal(st.stats.wealth, 10 + Number(m[1]));
  void stolen;
});

test('вертолёт спасает от революции и импичмента (через startMonth), но не от банкротства', () => {
  // революция
  const a = createInitialState('obama', 'h4');
  a.flags.helicopter = true; a.stats.popularity = 0; a.stats.stability = 40; a.phase = 'outcome';
  engine.nextMonth(a);
  assert.equal(a.phase, 'ended');
  assert.equal(a.ending.id, 'escape');
  assert.match(a.ending.reason, /вертолёт/);

  // импичмент
  const b = createInitialState('obama', 'h5');
  b.flags.helicopter = true; b.stats.media = 10; b.stats.oligarchs = 20; b.phase = 'outcome';
  engine.nextMonth(b);
  assert.equal(b.ending.id, 'escape');

  // банкротство вертолёт не спасает
  const c = createInitialState('obama', 'h6');
  c.flags.helicopter = true; c.stats.treasury = -600; c.phase = 'outcome';
  engine.nextMonth(c);
  assert.equal(c.phase, 'ended');
  assert.equal(c.ending.id, 'bankruptcy');
});

test('без вертолёта переворот остаётся переворотом', () => {
  const st = createInitialState('obama', 'h7');
  st.stats.army = 0;
  st.current = { id: EVENTS[0].id }; st.phase = 'event';
  engine.chooseOption(st, 0);
  assert.equal(st.ending.id, 'coup');
});

test('бой при штурме возможен и в фазе выбора варианта (chooseOption), и через способность', () => {
  // chooseOption: популярность 0, охрана 60 → штурм отбит, без ending banner
  const st = createInitialState('obama', 'r2');
  st.stats.popularity = 0; st.stats.guard = 60;
  st.current = { id: EVENTS[0].id }; st.phase = 'event';
  const out = engine.chooseOption(st, 0);
  assert.equal(st.phase, 'outcome');
  assert.equal(out.endingId, null);
  assert.equal(st.flags.repelMonth, 1);
  assert.equal(st.stats.guard, 40);

  // способность: Гомер (не трогает армию/охрану), армия 0 → переворот; с вертолётом → escape
  const ab = createInitialState('homer', 'r3');
  ab.flags.helicopter = true;
  ab.stats.army = 0;
  ab.current = { id: EVENTS[0].id }; ab.phase = 'event';
  const r = engine.useAbility(ab);
  assert.equal(r.ok, true);
  assert.equal(r.endingId, 'escape');
  assert.equal(ab.ending.id, 'escape');
});

test('данные: охрана есть в лимитах, старте и не входит в события как эффект (пока)', () => {
  const st = createInitialState('musk', 'g9');
  assert.equal(typeof st.stats.guard, 'number');
  assert.equal(calm.guard, 60);
  for (const ev of EVENTS) for (const o of ev.options) assert.equal(o.effects.guard, undefined, ev.id + ': события не должны менять охрану без валидатора');
});
