// i18n-ядро: словари интерфейса (ru — оригинал, en/es — переводы), активный язык и t(key, params).
// UI-строки берутся только отсюда; контент (события, герои, концовки...) локализуется в core/content.js.
import { UI_RU } from '../i18n/ui-ru.js';
import { UI_EN } from '../i18n/ui-en.js';
import { UI_ES } from '../i18n/ui-es.js';

// Словари по языкам; ru — источник и фолбэк для отсутствующих ключей.
const DICTS = { ru: UI_RU, en: UI_EN, es: UI_ES };
// Список поддерживаемых языков в порядке показа в настройках.
export const LOCALES = ['ru', 'en', 'es'];
// Текущий активный язык (модульное состояние; меняется только через setLocale).
let current = 'ru';

/**
 * Устанавливает активный язык; неизвестный игнорируется. Возвращает текущий код языка.
 * Заодно обновляет <html lang="..."> в браузере (для скринридеров и SEO).
 */
export function setLocale(locale) {
  if (DICTS[locale]) {
    current = locale;
    if (typeof document !== 'undefined' && document.documentElement) document.documentElement.lang = locale;
  }
  return current;
}

/** Код текущего активного языка. */
export function getLocale() {
  return current;
}

/** t('ui.key', {n: 5}) — подстановка {n}. Отсутствующий ключ ищется в ru, затем возвращается как есть. */
export function t(key, params) {
  const dict = DICTS[current] || DICTS.ru;
  let s = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : (DICTS.ru[key] ?? key);
  if (params) {
    for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  }
  return s;
}

/** Есть ли ключ в словаре указанного языка (по умолчанию ru) — для тестов полноты. */
export function hasKey(key, locale = 'ru') {
  const d = DICTS[locale] || DICTS.ru;
  return Object.prototype.hasOwnProperty.call(d, key);
}

/** Все ключи словаря (по умолчанию ru). */
export function allKeys(locale = 'ru') {
  const d = DICTS[locale] || DICTS.ru;
  return Object.keys(d);
}

/** Словарь языка целиком (для проверок в тестах/валидаторе). */
export function getDict(locale = 'ru') {
  return DICTS[locale] || null;
}
