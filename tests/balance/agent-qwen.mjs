// T-062: баланс-симуляция собственными стратегиями (author: qwen4).
// Три авторские стратегии + контрольная «random» из базового simulate.mjs.
// Запуск: node tests/balance/agent-qwen.mjs [--n 1000] [--seed qwen1]
// Выход: сводка в консоль + docs/reports/balance-qwen.json
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import {
  STRATEGIES, playGame, margins, healthScore, riskScore,
} from '../../tools/simulate.mjs';
import { applyEffects, ALL_STATS } from '../../src/js/core/effects.js';
import { CHARACTERS, CHAR_BY_ID } from '../../src/js/data/characters.js';

const DELAY_WEIGHT = 0.45;

// ---------- локальные помощники (аналогика tools/simulate.mjs) ----------
function cloneState(st) {
  return { ...st, stats: { ...st.stats } };
}
function scaleEffects(effects, k) {
  const out = {};
  for (const [key, v] of Object.entries(effects || {})) out[key] = v * k;
  return out;
}
function projectOption(st, opt) {
  const c = cloneState(st);
  applyEffects(c, opt.effects);
  for (const d of opt.delayed || []) applyEffects(c, scaleEffects(d.effects, DELAY_WEIGHT));
  return c;
}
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

/** Доля выполнения личной цели персонажа: min(stat / порог) по goal.cond. */
function goalProgress(st) {
  const ch = CHAR_BY_ID[st.charId];
  if (!ch || !ch.goal || !ch.goal.cond) return 0;
  let p = Infinity;
  for (const [k, min] of Object.entries(ch.goal.cond)) {
    const v = st.stats[k] ?? 0;
    p = Math.min(p, v / Math.max(1, min));
  }
  return Number.isFinite(p) ? Math.min(1, p) : 0;
}

// ---------- АВТОРСКИЕ СТРАТЕГИИ (не копия базовых 8) ----------

// 1. «Технократ» — Stavka na gosmashinu: экономика, бюрократия, низкая
//    инфляция/коррупция; казна — буфер, а не самоцель. Способность бережёт:
//    тратит только в кризис (казна < 200 или острый риск концовки).
STRATEGIES.qwen_technocrat = {
  title: 'Технократ (qwen)',
  desc: 'Госмашина: экономика/бюрократия/низкая коррупция; способность — только в кризис.',
  pick: (ev, st) => bestBy(ev, st, (c) => {
    const s = c.stats;
    return s.economy * 0.5 + s.bureaucracy * 0.25 + s.treasury / 25
      + s.stability * 0.15 + s.reputation * 0.1
      - s.inflation * 0.6 - s.corruption * 0.5;
  }),
  ability: (st) => st.stats.treasury < 200 || riskScore(st) < 6,
};

// 2. «Шоумен» — медийная поп-убойная: медиа+популярность+репутация.
//    Двухфазная: пока личная цель персонажа недостижима (progress < 0.5),
//    качает медиа-капитал; цель близка — дожимает её ради концовки «амбиция»
//    (+200 к очкам). Способность использует всегда (она — часть шоу).
STRATEGIES.qwen_showman = {
  title: 'Шоумен (qwen)',
  desc: 'Медиа+популярность+репутация; при близости цели — дожим ради концовки «амбиция».',
  pick: (ev, st) => bestBy(ev, st, (c) => {
    const s = c.stats;
    let v = s.media * 0.4 + s.popularity * 0.35 + s.reputation * 0.2 + s.stability * 0.05 - s.inflation * 0.1;
    const gp = goalProgress(c);
    if (gp >= 0.5) v += 30 * gp; // фаза «дожать цель»
    return v;
  }),
  ability: () => true,
};

// 3. «Комендант» — осторожный консерватор: не максимизирует ничего, а держит
//    все показатели в безопасных «полосах» [lo, hi]; штраф за выход из полосы.
//    Способность — только аварийный тормоз (острый риск концовки).
const BANDS = [
  ['popularity', 40, 70, 1.0],
  ['stability', 45, 75, 1.0],
  ['army', 30, 60, 0.8],
  ['services', 30, 60, 0.5],
  ['oligarchs', 35, 65, 0.9],
  ['media', 30, 60, 0.8],
  ['bureaucracy', 40, 70, 0.7],
  ['economy', 45, 70, 0.9],
  ['reputation', 35, 65, 0.6],
];
STRATEGIES.qwen_caretaker = {
  title: 'Комендант (qwen)',
  desc: 'Осторожный консерватор: держит показатели в безопасных полосах; способность — аварийный тормоз.',
  pick: (ev, st) => bestBy(ev, st, (c) => {
    const s = c.stats;
    let v = healthScore(c) * 0.02; // лёгкий тай-брейк
    for (const [k, lo, hi, w] of BANDS) {
      const x = s[k];
      if (x < lo) v -= w * (lo - x);
      else if (x > hi) v -= w * (x - hi);
    }
    if (s.inflation > 20) v -= 0.5 * (s.inflation - 20);
    if (s.corruption > 40) v -= 0.4 * (s.corruption - 40);
    if (s.treasury < 150) v -= 0.05 * (150 - s.treasury);
    return v;
  }),
  ability: (st) => riskScore(st) < 5,
};

const MY_STRATEGIES = ['qwen_technocrat', 'qwen_showman', 'qwen_caretaker'];
const CONTROL = 'random'; // контрольная случайная игра (из базового simulate.mjs)

