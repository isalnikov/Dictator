// Reviewer script for T-053b (themes-b.js). Read-only checks; author files untouched.
import themesB from '../../src/js/data/tracks/themes-b.js';
import themesA from '../../src/js/data/tracks/themes-a.js';
import folk from '../../src/js/data/tracks/folk.js';
import { parseNotes, parseDrums, buildSchedule, renderTrack } from '../../src/js/audio/synth-core.js';
import { leadIntervals, similarity } from '../../tools/validate-tracks.mjs';

const SEMI = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const NOTE = /^([A-G][#b]?)([2-6])$/;
const midi = (n) => { const m = NOTE.exec(n); return (Number(m[2]) + 1) * 12 + SEMI[m[1]]; };

const expected = ['theme_mr_bean', 'theme_shrek', 'theme_vader', 'theme_napoleon', 'theme_general_divan', 'theme_king_pelmeni', 'theme_professor_chaos'];
const bpmTable = {
  theme_mr_bean: [100, 116], theme_shrek: [104, 118], theme_vader: [84, 96], theme_napoleon: [108, 120],
  theme_general_divan: [110, 120], theme_king_pelmeni: [128, 144], theme_professor_chaos: [130, 150],
};

let fails = 0;
const fail = (id, msg) => { fails++; console.log(`  FAIL [${id}] ${msg}`); };

console.log('== composition ==');
const ids = themesB.map((t) => t.id);
console.log('ids:', ids.join(', '));
console.log('order matches Goal:', JSON.stringify(ids) === JSON.stringify(expected), '| array:', Array.isArray(themesB), '| count:', themesB.length);
if (JSON.stringify(ids) !== JSON.stringify(expected)) fail('all', 'ids/order mismatch');

console.log('\n== per-track checks ==');
for (const t of themesB) {
  const probs = [];
  const chans = Object.entries(t.patterns);
  if (chans.length < 2 || chans.length > 4) probs.push(`channels=${chans.length}`);
  if (t.loop !== true) probs.push('loop!=true');
  if (!(t.gain >= 0.6 && t.gain <= 1.0)) probs.push(`gain=${t.gain} outside 0.6-1.0`);
  const [lo, hi] = bpmTable[t.id];
  if (t.bpm < lo || t.bpm > hi) probs.push(`bpm=${t.bpm} outside ${lo}-${hi}`);
  // strict token validation + channel lengths
  for (const [name, pat] of chans) {
    if (name === 'drums') {
      if (!/^[KSHO.]+$/.test(pat)) probs.push('drums: bad chars');
      if (pat.length !== 16 * Math.round(pat.length / 16)) probs.push(`drums len ${pat.length} not whole bars`);
      continue;
    }
    let sum = 0;
    for (const tok of pat.trim().split(/\s+/)) {
      const m = /^([^:]+):(\d+)$/.exec(tok);
      if (!m) { probs.push(`bad token ${tok}`); continue; }
      if (m[1] !== '-' && !NOTE.test(m[1])) probs.push(`bad note ${m[1]}`);
      sum += Number(m[2]);
    }
    const loopLen = buildSchedule(t).totalSteps;
    if (sum !== loopLen) probs.push(`${name} sum ${sum} != loop ${loopLen}`);
  }
  const sch = buildSchedule(t);
  if (sch.totalSteps < 64 || sch.totalSteps > 128) probs.push(`steps ${sch.totalSteps} outside 64-128`);
  const lead = parseNotes(t.patterns.lead).events;
  const midis = lead.map((e) => midi(e.note));
  const range = Math.max(...midis) - Math.min(...midis);
  if (range > 24) probs.push(`lead range ${range}st > 2 oct`);
  if (lead.length < 8) probs.push(`lead notes ${lead.length} < 8`);
  let run = 1, maxRun = 1, repeats = 0;
  for (let i = 1; i < lead.length; i++) {
    if (lead[i].note === lead[i - 1].note) { run++; repeats++; maxRun = Math.max(maxRun, run); } else run = 1;
  }
  if (maxRun >= 8) probs.push(`identical-note run ${maxRun}`);
  const r = renderTrack(t, 16000);
  if (r.rms < 0.03) probs.push(`rms ${r.rms.toFixed(3)}`);
  if (r.rawPeak > 0.98 && r.appliedScale < 0.6) probs.push(`over-loud rawPeak ${r.rawPeak.toFixed(2)}`);
  // drums: distinct bars
  const dbar = t.patterns.drums ? [...new Set(t.patterns.drums.match(/.{16}/g) || [])].length : 0;
  console.log(`${t.id}: steps=${sch.totalSteps} dur=${sch.duration.toFixed(2)}s bpm=${t.bpm} gain=${t.gain} channels=${chans.map((c) => c[0]).join('/')} leadNotes=${lead.length} range=${range}st maxRun=${maxRun} repeats=${(100 * repeats / (lead.length - 1)).toFixed(1)}% rawPeak=${r.rawPeak.toFixed(3)} scale=${r.appliedScale.toFixed(3)} rms=${r.rms.toFixed(3)} distinctDrumBars=${dbar}`);
  for (const p of probs) fail(t.id, p);
  if (!probs.length) console.log('  OK');
}

console.log('\n== harmony: lead vs sounding bass (m2 / tritone / maj7) ==');
for (const t of themesB) {
  const lead = parseNotes(t.patterns.lead).events;
  const bass = parseNotes(t.patterns.bass).events;
  const at = (step) => bass.find((b) => step >= b.step && step < b.step + b.dur);
  const flags = [];
  for (const e of lead) {
    for (let s = e.step; s < e.step + e.dur; s++) {
      const b = at(s); if (!b) continue;
      const d = ((midi(e.note) - midi(b.note)) % 12 + 12) % 12;
      if (d === 1 || d === 6 || d === 11) { flags.push(`${e.note}:${e.dur}@${e.step}/${b.note}=${d === 1 ? 'm2' : d === 6 ? 'tritone' : 'maj7'}`); break; }
    }
  }
  console.log(` ${t.id}: ${flags.length ? flags.join(', ') : 'clean'}`);
}

console.log('\n== anti-cloning (interval similarity) ==');
const all = [...themesA, ...themesB];
const pairs = [];
for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
  pairs.push([all[i].id, all[j].id, similarity(leadIntervals(all[i]), leadIntervals(all[j]))]);
}
pairs.sort((a, b) => b[2] - a[2]);
for (const p of pairs.slice(0, 5)) console.log(` ${p[0]} ~ ${p[1]}: ${p[2].toFixed(3)}`);
if (pairs[0][2] >= 0.85) fail('all', `max similarity ${pairs[0][2].toFixed(3)} >= 0.85`);
let maxFolk = 0, maxFolkId = '';
for (const t of themesB) for (const f of folk) {
  const s = similarity(leadIntervals(t), leadIntervals(f));
  if (s > maxFolk) { maxFolk = s; maxFolkId = `${t.id}~${f.id}`; }
}
console.log(` max vs folk (6 PD tracks): ${maxFolk.toFixed(3)} (${maxFolkId})`);

console.log('\n== diversity: keys / bpm / drum-bar reuse ==');
for (const t of themesB) {
  const pcs = [...new Set(parseNotes(t.patterns.lead).events.map((e) => midi(e.note) % 12))].sort((a, b) => a - b);
  console.log(` ${t.id.padEnd(22)} bpm=${t.bpm} leadPCs=[${pcs.join(',')}] steps=${buildSchedule(t).totalSteps}`);
}
const barOf = (t) => [...new Set(t.patterns.drums ? t.patterns.drums.match(/.{16}/g) || [] : [])];
for (const t of themesB) {
  const hits = [];
  for (const a of themesA) for (const x of barOf(t)) for (const y of barOf(a)) {
    let same = 0; for (let i = 0; i < 16; i++) if (x[i] === y[i]) same++;
    if (same >= 13) hits.push(`${a.id} ${same}/16`);
  }
  console.log(` drum bar ${t.id}: ${hits.length ? 'near-identical to ' + hits.join(', ') : 'unique vs themes-a'}`);
}

console.log(`\nRESULT: ${fails ? 'FAIL' : 'OK'} (${fails} problems)`);
process.exit(fails ? 1 : 0);
