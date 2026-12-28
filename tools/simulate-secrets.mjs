// Симулятор баланса секретных президентов (T-078): 8 персонажей × стратегии × N партий через реальный движок.
// Запуск: node tools/simulate-secrets.mjs [--n 1000] [--seed 1] [--json docs/reports/secret-simulation.json] [--md docs/reports/SECRET_BALANCE.md]
// Отличие от simulate.mjs: у секретных персонажей есть шкалы (meters) и личные цели (goalDone).
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import * as engine from '../src/js/core/engine.js';
import { applyEffects, ALL_STATS } from '../src/js/core/effects.js';
import { applyMeters } from '../src/js/core/mechanics.js';
import { Rng, hashSeed } from '../src/js/core/rng.js';
import { SECRET_CHARACTERS, SUPER_SECRET_CHARACTER, CHAR_BY_ID } from '../src/js/data/characters.js';
import { riskScore, healthScore } from './simulate.mjs';

// Вес отложенных эффектов/шкал при оценке варианта (та же константа, что в simulate.mjs): 0.45.
const DELAY_WEIGHT = 0.45;

/** Умножает все значения (эффектов или шкал) на коэффициент k — для отложенных слайдов. */
function scaleEffects(effects, k) {
  const out = {};
  for (const [key, v] of Object.entries(effects || {})) out[key] = v * k;
  return out;
}

/** Проецирует состояние после варианта: немедленные эффекты + шкалы (meters),
 *  затем отложенные слайды с весом 0.45. Копия состояния, оригинал не меняется. */
function projectOption(st, opt) {
  const c = { ...st, stats: { ...st.stats }, meters: { ...(st.meters || {}) } };
  applyEffects(c, opt.effects);
  applyMeters(c, opt.meters);
  for (const d of opt.delayed || []) {
    applyEffects(c, scaleEffects(d.effects, DELAY_WEIGHT));
    applyMeters(c, scaleEffects(d.meters, DELAY_WEIGHT));
  }
  return c;
}

// Штраф за близость к реальным порогам концовок (важнее «сырых» margins: импичмент, революция, переворот, банкротство).
function danger(c) {
  const s = c.stats;
  let d = 0;
  d += Math.max(0, 22 - s.army) * 2.5;
  d += Math.max(0, 24 - s.popularity) * 2.2;
  d += Math.max(0, 20 - s.stability) * 2.4;
  const imp = (s.media <= 20 && s.oligarchs <= 45) || (s.media <= 50 && s.oligarchs <= 35) || ((s.media + s.oligarchs + s.bureaucracy) / 3 <= 38);
  if (imp) d += 120;
  else {
    d += Math.max(0, 28 - s.media) * 1.8;
    d += Math.max(0, 42 - s.oligarchs) * (s.media <= 55 ? 1.6 : 0.5);
    d += Math.max(0, 45 - (s.media + s.oligarchs + s.bureaucracy) / 3) * 2.2;
  }
  d += Math.max(0, 140 - s.treasury) / 8;
  return d;
}
// safety = запас прочности до концовок − штраф за близость к реальным порогам проигрыша.
const safety = (c) => Math.min(riskScore(c) * 4, 40) - danger(c) * 1.6;

