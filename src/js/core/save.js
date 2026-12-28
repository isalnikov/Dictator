// Сохранение/загрузка/рекорды/настройки. storage передаётся параметром (удобно тестировать).
import { SAVE_VERSION } from './state.js';
import { SECRET_CHARACTER_IDS, COLLECTIBLE_IDS, SUPER_SECRET_CHARACTER } from '../data/characters.js';

// Ключи localStorage: сохранение партии, таблица рекордов, настройки, секретная коллекция.
export const SAVE_KEY = 'dictator_ny_save_v1';
export const SCORES_KEY = 'dictator_ny_scores_v1';
export const SETTINGS_KEY = 'dictator_ny_settings_v1';
export const SECRET_KEY = 'dictator_ny_secrets_v1';
export const WINS_KEY = 'dictator_ny_wins_v1'; // счётчик успешных перевыборов (для открытия Батьки)
export const BATKA_WINS_REQUIRED = 5; // супер-секретный Батька открывается за 5 побед

// Настройки по умолчанию; при загрузке объединяются с сохранёнными (новые поля получают дефолты).
export const DEFAULT_SETTINGS = {
  musicOn: true,
  sfxOn: true,
  musicVolume: 0.6,
  sfxVolume: 0.8,
  locale: 'ru',
  tutorialSeen: false,
};

/**
 * Записывает состояние партии как JSON в storage (передаётся параметром — удобно тестировать).
 * @returns true при успехе; false, если аргументов нет или хранилище отказало.
 */
export function saveGame(storage, state) {
  if (!storage || !state) return false;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

// Проверка структуры сохранения: версия, персонаж, месяц ≥ 1, ключевые показатели — числа,
// pending/log — массивы. Мусорные или устаревшие записи так не проходят.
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

/** Загружает сохранение; null, если его нет, оно повреждено или старой версии. */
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

// Удаляет сохранение партии (рекорды и настройки не трогает).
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

// Таблица рекордов (список записей); [] при ошибке или мусоре в хранилище.
export function getScores(storage) {
  try {
    const raw = storage?.getItem(SCORES_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/**
 * Добавляет запись рекорда, сортирует по очкам по убыванию и оставляет верх `limit`.
 * Мутирует хранилище; возвращает обновлённый топ-список.
 */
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

/** Настройки, объединённые с дефолтами: отсутствующие или битые поля заменяются значениями по умолчанию. */
export function loadSettings(storage) {
  try {
    const raw = storage?.getItem(SETTINGS_KEY);
    const s = raw ? JSON.parse(raw) : null;
    return { ...DEFAULT_SETTINGS, ...(s && typeof s === 'object' ? s : {}) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

// Пишет настройки поверх дефолтов: лишние поля сохраняются, недостающие получают дефолты.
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

/** Открытые секретные президенты: только известные id, без дублей, в порядке открытия. */
export function getUnlockedSecrets(storage) {
  try {
    const raw = storage?.getItem(SECRET_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    // только известные id, без дублей, в порядке открытия
    const seen = new Set();
    const out = [];
    for (const id of list) {
      if (COLLECTIBLE_IDS.includes(id) && !seen.has(id)) { seen.add(id); out.push(id); }
    }
    return out;
  } catch {
    return [];
  }
}

// Сохраняет коллекцию: отфильтровывает неизвестные id и убирает дубли.
export function saveUnlockedSecrets(storage, ids) {
  try {
    storage?.setItem(SECRET_KEY, JSON.stringify([...new Set(ids.filter((id) => COLLECTIBLE_IDS.includes(id)))]));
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
  return COLLECTIBLE_IDS.every((id) => getUnlockedSecrets(storage).includes(id));
}


// ---------- Победы на перевыборах и супер-секретный Батька (T-082) ----------
// Считаются успешные завершённые партии (обычное переизбрание или «Великая картофельная держава»),
// а не раунды. Счётчик хранится отдельно от сохранения партии и не сбрасывается resetAll.

/** Сколько успешных перевыборов накоплено (целое ≥ 0; битые данные → 0). */
export function getWins(storage) {
  try {
    const raw = storage?.getItem(WINS_KEY);
    const n = raw ? Number(JSON.parse(raw)) : 0;
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

/** Записать счётчик побед (используется также тестовым параметром ?wins=N). */
export function setWins(storage, n) {
  const v = Math.max(0, Math.floor(Number(n) || 0));
  try { storage?.setItem(WINS_KEY, JSON.stringify(v)); } catch { /* ignore */ }
  return v;
}

/** Засчитать одну победу на перевыборах; возвращает новое значение счётчика. */
export function addWin(storage) {
  return setWins(storage, getWins(storage) + 1);
}

/** Открыть супер-секретного Батьку навсегда (идемпотентно). Возвращает id 'batka' или null, если уже открыт. */
export function unlockSuperSecret(storage) {
  const id = SUPER_SECRET_CHARACTER.id;
  const unlocked = getUnlockedSecrets(storage);
  if (unlocked.includes(id)) return null;
  saveUnlockedSecrets(storage, [...unlocked, id]);
  return id;
}

/** Открыт ли супер-секретный Батька. */
export function isSuperSecretUnlocked(storage) {
  return getUnlockedSecrets(storage).includes(SUPER_SECRET_CHARACTER.id);
}
