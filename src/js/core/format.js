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

/** Денежные показатели (млн ₽); все остальные — проценты 0–100%. */
const MONEY_STATS = ['treasury', 'wealth'];

/** «500 млн ₽», «12%», «55%» — значение показателя для чипа/панели. Единицы всегда видны. */
export function fmtStat(key, v) {
  if (MONEY_STATS.includes(key)) return `${fmtInt(v)} ${t('unit.million')}`;
  return `${fmtInt(v)}%`;
}

/** Дельта со знаком и единицей: «+5%», «−45 млн», «+1,5%». Дробные значения — с одним знаком после запятой. */
export function fmtDelta(key, d) {
  const n = Math.round((Number(d) || 0) * 10) / 10;
  const sign = n > 0 ? '+' : n < 0 ? MINUS : '';
  const a = Math.abs(n);
  const body = Number.isInteger(a) ? fmtInt(a) : a.toFixed(1).replace('.', ',');
  if (MONEY_STATS.includes(key)) return `${sign}${body} ${t('unit.deltaMillion')}`;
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