// «Своя стратегия» персонажа: ценность цели и шкалы + базовая осторожность (чтобы не умирать на пустом месте).
export const TARGET_VALUE = {
  lenin: (c) => safety(c) + c.stats.popularity * 0.5 + c.stats.stability * 0.25 + c.stats.economy * 0.25
    + (c.meters.revolution || 0) * 0.9 + (c.stats.oligarchs <= 35 ? 16 : -c.stats.oligarchs * 0.5)
    + c.stats.treasury / 45 + (c.stats.china || 0) * 0.04,
  stalin: (c) => safety(c) + c.stats.army * 0.45 + c.stats.economy * 0.45 + c.stats.bureaucracy * 0.5
    + (c.meters.plan || 0) * 0.8 + c.stats.stability * 0.3 + c.stats.popularity * 0.12 + c.stats.media * 0.05 + c.stats.treasury / 40,
  bender: (c) => safety(c) + c.stats.wealth * 1.4 + c.stats.treasury / 9 + c.stats.economy * 0.3
    + c.stats.popularity * 0.2 + c.stats.oligarchs * 0.1 + c.stats.media * 0.1 - c.stats.corruption * 0.1,
  borat: (c) => safety(c) + c.stats.popularity * 0.5 + c.stats.reputation * 0.55 + c.stats.stability * 0.25
    + ((c.stats.usa || 0) + (c.stats.china || 0) + (c.stats.eu || 0)) / 9 + c.stats.media * 0.15 + c.stats.treasury / 30,
  vito: (c) => safety(c) + c.stats.oligarchs * 0.45 + c.stats.bureaucracy * 0.5 + c.stats.services * 0.25
    + (c.meters.family || 0) * 0.95 + c.stats.stability * 0.25 + c.stats.media * 0.2 + c.stats.treasury / 30 + c.stats.popularity * 0.05,
  megamind: (c) => safety(c) + c.stats.economy * 0.55 + c.stats.bureaucracy * 0.2 + c.stats.stability * 0.25
    + (c.meters.tech || 0) * 0.95 + c.stats.reputation * 0.2 + c.stats.treasury / 25 + c.stats.media * 0.12,
  plankton: (c) => safety(c) + c.stats.services * 0.45 + c.stats.stability * 0.25 + c.stats.popularity * 0.2
    + (c.meters.scheme || 0) * 1.1 + c.stats.treasury / 24 + c.stats.economy * 0.18 + c.stats.media * 0.08,
  cartman: (c) => safety(c) + c.stats.popularity * 0.7 + c.stats.media * 0.5 + c.stats.stability * 0.25
    + c.stats.economy * 0.2 + c.stats.treasury / 35 + c.stats.oligarchs * 0.05,
  // Супер-секретный Батька: популярность + стабильность + экономика + картофель
  batka: (c) => safety(c) + c.stats.popularity * 0.45 + c.stats.stability * 0.45 + c.stats.economy * 0.4
    + (c.meters.potato || 0) * 0.45 + c.stats.treasury / 40 + c.stats.oligarchs * 0.15 + c.stats.media * 0.1,
};

// Все персонажи, для которых считается баланс: 8 секретных + супер-секретный Батька.
export const SIM_CHARS = [...SECRET_CHARACTERS, SUPER_SECRET_CHARACTER];

/** Перебирает все варианты события, проецирует состояние (эффекты + шкалы + отложенные)
 *  и выбирает индекс с максимумом значения из valueFn (в проекцию записан __idx). */
function bestBy(ev, st, valueFn) {
  let best = 0, bestV = -Infinity;
  ev.options.forEach((opt, i) => {
    const c = projectOption(st, opt);
    c.__idx = i;
    const v = valueFn(c, i);
    if (v > bestV) { bestV = v; best = i; }
  });
  return best;
}

/** Четыре стратегии для секретного президента: случайная, «выживала», «сбалансированная»
 *  и «своя» (максимизирует TARGET_VALUE конкретного персонажа). */
function makeStrategies(charId) {
  const tailored = TARGET_VALUE[charId];
  return {
    random: { pick: (ev, st, rng) => rng.int(ev.options.length), ability: (st, rng) => rng.chance(0.6) },
    survivor: { pick: (ev, st) => bestBy(ev, st, (c) => safety(c) + healthScore(c)), ability: () => true },
    balanced: { pick: (ev, st) => bestBy(ev, st, (c) => healthScore(c)), ability: () => true },
    tailored: { pick: (ev, st) => bestBy(ev, st, (c) => tailored(c)), ability: () => true },
  };
}

