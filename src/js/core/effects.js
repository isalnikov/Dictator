// Эффекты и показатели государства: единая точка клампинга и применения дельт.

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

export const ALL_STATS = Object.keys(STAT_LIMITS);

export function clampStat(key, v) {
  const lim = STAT_LIMITS[key];
  if (!lim) return Number.isFinite(v) ? v : 0;
  if (Number.isNaN(v)) return lim[0];
  // +Infinity прижимается к верхней границе, -Infinity — к нижней (Math.min/max работают с бесконечностями)
  return Math.min(lim[1], Math.max(lim[0], v));
}

function round1(x) {
  return Math.round(x * 10) / 10;
}

// Софт-кап: чем выше показатель, тем труднее его поднять (борьба с «всё по 100»).
// Отрицательные эффекты, деньги (treasury/wealth) и «плохие» показатели (инфляция/коррупция) не режутся.
const SOFT_CAP_KEYS = new Set([
  'popularity', 'stability', 'economy', 'army', 'guard', 'services', 'oligarchs',
  'bureaucracy', 'media', 'reputation', 'usa', 'china', 'eu',
]);

export function softCapFactor(before) {
  if (before >= 80) return 0.2;
  if (before >= 65) return 0.45;
  if (before >= 50) return 0.75;
  return 1;
}

/**
 * Применяет дельты к state.stats с клампингом и софт-капом на рост высоких показателей.
 * Возвращает фактические изменения (только ненулевые), округлённые до 0.1.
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
