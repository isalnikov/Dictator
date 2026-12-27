// Фракции: лояльность + сила, оценка рисков для панели «Ещё».
import { FACTIONS } from '../data/factions.js';
import { clampStat } from './effects.js';

export function factionState(state, f) {
  const loyalty = Math.round(state.stats[f.stat] ?? 0);
  const powerRaw = f.basePower
    + Math.floor((state.month - 1) / 4) * 1.5
    + (loyalty >= 70 ? 10 : loyalty <= 30 ? -5 : 0);
  return {
    id: f.id,
    name: f.name,
    want: f.want,
    concern: f.concern || '',
    loyalty,
    power: Math.round(clampStat('army', powerRaw)),
  };
}

export function allFactions(state) {
  return FACTIONS.map((f) => factionState(state, f));
}

function clampRisk(x) {
  return Math.max(0, Math.min(100, Math.round(x)));
}

/** Оценка рисков 0–100 для отображения (не влияет на концовки напрямую). */
export function riskHints(state) {
  const s = state.stats;
  const armyPower = factionState(state, FACTIONS.find((f) => f.id === 'army')).power;
  return {
    coup: clampRisk(s.army <= 10 ? 100 : (45 - s.army) * 2.2 + (armyPower - 60) - (s.services - 50) * 0.3),
    revolution: clampRisk(s.popularity <= 5 ? 100 : (35 - s.popularity) * 2.0 + (40 - s.stability) * 1.2),
    impeachment: clampRisk((35 - s.media) * 1.5 + (35 - s.oligarchs) * 1.2 + (30 - s.bureaucracy) * 0.8),
    bankruptcy: clampRisk(s.treasury < 0 ? -s.treasury / 5 : 0),
  };
}
