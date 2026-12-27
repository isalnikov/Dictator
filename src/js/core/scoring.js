// Итоги правления: очки, оценка, историческое прозвище.
import { CHAR_BY_ID } from '../data/characters.js';
import { ENDINGS, ENDING_BY_ID } from '../data/endings.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function gradeFor(score) {
  if (score >= 700) return 'S';
  if (score >= 500) return 'A';
  if (score >= 350) return 'B';
  if (score >= 200) return 'C';
  return 'D';
}

export function scoreBreakdown(state, endingId) {
  const months = Math.max(1, state.month);
  const s = state.stats;
  const endingBonus = endingId === 'reelection' ? 300 : endingId === 'ambition' ? 200 : 0;
  const parts = {
    months: months * 10,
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