// ---------- статистика ----------
function quantile(sorted, q) {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos), rest = pos - base;
  return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base];
}
function summarize(rows) {
  const n = rows.length;
  if (n === 0) return { n: 0 };
  const months = rows.map((r) => r.months).sort((a, b) => a - b);
  const scores = rows.map((r) => r.score).sort((a, b) => a - b);
  const endings = {};
  const grades = {};
  for (const r of rows) {
    endings[r.endingId] = (endings[r.endingId] || 0) + 1;
    grades[r.grade] = (grades[r.grade] || 0) + 1;
  }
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
    meanAbilities: +(rows.reduce((a, r) => a + r.abilities, 0) / n).toFixed(1),
    endings,
    grades,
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

// ---------- прогон ----------
function parseArgs(argv) {
  const a = { n: 1000, seed: 'qwen1', json: 'docs/reports/balance-qwen.json' };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--n') a.n = Number(argv[++i]);
    else if (argv[i] === '--seed') a.seed = argv[++i];
    else if (argv[i] === '--json') a.json = argv[++i];
  }
  return a;
}

export function runBalance({ n = 1000, seed = 'qwen1' } = {}) {
  const strategies = [...MY_STRATEGIES, CONTROL];
  const byStrategyRows = {};
  const allRows = [];
  const t0 = Date.now();
  // Одинаковая ротация персонажей и один и тот же seed для всех стратегий —
  // партии «спарены» (персонаж+seed совпадают), что даёт честный skill gap.
  for (const sid of strategies) {
    const rows = [];
    for (let i = 0; i < n; i++) {
      const ch = CHARACTERS[(i * 7 + 3) % CHARACTERS.length];
      rows.push(playGame(ch.id, sid, `${seed}-${i}`));
    }
    byStrategyRows[sid] = rows;
    allRows.push(...rows);
  }
  const summary = {
    generatedAt: new Date().toISOString(),
    author: 'qwen4',
    taskId: 'T-062',
    seed,
    nPerStrategy: n,
    totalGames: allRows.length,
    elapsedMs: Date.now() - t0,
    byStrategy: Object.fromEntries(strategies.map((sid) => [sid, { title: STRATEGIES[sid].title, ...summarize(byStrategyRows[sid]) }])),
    byChar: Object.fromEntries(CHARACTERS.map((ch) => {
      const rows = allRows.filter((r) => r.charId === ch.id && MY_STRATEGIES.includes(r.strategyId));
      return [ch.id, { name: ch.name, ...summarize(rows) }];
    })),
    perCharStrategy: Object.fromEntries(CHARACTERS.map((ch) => [ch.id,
      Object.fromEntries(MY_STRATEGIES.map((sid) => {
        const rows = byStrategyRows[sid].filter((r) => r.charId === ch.id);
        return [sid, +(rows.reduce((a, r) => a + r.months, 0) / rows.length).toFixed(1)];
      }))])),
    invariants: invariants(allRows),
  };
  return { summary, byStrategyRows };
}

// ---------- вывод ----------
function printSummary(s) {
  console.log(`T-062 balance (qwen4): games=${s.totalGames} (${s.nPerStrategy}/strategy, +random-контроль) · seed=${s.seed} · ${s.elapsedMs} ms`);
  console.log('');
  console.log('strategy          median  mean   p25   p75   p90   max  >=12m  >=24m  reelect  abilities  meanScore');
  for (const [sid, r] of Object.entries(s.byStrategy)) {
    console.log(
      `${sid.padEnd(16)}  ${String(r.medianMonths).padStart(6)}  ${String(r.meanMonths).padStart(5)}  `
      + `${String(r.p25).padStart(4)}  ${String(r.p75).padStart(4)}  ${String(r.p90).padStart(4)}  ${String(r.maxMonths).padStart(4)}  `
      + `${String(r.survive12).padStart(5)}%  ${String(r.survive24).padStart(5)}%  ${String(r.reelected).padStart(6)}%  `
      + `${String(r.meanAbilities).padStart(8)}  ${String(r.meanScore).padStart(8)}`,
    );
  }
  console.log('');
  console.log('Персонажи (три свои стратегии вместе):');
  console.log('char             median  mean  >=24m  reelect  best(my strategies, ср. мес)');
  for (const [cid, r] of Object.entries(s.byChar)) {
    const ps = s.perCharStrategy[cid];
    const best = Object.entries(ps).sort((a, b) => b[1] - a[1])[0];
    console.log(
      `${cid.padEnd(15)}  ${String(r.medianMonths).padStart(6)}  ${String(r.meanMonths).padStart(5)}  `
      + `${String(r.survive24).padStart(5)}%  ${String(r.reelected).padStart(6)}%  ${best[0]} (${best[1]})`,
    );
  }
  console.log('');
  console.log('invariants:', JSON.stringify(s.invariants));
}

if (process.argv[1] && process.argv[1].endsWith('agent-qwen.mjs')) {
  const args = parseArgs(process.argv.slice(2));
  const { summary } = runBalance({ n: args.n, seed: args.seed });
  mkdirSync(dirname(args.json), { recursive: true });
  writeFileSync(args.json, JSON.stringify(summary, null, 2));
  printSummary(summary);
  console.log(`\nJSON: ${args.json}`);
  if (summary.invariants.bad > 0 || summary.invariants.guardHit > 0 || summary.invariants.notEnded > 0) process.exit(1);
}