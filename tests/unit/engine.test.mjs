import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../../src/js/core/engine.js';
import { createInitialState, TERM_MONTHS } from '../../src/js/core/state.js';
import { checkEnding, goalMet } from '../../src/js/core/endings.js';
import { CHARACTERS, ALL_CHARACTERS, CHAR_BY_ID } from '../../src/js/data/characters.js';
import { EVENTS, EVENT_BY_ID } from '../../src/js/data/events/index.js';
import { abilityCooldownLeft } from '../../src/js/core/engine.js';
import { clampStat, ALL_STATS, STAT_LIMITS } from '../../src/js/core/effects.js';

test('startGame: месяц 1, фаза event, событие выбрано и помечено used', () => {
  const st = engine.startGame('trump', 'seed-A');
  assert.equal(st.month, 1);
  assert.equal(st.phase, 'event');
  assert.ok(st.current && EVENT_BY_ID[st.current.id]);
  assert.equal(st.used[st.current.id], 1);
  assert.equal(st.counters.eventsSeen, 1);
  assert.ok(st.log.length >= 1);
});

test('startGame детерминирован по seed', () => {
  const a = engine.startGame('obama', 'same-seed');
  const b = engine.startGame('obama', 'same-seed');
  assert.equal(a.current.id, b.current.id);
  const c = engine.startGame('obama', 'other-seed');
  assert.notEqual(a.current.id + ':' + JSON.stringify(a.stats), c.current.id + ':' + JSON.stringify(c.stats));
});

test('chooseOption: применяет эффекты, пишет outcome, фаза outcome', () => {
  const st = engine.startGame('obama', 'seed-B');
  const ev = engine.currentEvent(st);
  const before = { ...st.stats };
  const out = engine.chooseOption(st, 0);
  assert.equal(st.phase, 'outcome');
  assert.equal(st.current, null);
  assert.equal(st.outcome, out);
  assert.equal(out.label, ev.options[0].label);
  assert.ok(out.result.length > 0);
  for (const [k, d] of Object.entries(out.deltas)) {
    assert.ok(ALL_STATS.includes(k));
    assert.equal(Math.round((st.stats[k] - before[k]) * 10) / 10, d);
  }
  for (const k of ALL_STATS) {
    const [lo, hi] = STAT_LIMITS[k];
    assert.ok(st.stats[k] >= lo && st.stats[k] <= hi, `${k}=${st.stats[k]} в [${lo},${hi}]`);
  }
  assert.equal(st.counters.choices, 1);
});

test('chooseOption: неверный индекс/фаза → null', () => {
  const st = engine.startGame('obama', 'seed-C');
  assert.equal(engine.chooseOption(st, 99), null);
  assert.equal(st.phase, 'event');
  engine.chooseOption(st, 0);
  assert.equal(engine.chooseOption(st, 0), null, 'повторный выбор в фазе outcome невозможен');
});

test('chooseOption: отложенные последствия планируются и срабатывают в свой месяц', () => {
  const st = createInitialState('obama', 'seed-D');
  // гарантируем отложенный эффект: ищем событие с delayed в данных
  const ev = EVENTS.find((e) => e.options.some((o) => o.delayed && o.delayed.length));
  const idx = ev.options.findIndex((o) => o.delayed && o.delayed.length);
  st.current = { id: ev.id };
  st.phase = 'event';
  const out = engine.chooseOption(st, idx);
  assert.ok(out.delayed.length >= 1);
  assert.ok(st.pending.length >= 1);
  const p = st.pending[st.pending.length - 1];
  assert.ok(p.due >= st.month + 2 && p.due <= st.month + 12);
  // прокрутим до месяца срабатывания
  const popBefore = st.stats.popularity;
  let guard = 0;
  while (st.phase !== 'ended' && st.month < p.due && guard++ < 30) {
    if (st.phase === 'event') engine.chooseOption(st, 0);
    if (st.phase === 'outcome') engine.nextMonth(st);
  }
  if (st.phase !== 'ended') {
    assert.ok(st.monthReport.pending.length >= 1, 'в отчёте месяца есть отложенное последствие');
    assert.ok(!st.pending.some((x) => x.due <= st.month), 'сработавшие очищены из очереди');
  }
  assert.ok(Number.isFinite(popBefore));
});

test('nextMonth: увеличивает месяц, считает экономику, тянет новое событие', () => {
  const st = engine.startGame('obama', 'seed-E');
  engine.chooseOption(st, 0);
  const m1 = st.month;
  engine.nextMonth(st);
  assert.equal(st.month, m1 + 1);
  assert.equal(st.phase, 'event');
  assert.ok(st.monthReport && st.monthReport.economy);
  assert.ok(st.current && EVENT_BY_ID[st.current.id]);
  assert.equal(st.outcome, null);
  // nextMonth не работает не из outcome
  const phase = st.phase;
  engine.nextMonth(st);
  assert.equal(st.phase, phase);
});

