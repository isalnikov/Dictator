// Проверка полноты локализации (T-087): UI-словари en/es + контент-переводы событий,
// персонажей, концовок, фракций, шкал и текстов способностей.
// Запуск: node tools/check-i18n.mjs   (npm run check:i18n)   — exit 1 при любой неполноте.
import { pathToFileURL } from 'node:url';
import { EVENTS } from '../src/js/data/events/index.js';
import { ALL_CHARACTERS } from '../src/js/data/characters.js';
import { ENDINGS } from '../src/js/data/endings.js';
import { FACTIONS } from '../src/js/data/factions.js';
import { METERS, METER_KEYS } from '../src/js/data/meters.js';
import { UI_RU } from '../src/js/i18n/ui-ru.js';
import { UI_EN } from '../src/js/i18n/ui-en.js';
import { UI_ES } from '../src/js/i18n/ui-es.js';
import { CONTENT_EN } from '../src/js/i18n/content-en.js';
import { CONTENT_ES } from '../src/js/i18n/content-es.js';
import { ABILITY_RUNNERS } from '../src/js/core/abilities.js';
import { createInitialState } from '../src/js/core/state.js';

export const UI_DICTS = { ru: UI_RU, en: UI_EN, es: UI_ES };
export const CONTENT = { ru: null, en: CONTENT_EN, es: CONTENT_ES };
export const TARGET_LOCALES = ['en', 'es'];

const CYRILLIC = /[А-Яа-яЁё]/;
const RUBLE = /₽/; // рубли допустимы только в ru: в en/es валюта обозначается локальным символом ($)
const isStr = (s) => typeof s === 'string' && s.trim().length > 0;

