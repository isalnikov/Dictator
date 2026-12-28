// Общий индекс событий: агрегирует все группы событий в один плоский список.
// Группы лежат отдельными файлами (core, political, economic, international, absurd,
// personal-a/b, demands-a/b, secret-a/b) — каждая экспортирует default-массив событий
// с общим контрактом (id, type, weight, minMonth, options...; см. tools/validate-events.mjs).
// Новые группы подключаются здесь: import → EVENT_GROUPS → spread в EVENTS.
// Файлом правит интегратор (см. историю JOURNAL).
import core from './core.js';
import political from './political.js';
import economic from './economic.js';
import international from './international.js';
import absurd from './absurd.js';
import personalA from './personal-a.js';
import personalB from './personal-b.js';
import demandsA from './demands-a.js';
import demandsB from './demands-b.js';
import secretA from './secret-a.js';
import secretB from './secret-b.js';
import secretSuper from './secret-super.js';

/** Все группы событий (для валидаторов, симуляций и отчётов по группам). */
export const EVENT_GROUPS = {
  core,
  political,
  economic,
  international,
  absurd,
  personalA,
  personalB,
  demandsA,
  demandsB,
  secretA,
  secretB,
  secretSuper,
};

/**
 * Плоский список всех событий (197 шт.): движок (core/engine.js) выбирает из него
 * события по весу/мин. месяцу/условиям; порядок групп на выборку не влияет.
 */
export const EVENTS = [
  ...core,
  ...political,
  ...economic,
  ...international,
  ...absurd,
  ...personalA,
  ...personalB,
  ...demandsA,
  ...demandsB,
  ...secretA,
  ...secretB,
  ...secretSuper,
];

/** Словарь событий по id (карточка исхода, тесты, кросс-ссылки). */
export const EVENT_BY_ID = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
