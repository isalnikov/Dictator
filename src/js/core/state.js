// Состояние партии: создание, детерминированные подпотоки ГПСЧ, календарь.
import { Rng, hashSeed } from './rng.js';
import { clampStat } from './effects.js';
import { CHAR_BY_ID } from '../data/characters.js';
import { initMeters } from './mechanics.js';
import { t } from './i18n.js';
import { GAME_META } from '../game-meta.js';

// Версия формата сохранения: записи с другой версией отбрасываются при загрузке (см. validState в save.js).
export const SAVE_VERSION = 1;
export const TERM_MONTHS = GAME_META.termMonths; // длительность срока (48 мес. = 4 года) — после этого переизбрание (концовка)

// Базовые показатели на начало партии; персонаж корректирует их дельтами из ch.start (см. createInitialState).
export const BASE_STATS = {
  treasury: 500,
  popularity: 55,
  stability: 60,
  economy: 55,
  army: 50,
  guard: 30, // личная охрана: вместе с армией отбивает штурм дворца (см. endings.js)
  services: 45,
  oligarchs: 50,
  bureaucracy: 50,
  media: 50,
  inflation: 12,
  corruption: 35,
  reputation: 50,
  wealth: 10,
  usa: 50,
  china: 50,
  eu: 50,
};

// Названия месяцев; порядок задаёт календарь партии (старт — январь 2027).
export const MONTH_NAMES = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

/**
 * Номер месяца власти (1-й = январь 2027) → { month, name, year }.
 * Название циклично по 12; год растёт каждые 12 месяцев.
 */
export function monthInfo(month) {
  const idx = (((month - 1) % 12) + 12) % 12;
  // Название месяца берётся из словаря активного языка (month.1..month.12), фолбэк — русское.
  return { month, name: t(`month.${idx + 1}`), year: 2027 + Math.floor((month - 1) / 12) };
}

/** «Январь 2027» — подпись месяца для UI и журнала. */
export function monthLabel(month) {
  const i = monthInfo(month);
  return `${i.name} ${i.year}`;
}

/**
 * Создаёт начальное состояние партии (фазы event, месяц 1).
 * Бросает Error при неизвестном charId. Дельты персонажа (ch.start) применяются
 * к BASE_STATS с клампингом; шкалы секретных президентов инициализирует initMeters.
 */
export function createInitialState(charId, seed = Date.now()) {
  const ch = CHAR_BY_ID[charId];
  if (!ch) throw new Error(`Неизвестный персонаж: ${charId}`);
  const stats = { ...BASE_STATS };
  for (const [k, v] of Object.entries(ch.start || {})) {
    if (k in stats) stats[k] = clampStat(k, stats[k] + v);
  }
  const state = {
    v: SAVE_VERSION,
    charId,
    seed: String(seed),
    month: 1,
    phase: 'event', // event → outcome → ended
    stats,
    meters: {}, // шкалы секретных президентов (см. core/mechanics.js)
    flags: {},
    used: {},
    pending: [],
    log: [],
    current: null, // { id } — текущее событие в фазе event
    outcome: null, // результат выбора в фазе outcome
    ending: null, // { id, reason, result } в фазе ended
    lastEventId: null,
    monthReport: null,
    counters: { eventsSeen: 0, choices: 0, promisesKept: 0, abilitiesUsed: 0, goalDone: 0, threatsRepelled: 0, threatsFailed: 0, aidReceived: 0 },
    ability: { lastUsed: -99 },
  };
  initMeters(state);
  return state;
}

/** Независимый детерминированный поток ГПСЧ на (seed, месяц, назначение). */
export function subRng(state, tag = '') {
  return new Rng(hashSeed(`${state.seed}:${state.month}:${tag}`));
}
