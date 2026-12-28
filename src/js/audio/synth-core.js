// Чистая математика чиптюн-синтеза: общая для WebAudio-плеера и офлайн-рендера WAV.
// Трек: { id, title, bpm, loop, gain, patterns: { lead, bass, arp?, drums? } }
//   lead/bass/arp — строка токенов "C4:2 E4:2 -:4" (нота:длительность в шагах 16-х; "-" — пауза)
//   drums — строка символов по шагам: K kick, S snare, H hat, O open hat, "." пауза.

/** Таблица: имя ноты (с альтерацией #/b) → количество полутонов от C. */
export const NOTE_SEMITONES = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6,
  G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11,
};

const A4 = 440;

/**
 * Токен ноты → частота в Гц: «C4», «F#3», «Bb5»; «-» (пауза) и мусор → null.
 * Формула: MIDI = (октава+1)*12 + полутоны; частота = 440 * 2^((midi−69)/12).
 */
export function noteToFreq(token) {
  if (!token || token === '-') return null;
  const m = /^([A-G][#b]?)(-?\d)$/.exec(String(token).trim());
  if (!m) return null;
  const semis = NOTE_SEMITONES[m[1]];
  if (semis === undefined) return null;
  const octave = Number(m[2]);
  const midi = (octave + 1) * 12 + semis;
  return A4 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Разбор мелодической дорожки: строка (или массив строк) токенов «нота:длительность»
 * в 16-х нотах («C4:2 E4:2 -:4»). Возвращает { events: [{step, dur, freq, note}], totalSteps }
 * — step это сумма длительностей предыдущих токенов (сетка шагов).
 */
export function parseNotes(pattern) {
  const tokens = (Array.isArray(pattern) ? pattern.join(' ') : String(pattern || '')).trim().split(/\s+/).filter(Boolean);
  const events = [];
  let step = 0;
  for (const tok of tokens) {
    const [note, durStr] = tok.split(':');
    const dur = Math.max(1, Math.round(Number(durStr) || 1));
    if (note !== '-' && note !== '.') {
      const freq = noteToFreq(note);
      if (freq) events.push({ step, dur, freq, note });
    }
    step += dur;
  }
  return { events, totalSteps: step };
}

/**
 * Разбор барабанной дорожки: строка символов, где позиция = шаг (16-я нота):
 * K — бас, S — малый барабан, H — хэт, O — открытый хэт, «.» — пауза.
 * Возвращает { events: [{step, kind}], totalSteps }.
 */
export function parseDrums(pattern) {
  const s = Array.isArray(pattern) ? pattern.join('') : String(pattern || '');
  const events = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === 'K' || ch === 'S' || ch === 'H' || ch === 'O') events.push({ step: i, kind: ch });
  }
  return { events, totalSteps: s.length };
}

/**
 * Звуковые дефолты каналов (чиптюн-характер): lead — квадрат 25% скважности,
 * bass — трикутник, arp — тихий квадрат 50%, drums — общий гейн.
 * Используется и веб-плеером, и офлайн-рендером — звук везде одинаковый.
 */
export const CHANNEL_DEFAULTS = {
  lead: { wave: 'square', duty: 0.25, gain: 0.28 },
  bass: { wave: 'triangle', duty: 0.5, gain: 0.34 },
  arp: { wave: 'square', duty: 0.5, gain: 0.12 },
  drums: { gain: 0.5 },
};

/**
 * Собрать расписание трека: переводит все паттерны (lead/bass/arp/drums) в единый
 * отсортированный по времени список событий с длительностями в секундах.
 * @param {object} track { bpm, patterns: {...} }
 * @returns {{ bpm, stepDur, totalSteps, duration, events, loop }} расписание;
 *   duration — длина одного прогона (для лупа и таймера завершения джингла)
 */
export function buildSchedule(track) {
  const bpm = Number(track.bpm) > 0 ? Number(track.bpm) : 120;
  const stepDur = 60 / bpm / 4; // шаг = 16-я нота
  const p = track.patterns || {};
  const events = [];
  let totalSteps = 0;

  for (const ch of ['lead', 'bass', 'arp']) {
    if (!p[ch]) continue;
    const { events: evs, totalSteps: ts } = parseNotes(p[ch]);
    totalSteps = Math.max(totalSteps, ts);
    const def = CHANNEL_DEFAULTS[ch];
    for (const e of evs) {
      events.push({
        channel: ch, kind: 'note', step: e.step,
        tStart: e.step * stepDur, dur: e.dur * stepDur,
        freq: e.freq, wave: def.wave, duty: def.duty, gain: def.gain,
      });
    }
  }
  if (p.drums) {
    const { events: dEv, totalSteps: ts } = parseDrums(p.drums);
    totalSteps = Math.max(totalSteps, ts);
    for (const d of dEv) {
      events.push({
        channel: 'drums', kind: 'drum', step: d.step,
        tStart: d.step * stepDur, dur: 0.12, drum: d.kind, gain: CHANNEL_DEFAULTS.drums.gain,
      });
    }
  }
  events.sort((a, b) => a.tStart - b.tStart);
  return { bpm, stepDur, totalSteps, duration: totalSteps * stepDur, events, loop: !!track.loop };
}

/** Детерминированный ГСД (mulberry32): одинаковый seed → одинаковый «шум» ударных. */
function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Огибающая ноты (совпадает с WebAudio-плеером): attack 6мс, decay 80мс до 0.72, release. */
export function noteEnvelope(t, dur) {
  const attack = 0.006, decay = 0.08, sus = 0.72;
  const release = Math.min(0.05, dur * 0.4);
  if (t < 0) return 0;
  let env;
  if (t < attack) env = t / attack;
  else if (t < attack + decay) env = 1 - (1 - sus) * ((t - attack) / decay);
  else env = sus;
  const left = dur - t;
  if (left < release) env *= Math.max(0, left / release);
  return env;
}

/**
 * Offline-синтез одного ударного в буфер (зеркало WebAudio-версии в manager.js):
 * K — синус со сбросом частоты, S — шум через простой highpass + тональный хвост,
 * H/O — короткий/длинный шум. Псевдослучайность детерминирована (seed от типа и старта),
 * чтобы превью WAV и прослушивание в браузере совпадали.
 */
function renderDrum(buf, start, kind, sr, gain) {
  const rnd = mulberry32(kind.charCodeAt(0) * 7919 + start);
  if (kind === 'K') {
    const dur = 0.13;
    let phase = 0;
    for (let i = 0; i < dur * sr && start + i < buf.length; i++) {
      const t = i / sr;
      const f = 150 * Math.exp(-t * 22) + 42;
      phase += f / sr;
      const env = Math.exp(-t * 20);
      buf[start + i] += Math.sin(2 * Math.PI * phase) * env * 0.9 * gain;
    }
  } else if (kind === 'S') {
    const dur = 0.13;
    let prev = 0;
    for (let i = 0; i < dur * sr && start + i < buf.length; i++) {
      const t = i / sr;
      const n = rnd() * 2 - 1;
      const hp = n - prev * 0.7;
      prev = n;
      const env = Math.exp(-t * 26);
      buf[start + i] += (hp * 0.8 + Math.sin(2 * Math.PI * 185 * t) * 0.25) * env * 0.55 * gain;
    }
  } else {
    const dur = kind === 'O' ? 0.14 : 0.035;
    let prev = 0;
    for (let i = 0; i < dur * sr && start + i < buf.length; i++) {
      const t = i / sr;
      const n = rnd() * 2 - 1;
      const hp = n - prev;
      prev = n;
      const env = Math.exp(-t * (kind === 'O' ? 28 : 90));
      buf[start + i] += hp * env * 0.5 * gain;
    }
  }
}

/** Офлайн-рендер трека в моно Float32Array (используется для WAV-превью и QA-тестов). */
export function renderTrack(track, sampleRate = 22050) {
  const sch = buildSchedule(track);
  const gainMaster = track.gain ?? 1;
  const n = Math.ceil(sch.duration * sampleRate) + 64;
  const buf = new Float32Array(n);

  for (const ev of sch.events) {
    const start = Math.floor(ev.tStart * sampleRate);
    if (start >= buf.length) continue;
    if (ev.kind === 'drum') {
      renderDrum(buf, start, ev.drum, sampleRate, ev.gain * gainMaster);
      continue;
    }
    const total = Math.max(1, Math.floor(ev.dur * sampleRate));
    let phase = 0;
    const dt = ev.freq / sampleRate;
    for (let i = 0; i < total && start + i < buf.length; i++) {
      const t = i / sampleRate;
      const env = noteEnvelope(t, ev.dur);
      const p = phase - Math.floor(phase);
      let w;
      if (ev.wave === 'square') w = p < ev.duty ? 1 : -1;
      else if (ev.wave === 'triangle') w = 4 * Math.abs(p - 0.5) - 1;
      else if (ev.wave === 'sawtooth') w = 2 * p - 1;
      else w = Math.sin(2 * Math.PI * p);
      buf[start + i] += w * env * ev.gain * gainMaster;
      phase += dt;
    }
  }

  let rawPeak = 0, sumSq = 0;
  for (let i = 0; i < buf.length; i++) {
    const a = Math.abs(buf[i]);
    if (a > rawPeak) rawPeak = a;
  }
  // мягкий лимитер: если пик выше 0.98 — масштабируем (без жёсткого клиппинга)
  const scale = rawPeak > 0.98 ? 0.98 / rawPeak : 1;
  for (let i = 0; i < buf.length; i++) {
    buf[i] *= scale;
    sumSq += buf[i] * buf[i];
  }
  return {
    samples: buf,
    sampleRate,
    duration: n / sampleRate,
    peak: rawPeak * scale,
    rawPeak,
    rms: Math.sqrt(sumSq / n),
    appliedScale: scale,
  };
}
