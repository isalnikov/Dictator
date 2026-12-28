// Утилиты форматирования для HTML-шаблонов всех экранов.

/**
 * Экранирует строку для безопасной вставки в HTML-шаблон.
 * @param {*} s любое значение (null/undefined → '')
 * @returns {string} строка с экранированными &<>"'
 */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/**
 * Форматирует число со знаком для дельт показателей: «+5», «−3» (минус U+2212), «0» без знака.
 * @param {number} n значение дельты (нечисло → 0)
 * @returns {string}
 */
export function signed(n) {
  const v = Math.round(Number(n) || 0);
  return (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v);
}
