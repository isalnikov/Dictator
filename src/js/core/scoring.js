// Итоги правления: очки, оценка, историческое прозвище.
// Калибровка очков — по симуляциям баланса (docs/reports/BALANCE.md):
// выживание дороже ранней «амбиции»: 15 очков за месяц, переизбрание +400, амбиция +150.
import { CHAR_BY_ID } from '../data/characters.js';
import { ENDINGS, ENDING_BY_ID } from '../data/endings.js';
import { t } from './i18n.js';
import { localizedChar, localizedEnding } from './content.js';

// Римские цифры для исторических прозвищ (I–XII; индекс — позиция концовки в ENDINGS).
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

// Очки за каждый месяц правления (калибровка: выживание дороже ранней «амбиции»).
export const SCORE_MONTH = 15;

/** Оценка по очкам: S ≥ 1000, A ≥ 700, B ≥ 450, C ≥ 250, иначе D. */
export function gradeFor(score) {
  if (score >= 1000) return 'S';
  if (score >= 700) return 'A';
  if (score >= 450) return 'B';
  if (score >= 250) return 'C';
  return 'D';
}

/**
 * Из чего складываются очки: месяцы×15, бонус концовки (переизбрание +400, амбиция +150),
 * личные деньги, казна/10 (только положительная), обещания×5. Возвращает parts + total.
 */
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

/** Историческое прозвище: «Имя IV «эпитет»» — эпитет берётся из данных концовки. */
export function nicknameFor(state, endingId) {
  const ch = localizedChar(CHAR_BY_ID[state.charId]);
  const ending = localizedEnding(ENDING_BY_ID[endingId] || ENDINGS[0]);
  const first = (ch?.name || t('common.president')).split(' ')[0];
  const idx = Math.max(0, ENDINGS.findIndex((e) => e.id === ending.id));
  return t('common.nickname', { first, roman: ROMAN[idx], epithet: ending.epithet });
}

/**
 * Итог правления для экрана концовки и таблицы рекордов: очки, оценка, прозвище
 * и снапшоты показателей/счётчиков (копируются, чтобы рекорд не мутировался вместе с state).
 */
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
