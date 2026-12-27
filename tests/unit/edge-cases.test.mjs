// Краевые условия ядра: границы порогов, экстремальные значения, идемпотентность, битые данные.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../../src/js/core/engine.js';
import { createInitialState, monthInfo, monthLabel, subRng, TERM_MONTHS, BASE_STATS } from '../../src/js/core/state.js';
import { applyEffects, clampStat, softCapFactor, ALL_STATS, STAT_LIMITS } from '../../src/js/core/effects.js';
import { computeEconomy } from '../../src/js/core/economy.js';
import { checkEnding, goalMet } from '../../src/js/core/endings.js';
import { eligibleEvents, pickEvent } from '../../src/js/core/picker.js';
import { gradeFor, scoreBreakdown, buildResult } from '../../src/js/core/scoring.js';
import { buildNewspaper } from '../../src/js/core/newspaper.js';
import * as save from '../../src/js/core/save.js';
import { fmtInt, fmtStat, fmtDelta } from '../../src/js/core/format.js';
import { noteToFreq, parseNotes, parseDrums, renderTrack, buildSchedule } from '../../src/js/audio/synth-core.js';
import { EVENTS } from '../../src/js/data/events/index.js';
import { ENDINGS } from '../../src/js/data/endings.js';
import { memStorage } from './scoring-save.test.mjs';

const stat = (over = {}) => {
  const s = createInitialState('obama', 'edge');
  Object.assign(s.stats, over);
  s.phase = 'outcome';
  return s;
};

// ---------- эффекты и границы ----------
test('края: softCapFactor на точных границах 50 / 65 / 80', () => {
  assert.equal(softCapFactor(49.999), 1);
  assert.equal(softCapFactor(50), 0.75);
  assert.equal(softCapFactor(64.999), 0.75);
  assert.equal(softCapFactor(65), 0.45);
  assert.equal(softCapFactor(79.999), 0.45);
  assert.equal(softCapFactor(80), 0.2);
  assert.equal(softCapFactor(100), 0.2);
});

test('края: софт-кап не позволяет превысить 100 и не трогает отрицательные дельты', () => {
  const st = { stats: { popularity: 99, stability: 0, treasury: 0, inflation: 0, corruption: 0 } };
  const d = applyEffects(st, { popularity: 50, stability: -1000, treasury: 0, inflation: 200, corruption: -50 });
  assert.equal(st.stats.popularity, 100);
  assert.equal(d.popularity, 1); // 50 × 0.2 = 10 → кламп до 100 → фактически +1
  assert.equal(st.stats.stability, 0);
  assert.equal(st.stats.treasury, 0);
  assert.equal(st.stats.inflation, 100);
  assert.equal(st.stats.corruption, 0);
});

test('края: clampStat / applyEffects на Infinity, -Infinity, NaN, огромных числах', () => {
  assert.equal(clampStat('popularity', Infinity), 100);
  assert.equal(clampStat('popularity', -Infinity), 0);
  assert.equal(clampStat('treasury', -Infinity), -9999);
  const st = { stats: { popularity: 50, treasury: 100, stability: 50 } };
  const d = applyEffects(st, { popularity: Infinity, treasury: -Infinity, stability: NaN });
  assert.equal(st.stats.popularity, 50);
  assert.equal(st.stats.treasury, 100);
  assert.equal(st.stats.stability, 50);
  assert.deepEqual(d, {});
  assert.equal(applyEffects(st, { popularity: 1e9 }).popularity, 50);
  assert.equal(st.stats.popularity, 100);
});

// ---------- экономика на экстремумах ----------
test('края: экономика при всех нулях и всех сотнях — конечные числа, без NaN', () => {
  const zeros = createInitialState('obama', 'eco0');
  for (const k of ALL_STATS) zeros.stats[k] = STAT_LIMITS[k][0];
  const e0 = computeEconomy(zeros);
  for (const v of [e0.income, e0.expenses, e0.net, ...Object.values(e0.drifts)]) assert.ok(Number.isFinite(v));
  assert.ok(e0.income >= 0 && e0.expenses >= 0);

  const max = createInitialState('obama', 'eco1');
  for (const k of ALL_STATS) max.stats[k] = STAT_LIMITS[k][1];
  max.month = 500;
  const e1 = computeEconomy(max);
  for (const v of [e1.income, e1.expenses, e1.net, ...Object.values(e1.drifts)]) assert.ok(Number.isFinite(v), String(v));
  // рост расходов со временем ограничен сверху (не больше ×1.6 при тех же показателях)
  const maxEarly = { ...max, month: 1 };
  assert.ok(computeEconomy(max).expenses <= computeEconomy(maxEarly).expenses * 1.65);
});

