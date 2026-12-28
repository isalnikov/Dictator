// Валидатор контента событий: node tools/validate-events.mjs <file> | --all
// Проверяет структуру событий (id, типы, длины текстов, диапазоны эффектов, варианты),
// дубли id и печатает статистику. При ошибках — выход с кодом 1.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';

// Словари допустимых значений — единый источник истины для проверок (используются тестами).
export const EFFECT_KEYS = ['treasury', 'popularity', 'stability', 'economy', 'army', 'services', 'oligarchs', 'bureaucracy', 'media', 'inflation', 'corruption', 'reputation', 'wealth', 'usa', 'china', 'eu'];
export const TYPES = ['political', 'economic', 'international', 'absurd', 'personal', 'demand'];
export const ART_KEYS = ['palace', 'crowd', 'army', 'summit', 'press', 'treasury', 'food', 'lab', 'parliament', 'newyear', 'prison', 'market', 'globe', 'tv', 'potato'];
export const FACTION_IDS = ['people', 'army', 'oligarchs', 'services', 'bureaucracy', 'media', 'foreign'];
export const CHAR_IDS = ['obama', 'trump', 'putin', 'boss_baby', 'boris', 'musk', 'kim', 'homer', 'mr_bean', 'shrek', 'vader', 'napoleon', 'general_divan', 'king_pelmeni', 'professor_chaos', 'lenin', 'stalin', 'bender', 'borat', 'vito', 'megamind', 'plankton', 'cartman', 'batka'];
export const METER_KEYS = ['revolution', 'plan', 'family', 'tech', 'scheme', 'potato'];
// Допустимое окно отложенных эффектов: через 2–12 месяцев после выбора варианта.
const DELAY_MIN = 2;
const DELAY_MAX = 12;

// isStr — непустая строка; len считает юникод-символы через [...] (кириллица/эмодзи — по 1).
const isStr = (s) => typeof s === 'string' && s.trim().length > 0;
const len = (s) => [...String(s)].length;

/** Проверяет объект эффектов: ключи из EFFECT_KEYS, значения — конечные числа, не нулевые.
 *  Лимиты: |v| ≤ 40 для показателей 0–100 и |treasury| ≤ 400. Ошибки — в массив errors. */
export function validateEffects(effects, where, errors) {
  if (!effects || typeof effects !== 'object' || Array.isArray(effects)) {
    errors.push(`${where}: effects должен быть объектом`);
    return false;
  }
  const keys = Object.keys(effects);
  if (keys.length === 0) errors.push(`${where}: пустые effects`);
  let ok = true;
  for (const [k, v] of Object.entries(effects)) {
    if (!EFFECT_KEYS.includes(k)) { errors.push(`${where}: неизвестный ключ эффекта "${k}"`); ok = false; continue; }
    if (typeof v !== 'number' || !Number.isFinite(v)) { errors.push(`${where}: эффект ${k} не число`); ok = false; continue; }
    if (v === 0) errors.push(`${where}: нулевой эффект ${k}`);
    if (k === 'treasury' && Math.abs(v) > 400) errors.push(`${where}: treasury ${v} слишком велик`);
    if (!['treasury', 'wealth'].includes(k) && Math.abs(v) > 40) errors.push(`${where}: ${k} ${v} слишком велик (показатели 0–100)`);
  }
  return ok;
}

/** Шкалы секретных персонажей (meters): необязательное поле варианта/отложенного эффекта.
 *  Ключи из METER_KEYS; значения — конечные числа ≠ 0, |v| ≤ 30. Ошибки — в массив errors. */
export function validateMeters(meters, where, errors) {
  if (meters === undefined) return true;
  if (!meters || typeof meters !== 'object' || Array.isArray(meters)) {
    errors.push(`${where}: meters должен быть объектом`);
    return false;
  }
  const keys = Object.keys(meters);
  if (keys.length === 0) errors.push(`${where}: пустые meters`);
  let ok = true;
  for (const [k, v] of Object.entries(meters)) {
    if (!METER_KEYS.includes(k)) { errors.push(`${where}: неизвестный ключ meters "${k}"`); ok = false; continue; }
    if (typeof v !== 'number' || !Number.isFinite(v)) { errors.push(`${where}: meters.${k} не число`); ok = false; continue; }
    if (v === 0) errors.push(`${where}: нулевой meters.${k}`);
    if (Math.abs(v) > 30) errors.push(`${where}: meters.${k} ${v} слишком велик (|v| ≤ 30)`);
  }
  return ok;
}

/** Полная проверка одного события: формат id (^(ev|dm)_[a-z0-9_]+$), type из TYPES,
 *  длины title (≤70) / text (40–400) / label (≤60) / result (≤300) / hint (≤100),
 *  weight (0.3–3), cooldown (целое ≥1), minMonth (целое ≥0), art из ART_KEYS,
 *  faction только у demand, char[] только у personal, 2–3 варианта с валидными
 *  effects/meters/delayed (окно 2–12 мес.). Ошибки — в массив errors. */
