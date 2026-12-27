// Сохранение/загрузка/рекорды/настройки. storage передаётся параметром (удобно тестировать).
import { SAVE_VERSION } from './state.js';

export const SAVE_KEY = 'dictator_ny_save_v1';
export const SCORES_KEY = 'dictator_ny_scores_v1';
export const SETTINGS_KEY = 'dictator_ny_settings_v1';

export const DEFAULT_SETTINGS = {
  musicOn: true,
  sfxOn: true,
  musicVolume: 0.6,
  sfxVolume: 0.8,
  locale: 'ru',
  tutorialSeen: false,
};

export function saveGame(storage, state) {
  if (!storage || !state) return false;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function validState(s) {
  if (!s || typeof s !== 'object') return false;
  if (s.v !== SAVE_VERSION) return false;
  if (typeof s.charId !== 'string' || typeof s.month !== 'number' || !(s.month >= 1)) return false;
  if (!s.stats || typeof s.stats !== 'object') return false;
  for (const k of ['treasury', 'popularity', 'stability', 'economy']) {
    if (typeof s.stats[k] !== 'number' || !Number.isFinite(s.stats[k])) return false;
  }
  if (!Array.isArray(s.pending) || !Array.isArray(s.log)) return false;
  return true;
}

export function loadGame(storage) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    return validState(s) ? s : null;
  } catch {
    return null;
  }
}

export function clearSave(storage) {
  try {
    storage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

/** Полный сброс: сохранение партии + таблица рекордов (настройки не трогаем). */
export function resetAll(storage) {
  clearSave(storage);
  try {
    storage?.removeItem(SCORES_KEY);
  } catch {
    /* ignore */
  }
}

export function getScores(storage) {
  try {
    const raw = storage?.getItem(SCORES_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function addScore(storage, entry, limit = 10) {
  const list = getScores(storage);
  list.push(entry);
  list.sort((a, b) => (b.score || 0) - (a.score || 0));
  const top = list.slice(0, limit);
  try {
    storage?.setItem(SCORES_KEY, JSON.stringify(top));
  } catch {
    /* ignore */
  }
  return top;
}

export function loadSettings(storage) {
  try {
    const raw = storage?.getItem(SETTINGS_KEY);
    const s = raw ? JSON.parse(raw) : null;
    return { ...DEFAULT_SETTINGS, ...(s && typeof s === 'object' ? s : {}) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(storage, settings) {
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify({ ...DEFAULT_SETTINGS, ...settings }));
  } catch {
    /* ignore */
  }
}