test('края: усталость избирателей включается ровно с 7-го месяца и растёт', () => {
  const at = (m) => { const s = createInitialState('obama', 'fat'); s.month = m; return computeEconomy(s).drifts; };
  const d6 = at(6), d7 = at(7), d24 = at(24), d48 = at(48);
  assert.ok(d7.popularity < d6.popularity, 'на 7-м месяце появляется эрозия');
  assert.ok(d24.popularity < d7.popularity, 'эрозия растёт со временем');
  assert.ok(d48.popularity < d24.popularity);
  assert.ok(d48.stability < d24.stability);
});

// ---------- календарь ----------
test('края: календарь — границы года', () => {
  assert.equal(monthLabel(1), 'Январь 2027');
  assert.equal(monthLabel(12), 'Декабрь 2027');
  assert.equal(monthLabel(13), 'Январь 2028');
  assert.equal(monthLabel(TERM_MONTHS), 'Декабрь 2030');
  assert.equal(monthLabel(TERM_MONTHS + 1), 'Январь 2031');
  assert.equal(monthInfo(100).year, 2035);
  assert.equal(monthInfo(0).name, 'Декабрь'); // отрицательные/нулевые месяцы не ломают формулу
  assert.equal(monthInfo(-5).name.length > 0, true);
});

// ---------- концовки: точные границы порогов ----------
test('края: переворот — ровно армия 10 → coup, 10.1 → ещё нет', () => {
  assert.equal(checkEnding(stat({ army: 10 })).id, 'coup');
  assert.equal(checkEnding(stat({ army: 10.1 })), null);
});

test('края: революция — границы популярности 5 / стабильности 5 / пары 15+10', () => {
  assert.equal(checkEnding(stat({ popularity: 5 })).id, 'revolution');
  assert.equal(checkEnding(stat({ popularity: 5.1 })), null);
  assert.equal(checkEnding(stat({ stability: 5 })).id, 'revolution');
  assert.equal(checkEnding(stat({ stability: 5.1 })), null);
  assert.equal(checkEnding(stat({ popularity: 15, stability: 10 })).id, 'revolution');
  assert.equal(checkEnding(stat({ popularity: 15.1, stability: 10 })), null);
  assert.equal(checkEnding(stat({ popularity: 15, stability: 10.1 })), null);
});

test('края: импичмент — границы всех трёх условий', () => {
  assert.equal(checkEnding(stat({ media: 20, oligarchs: 45 })).id, 'impeachment');
  assert.equal(checkEnding(stat({ media: 20.1, oligarchs: 45 })), null);
  assert.equal(checkEnding(stat({ media: 50, oligarchs: 35 })).id, 'impeachment');
  assert.equal(checkEnding(stat({ media: 50.1, oligarchs: 35 })), null);
  assert.equal(checkEnding(stat({ media: 38, oligarchs: 38, bureaucracy: 38 })).id, 'impeachment'); // avg = 38
  assert.equal(checkEnding(stat({ media: 38.2, oligarchs: 38.1, bureaucracy: 38 })), null); // avg = 38.1
});

test('края: банкротство — ровно −500 ещё не банкротство, −500.01 — да', () => {
  assert.equal(checkEnding(stat({ treasury: -500 })), null);
  assert.equal(checkEnding(stat({ treasury: -500.01 })).id, 'bankruptcy');
  assert.equal(checkEnding(stat({ treasury: -9999 })).id, 'bankruptcy');
});

test('края: приоритет концовок при одновременном срабатывании', () => {
  assert.equal(checkEnding(stat({ treasury: -501, army: 0 })).id, 'bankruptcy');
  assert.equal(checkEnding(stat({ army: 0, popularity: 0 })).id, 'coup');
  assert.equal(checkEnding(stat({ popularity: 0, media: 0, oligarchs: 0, bureaucracy: 0 })).id, 'revolution');
  assert.equal(checkEnding(stat({ stability: 0, media: 0, oligarchs: 0, bureaucracy: 0 })).id, 'revolution');
  assert.equal(checkEnding(stat({ media: 0, oligarchs: 0, popularity: 50, stability: 50 })).id, 'impeachment');
});

test('края: личная цель не завершает партию сама; updateGoal идемпотентен', () => {
  const st = stat({ reputation: 99 });
  st.month = 30;
  assert.equal(checkEnding(st), null, 'амбиция — не автоматическая концовка');
  assert.equal(engine.updateGoal(st), true);
  assert.equal(st.counters.goalDone, 1);
  st.stats.reputation = 0;
  assert.equal(engine.updateGoal(st), false, 'повторно не срабатывает и не сбрасывается');
  assert.equal(st.counters.goalDone, 1);
  // до 12-го месяца не фиксируется
  const early = stat({ reputation: 99 });
  early.month = 11;
  assert.equal(engine.updateGoal(early), false);
  assert.equal(early.counters.goalDone, 0);
});