export function validateEvent(ev, i, errors, prefix = '') {
  const at = `${prefix}[${i}] ${ev && ev.id ? ev.id : '?'}`;
  if (!ev || typeof ev !== 'object') { errors.push(`${at}: не объект`); return; }
  if (!isStr(ev.id) || !/^(ev|dm)_[a-z0-9_]+$/.test(ev.id)) errors.push(`${at}: id должен быть ^(ev|dm)_[a-z0-9_]+$`);
  if (!TYPES.includes(ev.type)) errors.push(`${at}: неверный type "${ev.type}"`);
  if (!isStr(ev.title)) errors.push(`${at}: нет title`); else if (len(ev.title) > 70) errors.push(`${at}: title длиннее 70 (${len(ev.title)})`);
  if (!isStr(ev.text)) errors.push(`${at}: нет text`); else { if (len(ev.text) < 40) errors.push(`${at}: text короче 40`); if (len(ev.text) > 400) errors.push(`${at}: text длиннее 400 (${len(ev.text)})`); }
  if (ev.weight !== undefined && (typeof ev.weight !== 'number' || ev.weight < 0.3 || ev.weight > 3)) errors.push(`${at}: weight вне 0.5–3`);
  if (ev.cooldown !== undefined && (!Number.isInteger(ev.cooldown) || ev.cooldown < 1)) errors.push(`${at}: cooldown должен быть целым ≥ 1`);
  if (ev.minMonth !== undefined && (!Number.isInteger(ev.minMonth) || ev.minMonth < 0)) errors.push(`${at}: minMonth должен быть целым ≥ 0`);
  if (ev.art !== undefined && !ART_KEYS.includes(ev.art)) errors.push(`${at}: неизвестный art "${ev.art}"`);
  if (ev.cond !== undefined && typeof ev.cond !== 'function') errors.push(`${at}: cond должен быть функцией`);
  if (ev.type === 'demand') {
    if (!FACTION_IDS.includes(ev.faction)) errors.push(`${at}: demand без корректного faction`);
  } else if (ev.faction !== undefined) errors.push(`${at}: faction только для demand`);
  if (ev.type === 'personal') {
    if (!Array.isArray(ev.char) || ev.char.length === 0 || !ev.char.every((c) => CHAR_IDS.includes(c))) errors.push(`${at}: personal без корректного char[]`);
  } else if (ev.char !== undefined) errors.push(`${at}: char только для personal`);
  if (!Array.isArray(ev.options) || ev.options.length < 2 || ev.options.length > 3) { errors.push(`${at}: нужно 2–3 варианта`); return; }
  ev.options.forEach((o, oi) => {
    const ow = `${at}.options[${oi}]`;
    if (!isStr(o.label)) errors.push(`${ow}: нет label`); else if (len(o.label) > 60) errors.push(`${ow}: label длиннее 60 (${len(o.label)})`);
    if (o.hint !== undefined && len(o.hint) > 100) errors.push(`${ow}: hint длиннее 100`);
    if (!isStr(o.result)) errors.push(`${ow}: нет result`); else if (len(o.result) > 300) errors.push(`${ow}: result длиннее 300 (${len(o.result)})`);
    validateEffects(o.effects, ow, errors);
    validateMeters(o.meters, ow, errors);
    if (o.delayed !== undefined) {
      if (!Array.isArray(o.delayed)) errors.push(`${ow}: delayed должен быть массивом`);
      else o.delayed.forEach((d, di) => {
        const dw = `${ow}.delayed[${di}]`;
        if (!Number.isInteger(d.in) || d.in < DELAY_MIN || d.in > DELAY_MAX) errors.push(`${dw}: in должен быть целым ${DELAY_MIN}–${DELAY_MAX}`);
        validateEffects(d.effects, dw, errors);
        validateMeters(d.meters, dw, errors);
        if (!isStr(d.text)) errors.push(`${dw}: нет text`);
      });
    }
  });
}

/** Динамически загружает группу событий из файла (с cache-bust параметром ?t=...)
 *  и возвращает default-массив событий. */
export async function loadGroup(file) {
  const mod = await import(pathToFileURL(resolve(file)).href + `?t=${Date.now()}`);
  return mod.default;
}

/** CLI: --all — все 11 групп из src/js/data/events, иначе — перечисленные файлы.
 *  Проверяет каждое событие, собирает дубли id по всем файлам, печатает статистику
 *  (типы, доли delayed/cond/art). При ошибках — список (до 80) и код возврата 1. */
async function main() {
  const args = process.argv.slice(2);
  const files = [];
  if (args.includes('--all')) {
    for (const g of ['core', 'political', 'economic', 'international', 'absurd', 'personal-a', 'personal-b', 'demands-a', 'demands-b', 'secret-a', 'secret-b', 'secret-super']) {
      const f = `src/js/data/events/${g}.js`;
      if (existsSync(f)) files.push(f);
    }
  } else files.push(...args);

  const seen = new Map();
  const errors = [];
  const byType = {};
  let total = 0, withDelayed = 0, withCond = 0, withArt = 0, optionsTotal = 0;
  for (const f of files) {
    const arr = await loadGroup(f);
    if (!Array.isArray(arr)) { errors.push(`${f}: default export не массив`); continue; }
    total += arr.length;
    arr.forEach((ev, i) => {
      validateEvent(ev, i, errors, f.split('/').pop());
      if (ev && ev.id) { if (seen.has(ev.id)) errors.push(`дубль id ${ev.id}: ${seen.get(ev.id)} и ${f}`); seen.set(ev.id, f); }
      if (ev && ev.type) byType[ev.type] = (byType[ev.type] || 0) + 1;
      if (ev && ev.options && ev.options.some((o) => o.delayed && o.delayed.length)) withDelayed++;
      if (ev && ev.cond) withCond++;
      if (ev && ev.art) withArt++;
      if (ev && ev.options) optionsTotal += ev.options.length;
    });
  }
  const pct = (n) => total ? Math.round((n / total) * 100) : 0;
  console.log(`files: ${files.length}, events: ${total}, byType: ${JSON.stringify(byType)}`);
  console.log(`options: ${optionsTotal}, delayed: ${withDelayed} (${pct(withDelayed)}%), cond: ${withCond} (${pct(withCond)}%), art: ${withArt} (${pct(withArt)}%)`);
  if (errors.length) {
    console.log(`\nERRORS (${errors.length}):`);
    for (const e of errors.slice(0, 80)) console.log(' - ' + e);
    process.exit(1);
  }
  console.log('OK');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
