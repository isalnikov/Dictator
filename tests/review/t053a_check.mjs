// Reviewer script for T-053a (themes-a.js). Read-only checks; author files untouched.
import themesA from '../../src/js/data/tracks/themes-a.js';
import themesB from '../../src/js/data/tracks/themes-b.js';
import actions from '../../src/js/data/tracks/actions.js';
import ambient from '../../src/js/data/tracks/ambient.js';
import crises from '../../src/js/data/tracks/crises.js';
import folk from '../../src/js/data/tracks/folk.js';

const SEMI = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };

function parse(pattern) {
  if (pattern === undefined) return null;
  if (typeof pattern === 'string' && !pattern.includes(':')) {
    // drums: chars
    const steps = [...pattern].map(c => c === '.' ? null : c);
    return { type: 'drums', steps };
  }
  // notes:duration
  let total = 0;
  const notes = [];
  for (const tok of pattern.trim().split(/\s+/)) {
    const [n, d] = tok.split(':');
    const dur = parseInt(d, 10);
    if (Number.isNaN(dur)) throw new Error(`bad token ${tok}`);
    notes.push({ n: n === '-' ? null : n, dur });
    total += dur;
  }
  return { type: 'notes', notes, total };
}

function midi(n) {
  const m = n.match(/^([A-G][#b]?)(\d)$/);
  if (!m) throw new Error(`bad note ${n}`);
  return SEMI[m[1]] + (parseInt(m[2], 10) + 1) * 12;
}

function intervalsOf(track) {
  const p = parse(track.patterns.lead);
  const seq = [];
  let prev = null;
  for (const { n } of p.notes) {
    if (!n) { prev = null; continue; }
    const cur = midi(n);
    if (prev !== null) seq.push(cur - prev);
    prev = cur;
  }
  return seq;
}

function similarity(a, b) {
  // interval-sequence similarity: fraction of matching intervals over aligned positions + length penalty
  const len = Math.max(a.length, b.length);
  let match = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] === b[i]) match++;
  return match / len;
}

const expected = ['theme_obama','theme_trump','theme_putin','theme_boss_baby','theme_boris','theme_musk','theme_kim','theme_homer'];
const ids = themesA.map(t => t.id);
console.log('== composition ==');
console.log('ids:', ids.join(', '));
console.log('match expected order:', JSON.stringify(ids) === JSON.stringify(expected));
console.log('count:', themesA.length, '| default export is array:', Array.isArray(themesA));

const bpmTable = { theme_obama:[100,112], theme_trump:[116,126], theme_putin:[96,108], theme_boss_baby:[120,132], theme_boris:[116,124], theme_musk:[108,120], theme_kim:[100,110], theme_homer:[126,140] };

console.log('\n== per-track checks ==');
for (const t of themesA) {
  const probs = [];
  const chans = Object.entries(t.patterns);
  if (chans.length < 2 || chans.length > 4) probs.push(`channels=${chans.length}`);
  if (!t.loop) probs.push('loop=false');
  if (t.gain < 0.6 || t.gain > 1.0) probs.push(`gain=${t.gain}`);
  const [lo, hi] = bpmTable[t.id];
  if (t.bpm < lo || t.bpm > hi) probs.push(`bpm=${t.bpm} outside [${lo},${hi}]`);
  let loopLen = null;
  const lengths = {};
  for (const [name, pat] of chans) {
    const p = parse(pat);
    if (p.type === 'notes') {
      lengths[name] = p.total;
      if (loopLen === null) loopLen = p.total;
      else if (p.total !== loopLen) probs.push(`${name} length ${p.total} != loop ${loopLen}`);
    } else {
      lengths[name] = p.steps.length;
      if (loopLen !== null && p.steps.length !== loopLen) probs.push(`${name} steps ${p.steps.length} != loop ${loopLen}`);
    }
  }
  // lead analysis
  const lead = parse(t.patterns.lead);
  const midiNotes = lead.notes.filter(x => x.n).map(x => midi(x.n));
  const range = Math.max(...midiNotes) - Math.min(...midiNotes);
  if (range > 24) probs.push(`lead range ${range} semitones > 2 octaves`);
  const noteCount = lead.notes.filter(x => x.n).length;
  if (noteCount < 8) probs.push(`lead notes ${noteCount} < 8`);
  // max run of identical consecutive notes
  let run = 1, maxRun = 1;
  for (let i = 1; i < lead.notes.length; i++) {
    if (lead.notes[i].n && lead.notes[i].n === lead.notes[i-1].n) { run++; maxRun = Math.max(maxRun, run); }
    else run = 1;
  }
  if (maxRun >= 8) probs.push(`identical-note run ${maxRun}`);
  // bass monotony: fraction of consecutive equal bass notes
  const bass = t.patterns.bass ? parse(t.patterns.bass) : null;
  let bassRepeat = 0, bassTotal = 0;
  if (bass) {
    for (let i = 1; i < bass.notes.length; i++) {
      if (bass.notes[i].n && bass.notes[i].n === bass.notes[i-1].n) bassRepeat++;
      bassTotal++;
    }
  }
  // scale check: pitch-class histogram of lead
  const pcs = new Set(midiNotes.map(m => m % 12));
  console.log(`${t.id}: loop=${loopLen} steps, bpm=${t.bpm} ${bpmTable[t.id] ? 'OK' : ''}, lead notes=${noteCount}, range=${range}st, maxRun=${maxRun}, bass-repeat=${bassTotal ? Math.round(100*bassRepeat/bassTotal) : '-'}%, pcs=${[...pcs].sort((a,b)=>a-b).join(',')}`);
  if (probs.length) console.log(`  PROBLEMS: ${probs.join('; ')}`);
  else console.log('  OK');
}

console.log('\n== anti-cloning (themes-a vs all other loaded tracks) ==');
const others = [...themesB, ...actions, ...ambient, ...crises, ...folk];
const worst = [];
for (const a of themesA) {
  const ia = intervalsOf(a);
  let best = 0, bestId = '';
  for (const b of others) {
    const s = similarity(ia, intervalsOf(b));
    if (s > best) { best = s; bestId = b.id; }
  }
  worst.push({ a: a.id, best: +best.toFixed(3), bestId });
  console.log(`${a.id}: max similarity vs others = ${best.toFixed(3)} (${bestId})`);
}
console.log('\n== anti-cloning (themes-a pairwise) ==');
for (let i = 0; i < themesA.length; i++)
  for (let j = i + 1; j < themesA.length; j++) {
    const s = similarity(intervalsOf(themesA[i]), intervalsOf(themesA[j]));
    if (s > 0.5) console.log(`${themesA[i].id} ~ ${themesA[j].id}: ${s.toFixed(3)}`);
  }
console.log('(pairs > 0.5 shown; threshold 0.85)');