// Русские названия стратегий — для заголовков и колонок в Markdown-отчёте.
export const STRATEGY_TITLES = {
  random: 'Случайный выбор',
  survivor: 'Выживала (эвристика)',
  balanced: 'Сбалансированный',
  tailored: 'Своя стратегия персонажа',
};

/** Одна партия секретного президента (со шкалами meters) через реальный движок.
 *  Возвращает итог + goalDone (достигнута ли личная цель) + финальные meters/stats.
 *  guard=400 — защита от бесконечного цикла; guardHit=true → лимит пройден. */
export function playSecret(charId, strategyId, seed) {
  const strat = makeStrategies(charId)[strategyId];
  const st = engine.startGame(charId, seed);
  const rng = new Rng(hashSeed(String(seed) + strategyId));
  let guard = 0;
  let abilities = 0;
  let abilityUsed = 0;
  while (st.phase !== 'ended' && guard++ < 400) {
    if (st.phase === 'event') {
      const ev = engine.currentEvent(st);
      if (!ev) break;
      if (strat.ability(st, rng) && engine.abilityCooldownLeft(st) === 0) {
        const ar = engine.useAbility(st);
        if (ar.ok) { abilities++; abilityUsed++; }
        if (st.phase === 'ended') break;
      }
      const cur = engine.currentEvent(st);
      if (!cur) break;
      const idx = strat.pick(cur, st, rng);
      engine.chooseOption(st, idx);
      if (st.phase === 'ended') break;
    } else if (st.phase === 'outcome') {
      engine.nextMonth(st);
    } else break;
  }
  return {
    charId, strategyId,
    ended: st.phase === 'ended',
    endingId: st.ending ? st.ending.id : 'none',
    months: st.ending ? st.ending.result.months : st.month,
    score: st.ending ? st.ending.result.score : 0,
    grade: st.ending ? st.ending.result.grade : '-',
    abilities,
    goalDone: !!(st.counters && st.counters.goalDone),
    meters: { ...(st.meters || {}) },
    stats: { ...st.stats },
    guardHit: guard >= 400,
  };
}

/** Квантиль q (0–1) по отсортированному массиву, с линейной интерполяцией между соседями. */
function quantile(sorted, q) {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos), rest = pos - base;
  return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base];
}

/** Агрегация партий: как в simulate.mjs, плюс распределение оценок (grades),
 *  доля выполнения личной цели (goalDone) и success (цель ИЛИ переизбрание). */
function summarize(rows) {
  const months = rows.map((r) => r.months).sort((a, b) => a - b);
  const scores = rows.map((r) => r.score).sort((a, b) => a - b);
  const endings = {};
  const grades = {};
  for (const r of rows) {
    endings[r.endingId] = (endings[r.endingId] || 0) + 1;
    grades[r.grade] = (grades[r.grade] || 0) + 1;
  }
  const n = rows.length;
  const pct = (x) => Math.round((x / n) * 1000) / 10;
  return {
    n,
    meanMonths: +(months.reduce((a, b) => a + b, 0) / n).toFixed(1),
    medianMonths: +quantile(months, 0.5).toFixed(1),
    p25: +quantile(months, 0.25).toFixed(1),
    p75: +quantile(months, 0.75).toFixed(1),
    p90: +quantile(months, 0.9).toFixed(1),
    maxMonths: months[n - 1],
    survive12: pct(rows.filter((r) => r.months >= 12).length),
    survive24: pct(rows.filter((r) => r.months >= 24).length),
    reelected: pct(rows.filter((r) => r.endingId === 'reelection' || r.endingId === 'potato_empire').length), // победы на перевыборах (вкл. «Картофельную державу»)
    goalDone: pct(rows.filter((r) => r.goalDone).length),
    success: pct(rows.filter((r) => r.endingId === 'reelection' || r.endingId === 'potato_empire' || r.goalDone).length),
    meanScore: Math.round(scores.reduce((a, b) => a + b, 0) / n),
    meanAbilities: +(rows.reduce((a, r) => a + r.abilities, 0) / n).toFixed(1),
    endings,
    grades,
  };
}