test('nextMonth: 48 месяцев → переизбрание (reelection) на 49-м', () => {
  const st = engine.startGame('obama', 'seed-F');
  st.month = TERM_MONTHS;
  engine.chooseOption(st, 0);
  if (st.phase === 'outcome') engine.nextMonth(st);
  // если концовка не случилась раньше (армия/популярность высоки у старта — ок)
  if (st.phase !== 'ended') {
    assert.fail('после 48-го месяца должна наступить концовка');
  }
  assert.equal(st.ending.id, 'reelection');
  assert.ok(st.ending.result.score > 0);
});

test('checkEnding: все 8 концовок достижимы и приоритетны', () => {
  const base = () => { const s = createInitialState('obama', 'x'); s.phase = 'outcome'; return s; };
  let s = base(); s.stats.treasury = -501; assert.equal(checkEnding(s).id, 'bankruptcy');
  s = base(); s.stats.army = 10; assert.equal(checkEnding(s).id, 'coup');
  s = base(); s.stats.popularity = 5; assert.equal(checkEnding(s).id, 'revolution');
  s = base(); s.stats.popularity = 15; s.stats.stability = 10; assert.equal(checkEnding(s).id, 'revolution');
  s = base(); s.stats.media = 18; s.stats.oligarchs = 40; assert.equal(checkEnding(s).id, 'impeachment');
  s = base(); s.stats.media = 45; s.stats.oligarchs = 30; assert.equal(checkEnding(s).id, 'impeachment');
  s = base(); s.stats.media = 40; s.stats.oligarchs = 45; s.stats.bureaucracy = 25; assert.equal(checkEnding(s).id, 'impeachment');
  s = base(); s.stats.media = 40; s.stats.oligarchs = 45; s.stats.bureaucracy = 40; assert.equal(checkEnding(s), null, 'умеренные медиа/олигархи/бюрократия — ещё не импичмент');
  // личная амбиция НЕ является автоматической концовкой (даже при выполненных порогах)
  s = base(); s.month = 30; s.stats.reputation = 95; assert.equal(checkEnding(s), null, 'амбиция не обрывает партию сама');
  s = base(); assert.equal(checkEnding(s), null);
  // приоритет: банкротство раньше переворота
  s = base(); s.stats.treasury = -600; s.stats.army = 1; assert.equal(checkEnding(s).id, 'bankruptcy');
});

test('checkEnding: причина объясняется текстом', () => {
  const s = createInitialState('obama', 'x');
  s.stats.army = 3;
  const e = checkEnding(s);
  assert.equal(e.id, 'coup');
  assert.match(e.reason, /Армия/);
  assert.match(e.reason, /3/);
});

test('личная цель: goalDone фиксируется с 12-го месяца, «уйти на пике» → концовка ambition', () => {
  const st = engine.startGame('obama', 'goal-1');
  // до 12-го месяца цель не фиксируется, уйти на пике нельзя
  st.month = 11; st.stats.reputation = 99; st.current = { id: EVENTS[0].id }; st.phase = 'event';
  engine.chooseOption(st, 0);
  assert.equal(st.counters.goalDone, 0);
  engine.retireOnTop(st);
  assert.notEqual(st.phase, 'ended');
  // 12-й месяц: цель достигнута — партия продолжается, появляется флаг
  st.phase = 'event'; st.month = 12; st.stats.reputation = 99; st.current = { id: EVENTS[0].id };
  const out = engine.chooseOption(st, 0);
  assert.equal(st.counters.goalDone, 1);
  assert.notEqual(st.phase, 'ended', 'партия продолжается после достижения цели');
  assert.equal(out.endingId, null);
  assert.ok(st.log.some((l) => l.kind === 'goal'));
  // «уйти на пике» → концовка ambition
  engine.retireOnTop(st);
  assert.equal(st.phase, 'ended');
  assert.equal(st.ending.id, 'ambition');
  assert.ok(st.ending.result.score > 0);
  const snap = JSON.stringify(st);
  engine.retireOnTop(st);
  assert.equal(JSON.stringify(st), snap, 'повторный уход на пике безопасен');
});

test('retireOnTop без достигнутой цели ничего не делает', () => {
  const st = engine.startGame('obama', 'goal-2');
  engine.retireOnTop(st);
  assert.equal(st.phase, 'event');
  assert.equal(st.ending, null);
});

test('chooseOption: эффект, уводящий показатель за порог, завершает партию', () => {
  const st = createInitialState('obama', 'seed-G');
  st.stats.army = 12;
  // ищем событие, у которого есть вариант со снижением армии
  let found = null;
  for (const ev of EVENTS) {
    const i = ev.options.findIndex((o) => (o.effects.army || 0) <= -3);
    if (i >= 0) { found = { ev, i }; break; }
  }
  assert.ok(found, 'есть вариант со снижением армии');
  st.current = { id: found.ev.id };
  st.phase = 'event';
  const out = engine.chooseOption(st, found.i);
  assert.equal(st.phase, 'ended');
  assert.equal(out.endingId, st.ending.id);
  assert.equal(st.ending.id, 'coup');
  assert.ok(st.ending.result && st.ending.result.score >= 0);
});

