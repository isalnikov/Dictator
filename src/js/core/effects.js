// Эффекты и показатели государства: единая точка клампинга и применения дельт.

// Диапазоны показателей [мин, макс]: проценты 0–100, казна −9999…99999, личные деньги 0…99999.
export const STAT_LIMITS = {
  popularity: [0, 100],
  stability: [0, 100],
  economy: [0, 100],
  army: [0, 100],
  guard: [0, 100],
  services: [0, 100],
  oligarchs: [0, 100],
  bureaucracy: [0, 100],
  media: [0, 100],
  reputation: [0, 100],
  inflation: [0, 100],
  corruption: [0, 100],
  usa: [0, 100],
  china: [0, 100],
  eu: [0, 100],
  treasury: [-9999, 99999],
  wealth: [0, 99999],
};

// Все ключи показателей (порядок = порядок STAT_LIMITS); используется для перебора и проверки.
export const ALL_STATS = Object.keys(STAT_LIMITS);

/**
 * Прижимает значение показателя в его диапазон (STAT_LIMITS).
 * Неизвестный ключ — возвращает v как есть (или 0, если значение не число); NaN — нижняя граница.
 */
export function clampStat(key, v) {
  const lim = STAT_LIMITS[key];
  if (!lim) return Number.isFinite(v) ? v : 0;
  if (Number.isNaN(v)) return lim[0];
  // +Infinity прижимается к верхней границе, -Infinity — к нижней (Math.min/max работают с бесконечностями)
  return Math.min(lim[1], Math.max(lim[0], v));
}

// Округление до 0.1 — единая точность всех отображаемых дельт.
function round1(x) {
  return Math.round(x * 10) / 10;
}

// Софт-кап: чем выше показатель, тем труднее его поднять (борьба с «всё по 100»).
// Отрицательные эффекты, деньги (treasury/wealth) и «плохие» показатели (инфляция/коррупция) не режутся.
const SOFT_CAP_KEYS = new Set([
  'popularity', 'stability', 'economy', 'army', 'guard', 'services', 'oligarchs',
  'bureaucracy', 'media', 'reputation', 'usa', 'china', 'eu',
]);

/**
 * Софт-кап роста: множитель положительной дельты по текущему значению показателя.
 * ≥80 → ×0.2, ≥65 → ×0.45, ≥50 → ×0.75, иначе ×1. Отрицательные дельты не режутся.
 */
export function softCapFactor(before) {
  if (before >= 80) return 0.2;
  if (before >= 65) return 0.45;
  if (before >= 50) return 0.75;
  return 1;
}

/**
 * Применяет дельты к state.stats с клампингом и софт-капом на рост высоких показателей.
 * Мутирует state. Возвращает фактические изменения (только ненулевые), округлённые до 0.1;
 * ключи, отсутствующие в state.stats, молча игнорируются.
 */
export function applyEffects(state, effects) {
  const applied = {};
  if (!effects) return applied;
  for (const [k, dv] of Object.entries(effects)) {
    if (!(k in state.stats)) continue;
    const delta = Number(dv);
    if (!Number.isFinite(delta) || delta === 0) continue;
    const before = state.stats[k];
    const eff = (delta > 0 && SOFT_CAP_KEYS.has(k)) ? delta * softCapFactor(before) : delta;
    const after = clampStat(k, before + eff);
    const real = round1(after - before);
    state.stats[k] = after;
    if (real !== 0) applied[k] = round1((applied[k] || 0) + real);
  }
  return applied;
}

/** Сливает два словаря дельт (для отображения «итого за ход»). */
export function mergeDeltas(...lists) {
  const out = {};
  for (const d of lists) {
    if (!d) continue;
    for (const [k, v] of Object.entries(d)) {
      if (!Number.isFinite(v)) continue;
      out[k] = round1((out[k] || 0) + v);
    }
  }
  return out;
}
