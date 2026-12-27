// Валидатор треков: node tools/validate-tracks.mjs <file> | --all
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { buildSchedule, renderTrack, parseNotes } from '../src/js/audio/synth-core.js';
import { REQUIRED_TRACK_IDS } from '../src/js/data/tracks/index.js';

const REQUIRED = new Set(REQUIRED_TRACK_IDS);
const LOOP_REQUIRED = new Set(REQUIRED_TRACK_IDS.filter((id) => id.startsWith('theme_') || id.startsWith('ambient_') || id.startsWith('folk_')));

export function leadIntervals(track) {
  const { events } = parseNotes(track.patterns?.lead || '');
  const out = [];
  for (let i = 1; i < events.length; i++) {
    const semis = Math.round(12 * Math.log2(events[i].freq / events[i - 1].freq));
    out.push(semis);
  }
  return out;
}

export function similarity(a, b) {
  // сходство последовательностей интервалов (доля совпадений по позициям, нормированная на длину)
  const n = Math.min(a.length, b.length);
  if (n === 0) return 0;
  let same = 0;
  for (let i = 0; i < n; i++) if (a[i] === b[i]) same++;
  return same / Math.max(a.length, b.length);
}

export function validateTrack(t, errors) {
  const at = `[${t?.id || '?'}]`;
  if (!t || typeof t !== 'object') { errors.push('не объект'); return; }
  if (!t.id || !REQUIRED.has(t.id)) errors.push(`${at} id не из REQUIRED_TRACK_IDS`);
  if (!t.title) errors.push(`${at} нет title`);
  if (!(t.bpm >= 70 && t.bpm <= 170)) errors.push(`${at} bpm вне 70–170 (${t.bpm})`);
  if (typeof t.loop !== 'boolean') errors.push(`${at} loop должен быть boolean`);
  if (t.gain !== undefined && !(t.gain >= 0.4 && t.gain <= 1.05)) errors.push(`${at} gain вне 0.4–1.05`);
  const p = t.patterns || {};
  const lead = parseNotes(p.lead || '');
  if (!p.lead || lead.events.length < 8) errors.push(`${at} lead: нужно ≥ 8 нот`);
  if (p.bass && parseNotes(p.bass).events.length < 2) errors.push(`${at} bass слишком короткий`);
  if (lead.events.length) {
    const freqs = lead.events.map((e) => e.freq);
    const span = Math.log2(Math.max(...freqs) / Math.min(...freqs));
    if (span > 2.05) errors.push(`${at} диапазон lead ${span.toFixed(2)} октавы (> 2)`);
  }
  // повторяющиеся подряд ноты
  let repeats = 0;
  for (let i = 1; i < lead.events.length; i++) if (lead.events[i].note === lead.events[i - 1].note) repeats++;
  // монотонные по замыслу треки (например, траурный марш Шопена) помечаются monotone:true
  if (!t.monotone && lead.events.length > 1 && repeats / (lead.events.length - 1) > 0.5) errors.push(`${at} слишком много повторов подряд в lead`);

  try {
    const sch = buildSchedule(t);
    if (LOOP_REQUIRED.has(t.id) && !t.loop) errors.push(`${at} должен быть loop:true`);
    if (!LOOP_REQUIRED.has(t.id) && t.loop) errors.push(`${at} должен быть loop:false`);
    if (t.loop && (sch.duration < 10 || sch.duration > 45)) errors.push(`${at} длительность лупа ${sch.duration.toFixed(1)} с вне 10–45`);
    if (!t.loop && (sch.duration < 1.5 || sch.duration > 12)) errors.push(`${at} длительность джингла ${sch.duration.toFixed(1)} с вне 1.5–12`);
    const r = renderTrack(t, 16000);
    if (r.rawPeak > 0.98 && r.appliedScale < 0.6) errors.push(`${at} слишком громкий микс (raw peak ${r.rawPeak.toFixed(2)})`);
    if (r.rms < 0.03) errors.push(`${at} RMS слишком мал (${r.rms.toFixed(3)})`);
  } catch (e) {
    errors.push(`${at} ошибка разбора: ${String(e).slice(0, 120)}`);
  }
}

async function load(file) {
  const mod = await import(pathToFileURL(resolve(file)).href + `?t=${Date.now()}`);
  return mod.default;
}

async function main() {
  const args = process.argv.slice(2);
  const all = args.includes('--all');
  const files = all
    ? ['ambient', 'actions', 'folk', 'themes-a', 'themes-b', 'themes-secret', 'crises', 'tribute'].map((g) => `src/js/data/tracks/${g}.js`).filter((f) => existsSync(f))
    : args;
  const errors = [];
  const tracks = [];
  const seen = new Set();
  for (const f of files) {
    const arr = await load(f);
    if (!Array.isArray(arr)) { errors.push(`${f}: default export не массив`); continue; }
    for (const t of arr) {
      validateTrack(t, errors);
      if (t?.id) { if (seen.has(t.id)) errors.push(`дубль id ${t.id} (${f})`); seen.add(t.id); tracks.push(t); }
    }
  }
  if (all) {
    for (const id of REQUIRED_TRACK_IDS) if (!seen.has(id)) errors.push(`отсутствует обязательный трек: ${id}`);
    // анти-клонирование
    const themes = tracks.filter((t) => t.id.startsWith('theme_'));
    const ivs = themes.map((t) => [t.id, leadIntervals(t)]);
    for (let i = 0; i < ivs.length; i++) for (let j = i + 1; j < ivs.length; j++) {
      const s = similarity(ivs[i][1], ivs[j][1]);
      if (s >= 0.85 && Math.abs(ivs[i][1].length - ivs[j][1].length) <= 2) errors.push(`похожие темы: ${ivs[i][0]} и ${ivs[j][0]} (сходство ${s.toFixed(2)})`);
    }
  }
  const totalDur = tracks.reduce((a, t) => a + (t.patterns ? buildSchedule(t).duration : 0), 0);
  console.log(`files: ${files.length}, tracks: ${tracks.length}${all ? '/' + REQUIRED_TRACK_IDS.length : ''}, total duration: ${totalDur.toFixed(1)} s`);
  if (errors.length) {
    console.log(`\nERRORS (${errors.length}):`);
    for (const e of errors.slice(0, 60)) console.log(' - ' + e);
    process.exit(1);
  }
  console.log('OK');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
