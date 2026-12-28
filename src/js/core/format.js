// Форматирование чисел и подписей показателей для UI (ru).
import { t } from './i18n.js';

// Группировки показателей для UI: MAIN — верхняя панель, EXTRA — дополнительные,
// PERCENT — отображаются со знаком процента.
export const MAIN_STATS = ['treasury', 'popularity', 'stability', 'economy'];
export const EXTRA_STATS = ['army', 'guard', 'services', 'oligarchs', 'bureaucracy', 'media', 'inflation', 'corruption', 'reputation', 'wealth', 'usa', 'china', 'eu'];
export const PERCENT_STATS = ['popularity', 'stability', 'economy', 'inflation', 'corruption'];

// Юникод-минус (U+2212): шире дефиса и ровнее смотрится рядом со «+».
export const MINUS = '\u2212';

/** Целое с разделением разрядов пробелами («1 234»); отрицательные — через U+2212. */
export function fmtInt(n) {
  const v = Math.round(Number(n) || 0);
  const s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (v < 0 ? MINUS : '') + s;
}

/** Денежные показатели (млн в локальной валюте); все остальные — проценты 0–100%. */
const MONEY_STATS = ['treasury', 'wealth'];

/**
 * Сумма в локальной валюте активного языка: RU «−500 млн ₽», EN «−$500M», ES «−$500 M».
 * Шаблон и символ валюты живут в словаре ('money.amount'), поэтому ₽ остаётся только в русском.
 */
export function fmtMoney(n) {
  const v = Math.round(Number(n) || 0);
  const sign = v < 0 ? MINUS : '';
  return t('money.amount', { sign, n: fmtInt(Math.abs(v)) });
}

/** «500 млн ₽», «12%», «55%» — значение показателя для чипа/панели. Единицы всегда видны. */
export function fmtStat(key, v) {
  if (MONEY_STATS.includes(key)) return fmtMoney(v);
  return `${fmtInt(v)}%`;
}

/** Дельта со знаком и единицей: «+5%», «−45 млн», «+1,5%». Дробные значения — с одним знаком после запятой. */
export function fmtDelta(key, d) {
  const n = Math.round((Number(d) || 0) * 10) / 10;
  const sign = n > 0 ? '+' : n < 0 ? MINUS : '';
  const a = Math.abs(n);
  const body = Number.isInteger(a) ? fmtInt(a) : a.toFixed(1).replace('.', ',');
  if (MONEY_STATS.includes(key)) return t('money.delta', { sign, n: body });
  return `${sign}${body}%`;
}

/** Русское название показателя через i18n (ключ «stat.<key>»). */
export function statLabel(key) {
  return t(`stat.${key}`);
}

/** CSS-класс для окраски дельты в UI: 'up' / 'down' / 'flat'. */
export function deltaClass(d) {
  return d > 0 ? 'up' : d < 0 ? 'down' : 'flat';
}
