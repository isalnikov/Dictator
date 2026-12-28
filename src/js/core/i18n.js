// i18n-каркас. В MVP словарь один — ru; ключи готовы к добавлению языков.
import { UI_RU } from '../i18n/ui-ru.js';

// Словари по языкам; в MVP только ru — структура готова к добавлению новых.
const DICTS = { ru: UI_RU };
// Список поддерживаемых языков (ключи DICTS).
export const LOCALES = Object.keys(DICTS);
// Текущий активный язык (модульное состояние; меняется только через setLocale).
let current = 'ru';

/** Устанавливает активный язык; неизвестный игнорируется. Возвращает текущий код языка. */
export function setLocale(locale) {
  if (DICTS[locale]) current = locale;
  return current;
}

/** Код текущего активного языка. */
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

/** Есть ли ключ в ru-словаре (используется тестами полноты и UI-проверками). */
export function hasKey(key) {
  return Object.prototype.hasOwnProperty.call(UI_RU, key);
}

/** Все ключи ru-словаря. */
export function allKeys() {
  return Object.keys(UI_RU);
}
