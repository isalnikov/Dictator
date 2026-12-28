// WebAudio-плеер: фоновые лупы, темы персонажей, джинглы. Независимые громкости музыки и SFX.
//
// Правило синхронизации (без какофонии): одновременно звучит ТОЛЬКО ОДНА мелодическая дорожка.
//  — playSfx() ставит фоновую музыку-луп на паузу и возвращает её после окончания джингла;
//  — новый джингл обрывает предыдущий (джинглы не накладываются друг на друга);
//  — одиночные треки (инаугурация, финальные темы) после джингла не перезапускаются;
//  — playMusic(id, { cutSfx: true }) прерывает джингл и сразу запускает музыку (финал, возврат к выбору);
//  — музыка, поставленная в очередь до первого жеста или во время джингла, стартует, когда можно.
import { buildSchedule, noteEnvelope, CHANNEL_DEFAULTS } from './synth-core.js';
import { TRACKS } from '../data/tracks.js';

/**
 * Перилическая волна с заданным скважным коэффициентом (duty) — строится через
 * ряд Фурье (24 гармошки) для чиптюнного «квадрата»; кэшируется в _pulseCache.
 * @param {AudioContext} ctx
 * @param {number} duty скважность 0–1 (0.5 — классический square)
 */
function makePulseWave(ctx, duty) {
  const n = 24;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let k = 1; k < n; k++) imag[k] = (2 / (k * Math.PI)) * Math.sin(Math.PI * k * duty);
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

/**
 * AudioManager — единственный плеер звука в игре: фоновые лупы (эмбиент, дань-оригиналу),
 * персональные темы и джинглы, всё синтезируется через WebAudio из данных TRACKS
 * (см. synth-core.js). Соблюдает правило синхронизации (шапка файла): одновременно
 * звучит только одна мелодическая дорожка.
 * @param {object} [opts] { getCtx — фабрика AudioContext (тесты подменяют),
 *                          tracks — словарь треков (по умолчанию TRACKS),
 *                          settings — начальные настройки громкости }
 */
