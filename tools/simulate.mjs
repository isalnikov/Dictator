// Симулятор баланса: гоняет тысячи партий разными стратегиями через реальный движок.
// Запуск: node tools/simulate.mjs [--n 1000] [--json docs/reports/simulation.json] [--md docs/reports/simulation.md]
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import * as engine from '../src/js/core/engine.js';
import { applyEffects, ALL_STATS } from '../src/js/core/effects.js';
import { Rng, hashSeed } from '../src/js/core/rng.js';
import { CHARACTERS, CHAR_BY_ID } from '../src/js/data/characters.js';
import { EVENTS } from '../src/js/data/events/index.js';
import { ENDING_BY_ID } from '../src/js/data/endings.js';
import { TERM_MONTHS } from '../src/js/core/state.js';

const DELAY_WEIGHT = 0.45;

// ---------- вспомогательные оценки ----------
function cloneState(st) {
  return { ...st, stats: { ...st.stats } };
}

/** Оценка «итогового» состояния после варианта (с учётом отложенных эффектов с весом). */
function projectOption(st, opt) {
  const c = cloneState(st);
  applyEffects(c, opt.effects);
  for (const d of opt.delayed || []) applyEffects(c, scaleEffects(d.effects, DELAY_WEIGHT));
  return c;
}

function scaleEffects(effects, k) {
  const out = {};
  for (const [key, v] of Object.entries(effects || {})) out[key] = v * k;
  return out;
}

/** Запас прочности до порогов концовок (чем больше, тем безопаснее). */
export function margins(st) {
  const s = st.stats;
  return {
    bankruptcy: (s.treasury + 500) / 50,
    coup: (s.army - 10) / 8,
    revolution: Math.min(s.popularity - 5, (s.popularity - 15) + (s.stability - 10)) / 10,
    impeachment: Math.min(s.media - 8 + (s.oligarchs - 15), (s.media + s.oligarchs + s.bureaucracy) / 3 - 12) / 8,
  };
}

export function riskScore(st) {
  return Math.min(...Object.values(margins(st)));
}

export function healthScore(st) {
  const s = st.stats;
  return s.popularity * 0.12 + s.stability * 0.12 + s.army * 0.10 + s.services * 0.06
    + s.oligarchs * 0.08 + s.bureaucracy * 0.08 + s.media * 0.08 + s.reputation * 0.05
    + s.economy * 0.12 + s.treasury / 60 - s.inflation * 0.10 - s.corruption * 0.08;
}

// ---------- стратегии ----------
// pick(ev, st, rng, strategy) → индекс варианта; wantAbility(st, rng): boolean

function defaultAbility(st, rng) { return rng.chance(0.6); }
function alwaysAbility() { return true; }
function neverAbility() { return false; }

export const STRATEGIES = {
  random: {
    title: 'Случайный выбор',
    desc: 'Любой вариант равновероятно, способность — иногда.',
    pick: (ev, st, rng) => rng.int(ev.options.length),
    ability: defaultAbility,
  },
  populist: {
    title: 'Популист',
    desc: 'Максимизирует популярность и стабильность «здесь и сейчас».',
    pick: (ev, st) => bestBy(ev, st, (c) => c.stats.popularity * 1.0 + c.stats.stability * 0.5 + c.stats.media * 0.25 + c.stats.treasury / 40 - c.stats.inflation * 0.3),
    ability: alwaysAbility,
  },
  hardliner: {
    title: 'Силовик',
    desc: 'Ставка на армию, спецслужбы и порядок; народ и пресса потерпят.',
    pick: (ev, st) => bestBy(ev, st, (c) => c.stats.army * 0.4 + c.stats.services * 0.35 + c.stats.stability * 0.4 + c.stats.bureaucracy * 0.1 - c.stats.media * 0.05),
    ability: alwaysAbility,
  },
  economist: {
    title: 'Экономист',
    desc: 'Казна, экономика, низкая инфляция и коррупция.',
    pick: (ev, st) => bestBy(ev, st, (c) => c.stats.treasury / 12 + c.stats.economy * 0.45 - c.stats.inflation * 0.6 - c.stats.corruption * 0.25 + c.stats.bureaucracy * 0.25),
    ability: alwaysAbility,
  },
  oligarch: {
    title: 'Олигарх',
    desc: 'Покупает лояльность элит: олигархи, медиа, казна.',
    pick: (ev, st) => bestBy(ev, st, (c) => c.stats.oligarchs * 0.35 + c.stats.media * 0.3 + c.stats.treasury / 25 + c.stats.wealth / 10 + c.stats.corruption * 0.1),
    ability: alwaysAbility,
  },
  balanced: {
    title: 'Сбалансированный',
    desc: 'Взвешенная сумма всех показателей с учётом отложенных эффектов.',
    pick: (ev, st) => bestBy(ev, st, (c) => healthScore(c)),
    ability: alwaysAbility,
  },
  survivor: {
    title: 'Выживала (эвристика)',
    desc: 'Считает запас до порогов концовок и избегает рискованных вариантов.',
    pick: (ev, st) => bestBy(ev, st, (c) => Math.min(riskScore(c) * 4, 40) + healthScore(c)),
    ability: alwaysAbility,
  },
  gambler: {
    title: 'Азартный',
    desc: 'Максимизирует сумму немедленных плюсов, игнорируя минусы.',
    pick: (ev, st) => bestBy(ev, st, (c) => Object.values(ev.options[c.__idx].effects || {}).reduce((a, b) => a + Math.max(0, b), 0)),
    ability: defaultAbility,
  },
};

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

