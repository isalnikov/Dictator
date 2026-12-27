// REVIEW R-032: механические проверки political.js + international.js
import pol from '../../src/js/data/events/political.js';
import intl from '../../src/js/data/events/international.js';

const files = { 'political.js': pol, 'international.js': intl };
const GOOD = new Set(['treasury','popularity','stability','economy','army','services','oligarchs','bureaucracy','media','reputation','wealth','usa','china','eu']);
const BAD = new Set(['inflation','corruption']);
const ALL = new Set([...GOOD, ...BAD]);
const ART = new Set(['palace','crowd','army','summit','press','treasury','food','lab','parliament','newyear','prison','market','globe','tv']);

const issues = [];
let all = [];
for (const [fname, arr] of Object.entries(files)) {
  for (const ev of arr) {
    all.push({ fname, ev });
    const id = ev.id;
    if (!/^ev_(pol|int)_/.test(id)) issues.push(`${fname} ${id}: подозрительный префикс`);
    if (ev.type !== (fname === 'political.js' ? 'political' : 'international')) issues.push(`${id}: неверный type`);
    if (ev.faction !== undefined) issues.push(`${id}: недопустимое поле faction`);
    if (ev.char !== undefined) issues.push(`${id}: недопустимое поле char`);
    if (ev.art && !ART.has(ev.art)) issues.push(`${id}: неизвестный art ${ev.art}`);
    if (ev.weight !== undefined && (ev.weight < 0.5 || ev.weight > 3)) issues.push(`${id}: weight вне 0.5–3`);
    if (ev.title.length < 10 || ev.title.length > 60) issues.push(`${id}: title длина ${ev.title.length}`);
    if (ev.text.length < 80 || ev.text.length > 280) issues.push(`${id}: text длина ${ev.text.length}`);
    if (!Array.isArray(ev.options) || ev.options.length < 2 || ev.options.length > 3) issues.push(`${id}: options=${ev.options?.length}`);
    let delayedOpt = 0;
    const sums = [];
    for (const [i, o] of ev.options.entries()) {
      if (o.label.length < 2 || o.label.length > 50) issues.push(`${id}[${i}]: label длина ${o.label.length}`);
      if (o.hint !== undefined && o.hint.length > 80) issues.push(`${id}[${i}]: hint длина ${o.hint.length}`);
      if (!o.effects || Object.keys(o.effects).length === 0) issues.push(`${id}[${i}]: нет effects`);
      if (!o.result || o.result.length < 40 || o.result.length > 220) issues.push(`${id}[${i}]: result длина ${o.result?.length}`);
      for (const k of Object.keys(o.effects || {})) if (!ALL.has(k)) issues.push(`${id}[${i}]: неизвестный ключ ${k}`);
      // сумма (treasury /10)
      let sum = 0;
      for (const [k, v] of Object.entries(o.effects || {})) sum += (k === 'treasury' ? v / 10 : v);
      sums.push(sum);
      if (Math.abs(sum) > 45) issues.push(`${id}[${i}]: сумма ${sum.toFixed(1)} > 45`);
      // диапазоны магнитуд
      for (const [k, v] of Object.entries(o.effects || {})) {
        const a = Math.abs(v);
        if (k === 'treasury' && (a > 180)) issues.push(`${id}[${i}]: treasury ${v} вне ±180`);
        else if ((k === 'inflation' || k === 'corruption') && a > 6) issues.push(`${id}[${i}]: ${k} ${v} вне ±6`);
        else if (['usa','china','eu'].includes(k) && a > 15) issues.push(`${id}[${i}]: ${k} ${v} вне ±15`);
        else if (k === 'wealth' && a > 20) issues.push(`${id}[${i}]: wealth ${v} вне ±20`);
        else if (GOOD.has(k) && k !== 'treasury' && k !== 'wealth' && (a > 15 || (a !== 0 && a < 4))) issues.push(`${id}[${i}]: ${k}=${v} вне «главных» ±4…±15`);
      }
      for (const d of o.delayed || []) {
        delayedOpt++;
        if (!Number.isInteger(d.in) || d.in < 2 || d.in > 12) issues.push(`${id}[${i}]: delayed in=${d.in} вне 2–12`);
        for (const k of Object.keys(d.effects || {})) if (!ALL.has(k)) issues.push(`${id}[${i}]: delayed неизвестный ключ ${k}`);
        if (!d.text || d.text.length < 20) issues.push(`${id}[${i}]: delayed text короткий`);
      }
    }
    // доминирование: A строго лучше B по всем ключам (с учётом направления) — сначала без delayed
    const norm = (o) => {
      const r = {};
      for (const k of ALL) {
        const v = o.effects?.[k] ?? 0;
        r[k] = BAD.has(k) ? -v : v; // приведённое «качество»
      }
      for (const d of o.delayed || []) for (const k of ALL) r[k] += (d.effects?.[k] ?? 0) * (BAD.has(k) ? -1 : 1);
      return r;
    };
    const withDelayed = ev.options.map(norm);
    const withoutDelayed = ev.options.map(o => norm({ effects: o.effects, delayed: [] }));
    for (const [mode, vecs] of [['без delayed', withoutDelayed], ['с delayed', withDelayed]]) {
      for (let a = 0; a < vecs.length; a++) for (let b = 0; b < vecs.length; b++) {
        if (a === b) continue;
        let ge = true, gt = false;
        for (const k of ALL) {
          if (vecs[a][k] < vecs[b][k]) { ge = false; break; }
          if (vecs[a][k] > vecs[b][k]) gt = true;
        }
        if (ge && gt) issues.push(`${id}: вариант ${a} («${ev.options[a].label}») СТРОГО ЛУЧШЕ варианта ${b} («${ev.options[b].label}») — ${mode}`);
      }
    }
  }
}
// уникальность id
const ids = all.map(x => x.ev.id);
const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
if (dup.length) issues.push(`дубли id: ${[...new Set(dup)]}`);

// метрики
const opts = all.flatMap(x => x.ev.options);
const dOpt = opts.filter(o => o.delayed?.length);
const dEv = all.filter(x => x.ev.options.some(o => o.delayed?.length));
const artEv = all.filter(x => x.ev.art);
const condEv = all.filter(x => x.ev.cond);
console.log(`событий: ${all.length}, вариантов: ${opts.length}`);
console.log(`delayed: ${dEv.length}/${all.length} событий (${(100*dEv.length/all.length).toFixed(1)}%), ${dOpt.length}/${opts.length} вариантов (${(100*dOpt.length/opts.length).toFixed(1)}%)`);
console.log(`art: ${artEv.length}/${all.length} (${(100*artEv.length/all.length).toFixed(1)}%), cond: ${condEv.length}/${all.length} (${(100*condEv.length/all.length).toFixed(1)}%)`);
console.log(`суммы дельт: min ${Math.min(...opts.map(o=>{let s=0;for(const[k,v]of Object.entries(o.effects))s+=(k==='treasury'?v/10:v);return s})).toFixed(1)}, max ${Math.max(...opts.map(o=>{let s=0;for(const[k,v]of Object.entries(o.effects))s+=(k==='treasury'?v/10:v);return s})).toFixed(1)}`);
console.log(issues.length ? `ISSUES (${issues.length}):\n` + issues.join('\n') : 'ISSUES: нет');