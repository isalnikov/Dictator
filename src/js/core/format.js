// Форматирование чисел и подписей показателей для UI (ru).
import { t } from './i18n.js';

export const MAIN_STATS = ['treasury', 'popularity', 'stability', 'economy'];
export const EXTRA_STATS = ['army', 'services', 'oligarchs', 'bureaucracy', 'media', 'inflation', 'corruption', 'reputation', 'wealth', 'usa', 'china', 'eu'];
export const PERCENT_STATS = ['popularity', 'stability', 'economy', 'inflation', 'corruption'];

export const MINUS = '\u2212';

export function fmtInt(n) {
  const v = Math.round(Number(n) || 0);
  const s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (v < 0 ? MINUS : '') + s;
}

/** «500 млн ₽», «12%», «55» — значение показателя для чипа/панели. */
export function fmtStat(key, v) {
  if (key === 'treasury' || key === 'wealth') return `${fmtInt(v)} ${t('unit.million')}`;
  if (key === 'inflation' || key === 'corruption') return `${fmtInt(v)}%`;
  return fmtInt(v);
}

/** Дельта со знаком: «+5», «−45 млн», «+1,5%». Дробные значения — с одним знаком после запятой. */
export function fmtDelta(key, d) {
  const n = Math.round((Number(d) || 0) * 10) / 10;
  const sign = n > 0 ? '+' : n < 0 ? MINUS : '';
  const a = Math.abs(n);
  const body = Number.isInteger(a) ? fmtInt(a) : a.toFixed(1).replace('.', ',');
  if (key === 'treasury' || key === 'wealth') return `${sign}${body} млн`;
  if (key === 'inflation' || key === 'corruption') return `${sign}${body}%`;
  return `${sign}${body}`;
}

export function statLabel(key) {
  return t(`stat.${key}`);
}

export function deltaClass(d) {
  return d > 0 ? 'up' : d < 0 ? 'down' : 'flat';
}
