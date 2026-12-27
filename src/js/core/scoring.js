// Итоги правления: очки, оценка, историческое прозвище.
// Калибровка очков — по симуляциям баланса (docs/reports/BALANCE.md):
// выживание дороже ранней «амбиции»: 15 очков за месяц, переизбрание +400, амбиция +150.
import { CHAR_BY_ID } from '../data/characters.js';
import { ENDINGS, ENDING_BY_ID } from '../data/endings.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export const SCORE_MONTH = 15;

export function gradeFor(score) {
  if (score >= 1000) return 'S';
  if (score >= 700) return 'A';
  if (score >= 450) return 'B';
  if (score >= 250) return 'C';
  return 'D';
}

export function scoreBreakdown(state, endingId) {
  const months = Math.max(1, state.month);
  const s = state.stats;
  const endingBonus = endingId === 'reelection' ? 400 : endingId === 'ambition' ? 150 : 0;
  const parts = {
    months: months * SCORE_MONTH,
    ending: endingBonus,
    wealth: Math.floor(Math.max(0, s.wealth)),
    treasury: Math.floor(Math.max(0, s.treasury) / 10),
    promises: (state.counters.promisesKept || 0) * 5,
  };
  parts.total = parts.months + parts.ending + parts.wealth + parts.treasury + parts.promises;
  return parts;
}

export function nicknameFor(state, endingId) {
  const ch = CHAR_BY_ID[state.charId];
  const ending = ENDING_BY_ID[endingId] || ENDINGS[0];
  const first = (ch?.name || 'Президент').split(' ')[0];
  const idx = Math.max(0, ENDINGS.findIndex((e) => e.id === ending.id));
  return `${first} ${ROMAN[idx]} «${ending.epithet}»`;
}

export function buildResult(state, endingId) {
  const parts = scoreBreakdown(state, endingId);
  const grade = gradeFor(parts.total);
  return {
    endingId,
    months: Math.max(1, state.month),
    score: parts.total,
    parts,
    grade,
    nickname: nicknameFor(state, endingId),
    stats: { ...state.stats },
    counters: { ...state.counters },
  };
}
