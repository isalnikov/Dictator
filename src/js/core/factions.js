// Фракции: лояльность + сила, оценка рисков для панели «Ещё».
import { FACTIONS } from '../data/factions.js';
import { clampStat } from './effects.js';
import { REBEL_POWER } from './endings.js';

/**
 * Текущее состояние фракции: лояльность = соответствующий показатель (0–100),
 * сила = basePower + рост времени (+1.5 каждые 4 месяца) + бонус/штраф за лояльность.
 */
export function factionState(state, f) {
  const loyalty = Math.round(state.stats[f.stat] ?? 0);
  const powerRaw = f.basePower
    + Math.floor((state.month - 1) / 4) * 1.5
    + (loyalty >= 70 ? 10 : loyalty <= 30 ? -5 : 0);
  return {
    id: f.id,
    name: f.name,
    want: f.want,
    loyalty,
    power: Math.round(clampStat('army', powerRaw)),
  };
}

/** Все фракции в текущем состоянии (для панели «Ещё» и событий-требований). */
export function allFactions(state) {
  return FACTIONS.map((f) => factionState(state, f));
}

// Риск приводится к целому 0–100; нечисловые значения считаются нулём.
function clampRisk(x) {
  if (!Number.isFinite(x)) return 0;
  return Math.max(0, Math.min(100, Math.round(x)));
}

/**
 * Оценка рисков 0–100 для панели «Ещё» (не влияет на концовки напрямую, но считается по тем же порогам).
 * Риски растут заранее, по мере приближения показателей к опасной зоне, и обнуляются с запасом:
 *  - переворот: армия (порог концовки ≤ 10%) — риск появляется при армии ниже ~48%;
 *  - революция: популярность (≤ 5) и стабильность (≤ 5; либо 15+10) — риск растёт при популярности < 48 или стабильности < 45;
 *  - импичмент: (медиа ≤ 20 и олигархи ≤ 45) / (олигархи ≤ 35 и медиа ≤ 50) / среднее(медиа, олигархи, бюрократия) ≤ 38;
 *  - банкротство: казна < −500 млн ₽; риск появляется, когда в казне остаётся меньше ~120 млн ₽.
 * Дополнительно возвращает флаги: defend (охрана + армия ≥ 110 — штурм дворца отобьют) и helicopter (есть вертолёт).
 */
export function riskHints(state) {
  const s = state.stats;
  const armyPower = factionState(state, FACTIONS.find((f) => f.id === 'army')).power;
  const defense = (s.guard || 0) + s.army;
  const heli = !!(state.flags && state.flags.helicopter);

  // Переворот
  const coup = s.army <= 10 ? 100 : (48 - s.army) * 2.4 + (armyPower - 60) - (s.services - 50) * 0.3;

  // Революция (штурм дворца): риск растёт от любого из факторов (низкая популярность или низкая стабильность),
  // а не только от их суммы — высокий второй показатель не «гасит» первый
  let revolution = s.popularity <= 5 || s.stability <= 5
    ? 100
    : Math.max(
      (48 - s.popularity) * 2.2,
      (45 - s.stability) * 2.0,
      (48 - s.popularity) * 1.1 + (45 - s.stability) * 1.4,
    );
  if (revolution > 0 && defense >= REBEL_POWER) revolution *= 0.55; // охрана и армия отобьют штурм

  // Импичмент — по трём актуальным условиям концовки
  const impeachment = Math.max(
    (30 - s.media) * 2.2 + (50 - s.oligarchs) * 1.2,                          // пресса + элиты
    (45 - s.oligarchs) * 2.2 + (52 - s.media) * 1.1,                          // олигархи + медиа
    ((52 - s.media) + (52 - s.oligarchs) + (48 - s.bureaucracy)) * 0.9,       // аппарат встал
  );

  // Банкротство: −500 — концовка; предупреждаем заранее, когда казна тает ниже ~120 млн ₽
  const bankruptcy = s.treasury <= -500
    ? 100
    : s.treasury < 0
      ? -s.treasury / 5
      : Math.max(0, 120 - s.treasury) * 0.05;

  return {
    coup: clampRisk(coup),
    revolution: clampRisk(revolution),
    impeachment: clampRisk(impeachment),
    bankruptcy: clampRisk(bankruptcy),
    defend: defense >= REBEL_POWER,
    helicopter: heli,
  };
}
