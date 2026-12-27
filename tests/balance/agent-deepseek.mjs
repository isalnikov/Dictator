// T-061 · Баланс: субагент local-deepseek играет 1000+ партий своими стратегиями.
// Запуск: node tests/balance/agent-deepseek.mjs [--n 1000] [--seed 20261227] [--json docs/reports/balance-deepseek.json]
//
// 3 собственные стратегии (не совпадают с 8 базовыми из tools/simulate.mjs):
//   showman    — «Медийный шоумен»: максимизирует медиа, популярность и репутацию, деньги вторичны.
//   technocrat — «Технократ-реформатор»: экономика, услуги, бюрократия, низкая коррупция/инфляция;
//                учитывает отложенные эффекты с весом 1.0 и осторожно жмёт способности.
//   careerist  — «Карьерист-целевик»: гонит личную цель персонажа (концовка «амбиция»), Health — лишь тай-брейк.
//
// Дополнительно на тех же парах (персонаж, seed) прогоняются 8 базовых стратегий из tools/simulate.mjs
// (включая random — для skill gap) и ablation способностей (survivor/technocrat с способностями и без).
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import * as engine from '../../src/js/core/engine.js';
import { applyEffects, ALL_STATS } from '../../src/js/core/effects.js';
import { Rng, hashSeed } from '../../src/js/core/rng.js';
import { CHARACTERS, CHAR_BY_ID } from '../../src/js/data/characters.js';
import { TERM_MONTHS } from '../../src/js/core/state.js';
import { playGame, STRATEGIES, margins, healthScore, riskScore } from '../../tools/simulate.mjs';

// ---------- проекция варианта ----------
function cloneState(st) {
  return { ...st, stats: { ...st.stats } };
}
function scaleEffects(effects, k) {
  const out = {};
  for (const [key, v] of Object.entries(effects || {})) out[key] = v * k;
  return out;
}
function projectOption(st, opt, delayedWeight = 0.45) {
  const c = cloneState(st);
  applyEffects(c, opt.effects);
  for (const d of opt.delayed || []) applyEffects(c, scaleEffects(d.effects, delayedWeight));
  return c;
}
/** Выбор лучшего варианта; равные по оценке варианты перемешиваются данным rng (чтобы не было привязанности к первому). */
function bestBy(ev, st, rng, valueFn, delayedWeight = 0.45) {
  const vals = ev.options.map((opt, i) => valueFn(projectOption(st, opt, delayedWeight), i));
  const best = Math.max(...vals);
  const tied = [];
  vals.forEach((v, i) => { if (v >= best - 1e-9) tied.push(i); });
  return tied.length === 1 ? tied[0] : rng.pick(tied);
}

// ---------- мои стратегии ----------
// Оценка всегда идёт по «спроецированному» состоянию c (после эффектов варианта).

/** Ценность состояния для технократа (без учёта веса отложенных эффектов — он задаётся в bestBy). */
function technocratValue(c) {
  const s = c.stats;
  const m = margins(c);
  let v = s.economy * 0.50 + s.services * 0.35 + s.bureaucracy * 0.30
    - s.corruption * 0.30 - s.inflation * 0.40
    + s.reputation * 0.10 + s.media * 0.05 + s.treasury / 60;
  // страховка от терминальных порогов: отрицательный запас штрафуется, положительный — умеренно поощряется
  v += Math.min(m.coup, 3) * 2.0 + Math.min(m.revolution, 3) * 2.0
    + Math.min(m.bankruptcy, 3) * 1.5 + Math.min(m.impeachment, 3) * 1.5;
  return v;
}

/** Политика способностей технократа: детерминированные плюсы — всегда, рисковые — только с запасом. */
function technocratAbility(st) {
  const s = st.stats;
  switch (st.charId) {
    case 'musk': return s.treasury > 250;            // 55% +180 / 45% −120: только с подушкой
    case 'professor_chaos': return s.treasury > 220; // 50% +150 / 50% −80
    case 'general_divan': return true;               // 70% +10 армии — матожидание положительное
    case 'homer': return s.treasury > 100 && s.popularity < 50;        // −35 казны и +1.5 инфляции
    case 'king_pelmeni': return s.treasury > 100 && s.popularity < 50; // −60 казны и +2 инфляции
    case 'vader': return s.popularity > 30 && s.media > 25;            // −6 популярности / −5 медиа
    default: return true;
  }
}