/** Инварианты: как в simulate.mjs (статы 0–100, конечные числа, партия завершилась),
 *  но дополнительно проверяются шкалы meters (тоже 0–100, конечные). */
function invariants(rows) {
  let bad = 0, guardHit = 0, notEnded = 0;
  for (const r of rows) {
    if (r.guardHit) guardHit++;
    if (!r.ended) notEnded++;
    for (const k of ALL_STATS) {
      const v = r.stats[k];
      if (typeof v !== 'number' || !Number.isFinite(v)) { bad++; break; }
      if (['treasury', 'wealth'].includes(k)) continue;
      if (v < 0 || v > 100) { bad++; break; }
    }
    for (const [, v] of Object.entries(r.meters)) {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100) { bad++; break; }
    }
  }
  return { bad, guardHit, notEnded };
}

/** Полный прогон: по n партий на каждую пару «персонаж × стратегия».
 *  Возвращает сводку (для отчёта) и все строки партий. */
export function runSecretSuite({ n = 1000, seed = 1 } = {}) {
  const strategies = Object.keys(STRATEGY_TITLES);
  const t0 = Date.now();
  const byChar = {};
  const allRows = [];
  for (const ch of SIM_CHARS) {
    byChar[ch.id] = {};
    for (const sid of strategies) {
      const rows = [];
      for (let i = 0; i < n; i++) {
        const r = playSecret(ch.id, sid, `sec-${seed}-${ch.id}-${sid}-${i}`);
        rows.push(r);
        allRows.push(r);
      }
      byChar[ch.id][sid] = summarize(rows);
    }
  }
  return {
    summary: {
      generatedAt: new Date().toISOString(),
      nPerStrategy: n,
      seed,
      totalGames: allRows.length,
      elapsedMs: Date.now() - t0,
      strategyTitles: STRATEGY_TITLES,
      byChar: Object.fromEntries(SIM_CHARS.map((ch) => [ch.id, { name: ch.name, strategies: byChar[ch.id] }])),
      invariants: invariants(allRows),
    },
    allRows,
  };
}

/** Рендерит сводку секретной симуляции в Markdown (docs/reports/SECRET_BALANCE.md):
 *  таблицы «как читать», итоги по персонажам (своя стратегия), все стратегии, инварианты. */
function renderMarkdown(s) {
  const L = [];
  L.push('# Баланс секретных президентов — симуляции');
  L.push('');
  L.push(`Сгенерировано: ${s.generatedAt} · по ${s.nPerStrategy} партий на каждую пару «персонаж × стратегия» (всего ${s.totalGames}) · seed ${s.seed} · ${s.elapsedMs} мс.`);
  L.push('');
  L.push('Инструмент: `node tools/simulate-secrets.mjs --n ' + s.nPerStrategy + '`. Движок — настоящий (`src/js/core/engine.js`).');
  L.push('');
  L.push('## Как читать');
  L.push('');
  L.push('- **Своя стратегия** — эвристика, которая максимизирует личную цель и шкалу персонажа (с базовой осторожностью).');
  L.push('- **success** — доля партий, где достигнута личная цель (`goalDone`) или получено переизбрание (48 мес.).');
  L.push('- **reelect** — доля переизбраний (каждое открывает нового секретного президента).');
  L.push('');
  L.push('## Итоги по персонажам (своя стратегия)');
  L.push('');
  L.push('| Персонаж | Медиана мес. | ≥12 мес. | ≥24 мес. | Переизбрание | Цель | Success | Ср. счёт | Оценки |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---:|---|');
  for (const [cid, c] of Object.entries(s.byChar)) {
    const r = c.strategies.tailored;
    const g = Object.entries(r.grades).sort((a, b) => 'SABCD'.indexOf(a[0]) - 'SABCD'.indexOf(b[0])).map(([k, v]) => `${k}:${v}`).join(' ');
    L.push(`| ${c.name} | ${r.medianMonths} | ${r.survive12}% | ${r.survive24}% | ${r.reelected}% | ${r.goalDone}% | ${r.success}% | ${r.meanScore} | ${g} |`);
  }
  L.push('');
  L.push('## Все стратегии');
  L.push('');
  L.push('| Персонаж | Стратегия | Медиана | p90 | Переизбр. | Цель | Success | Ср. счёт | Концовки |');
  L.push('|---|---|---:|---:|---:|---:|---:|---:|---|');
  for (const [cid, c] of Object.entries(s.byChar)) {
    for (const sid of Object.keys(s.strategyTitles)) {
      const r = c.strategies[sid];
      const e = Object.entries(r.endings).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join(' ');
      L.push(`| ${c.name} | ${sid} | ${r.medianMonths} | ${r.p90} | ${r.reelected}% | ${r.goalDone}% | ${r.success}% | ${r.meanScore} | ${e} |`);
    }
  }
  L.push('');
  L.push('## Инварианты');
  L.push('');
  L.push(`- партий с NaN/выходом за диапазоны: **${s.invariants.bad}**`);
  L.push(`- партий с превышением лимита ходов: **${s.invariants.guardHit}**`);
  L.push(`- партий без концовки: **${s.invariants.notEnded}**`);
  L.push('');
  return L.join('\n') + '\n';
}