// ---------- движок: кулдауны и идемпотентность ----------
test('края: кулдаун способности — граница «месяц использования + cooldown»', () => {
  const st = engine.startGame('obama', 'cd-edge'); // cooldown 4
  assert.equal(engine.abilityCooldownLeft(st), 0);
  assert.equal(engine.useAbility(st).ok, true);
  st.phase = 'event'; st.current = { id: EVENTS[0].id };
  for (let m = 2; m <= 4; m++) {
    st.month = m; st.phase = 'event'; st.current = { id: EVENTS[0].id };
    assert.equal(engine.abilityCooldownLeft(st) > 0, true, `месяц ${m}: ещё кулдаун`);
    assert.equal(engine.useAbility(st).ok, false);
  }
  st.month = 5; st.phase = 'event'; st.current = { id: EVENTS[0].id };
  assert.equal(engine.abilityCooldownLeft(st), 0);
  assert.equal(engine.useAbility(st).ok, true, 'на 5-й месяц способность снова доступна');
});

test('края: chooseOption с дробным индексом → null, партия не меняется', () => {
  const st = engine.startGame('obama', 'idx');
  const snap = JSON.stringify(st);
  assert.equal(engine.chooseOption(st, 0.5), null);
  assert.equal(JSON.stringify(st), snap);
});

test('края: отложенные эффекты — due ровно в месяц срабатывания; просроченные тоже срабатывают', () => {
  const st = createInitialState('obama', 'due');
  st.phase = 'outcome';
  st.pending.push({ due: 3, effects: { popularity: 1 }, text: 'ровно в срок', src: 't' });
  st.pending.push({ due: 2, effects: { popularity: 1 }, text: 'просрочено', src: 't' });
  st.pending.push({ due: 99, effects: { popularity: 1 }, text: 'ещё не скоро', src: 't' });
  st.month = 2;
  engine.nextMonth(st); // → месяц 3
  assert.equal(st.month, 3);
  assert.equal(st.monthReport.pending.length, 2, 'сработали due=2 (просрочка) и due=3 (точно в срок)');
  assert.equal(st.pending.length, 1);
  assert.equal(st.pending[0].due, 99);
});

// ---------- пикер: границы кулдауна и minMonth ----------
test('края: кулдаун и minMonth — включительные границы', () => {
  const st = createInitialState('obama', 'pick-edge');
  const events = [{ id: 'x', cooldown: 3, type: 'absurd', options: [] }];
  st.used.x = 1;
  st.month = 2; assert.equal(eligibleEvents(events, st).length, 0);
  st.month = 3; assert.equal(eligibleEvents(events, st).length, 0); // 3−1=2 < 3
  st.month = 4; assert.equal(eligibleEvents(events, st).length, 1); // 4−1=3 == cooldown
  const ev2 = [{ id: 'y', minMonth: 5, type: 'absurd', options: [] }];
  st.month = 4; assert.equal(eligibleEvents(ev2, st).length, 0);
  st.month = 5; assert.equal(eligibleEvents(ev2, st).length, 1);
});

test('края: пикер — единственное событие совпадает с предыдущим → null; нулевые веса не роняют', () => {
  const st = createInitialState('obama', 'pick-null');
  const only = [{ id: 'solo', type: 'absurd', weight: 0, options: [] }];
  st.lastEventId = 'solo';
  assert.equal(pickEvent(only, st, subRng(st, 'pick')), null);
  st.lastEventId = null;
  const picked = pickEvent(only, st, subRng(st, 'pick'));
  assert.equal(picked.id, 'solo');
});

// ---------- сохранения: битые данные ----------
test('края: loadGame отбрасывает неполные/битые состояния', () => {
  const store = memStorage();
  const good = createInitialState('putin', 's');
  for (const bad of [
    null, 'string', 42, [], {},
    { ...good, v: 0 }, { ...good, month: 0 }, { ...good, month: NaN }, { ...good, charId: 5 },
    { ...good, stats: null }, { ...good, stats: { ...good.stats, treasury: 'NaN' } },
    { ...good, stats: { ...good.stats, popularity: Infinity } },
    { ...good, pending: 'nope' }, { ...good, log: null },
  ]) {
    store.setItem(save.SAVE_KEY, typeof bad === 'string' ? bad : JSON.stringify(bad));
    assert.equal(save.loadGame(store), null, 'битое сохранение должно отбрасываться: ' + JSON.stringify(bad).slice(0, 60));
  }
  store.setItem(save.SAVE_KEY, JSON.stringify(good));
  assert.ok(save.loadGame(store), 'корректное сохранение загружается');
});