// ---------- прогон одной партии ----------
export function playGame(charId, strategyId, seed) {
  const strat = STRATEGIES[strategyId];
  const st = engine.startGame(charId, seed);
  const rng = new Rng(hashSeed(String(seed) + strategyId));
  let guard = 0, abilities = 0;
  while (st.phase !== 'ended' && guard++ < 400) {
    if (st.phase === 'event') {
      const ev = engine.currentEvent(st);
      if (!ev) break;
      if (strat.ability(st, rng) && engine.abilityCooldownLeft(st) === 0) {
        const ar = engine.useAbility(st);
        if (ar.ok) abilities++;
        if (st.phase === 'ended') break;
      }
      const cur = engine.currentEvent(st);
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
    stats: st.stats,
    guardHit: guard >= 400,
  };
}

// ---------- статистика ----------
function quantile(sorted, q) {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos), rest = pos - base;
  return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base];
}
function summarize(rows) {
  const months = rows.map((r) => r.months).sort((a, b) => a - b);
  const scores = rows.map((r) => r.score).sort((a, b) => a - b);
  const endings = {};
  for (const r of rows) endings[r.endingId] = (endings[r.endingId] || 0) + 1;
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
    reelected: pct(rows.filter((r) => r.endingId === 'reelection').length),
    meanScore: Math.round(scores.reduce((a, b) => a + b, 0) / n),
    endings,
  };
}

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
  }
  return { bad, guardHit, notEnded };
}

// ---------- main ----------
function parseArgs(argv) {
  const a = { n: 1000, json: 'docs/reports/simulation.json', md: 'docs/reports/simulation.md', seed: 1, quiet: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--n') a.n = Number(argv[++i]);
    else if (k === '--json') a.json = argv[++i];
    else if (k === '--md') a.md = argv[++i];
    else if (k === '--seed') a.seed = Number(argv[++i]);
    else if (k === '--quiet') a.quiet = true;
    else if (k === '--help') { console.log('usage: node tools/simulate.mjs [--n 1000] [--seed 1] [--json path] [--md path] [--quiet]'); process.exit(0); }
  }
  return a;
}

export function runSuite({ n = 1000, seed = 1, perStrategy = true } = {}) {
  const strategies = Object.keys(STRATEGIES);
  const perStrategyRows = {};
  const allRows = [];
  let t0 = Date.now();
  for (const sid of strategies) {
    const rows = [];
    for (let i = 0; i < n; i++) {
      const ch = CHARACTERS[(i + hashSeed(sid + i)) % CHARACTERS.length];
      const r = playGame(ch.id, sid, `sim-${seed}-${sid}-${i}`);
      rows.push(r);
      allRows.push(r);
    }
    perStrategyRows[sid] = rows;
  }
  // матрица персонаж × стратегия (по 20 партий на ячейку)
  const perChar = {};
  for (const ch of CHARACTERS) {
    const rows = [];
    for (const sid of strategies) {
      for (let i = 0; i < 20; i++) rows.push(playGame(ch.id, sid, `sim-${seed}-char-${ch.id}-${sid}-${i}`));
    }
    perChar[ch.id] = rows;
    allRows.push(...rows);
  }
  const summary = {
    generatedAt: new Date().toISOString(),
    nPerStrategy: n,
    seed,
    totalGames: allRows.length,
    elapsedMs: Date.now() - t0,
    byStrategy: Object.fromEntries(strategies.map((sid) => [sid, summarize(perStrategyRows[sid])])),
    byChar: Object.fromEntries(CHARACTERS.map((ch) => [ch.id, { name: ch.name, ...summarize(perChar[ch.id]) }])),
    perCharStrategy: Object.fromEntries(CHARACTERS.map((ch) => [ch.id, Object.fromEntries(strategies.map((sid) => [sid, +(perChar[ch.id].filter((r) => r.strategyId === sid).reduce((a, r) => a + r.months, 0) / 20).toFixed(1)]))])),
    invariants: invariants(allRows),
  };
  return { summary, perStrategyRows };
}