export class AudioManager {
  /**
   * Сохраняет опции и дефолты настроек; AudioContext НЕ создаётся до unlock()
   * (браузеры требуют жеста пользователя).
   */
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
    this.audioSession = opts.audioSession ?? null; // navigator.audioSession (iOS Safari) — можно подменить в тестах
    this.currentMusicId = null; // что звучит сейчас (музыка)
    this._pendingMusicId = null; // музыка ждёт разблокировки AudioContext (первого жеста)
    this._pendingSfxId = null; // джингл, запрошенный до разблокировки (сыграем сразу после resume)
    this._resumeMusicId = null; // музыка-луп, которую вернуть после окончания джингла
    this.loopTimer = null;
    this.musicNodes = [];
    this.sfxNodes = [];
    this._sfxPlaying = false;
    this._sfxTimer = null;
    this.noiseBuf = null;
    this._pulseCache = new Map();
  }

  /**
   * Разблокировка звука по жесту пользователя (iOS Safari требует создавать/возобновлять
   * AudioContext строго внутри обработчика touchstart/touchend/click/keydown).
   * @param {boolean} [userGesture=true] true — вызов из обработчика жеста: можно создавать контекст;
   *   false — программный вызов (например, playMusic при загрузке): только ставим в очередь.
   * При первом создании: мастер-гейны, буфер шума, «тихий» буфер для прогрева аудиовыхода iOS,
   * режим audioSession='playback' (чтобы звук не глушился переключателем «Без звука» на iPhone).
   * Безопасно вызывать на каждое действие (идемпотентна).
   */
  unlock(userGesture = true) {
    if (!this.ctx) {
      if (!userGesture) return; // до первого жеста контекст не создаём (iOS)
      this._enablePlaybackSession();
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
        this._primeSilentBuffer();
      }
    }
    if (!this.ctx) return;
    if (this.ctx.state === 'running') {
      this._flushPending();
      return;
    }
    // 'suspended' или 'interrupted' (iOS: после звонка/сворачивания): пробуем resume; на iOS — только из жеста
    try {
      const p = this.ctx.resume();
      if (p && typeof p.then === 'function') p.then(() => this._flushPending()).catch(() => {});
    } catch { /* ignore */ }
    if (this.ctx.state === 'running') this._flushPending();
  }

  /** iOS Safari 16.4+: переводит WebAudio в медиа-режим 'playback' — звук играет даже при включённом «Без звука». */
  _enablePlaybackSession() {
    try {
      const sess = this.audioSession || (typeof navigator !== 'undefined' ? navigator.audioSession : null);
      if (sess && sess.type !== 'playback') sess.type = 'playback';
    } catch { /* ignore */ }
  }

  /** Короткий «тихий» BufferSource при создании контекста: прогревает аудиовыход и помогает unlock на iOS. */
  _primeSilentBuffer() {
    try {
      const b = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = b;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch { /* ignore */ }
  }

  /** После разблокировки: сначала отложенный джингл (если был запрошен), иначе — отложенная музыка. */
  _flushPending() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (this._pendingSfxId) {
      const id = this._pendingSfxId;
      this._pendingSfxId = null;
      this.playSfx(id);
      return;
    }
    this._startPendingMusic();
  }

  /**
   * Запуск отложенной музыки (поставленной до разблокировки/во время джингла).
   * Условия: музыка включена, контекст работает и сейчас не играет джингл.
   */
  _startPendingMusic() {
    if (!this._pendingMusicId || !this.settings.musicOn) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (this._sfxPlaying) return; // джингл в приоритете — музыка стартует после него
    const id = this._pendingMusicId;
    this._pendingMusicId = null;
    this.currentMusicId = id;
    this._scheduleMusicLoop(id);
  }

  // Остановить и отключить все WebAudio-узлы (осцилляторы, гейны, буферы)
  _stopNodes(nodes) {
    for (const n of nodes) {
      try { if (typeof n.stop === 'function') n.stop(); } catch { /* ignore */ }
      try { n.disconnect(); } catch { /* ignore */ }
    }
  }

  // Снять все звучащие узлы фоновой музыки
  _stopMusicNodes() {
    this._stopNodes(this.musicNodes);
    this.musicNodes = [];
  }

  // Снять узлы и таймер завершения джингла
  _stopSfxNodes() {
    if (this._sfxTimer) { clearTimeout(this._sfxTimer); this._sfxTimer = null; }
    this._stopNodes(this.sfxNodes);
    this.sfxNodes = [];
  }

  /** Джингл закончился (или прерван): запускаем отложенную фоновую музыку. */
  _stopSfxAndResume() {
    this._stopSfxNodes();
    this._sfxPlaying = false;
    const next = this._resumeMusicId;
    this._resumeMusicId = null;
    if (next && this.settings.musicOn) this.playMusic(next);
  }

  /** Перед джинглом: фоновая музыка-луп уходит на паузу; одиночные треки не перезапускаем. */
  _pauseMusicForSfx() {
    const cur = this.currentMusicId || this._pendingMusicId;
    if (cur) {
      const track = this.tracks[cur];
      if (track && track.loop) this._resumeMusicId = cur;
    }
    this.currentMusicId = null;
    this._pendingMusicId = null;
    if (this.loopTimer) { clearTimeout(this.loopTimer); this.loopTimer = null; }
    this._stopMusicNodes();
  }

  /**
   * Запланировать прогон трека (и повтор, если track.loop): ставит таймер на длину
   * расписания минус небольшой хвост, чтобы следующий проход начался без щелчка.
   * Проверка currentMusicId защищает от «призрачных» повторов после смены трека.
   */
  _scheduleMusicLoop(id) {
    const track = this.tracks[id];
    if (!track || !this.ctx) return;
    if (this.loopTimer) { clearTimeout(this.loopTimer); this.loopTimer = null; }
    const loop = !!track.loop;
    const scheduleOnce = () => {
      if (this.currentMusicId !== id || !this.ctx) return;
      const { sch, nodes } = this._schedulePass(track, this.musicMaster, 0.06);
      this.musicNodes = nodes;
      if (loop) {
        const delay = Math.max(500, (sch.duration - 0.08) * 1000);
        this.loopTimer = setTimeout(() => {
          scheduleOnce();
        }, delay);
      }
    };
    scheduleOnce();
  }

  /**
   * Slить новые настройки (musicOn/sfxOn/volumes): применить громкости, при выключении
   * музыки — остановить её; если SFX выключили прямо во время джингла — оборвать его
   * и вернуть фоновую музыку (иначе тишина навсегда).
   */
  configure(settings) {
    const prevSfxOn = this.settings.sfxOn;
    this.settings = { ...this.settings, ...settings };
    this.applyVolumes();
    if (!this.settings.musicOn) this.stopMusic();
    // выключили SFX во время джингла — обрываем его и возвращаем фоновую музыку
    if (prevSfxOn && !this.settings.sfxOn && this._sfxPlaying) this._stopSfxAndResume();
  }

  // Применить громкости к мастер-гейнам (0, если канал выключен; лёгкий демпфер 0.85/0.9)
  applyVolumes() {
    if (this.musicMaster) this.musicMaster.gain.value = this.settings.musicOn ? this.settings.musicVolume * 0.85 : 0;
    if (this.sfxMaster) this.sfxMaster.gain.value = this.settings.sfxOn ? this.settings.sfxVolume * 0.9 : 0;
  }

  // Wave-события: 'square' превращается в PeriodicWave нужной скважности (с кэшем),
  // остальные строки ('triangle', 'sawtooth', 'sine') — это штатные типы осциллятора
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

  /** Планирует один проход трека. Возвращает { sch, nodes } — узлы принадлежат вызывающему. */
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
    return { sch, nodes };
  }

  /**
   * Ударные: 'K' — бас-бочка (синус со сбросом частоты 150→44 Гц),
   * 'S' — малый барабан (шум через highpass + тональный хвост),
   * 'H'/'O' — хэт/открытый хэт (короткий/длинный шум через highpass 6.5к).
   * Все узлы кладутся в nodes для последующей остановки.
   */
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

  /**
   * Запустить музыку. opts.cutSfx=true — прервать звучащий джингл и начать сразу (финал, смена экрана).
   * Если сейчас играет джингл (а cutSfx не задан) — музыка запомнится и стартует после него.
   */
  playMusic(id, opts = {}) {
    if (!this.settings.musicOn) { this.currentMusicId = null; this._pendingMusicId = null; this._resumeMusicId = null; return; }
    const track = this.tracks[id];
    if (!track) return;
    if (this._sfxPlaying) {
      if (opts.cutSfx) {
        this._stopSfxNodes();
        this._sfxPlaying = false;
        this._resumeMusicId = null;
      } else {
        if (this._resumeMusicId !== id) this._resumeMusicId = id; // заиграет после джингла — без наложения
        return;
      }
    }
    if (this.currentMusicId === id) return;
    this.stopMusic();
    this.unlock(false); // программный вызов: контекст создадим только по жесту
    this.currentMusicId = id;
    if (!this.ctx || this.ctx.state !== 'running') {
      // AudioContext ещё не разблокирован жестом — запомним трек и запустим после первого клика/касания/клавиши
      this._pendingMusicId = id;
      return;
    }
    this._scheduleMusicLoop(id);
  }

  // Полная остановка музыки: сброс текущей/отложенной/возобновляемой и снятие узлов
  stopMusic() {
    this.currentMusicId = null;
    this._pendingMusicId = null;
    this._resumeMusicId = null;
    if (this.loopTimer) { clearTimeout(this.loopTimer); this.loopTimer = null; }
    this._stopMusicNodes();
  }

  /** Джингл/тема-сигнатура: ставит фоновую музыку на паузу и возвращает её после окончания. */
  playSfx(id) {
    if (!this.settings.sfxOn) return;
    const track = this.tracks[id];
    if (!track) return;
    this.unlock(false);
    if (!this.ctx || this.ctx.state !== 'running') {
      // iOS/мобильные: контекст ещё не разблокирован или уснул — сыграем джингл сразу после resume()
      this._pendingSfxId = id;
      return;
    }
    // одновременно звучит только один джингл — предыдущий обрывается
    this._stopSfxNodes();
    // фоновая музыка уходит на паузу (вернётся после джингла)
    this._pauseMusicForSfx();
    const { sch, nodes } = this._schedulePass(track, this.sfxMaster, 0.02);
    this.sfxNodes = nodes;
    this._sfxPlaying = true;
    this._sfxTimer = setTimeout(() => this._stopSfxAndResume(), Math.max(150, (sch.duration + 0.15) * 1000));
  }
}

// Реэкспорт чистых функций синтеза: тесты проверяют огибающую и дефолты каналов через плеер
export { CHANNEL_DEFAULTS, noteEnvelope };