test('края: рекорды — лимит, пустые записи, отрицательные очки', () => {
  const store = memStorage();
  save.addScore(store, { key: 'neg', score: -50 });
  save.addScore(store, { key: 'zero', score: 0 });
  const top = save.addScore(store, { key: 'big', score: 999 }, 2);
  assert.equal(top.length, 2);
  assert.equal(top[0].key, 'big');
  assert.equal(top[1].key, 'zero');
});

// ---------- очки и форматирование ----------
test('края: gradeFor на точных границах 249/250/449/450/699/700/999/1000', () => {
  assert.equal(gradeFor(249.99), 'D');
  assert.equal(gradeFor(250), 'C');
  assert.equal(gradeFor(449.99), 'C');
  assert.equal(gradeFor(450), 'B');
  assert.equal(gradeFor(699.99), 'B');
  assert.equal(gradeFor(700), 'A');
  assert.equal(gradeFor(999.99), 'A');
  assert.equal(gradeFor(1000), 'S');
});

test('края: очки — отрицательные казна/богатство не уменьшают счёт; сумма частей = total', () => {
  const st = createInitialState('trump', 'sc-edge');
  st.month = 49; st.stats.treasury = -9000; st.stats.wealth = -100; st.counters.promisesKept = 0; st.counters.goalDone = 1;
  const p = scoreBreakdown(st, 'reelection');
  assert.equal(p.months, 49 * 15);
  assert.equal(p.ending, 400);
  assert.equal(p.wealth, 0);
  assert.equal(p.treasury, 0);
  assert.equal(p.total, p.months + p.ending + p.wealth + p.treasury + p.promises);
  const r = buildResult(st, 'reelection');
  assert.equal(r.score, p.total);
  assert.ok(['S', 'A', 'B', 'C', 'D'].includes(r.grade));
});

test('края: форматирование — нули, отрицательные, дробные, большие числа', () => {
  assert.equal(fmtInt(0), '0');
  assert.equal(fmtInt(-0.4), '0');
  assert.equal(fmtInt(9999999), '9 999 999');
  assert.equal(fmtStat('treasury', 0), '0 млн ₽');
  assert.equal(fmtStat('popularity', 0), '0%');
  assert.equal(fmtStat('popularity', 100), '100%');
  assert.equal(fmtStat('popularity', 55.6), '56%');
  assert.equal(fmtDelta('popularity', -0.04), '0%');
  assert.equal(fmtDelta('treasury', 0), '0 млн');
  assert.equal(fmtDelta('treasury', -1500), '\u22121 500 млн');
  assert.equal(fmtDelta('army', 2.25), '+2,3%');
});

test('края: газета — issue > 99, пустой заголовок, финальные строки для всех 8 концовок', () => {
  const np = buildNewspaper({ issue: 120, headline: '', deltas: {} });
  assert.equal(np.issue, '120');
  assert.equal(np.lines.length, 2);
  for (const e of ENDINGS) {
    const r = buildNewspaper({ issue: 1, headline: 'X', deltas: {}, endingId: e.id });
    assert.ok(r.endingLine && r.endingLine.length > 10, 'нет финальной строки для ' + e.id);
  }
});

// ---------- синтезатор: краевые паттерны ----------
test('края: парсер нот — мусор игнорируется, шаги не сбиваются', () => {
  assert.equal(noteToFreq('Z9'), null);
  assert.equal(noteToFreq('C'), null);
  assert.equal(noteToFreq('C#'), null);
  const r = parseNotes('H4:2 C5:2 X:1 C5');
  assert.equal(r.totalSteps, 6); // 2 + 2 + 1 + 1
  assert.deepEqual(r.events.map((e) => e.step), [2, 5]);
  assert.equal(r.events[1].dur, 1, 'нота без длительности = 1 шаг');
  assert.equal(parseDrums('K?S!!H').events.length, 3);
});

test('края: синтез — bpm 0/отрицательный → 120; пустой трек → тишина; перегрузка масштабируется', () => {
  assert.equal(buildSchedule({ bpm: 0, patterns: { lead: 'C4:4' } }).bpm, 120);
  assert.equal(buildSchedule({ bpm: -50, patterns: {} }).bpm, 120);
  const empty = renderTrack({ id: 'e', bpm: 120, patterns: {} }, 8000);
  assert.equal(empty.rms, 0);
  assert.equal(empty.peak, 0);
  // громкий аккорд из нескольких каналов → мягкий лимитер: пик ≤ 0.98
  const loud = renderTrack({ id: 'l', bpm: 120, gain: 1.0, patterns: { lead: 'C4:8 E4:8 G4:8', bass: 'C2:24', arp: 'C3:8 E3:8 G3:8' } }, 8000);
  assert.ok(loud.peak <= 0.98 + 1e-6);
  assert.ok(loud.rawPeak > 0);
});
