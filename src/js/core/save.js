// Сохранение/загрузка/рекорды/настройки. storage передаётся параметром (удобно тестировать).
import { SAVE_VERSION } from './state.js';
import { SECRET_CHARACTER_IDS } from '../data/characters.js';

export const SAVE_KEY = 'dictator_ny_save_v1';
export const SCORES_KEY = 'dictator_ny_scores_v1';
export const SETTINGS_KEY = 'dictator_ny_settings_v1';
export const SECRET_KEY = 'dictator_ny_secrets_v1';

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


// ---------- Секретная коллекция (T-072) ----------
// Открытые секретные президенты хранятся отдельно от сохранения партии и НЕ сбрасываются resetAll:
// каждое успешное переизбрание (48 месяцев) открывает ровно одного случайного ещё закрытого.

export function getUnlockedSecrets(storage) {
  try {
    const raw = storage?.getItem(SECRET_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    // только известные id, без дублей, в порядке открытия
    const seen = new Set();
    const out = [];
    for (const id of list) {
      if (SECRET_CHARACTER_IDS.includes(id) && !seen.has(id)) { seen.add(id); out.push(id); }
    }
    return out;
  } catch {
    return [];
  }
}

export function saveUnlockedSecrets(storage, ids) {
  try {
    storage?.setItem(SECRET_KEY, JSON.stringify([...new Set(ids.filter((id) => SECRET_CHARACTER_IDS.includes(id)))]));
  } catch { /* ignore */ }
}

/** Открыть одного случайного ещё закрытого секретного президента. Возвращает id или null, если все открыты. */
export function unlockRandomSecret(storage, rng = Math.random) {
  const unlocked = getUnlockedSecrets(storage);
  const locked = SECRET_CHARACTER_IDS.filter((id) => !unlocked.includes(id));
  if (locked.length === 0) return null;
  const r = Number(rng());
  const idx = Math.max(0, Math.min(locked.length - 1, Math.floor((Number.isFinite(r) ? r : 0) * locked.length)));
  const id = locked[idx];
  saveUnlockedSecrets(storage, [...unlocked, id]);
  return id;
}

/** Все ли 8 секретных президентов открыты. */
export function allSecretsUnlocked(storage) {
  return getUnlockedSecrets(storage).length >= SECRET_CHARACTER_IDS.length;
}
