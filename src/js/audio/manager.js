// WebAudio-плеер: фоновые лупы, темы персонажей, джинглы. Независимые громкости музыки и SFX.
import { buildSchedule, noteEnvelope, CHANNEL_DEFAULTS } from './synth-core.js';
import { TRACKS } from '../data/tracks.js';

function makePulseWave(ctx, duty) {
  const n = 24;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let k = 1; k < n; k++) imag[k] = (2 / (k * Math.PI)) * Math.sin(Math.PI * k * duty);
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

export class AudioManager {
  constructor(opts = {}) {
    this.getCtx = opts.getCtx || (() => {
      const C = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      return C ? new C() : null;
    });
    this.tracks = opts.tracks || TRACKS;
    this.settings = { musicOn: true, sfxOn: true, musicVolume: 0.6, sfxVolume: 0.8, ...(opts.settings || {}) };
    this.ctx = null;
    this.musicMaster = null;
    this.sfxMaster = null;
    this.currentMusicId = null;
    this.loopTimer = null;
    this.passNodes = [];
    this.noiseBuf = null;
    this._pulseCache = new Map();
  }

  unlock() {
    if (!this.ctx) {
      try {
        this.ctx = this.getCtx();
      } catch {
        this.ctx = null;
      }
      if (this.ctx) {
        this.musicMaster = this.ctx.createGain();
        this.musicMaster.connect(this.ctx.destination);
        this.sfxMaster = this.ctx.createGain();
        this.sfxMaster.connect(this.ctx.destination);
        this.applyVolumes();
        const len = Math.floor(this.ctx.sampleRate * 0.4);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        let s = 12345;
        for (let i = 0; i < len; i++) {
          s = (s * 1103515245 + 12345) & 0x7fffffff;
          data[i] = (s / 0x3fffffff) - 1;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch { /* ignore */ }
    }
  }

  configure(settings) {
    this.settings = { ...this.settings, ...settings };
    this.applyVolumes();
    if (!this.settings.musicOn) this.stopMusic();
  }

  applyVolumes() {
    if (this.musicMaster) this.musicMaster.gain.value = this.settings.musicOn ? this.settings.musicVolume * 0.85 : 0;
    if (this.sfxMaster) this.sfxMaster.gain.value = this.settings.sfxOn ? this.settings.sfxVolume * 0.9 : 0;
  }

  _waveFor(ev) {
    if (ev.wave === 'square') {
      if (ev.duty === 0.5) return this._pulseCache.get('sq50') || (() => {
        const w = makePulseWave(this.ctx, 0.5);
        this._pulseCache.set('sq50', w);
        return w;
      })();
      const key = 'sq' + ev.duty;
      if (!this._pulseCache.has(key)) this._pulseCache.set(key, makePulseWave(this.ctx, ev.duty));
      return this._pulseCache.get(key);
    }
    return ev.wave;
  }

  _schedulePass(track, master, when = 0.06) {
    const ctx = this.ctx;
    const sch = buildSchedule(track);
    const t0 = ctx.currentTime + when;
    const masterGain = track.gain ?? 1;
    const nodes = [];

    for (const ev of sch.events) {
      const start = t0 + ev.tStart;
      if (ev.kind === 'drum') {
        this._scheduleDrum(start, ev.drum, ev.gain * masterGain, master, nodes);
        continue;
      }
      const osc = ctx.createOscillator();
      const wave = this._waveFor(ev);
      if (typeof wave === 'string') osc.type = wave; else osc.setPeriodicWave(wave);
      osc.frequency.value = ev.freq;
      const g = ctx.createGain();
      const peak = ev.gain * masterGain;
      const attack = 0.006, decay = 0.08, sus = 0.72;
      const release = Math.min(0.05, ev.dur * 0.4);
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(peak, start + attack);
      g.gain.linearRampToValueAtTime(peak * sus, start + attack + decay);
      const end = start + ev.dur;
      g.gain.setValueAtTime(peak * sus, Math.max(start + attack + decay, end - release));
      g.gain.linearRampToValueAtTime(0, end);
      osc.connect(g); g.connect(master);
      osc.start(start); osc.stop(end + 0.02);
      nodes.push(osc, g);
    }
    this.passNodes.push(...nodes);
    return sch;
  }

  _scheduleDrum(start, kind, gain, master, nodes) {
    const ctx = this.ctx;
    if (kind === 'K') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, start);
      osc.frequency.exponentialRampToValueAtTime(44, start + 0.11);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.9 * gain, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.13);
      osc.connect(g); g.connect(master);
      osc.start(start); osc.stop(start + 0.15);
      nodes.push(osc, g);
    } else if (kind === 'S') {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 1400;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.55 * gain, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.13);
      src.connect(hp); hp.connect(g); g.connect(master);
      src.start(start); src.stop(start + 0.14);
      nodes.push(src, g, hp);
    } else {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 6500;
      const g = ctx.createGain();
      const dur = kind === 'O' ? 0.14 : 0.04;
      g.gain.setValueAtTime(0.5 * gain, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + dur);
      src.connect(hp); hp.connect(g); g.connect(master);
      src.start(start); src.stop(start + dur + 0.01);
      nodes.push(src, g, hp);
    }
  }

  playMusic(id) {
    if (!this.settings.musicOn) { this.currentMusicId = null; return; }
    const track = this.tracks[id];
    if (!track) return;
    if (this.currentMusicId === id) return;
    this.stopMusic();
    this.unlock();
    if (!this.ctx) return;
    this.currentMusicId = id;
    const loop = !!track.loop;
    const scheduleOnce = () => {
      if (this.currentMusicId !== id || !this.ctx) return;
      const sch = this._schedulePass(track, this.musicMaster, 0.06);
      if (loop) {
        const delay = Math.max(500, (sch.duration - 0.08) * 1000);
        this.loopTimer = setTimeout(() => {
          this.passNodes = [];
          scheduleOnce();
        }, delay);
      }
    };
    scheduleOnce();
  }

  stopMusic() {
    this.currentMusicId = null;
    if (this.loopTimer) { clearTimeout(this.loopTimer); this.loopTimer = null; }
    for (const n of this.passNodes) {
      try { if (typeof n.stop === 'function') n.stop(); } catch { /* ignore */ }
      try { n.disconnect(); } catch { /* ignore */ }
    }
    this.passNodes = [];
  }

  playSfx(id) {
    if (!this.settings.sfxOn) return;
    const track = this.tracks[id];
    if (!track) return;
    this.unlock();
    if (!this.ctx) return;
    this._schedulePass(track, this.sfxMaster, 0.02);
  }
}

export { CHANNEL_DEFAULTS, noteEnvelope };