export const MY_STRATEGIES = {
  showman: {
    id: 'showman',
    title: 'Медийный шоумен',
    desc: 'Ставка на медиа, популярность и репутацию: картинка важнее казны. Способность — всегда, когда готова.',
    delayedWeight: 0.45,
    pick(ev, st, rng) {
      return bestBy(ev, st, rng, (c) => {
        const s = c.stats;
        return s.media * 0.50 + s.popularity * 0.45 + s.reputation * 0.30 + s.stability * 0.10
          + s.treasury / 120 + s.economy * 0.05 - s.corruption * 0.05 - s.inflation * 0.10;
      }, 0.45);
    },
    ability() { return true; },
  },

  technocrat: {
    id: 'technocrat',
    title: 'Технократ-реформатор',
    desc: 'Долгий горизонт: экономика, услуги, бюрократия, низкие коррупция и инфляция; отложенные эффекты считаются в полную силу (1.0); способности — по здравому смыслу (рисковые только при запасе казны).',
    delayedWeight: 1.0,
    pick(ev, st, rng) {
      return bestBy(ev, st, rng, technocratValue, 1.0);
    },
    ability: technocratAbility,
  },

  careerist: {
    id: 'careerist',
    title: 'Карьерист-целевик',
    desc: 'Максимизирует прогресс к личной цели персонажа (goal.cond), здоровье — лишь тай-брейк; способность — всегда.',
    delayedWeight: 0.45,
    pick(ev, st, rng) {
      const ch = CHAR_BY_ID[st.charId];
      const cond = (ch && ch.goal && ch.goal.cond) || {};
      const keys = Object.keys(cond);
      return bestBy(ev, st, rng, (c) => {
        const s = c.stats;
        let goalPart = 0;
        for (const k of keys) {
          const target = Math.max(1, cond[k]);
          const prog = Math.min(1.25, (s[k] ?? 0) / target);
          goalPart += prog * (k === 'wealth' ? 0.6 : 1);
        }
        if (keys.length) goalPart /= keys.length;
        const m = margins(c);
        const guard = (Math.min(m.coup, 4) + Math.min(m.revolution, 4) + Math.min(m.bankruptcy, 4) + Math.min(m.impeachment, 4)) * 1.5;
        return goalPart * 100 + healthScore(c) * 0.35 + guard;
      }, 0.45);
    },
    ability() { return true; },
  },
};

