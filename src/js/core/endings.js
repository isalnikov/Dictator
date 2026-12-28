// Проверка концовок. Возвращает { id, reason } или null. Приоритет — порядок проверок.
import { CHAR_BY_ID } from '../data/characters.js';
import { t } from './i18n.js';
import { fmtMoney } from './format.js';

/** Сила повстанцев при штурме дворца; охрана + армия ≥ этой величины — штурм отбит. */
export const REBEL_POWER = 110;

/**
 * Условия революции (штурм дворца). Возвращает текст причины или null,
 * пока народ не вышел: порог — популярность ≤ 5, стабильность ≤ 5 или их связка 15+10.
 */
function revolutionReason(s) {
  if (s.popularity <= 5) return t('reason.revolution_pop', { p: Math.round(s.popularity) });
  // Государство развалилось: стабильность на нуле — улица берёт власть сама
  if (s.stability <= 5) return t('reason.revolution_stab', { s: Math.round(s.stability) });
  // Комбинированный провал: стабильность рухнула и народной поддержки нет
  if (s.popularity <= 15 && s.stability <= 10) return t('reason.revolution_both', { s: Math.round(s.stability), p: Math.round(s.popularity) });
  return null;
}

/**
 * Выполнена ли личная цель персонажа: либо собственный чек (секретные президенты:
 * шкалы meters, флаги, «≤»-условия), либо все минимумы из goal.cond достигнуты.
 */
export function goalMet(state) {
  const ch = CHAR_BY_ID[state.charId];
  if (!ch || !ch.goal) return false;
  // Секретные президенты могут задать собственную проверку (шкалы meters, флаги, «≤»-условия)
  if (typeof ch.goal.check === 'function') return !!ch.goal.check(state);
  if (!ch.goal.cond) return false;
  return Object.entries(ch.goal.cond).every(([k, min]) => (state.stats[k] ?? 0) >= min);
}

/**
 * Проверяет концовки по приоритету: банкротство → переворот → революция (с шансом отбития)
 * → импичмент. Возвращает { id, reason } или null (партия продолжается).
 */
export function checkEnding(state) {
  const s = state.stats;

  // Банкротство: казна глубже −500 млн ₽ — кредиторы закрывают кран.
  if (s.treasury < -500) {
    return { id: 'bankruptcy', reason: t('reason.bankruptcy', { t: fmtMoney(s.treasury) }) };
  }

  // Переворот: лояльность армии ≤ 10 — генералы уже не берут трубку.
  if (s.army <= 10) {
    return { id: 'coup', reason: t('reason.coup', { a: Math.round(s.army) }) };
  }

  const rev = revolutionReason(s);
  if (rev) {
    // Штурм дворца: личная охрана вместе с армией может отбить повстанцев.
    // Если в этом месяце штурм уже отбит — до следующего месяца улица зализывает раны.
    const alreadyRepelled = state.flags && state.flags.repelMonth === state.month;
    if (alreadyRepelled) return null;
    const defense = (s.guard || 0) + s.army;
    if (defense >= REBEL_POWER) {
      return {
        id: '__repel',
        repel: true,
        reason: t('reason.repel', { g: Math.round(s.guard || 0), a: Math.round(s.army), d: Math.round(defense), r: REBEL_POWER }),
      };
    }
    return { id: 'revolution', reason: rev };
  }

  // Импичмент: парламентская поддержка потеряна. Условия откалиброваны по симуляциям баланса
  // (docs/reports/BALANCE.md): либо пресса и элиты против, либо аппарат встал, либо олигархи и медиа отвернулись.
  if (s.media <= 20 && s.oligarchs <= 45) {
    return { id: 'impeachment', reason: t('reason.impeachment_press', { m: Math.round(s.media), o: Math.round(s.oligarchs) }) };
  }

  if (s.media <= 50 && s.oligarchs <= 35) {
    return { id: 'impeachment', reason: t('reason.impeachment_olig', { o: Math.round(s.oligarchs), m: Math.round(s.media) }) };
  }

  if ((s.media + s.oligarchs + s.bureaucracy) / 3 <= 38) {
    return { id: 'impeachment', reason: t('reason.impeachment_machine', { avg: Math.round((s.media + s.oligarchs + s.bureaucracy) / 3) }) };
  }

  // Личная амбиция НЕ завершает партию автоматически (иначе она обрывала бы большинство партий):
  // достигнутая цель (с 12-го месяца) фиксируется как достижение и открывает «Уйти на пике» в меню (engine.retireOnTop).
  return null;
}