test('goalMet: пороги личной цели работают для всех 24 персонажей (15 + 8 секретных + Батька)', () => {
  for (const ch of ALL_CHARACTERS) {
    const st = createInitialState(ch.id, 'goal');
    assert.equal(goalMet(st), false, `${ch.id}: на старте цель не выполнена`);
    if (typeof ch.goal.check === 'function') {
      // секретные: удовлетворяем шкалы/флаги и профильные показатели
      if (ch.id === 'lenin') Object.assign(st.stats, { popularity: 100, oligarchs: 0 }); st.meters.revolution = 100;
      if (ch.id === 'bender') Object.assign(st.stats, { wealth: 300, treasury: 100 });
      if (ch.id === 'vito') Object.assign(st.stats, { oligarchs: 100, bureaucracy: 100 }); st.meters.family = 100;
      if (ch.id === 'megamind') Object.assign(st.stats, { economy: 100 }); st.meters.tech = 100;
      if (ch.id === 'plankton') st.flags.schemeComplete = true;
      if (ch.id === 'batka') { Object.assign(st.stats, { popularity: 100, economy: 100, stability: 100 }); st.meters.potato = 100; }
      assert.equal(goalMet(st), true, `${ch.id}: при выполнении условий цель выполнена`);
    } else {
      for (const [k, min] of Object.entries(ch.goal.cond)) st.stats[k] = Math.min(100, min);
      assert.equal(goalMet(st), true, `${ch.id}: при достижении порогов цель выполнена`);
    }
  }
});

test('способности: у всех 24 персонажей есть рабочий обработчик и кулдаун', () => {
  assert.equal(CHARACTERS.length, 15);
  assert.equal(ALL_CHARACTERS.length, 24);
  for (const ch of ALL_CHARACTERS) {
    const st = createInitialState(ch.id, 'ab');
    st.current = { id: EVENTS[0].id };
    st.phase = 'event';
    const r = engine.useAbility(st);
    assert.equal(r.ok, true, `${ch.id}: способность используется`);
    assert.ok(r.text && r.text.length > 5);
    assert.ok(Object.keys(r.deltas).length > 0, `${ch.id}: эффект применён`);
    assert.equal(st.ability.lastUsed, 1);
    assert.equal(abilityCooldownLeft(st), ch.ability.cooldown);
    // повторно в том же месяце нельзя
    const r2 = engine.useAbility(st);
    assert.equal(r2.ok, false);
    assert.match(r2.reason, /через/);
    // через cooldown месяцев снова можно
    st.month = 1 + ch.ability.cooldown;
    st.phase = 'event';
    st.current = { id: EVENTS[0].id };
    if (st.phase !== 'ended') assert.equal(abilityCooldownLeft(st), 0);
  }
});

test('способность недоступна в фазе outcome', () => {
  const st = engine.startGame('obama', 'ab2');
  engine.chooseOption(st, 0);
  if (st.phase === 'outcome') {
    const r = engine.useAbility(st);
    assert.equal(r.ok, false);
  }
});

test('resign / escape завершают партию; escape забирает 30% казны', () => {
  const st = engine.startGame('obama', 'r1');
  st.stats.treasury = 400; st.stats.wealth = 10;
  engine.escape(st);
  assert.equal(st.phase, 'ended');
  assert.equal(st.ending.id, 'escape');
  assert.equal(st.stats.treasury, 280);
  assert.equal(st.stats.wealth, 130);
  assert.match(st.ending.reason, /120/);

  const st2 = engine.startGame('obama', 'r2');
  engine.resign(st2);
  assert.equal(st2.ending.id, 'resignation');
  // повторный вызов не ломает состояние
  engine.resign(st2);
  assert.equal(st2.ending.id, 'resignation');
});

test('длинная партия: 48 месяцев случайных решений без NaN и вне диапазонов', () => {
  for (const ch of [CHARACTERS[0], CHARACTERS[1], CHARACTERS[7]]) {
    const st = engine.startGame(ch.id, 'long-' + ch.id);
    let guard = 0;
    while (st.phase !== 'ended' && st.month <= 60 && guard++ < 80) {
      const ev = engine.currentEvent(st);
      assert.ok(ev);
      const idx = guard % ev.options.length;
      engine.chooseOption(st, idx);
      if (st.phase === 'outcome') engine.nextMonth(st);
    }
    assert.ok(st.phase === 'ended' || st.month > 48);
    for (const k of ALL_STATS) {
      assert.ok(Number.isFinite(st.stats[k]), `${ch.id}: ${k} конечен`);
      assert.equal(st.stats[k], clampStat(k, st.stats[k]));
    }
  }
});

test('данные: у всех персонажей цель и тема заданы', () => {
  for (const ch of CHARACTERS) {
    assert.ok(CHAR_BY_ID[ch.id]);
    assert.ok(ch.goal && ch.goal.cond && Object.keys(ch.goal.cond).length > 0);
    assert.match(ch.theme, /^theme_/);
    assert.match(ch.portrait, /^[a-z_]+$/);
  }
});
