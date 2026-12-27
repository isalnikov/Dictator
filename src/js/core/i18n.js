// i18n-каркас. В MVP словарь один — ru; ключи готовы к добавлению языков.
import { UI_RU } from '../i18n/ui-ru.js';

const DICTS = { ru: UI_RU };
export const LOCALES = Object.keys(DICTS);
let current = 'ru';

export function setLocale(locale) {
  if (DICTS[locale]) current = locale;
  return current;
}

export function getLocale() {
  return current;
}

/** t('ui.key', {n: 5}) — подстановка {n}. Отсутствующий ключ возвращается как есть (видно в тестах). */
export function t(key, params) {
  const dict = DICTS[current] || DICTS.ru;
  let s = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : (DICTS.ru[key] ?? key);
  if (params) {
    for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  }
  return s;
}

export function hasKey(key) {
  return Object.prototype.hasOwnProperty.call(UI_RU, key);
}

export function allKeys() {
  return Object.keys(UI_RU);
}