/** Разбор CLI-аргументов: --n, --seed, --json/--md (пути отчётов), --quiet, --help. */
function parseArgs(argv) {
  const a = { n: 1000, json: 'docs/reports/secret-simulation.json', md: 'docs/reports/SECRET_BALANCE.md', seed: 1, quiet: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--n') a.n = Number(argv[++i]);
    else if (k === '--json') a.json = argv[++i];
    else if (k === '--md') a.md = argv[++i];
    else if (k === '--seed') a.seed = Number(argv[++i]);
    else if (k === '--quiet') a.quiet = true;
    else if (k === '--help') { console.log('usage: node tools/simulate-secrets.mjs [--n 1000] [--seed 1] [--json path] [--md path] [--quiet]'); process.exit(0); }
  }
  return a;
}

// CLI: прогон + запись отчётов (по умолчанию docs/reports/secret-simulation.json и
// SECRET_BALANCE.md); при нарушении инвариантов — выход с кодом 1 (гейт красный).
if (process.argv[1] && process.argv[1].endsWith('simulate-secrets.mjs')) {
  const args = parseArgs(process.argv.slice(2));
  const { summary } = runSecretSuite({ n: args.n, seed: args.seed });
  if (args.json) { mkdirSync(dirname(args.json), { recursive: true }); writeFileSync(args.json, JSON.stringify(summary, null, 2)); }
  if (args.md) { mkdirSync(dirname(args.md), { recursive: true }); writeFileSync(args.md, renderMarkdown(summary)); }
  if (!args.quiet) {
    console.log(`games: ${summary.totalGames} (${args.n}/strategy/char) in ${summary.elapsedMs} ms`);
    console.log('char        strategy   med  reelect  goal  success  score  endings');
    for (const [cid, c] of Object.entries(summary.byChar)) {
      for (const sid of Object.keys(summary.strategyTitles)) {
        const r = c.strategies[sid];
        const e = Object.entries(r.endings).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join(' ');
        console.log(`${cid.padEnd(10)}  ${sid.padEnd(9)}  ${String(r.medianMonths).padStart(3)}  ${String(r.reelected).padStart(5)}%  ${String(r.goalDone).padStart(4)}%  ${String(r.success).padStart(5)}%  ${String(r.meanScore).padStart(5)}  ${e}`);
      }
    }
    console.log('invariants:', JSON.stringify(summary.invariants));
  }
  if (summary.invariants.bad > 0 || summary.invariants.guardHit > 0) process.exit(1);
}