/** Множество плейсхолдеров {name} в шаблоне. */
export function placeholders(str) {
  return [...String(str).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

/** Все тексты способностей (все ветки ГПСЧ и пороговые состояния), которые должны быть переведены. */
export function abilityTexts() {
  const out = new Set();
  const rngs = [{ chance: () => true }, { chance: () => false }];
  for (const [id, runner] of Object.entries(ABILITY_RUNNERS)) {
    for (const rng of rngs) {
      for (const variant of [0, 1]) {
        const st = createInitialState(id, 'i18n');
        if (st.meters) {
          if ('revolution' in st.meters) st.meters.revolution = variant ? 80 : 0;
          if ('family' in st.meters) st.meters.family = variant ? 80 : 0;
        }
        const res = runner.run(st, rng);
        if (res && isStr(res.text)) out.add(res.text);
      }
    }
  }
  return [...out];
}

/**
 * Полная проверка локализации. Возвращает { errors, stats }.
 * errors — список человекочитаемых проблем (пусто = всё переведено и корректно).
 */
export function validateI18n() {
  const errors = [];
  const stats = {};
  const ruKeys = Object.keys(UI_RU).sort();
  const texts = abilityTexts();
  const charList = ALL_CHARACTERS;

  for (const loc of TARGET_LOCALES) {
    const errs = [];
    const st = { uiKeys: 0, events: 0, options: 0, delayed: 0, characters: 0, endings: 0, factions: 0, meters: 0, texts: 0 };
    const dict = UI_DICTS[loc];
    const c = CONTENT[loc];

    // ---- UI-словарь ----
    if (!dict) errs.push('нет UI-словаря');
    else {
      const keys = Object.keys(dict).sort();
      const missing = ruKeys.filter((k) => !keys.includes(k));
      const extra = keys.filter((k) => !ruKeys.includes(k));
      if (missing.length) errs.push(`UI: нет ключей (${missing.length}): ${missing.slice(0, 8).join(', ')}`);
      if (extra.length) errs.push(`UI: лишние ключи (${extra.length}): ${extra.slice(0, 8).join(', ')}`);
      for (const k of ruKeys) {
        const v = dict[k];
        if (!isStr(v)) { errs.push(`UI ${k}: пустое значение`); continue; }
        if (CYRILLIC.test(v)) errs.push(`UI ${k}: кириллица в переводе: ${v.slice(0, 60)}`);
        if (RUBLE.test(v)) errs.push(`UI ${k}: знак рубля в переводе (нужен локальный символ валюты): ${v.slice(0, 60)}`);
        const pr = placeholders(UI_RU[k]).join(',');
        const pv = placeholders(v).join(',');
        if (pr !== pv) errs.push(`UI ${k}: плейсхолдеры {${pr}} ≠ {${pv}}`);
        st.uiKeys++;
      }
    }

    if (!c) { errs.push('нет контент-словаря'); errors.push(...errs.map((e) => `[${loc}] ${e}`)); stats[loc] = st; continue; }

    const checkStr = (where, s) => {
      if (!isStr(s)) { errs.push(`${where}: пусто/не строка`); return false; }
      if (CYRILLIC.test(s)) { errs.push(`${where}: кириллица в переводе: ${String(s).slice(0, 70)}`); return false; }
      if (RUBLE.test(s)) { errs.push(`${where}: знак рубля в переводе (нужен локальный символ валюты): ${String(s).slice(0, 70)}`); return false; }
      return true;
    };

    // ---- События ----
    const evIds = new Set(EVENTS.map((e) => e.id));
    for (const id of Object.keys(c.events || {})) if (!evIds.has(id)) errs.push(`events: лишний id ${id}`);
    for (const ev of EVENTS) {
      const te = c.events && c.events[ev.id];
      if (!te) { errs.push(`events: нет перевода ${ev.id}`); continue; }
      checkStr(`${ev.id}.title`, te.title);
      checkStr(`${ev.id}.text`, te.text);
      if (!Array.isArray(te.options) || te.options.length !== ev.options.length) {
        errs.push(`${ev.id}: вариантов ${te.options?.length ?? 0}, нужно ${ev.options.length}`);
        continue;
      }
      ev.options.forEach((o, i) => {
        const to = te.options[i];
        checkStr(`${ev.id}.o${i}.label`, to.label);
        checkStr(`${ev.id}.o${i}.result`, to.result);
        if (isStr(o.hint)) checkStr(`${ev.id}.o${i}.hint`, to.hint);
        const ruDel = o.delayed || [];
        if (ruDel.length) {
          if (!Array.isArray(to.delayed) || to.delayed.length !== ruDel.length) errs.push(`${ev.id}.o${i}: delayed ${to.delayed?.length ?? 0}, нужно ${ruDel.length}`);
          else to.delayed.forEach((d, j) => { checkStr(`${ev.id}.o${i}.delayed[${j}]`, d); if (isStr(d)) st.delayed++; });
        }
        st.options++;
      });
      st.events++;
    }

    // ---- Персонажи ----
    const charIds = new Set(charList.map((ch) => ch.id));
    for (const id of Object.keys(c.characters || {})) if (!charIds.has(id)) errs.push(`characters: лишний id ${id}`);
    for (const ch of charList) {
      const tc = c.characters && c.characters[ch.id];
      if (!tc) { errs.push(`characters: нет перевода ${ch.id}`); continue; }
      for (const f of ['name', 'short', 'title', 'tagline', 'weakness']) checkStr(`${ch.id}.${f}`, tc[f]);
      if (!Array.isArray(tc.traits) || tc.traits.length !== ch.traits.length) errs.push(`${ch.id}: traits ${tc.traits?.length ?? 0}, нужно ${ch.traits.length}`);
      else tc.traits.forEach((v, i) => checkStr(`${ch.id}.traits[${i}]`, v));
      if (!Array.isArray(tc.phrases) || tc.phrases.length < ch.phrases.length) errs.push(`${ch.id}: phrases ${tc.phrases?.length ?? 0}, нужно ≥ ${ch.phrases.length}`);
      else tc.phrases.forEach((v, i) => checkStr(`${ch.id}.phrases[${i}]`, v));
      checkStr(`${ch.id}.ability.name`, tc.ability?.name);
      checkStr(`${ch.id}.ability.desc`, tc.ability?.desc);
      checkStr(`${ch.id}.goal.desc`, tc.goal?.desc);
      if (ch.passive) { checkStr(`${ch.id}.passive.name`, tc.passive?.name); checkStr(`${ch.id}.passive.desc`, tc.passive?.desc); }
      if (ch.unlockHint) checkStr(`${ch.id}.unlockHint`, tc.unlockHint);
      st.characters++;
    }

    // ---- Концовки ----
    for (const e of ENDINGS) {
      const tEnd = c.endings && c.endings[e.id];
      if (!tEnd) { errs.push(`endings: нет перевода ${e.id}`); continue; }
      checkStr(`ending.${e.id}.title`, tEnd.title);
      checkStr(`ending.${e.id}.text`, tEnd.text);
      checkStr(`ending.${e.id}.epithet`, tEnd.epithet);
      st.endings++;
    }

    // ---- Фракции ----
    for (const f of FACTIONS) {
      const tf = c.factions && c.factions[f.id];
      if (!tf) { errs.push(`factions: нет перевода ${f.id}`); continue; }
      checkStr(`faction.${f.id}.name`, tf.name);
      checkStr(`faction.${f.id}.want`, tf.want);
      st.factions++;
    }

    // ---- Шкалы ----
    for (const k of METER_KEYS) {
      const tm = c.meters && c.meters[k];
      if (!tm) { errs.push(`meters: нет перевода ${k}`); continue; }
      checkStr(`meter.${k}.name`, tm.name);
      checkStr(`meter.${k}.desc`, tm.desc);
      st.meters++;
    }

    // ---- Тексты способностей ----
    for (const ru of texts) {
      const tr = c.texts && c.texts[ru];
      if (!isStr(tr)) { errs.push(`texts: нет перевода текста способности: ${ru.slice(0, 60)}`); continue; }
      if (CYRILLIC.test(tr)) errs.push(`texts: кириллица в переводе: ${tr.slice(0, 60)}`);
      st.texts++;
    }

    stats[loc] = st;
    errors.push(...errs.map((e) => `[${loc}] ${e}`));
  }
  return { errors, stats, abilityTextsCount: texts.length, meters: Object.keys(METERS).length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = validateI18n();
  console.log('i18n coefficient: locales', ['ru', ...TARGET_LOCALES].join('/'), '| ability texts', r.abilityTextsCount);
  for (const [loc, st] of Object.entries(r.stats)) console.log(` [${loc}] ui ${st.uiKeys} · events ${st.events}/${EVENTS.length} · options ${st.options} · delayed ${st.delayed} · characters ${st.characters}/${ALL_CHARACTERS.length} · endings ${st.endings}/${ENDINGS.length} · factions ${st.factions}/${FACTIONS.length} · meters ${st.meters}/${r.meters} · texts ${st.texts}/${r.abilityTextsCount}`);
  if (r.errors.length) {
    console.error(`\nОШИБКИ ЛОКАЛИЗАЦИИ (${r.errors.length}):`);
    for (const e of r.errors.slice(0, 60)) console.error(' - ' + e);
    if (r.errors.length > 60) console.error(` ... ещё ${r.errors.length - 60}`);
    process.exit(1);
  }
  console.log('OK: локализация полная');
}