function renderMarkdown(s) {
  const order = ['coup', 'revolution', 'impeachment', 'bankruptcy', 'resignation', 'escape', 'reelection', 'ambition'];
  const L = [];
  L.push('# Симуляция баланса DICTATOR: New Year Edition');
  L.push('');
  L.push(`Сгенерировано: ${s.generatedAt} · всего партий: ${s.totalGames} · по ${s.nPerStrategy} на стратегию · seed ${s.seed} · ${s.elapsedMs} мс`);
  L.push('');
  L.push('## По стратегиям');
  L.push('');
  L.push('| Стратегия | Медиана мес. | Среднее | P25 | P75 | P90 | Макс | ≥12 мес | ≥24 мес | Переизбрание | Ср. очки |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const [sid, r] of Object.entries(s.byStrategy)) {
    L.push(`| ${sid} — ${STRATEGIES[sid].title} | ${r.medianMonths} | ${r.meanMonths} | ${r.p25} | ${r.p75} | ${r.p90} | ${r.maxMonths} | ${r.survive12}% | ${r.survive24}% | ${r.reelected}% | ${r.meanScore} |`);
  }
  L.push('');
  L.push('## Распределение концовок по стратегиям (доля, %)');
  L.push('');
  L.push('| Стратегия | ' + order.join(' | ') + ' |');
  L.push('|---|' + order.map(() => '---:').join('|') + '|');
  for (const [sid, r] of Object.entries(s.byStrategy)) {
    L.push(`| ${sid} | ` + order.map((e) => (r.endings[e] ? ((r.endings[e] / r.n) * 100).toFixed(1) : '0')).join(' | ') + ' |');
  }
  L.push('');
  L.push('## По персонажам (все стратегии вместе)');
  L.push('');
  L.push('| Персонаж | Медиана мес. | Среднее | ≥24 мес | Переизбрание | Лучшая стратегия (ср. мес.) |');
  L.push('|---|---:|---:|---:|---:|---|');
  for (const [cid, r] of Object.entries(s.byChar)) {
    const ps = s.perCharStrategy[cid];
    const best = Object.entries(ps).sort((a, b) => b[1] - a[1])[0];
    L.push(`| ${r.name} | ${r.medianMonths} | ${r.meanMonths} | ${r.survive24}% | ${r.reelected}% | ${best[0]} (${best[1]}) |`);
  }
  L.push('');
  L.push('## Инварианты');
  L.push('');
  L.push(`- партий с NaN/выходом за диапазоны: **${s.invariants.bad}**`);
  L.push(`- партий с превышением лимита ходов: **${s.invariants.guardHit}**`);
  L.push(`- партий без концовки: **${s.invariants.notEnded}**`);
  return L.join('\n') + '\n';
}

if (process.argv[1] && process.argv[1].endsWith('simulate.mjs')) {
  const args = parseArgs(process.argv.slice(2));
  const { summary } = runSuite({ n: args.n, seed: args.seed });
  if (args.json) { mkdirSync(dirname(args.json), { recursive: true }); writeFileSync(args.json, JSON.stringify(summary, null, 2)); }
  if (args.md) { mkdirSync(dirname(args.md), { recursive: true }); writeFileSync(args.md, renderMarkdown(summary)); }
  if (!args.quiet) {
    console.log(`games: ${summary.totalGames} (${args.n}/strategy) in ${summary.elapsedMs} ms`);
    console.log('strategy      median  mean  p90  max  >=24m  reelect  meanScore');
    for (const [sid, r] of Object.entries(summary.byStrategy)) {
      console.log(`${sid.padEnd(12)}  ${String(r.medianMonths).padStart(6)}  ${String(r.meanMonths).padStart(5)}  ${String(r.p90).padStart(4)}  ${String(r.maxMonths).padStart(4)}  ${String(r.survive24).padStart(5)}%  ${String(r.reelected).padStart(5)}%  ${String(r.meanScore).padStart(6)}`);
    }
    console.log('invariants:', JSON.stringify(summary.invariants));
  }
  if (summary.invariants.bad > 0 || summary.invariants.guardHit > 0) process.exit(1);
}
