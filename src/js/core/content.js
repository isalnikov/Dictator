// Локализация контента: события, персонажи, концовки, фракции, шкалы и тексты способностей.
// Русские данные (src/js/data) — источник; для en/es переводы лежат в src/js/i18n/content-<loc>.js.
// Функции возвращают копию объекта с переведёнными полями (или исходный объект для ru/без перевода),
// кэшируют результат по (язык, id), чтобы не пересобирать на каждый рендер.
import { getLocale } from './i18n.js';
import { CONTENT_EN } from '../i18n/content-en.js';
import { CONTENT_ES } from '../i18n/content-es.js';

const CONTENT = { ru: null, en: CONTENT_EN, es: CONTENT_ES };
const cache = new Map();

/** Контент-словарь для языка (null для ru — русские данные и есть оригинал). */
export function contentFor(locale = getLocale()) {
  return CONTENT[locale] || null;
}

/** Событие с переведёнными title/text/options (label, hint, result, delayed[].text). */
export function localizedEvent(ev) {
  if (!ev) return ev;
  const loc = getLocale();
  const c = contentFor(loc);
  if (!c) return ev;
  const key = `ev:${loc}:${ev.id}`;
  if (cache.has(key)) return cache.get(key);
  const te = c.events && c.events[ev.id];
  let out = ev;
  if (te) {
    out = {
      ...ev,
      title: te.title ?? ev.title,
      text: te.text ?? ev.text,
      options: ev.options.map((o, i) => {
        const to = te.options && te.options[i];
        if (!to) return o;
        return {
          ...o,
          label: to.label ?? o.label,
          hint: to.hint ?? o.hint,
          result: to.result ?? o.result,
          delayed: (o.delayed || []).map((d, j) => ({ ...d, text: (to.delayed && to.delayed[j]) ?? d.text })),
        };
      }),
    };
  }
  cache.set(key, out);
  return out;
}

/** Персонаж с переведёнными именем, титулом, чертами, способностью, целью, фразами и пассивкой. */
export function localizedChar(ch) {
  if (!ch) return ch;
  const loc = getLocale();
  const c = contentFor(loc);
  if (!c) return ch;
  const key = `char:${loc}:${ch.id}`;
  if (cache.has(key)) return cache.get(key);
  const tc = c.characters && c.characters[ch.id];
  let out = ch;
  if (tc) {
    const meterTr = ch.meter && c.meters && c.meters[ch.meter.key];
    out = {
      ...ch,
      name: tc.name ?? ch.name,
      short: tc.short ?? ch.short,
      title: tc.title ?? ch.title,
      tagline: tc.tagline ?? ch.tagline,
      traits: Array.isArray(tc.traits) && tc.traits.length ? tc.traits : ch.traits,
      weakness: tc.weakness ?? ch.weakness,
      phrases: Array.isArray(tc.phrases) && tc.phrases.length ? tc.phrases : ch.phrases,
      ability: { ...ch.ability, name: tc.ability?.name ?? ch.ability.name, desc: tc.ability?.desc ?? ch.ability.desc },
      goal: { ...ch.goal, desc: tc.goal?.desc ?? ch.goal.desc },
      ...(ch.passive ? { passive: { ...ch.passive, name: tc.passive?.name ?? ch.passive.name, desc: tc.passive?.desc ?? ch.passive.desc } } : {}),
      ...(tc.unlockHint != null ? { unlockHint: tc.unlockHint } : {}),
      ...(ch.meter && meterTr ? { meter: { ...ch.meter, name: meterTr.name ?? ch.meter.name } } : {}),
    };
  }
  cache.set(key, out);
  return out;
}

/** Концовка с переведёнными title/text/epithet. */
export function localizedEnding(def) {
  if (!def) return def;
  const loc = getLocale();
  const c = contentFor(loc);
  if (!c) return def;
  const key = `ending:${loc}:${def.id}`;
  if (cache.has(key)) return cache.get(key);
  const te = c.endings && c.endings[def.id];
  let out = def;
  if (te) out = { ...def, title: te.title ?? def.title, text: te.text ?? def.text, epithet: te.epithet ?? def.epithet };
  cache.set(key, out);
  return out;
}

/** Фракция с переведёнными name/want (для панели «Политические силы»). */
export function localizedFaction(f) {
  if (!f) return f;
  const loc = getLocale();
  const c = contentFor(loc);
  if (!c) return f;
  const key = `fac:${loc}:${f.id}`;
  if (cache.has(key)) return cache.get(key);
  const tf = c.factions && c.factions[f.id];
  let out = f;
  if (tf) out = { ...f, name: tf.name ?? f.name, want: tf.want ?? f.want };
  cache.set(key, out);
  return out;
}

/** Информация о шкале (meters.js) с переведёнными name/desc. */
export function localizedMeter(info) {
  if (!info) return info;
  const loc = getLocale();
  const c = contentFor(loc);
  if (!c) return info;
  const key = `meter:${loc}:${info.key}`;
  if (cache.has(key)) return cache.get(key);
  const tm = c.meters && c.meters[info.key];
  let out = info;
  if (tm) out = { ...info, name: tm.name ?? info.name, desc: tm.desc ?? info.desc };
  cache.set(key, out);
  return out;
}

/** Перевод произвольной статической строки по русскому оригиналу (тексты способностей и т.п.). */
export function tx(ruText) {
  const loc = getLocale();
  if (loc === 'ru') return ruText;
  const c = contentFor(loc);
  return (c && c.texts && c.texts[ruText]) || ruText;
}

/** Сброс кэша локализации (используется тестами при смене языка). */
export function clearContentCache() {
  cache.clear();
}