// ---------- прогон партии ----------
function playStrategy(charId, strat, seed, useAbilities = true) {
  const st = engine.startGame(charId, seed);
  const rng = new Rng(hashSeed(String(seed) + 'ds-' + strat.id));
  let guard = 0, abilities = 0;
  while (st.phase !== 'ended' && guard++ < 400) {
    if (st.phase === 'event') {
      const ev = engine.currentEvent(st);
      if (!ev) break;
      if (useAbilities && engine.abilityCooldownLeft(st) === 0 && strat.ability(st, rng)) {
        const ar = engine.useAbility(st);
        if (ar.ok) abilities++;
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
    charId, strategyId: strat.id,
    ended: st.phase === 'ended',
    endingId: st.ending ? st.ending.id : 'none',
    months: st.ending ? st.ending.result.months : st.month,
    score: st.ending ? st.ending.result.score : 0,
    grade: st.ending ? st.ending.result.grade : '-',
    abilities,
    stats: { ...st.stats },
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
const ENDING_ORDER = ['coup', 'revolution', 'impeachment', 'bankruptcy', 'resignation', 'escape', 'reelection', 'ambition'];

function summarize(rows) {
  const n = rows.length;
  const months = rows.map((r) => r.months).sort((a, b) => a - b);
  const scores = rows.map((r) => r.score).sort((a, b) => a - b);
  const endings = {};
  const grades = { S: 0, A: 0, B: 0, C: 0, D: 0 };
  for (const r of rows) {
    endings[r.endingId] = (endings[r.endingId] || 0) + 1;
    if (r.grade in grades) grades[r.grade]++;
  }
  const pct = (x) => Math.round((x / n) * 1000) / 10;
  const endingsPct = {};
  for (const k of ENDING_ORDER) if (endings[k]) endingsPct[k] = pct(endings[k]);
  const ambMonths = rows.filter((r) => r.endingId === 'ambition').map((r) => r.months).sort((a, b) => a - b);
  return {
    n,
    meanMonths: +(months.reduce((a, b) => a + b, 0) / n).toFixed(2),
    medianMonths: +quantile(months, 0.5).toFixed(1),
    p25: +quantile(months, 0.25).toFixed(1),
    p75: +quantile(months, 0.75).toFixed(1),
    p90: +quantile(months, 0.9).toFixed(1),
    maxMonths: months[n - 1],
    survive6: pct(rows.filter((r) => r.months >= 6).length),
    survive12: pct(rows.filter((r) => r.months >= 12).length),
    survive24: pct(rows.filter((r) => r.months >= 24).length),
    survive36: pct(rows.filter((r) => r.months >= 36).length),
    reelected: pct(rows.filter((r) => r.endingId === 'reelection').length),
    meanScore: Math.round(scores.reduce((a, b) => a + b, 0) / n),
    medianScore: Math.round(quantile(scores, 0.5)),
    p90Score: Math.round(quantile(scores, 0.9)),
    grades,
    gradesPct: Object.fromEntries(Object.entries(grades).map(([g, c]) => [g, pct(c)])),
    endings,
    endingsPct,
    meanAbilities: +(rows.reduce((a, r) => a + r.abilities, 0) / n).toFixed(1),
    ambitionShare: pct(ambMonths.length),
    ambitionMedianMonths: ambMonths.length ? +quantile(ambMonths, 0.5).toFixed(1) : 0,
    ambitionEarly6: ambMonths.length ? pct(ambMonths.filter((m) => m <= 6).length) : 0, // доля ВСЕХ партий
  };
}

function meanStats(rows) {
  const out = {};
  for (const k of ALL_STATS) {
    const vals = rows.map((r) => r.stats[k]).filter((v) => typeof v === 'number' && Number.isFinite(v));
    out[k] = vals.length ? +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : null;
  }
  return out;
}

function invariants(rows) {
  let bad = 0, guardHit = 0, notEnded = 0, badScore = 0;
  for (const r of rows) {
    if (r.guardHit) guardHit++;
    if (!r.ended) notEnded++;
    if (!Number.isFinite(r.score) || !Number.isFinite(r.months)) badScore++;
    for (const k of ALL_STATS) {
      const v = r.stats[k];
      if (typeof v !== 'number' || !Number.isFinite(v)) { bad++; break; }
      if (['treasury', 'wealth'].includes(k)) continue;
      if (v < 0 || v > 100) { bad++; break; }
    }
  }
  return { bad, badScore, guardHit, notEnded, checked: rows.length };
}

/** Попарное сравнение с базовой стратегией на одинаковых (персонаж, seed). */
function paired(ownRows, refRows) {
  const n = ownRows.length;
  let better = 0, equal = 0, worse = 0, sumM = 0, sumS = 0, betterReelected = 0;
  for (let i = 0; i < n; i++) {
    const a = ownRows[i], b = refRows[i];
    if (a.months > b.months) better++; else if (a.months < b.months) worse++; else equal++;
    sumM += a.months - b.months;
    sumS += a.score - b.score;
    if (a.endingId === 'reelection' && b.endingId !== 'reelection') betterReelected++;
  }
  const pct = (x) => Math.round((x / n) * 1000) / 10;
  return {
    n,
    betterPct: pct(better), equalPct: pct(equal), worsePct: pct(worse),
    meanDeltaMonths: +(sumM / n).toFixed(2),
    meanDeltaScore: Math.round(sumS / n),
    extraReelections: betterReelected,
  };
}

// ---------- main ----------
function parseArgs(argv) {
  const a = {
    n: 1000,
    seed: 20261227,
    json: 'docs/reports/balance-deepseek.json',
    quiet: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--n') a.n = Number(argv[++i]);
    else if (k === '--seed') a.seed = Number(argv[++i]);
    else if (k === '--json') a.json = argv[++i];
    else if (k === '--quiet') a.quiet = true;
    else if (k === '--help') { console.log('usage: node tests/balance/agent-deepseek.mjs [--n 1000] [--seed 20261227] [--json path] [--quiet]'); process.exit(0); }
  }
  return a;
}

export function runBalance({ n = 1000, seed = 20261227, ablatePerChar = 60 } = {}) {
  const t0 = Date.now();
  const ownIds = Object.keys(MY_STRATEGIES);
  const baseIds = Object.keys(STRATEGIES);
  const charAt = (i) => CHARACTERS[i % CHARACTERS.length];
  const seedAt = (i) => `bal-ds-${seed}-${i}`;

  const ownRows = Object.fromEntries(ownIds.map((id) => [id, []]));
  const baseRows = Object.fromEntries(baseIds.map((id) => [id, []]));

  // 1) Мои стратегии и базовые — на одних и тех же парах (персонаж, seed).
  for (let i = 0; i < n; i++) {
    const ch = charAt(i);
    const sd = seedAt(i);
    for (const id of ownIds) ownRows[id].push(playStrategy(ch.id, MY_STRATEGIES[id], sd));
    for (const id of baseIds) baseRows[id].push(playGame(ch.id, id, sd));
  }

  // 2) Ablation способностей: survivor и technocrat с использованием способностей и без.
  const ablation = {};
  const ablationRows = [];
  for (const [name, strat] of [['survivor', STRATEGIES.survivor], ['technocrat', MY_STRATEGIES.technocrat]]) {
    const on = [], off = [];
    for (let ci = 0; ci < CHARACTERS.length; ci++) {
      const ch = CHARACTERS[ci];
      for (let i = 0; i < ablatePerChar; i++) {
        const sd = `ablate-${seed}-${ch.id}-${i}`;
        on.push(playStrategy(ch.id, strat, sd, true));
        off.push(playStrategy(ch.id, strat, sd, false));
      }
    }
    ablationRows.push(...on, ...off);
    const byCh = {};
    for (const ch of CHARACTERS) {
      const o = on.filter((r) => r.charId === ch.id), f = off.filter((r) => r.charId === ch.id);
      const mean = (rows) => +(rows.reduce((a, r) => a + r.months, 0) / rows.length).toFixed(1);
      const reel = (rows) => +((rows.filter((r) => r.endingId === 'reelection').length / rows.length) * 100).toFixed(1);
      byCh[ch.id] = {
        name: ch.name,
        onMeanMonths: mean(o), offMeanMonths: mean(f),
        onReelected: reel(o), offReelected: reel(f),
      };
    }
    const agg = (rows) => {
      const endings = {};
      for (const r of rows) endings[r.endingId] = (endings[r.endingId] || 0) + 1;
      return {
        n: rows.length,
        meanMonths: +(rows.reduce((a, r) => a + r.months, 0) / rows.length).toFixed(2),
        reelected: +((rows.filter((r) => r.endingId === 'reelection').length / rows.length) * 100).toFixed(1),
        meanScore: Math.round(rows.reduce((a, r) => a + r.score, 0) / rows.length),
        endingsPct: Object.fromEntries(ENDING_ORDER.filter((k) => endings[k]).map((k) => [k, +((endings[k] / rows.length) * 100).toFixed(1)])),
      };
    };
    ablation[name] = { perChar: ablatePerChar, on: agg(on), off: agg(off), byChar: byCh };
  }

  // 2b) Декомпозиция преимущества технократа: вес отложенных эффектов (1.0 vs 0.45) × политика способностей (умная vs всегда).
  const techVariants = {
    'technocrat-full': { id: 'technocrat-full', delayedWeight: 1.0, pick: (ev, st, rng) => bestBy(ev, st, rng, technocratValue, 1.0), ability: technocratAbility },
    'technocrat-delay045': { id: 'technocrat-delay045', delayedWeight: 0.45, pick: (ev, st, rng) => bestBy(ev, st, rng, technocratValue, 0.45), ability: technocratAbility },
    'technocrat-alwaysAbility': { id: 'technocrat-alwaysAbility', delayedWeight: 1.0, pick: (ev, st, rng) => bestBy(ev, st, rng, technocratValue, 1.0), ability: () => true },
    'technocrat-greedy': { id: 'technocrat-greedy', delayedWeight: 0.45, pick: (ev, st, rng) => bestBy(ev, st, rng, technocratValue, 0.45), ability: () => true },
  };
  const decompRows = {};
  for (const id of Object.keys(techVariants)) {
    const rows = [];
    for (let i = 0; i < n; i++) rows.push(playStrategy(charAt(i).id, techVariants[id], seedAt(i)));
    decompRows[id] = rows;
  }
  const decomposition = Object.fromEntries(Object.keys(techVariants).map((id) => [id, summarize(decompRows[id])]));

  // 3) Разрыв «старт → личная цель» по персонажам (для анализа достижимости концовки ambition).
  const goalGap = {};
  for (const ch of CHARACTERS) {
    const st = engine.createInitialState(ch.id, 'goal-gap');
    const cond = (ch.goal && ch.goal.cond) || {};
    const gaps = {};
    let sum = 0;
    for (const [k, min] of Object.entries(cond)) {
      const gap = +(Math.max(0, min - st.stats[k])).toFixed(1);
      gaps[k] = gap;
      sum += gap;
    }
    goalGap[ch.id] = { name: ch.name, goal: ch.goal ? ch.goal.desc : '', cond, gaps, sumGap: +sum.toFixed(1) };
  }

  const allOwn = ownIds.flatMap((id) => ownRows[id]);
  const allRows = [
    ...allOwn,
    ...baseIds.flatMap((id) => baseRows[id]),
    ...Object.values(decompRows).flat(),
    ...ablationRows,
  ];

  const byStrategy = {};
  for (const id of ownIds) byStrategy[id] = { kind: 'own', title: MY_STRATEGIES[id].title, desc: MY_STRATEGIES[id].desc, ...summarize(ownRows[id]) };
  for (const id of baseIds) byStrategy[id] = { kind: 'base', title: STRATEGIES[id].title, desc: STRATEGIES[id].desc, ...summarize(baseRows[id]) };

  // По персонажам: мои стратегии и random/survivor для контекста.
  const perChar = {};
  for (const ch of CHARACTERS) {
    const cell = { name: ch.name, own: {}, base: {} };
    for (const id of ownIds) cell.own[id] = summarize(ownRows[id].filter((r) => r.charId === ch.id));
    for (const id of ['random', 'survivor']) cell.base[id] = summarize(baseRows[id].filter((r) => r.charId === ch.id));
    perChar[ch.id] = cell;
  }

  // Попарные сравнения: каждая своя стратегия против random и против survivor (лучшей базовой по переизбранию).
  const pairedVs = {};
  for (const id of ownIds) {
    pairedVs[id] = {
      random: paired(ownRows[id], baseRows.random),
      survivor: paired(ownRows[id], baseRows.survivor),
    };
  }
  const pairedBase = {};
  for (const id of baseIds) {
    if (id === 'random') continue;
    pairedBase[id] = { random: paired(baseRows[id], baseRows.random), survivor: paired(baseRows[id], baseRows.survivor) };
  }

  const finalStats = {};
  for (const id of ownIds) finalStats[id] = meanStats(ownRows[id]);
  for (const id of baseIds) finalStats[id] = meanStats(baseRows[id]);

  const summary = {
    generatedAt: new Date().toISOString(),
    meta: {
      seed,
      nPerStrategy: n,
      charactersPerStrategy: CHARACTERS.length,
      gamesPerCharacterApprox: +(n / CHARACTERS.length).toFixed(1),
      ownStrategies: ownIds,
      baseStrategies: baseIds,
      totalGames: allRows.length,
      elapsedMs: Date.now() - t0,
      termMonths: TERM_MONTHS,
      reproduce: `node tests/balance/agent-deepseek.mjs --n ${n} --seed ${seed}`,
    },
    byStrategy,
    perChar,
    pairedVs,
    pairedBase,
    finalStats,
    decomposition,
    ablation,
    goalGap,
    invariants: invariants(allRows),
  };
  return { summary, ownRows, baseRows };
}

// ---------- печать ----------
function renderConsole(s) {
  const L = [];
  const row = (id, r) => `${id.padEnd(11)} ${String(r.medianMonths).padStart(5)} ${String(r.meanMonths).padStart(6)} ${String(r.p25).padStart(4)} ${String(r.p75).padStart(5)} ${String(r.p90).padStart(5)} ${String(r.maxMonths).padStart(4)} ${String(r.survive12).padStart(5)}% ${String(r.survive24).padStart(5)}% ${String(r.reelected).padStart(5)}% ${String(r.meanScore).padStart(5)}  amb ${String(r.ambitionShare).padStart(4)}% (med ${r.ambitionMedianMonths})`;
  L.push(`games: ${s.meta.totalGames} · n=${s.meta.nPerStrategy}/strategy · seed ${s.meta.seed} · ${s.meta.elapsedMs} ms`);
  L.push('');
  L.push('=== МОИ СТРАТЕГИИ ===');
  L.push('strategy     med   mean  p25   p75   p90  max  >=12m  >=24m  reelect score  endings');
  for (const id of s.meta.ownStrategies) L.push(row(id, s.byStrategy[id]));
  L.push('');
  L.push('Концовки моих стратегий, %:');
  for (const id of s.meta.ownStrategies) L.push(`  ${id.padEnd(11)} ${JSON.stringify(s.byStrategy[id].endingsPct)}`);
  L.push('');
  L.push('=== БАЗОВЫЕ СТРАТЕГИИ (те же пары персонаж+seed) ===');
  for (const id of s.meta.baseStrategies) L.push(row(id, s.byStrategy[id]));
  L.push('');
  L.push('=== ПОПАРНО ПРОТИВ random / survivor (доля партий, где месяцев больше) ===');
  for (const id of s.meta.ownStrategies) {
    const p = s.pairedVs[id];
    L.push(`  ${id.padEnd(11)} vs random: better ${p.random.betterPct}% worse ${p.random.worsePct}% Δмес ${p.random.meanDeltaMonths} Δочки ${p.random.meanDeltaScore} | vs survivor: better ${p.survivor.betterPct}% worse ${p.survivor.worsePct}% Δмес ${p.survivor.meanDeltaMonths} Δочки ${p.survivor.meanDeltaScore}`);
  }
  L.push('');
  L.push('=== ДЕКОМПОЗИЦИЯ ТЕХНОКРАТА (1000 партий, те же пары) ===');
  for (const [id, r] of Object.entries(s.decomposition)) {
    L.push(`  ${id.padEnd(26)} med ${String(r.medianMonths).padStart(4)} mean ${String(r.meanMonths).padStart(5)} >=24m ${String(r.survive24).padStart(4)}% reelect ${String(r.reelected).padStart(4)}% score ${String(r.meanScore).padStart(4)} ${JSON.stringify(r.endingsPct)}`);
  }
  L.push('');
  L.push('=== ABLATION СПОСОБНОСТЕЙ (вкл/выкл, по 60 партий на персонажа) ===');
  for (const [name, a] of Object.entries(s.ablation)) {
    L.push(`  ${name}: ON mean ${a.on.meanMonths} мес / reelect ${a.on.reelected}% / score ${a.on.meanScore} ${JSON.stringify(a.on.endingsPct)}`);
    L.push(`  ${' '.repeat(name.length)}  OFF mean ${a.off.meanMonths} мес / reelect ${a.off.reelected}% / score ${a.off.meanScore} ${JSON.stringify(a.off.endingsPct)}`);
    const top = Object.values(a.byChar).sort((x, y) => (y.onMeanMonths - y.offMeanMonths) - (x.onMeanMonths - x.offMeanMonths)).slice(0, 5);
    L.push('    топ-5 по вкладу способности (Δмес): ' + top.map((c) => `${c.name} +${(c.onMeanMonths - c.offMeanMonths).toFixed(1)} (${c.offReelected}%→${c.onReelected}%)`).join('; '));
  }
  L.push('');
  L.push(`invariants: ${JSON.stringify(s.invariants)}`);
  return L.join('\n');
}

if (process.argv[1] && process.argv[1].endsWith('agent-deepseek.mjs')) {
  const args = parseArgs(process.argv.slice(2));
  const { summary } = runBalance({ n: args.n, seed: args.seed });
  if (args.json) {
    mkdirSync(dirname(args.json), { recursive: true });
    writeFileSync(args.json, JSON.stringify(summary, null, 2));
  }
  if (!args.quiet) console.log(renderConsole(summary));
  if (summary.invariants.bad > 0 || summary.invariants.guardHit > 0 || summary.invariants.notEnded > 0 || summary.invariants.badScore > 0) {
    console.error('INVARIANT FAILURE');
    process.exit(1);
  }
}
