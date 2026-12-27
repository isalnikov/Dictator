// Проверка концовок. Возвращает { id, reason } или null. Приоритет — порядок проверок.
import { CHAR_BY_ID } from '../data/characters.js';

export function goalMet(state) {
  const ch = CHAR_BY_ID[state.charId];
  if (!ch || !ch.goal || !ch.goal.cond) return false;
  return Object.entries(ch.goal.cond).every(([k, min]) => (state.stats[k] ?? 0) >= min);
}

export function checkEnding(state) {
  const s = state.stats;

  if (s.treasury < -500) {
    return { id: 'bankruptcy', reason: `Казна ушла в минус: ${Math.round(s.treasury)} млн ₽ при пределе −500. Кредиторы отказались ждать.` };
  }

  if (s.army <= 10) {
    return { id: 'coup', reason: `Армия отвернулась от вас: лояльность ${Math.round(s.army)} из 100. Генералы перестали брать трубку.` };
  }

  if (s.popularity <= 5) {
    return { id: 'revolution', reason: `Народ вышел на улицы: популярность ${Math.round(s.popularity)} из 100.` };
  }

  if (s.popularity <= 15 && s.stability <= 10) {
    return { id: 'revolution', reason: `Стабильность рухнула (${Math.round(s.stability)}), а народ вас не поддерживает (популярность ${Math.round(s.popularity)}).` };
  }

  if (s.media <= 8 && s.oligarchs <= 15) {
    return { id: 'impeachment', reason: `Пресса и элиты отвернулись: медиа ${Math.round(s.media)}, олигархи ${Math.round(s.oligarchs)}. Парламент уже голосует.` };
  }

  if ((s.media + s.oligarchs + s.bureaucracy) / 3 <= 12) {
    return { id: 'impeachment', reason: `Государственная машина встала: медиа, олигархи и бюрократия против вас (среднее ${Math.round((s.media + s.oligarchs + s.bureaucracy) / 3)} из 100).` };
  }

  if (goalMet(state)) {
    return { id: 'ambition', reason: `Личная цель выполнена: ${CHAR_BY_ID[state.charId].goal.desc}.` };
  }

  return null;
}
