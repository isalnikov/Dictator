// Синхронизация звука: одновременно звучит только одна мелодическая дорожка (без какофонии).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AudioManager } from '../../src/js/audio/manager.js';

class FakeParam {
  constructor(v = 0) { this.value = v; }
  setValueAtTime() { return this; }
  linearRampToValueAtTime() { return this; }
  exponentialRampToValueAtTime() { return this; }
}
class FakeNode {
  constructor() { this.disconnected = false; }
  connect(d) { return d; }
  disconnect() { this.disconnected = true; }
}
class FakeGain extends FakeNode { constructor() { super(); this.gain = new FakeParam(1); } }
class FakeOsc extends FakeNode {
  constructor() { super(); this.frequency = new FakeParam(440); this.type = 'sine'; this.stopped = false; this.started = false; }
  start() { this.started = true; }
  stop() { this.stopped = true; }
  setPeriodicWave() {}
}
class FakeSrc extends FakeNode { start() {} stop() { this.stopped = true; } }
class FakeFilter extends FakeNode { constructor() { super(); this.frequency = new FakeParam(0); this.type = ''; } }
class FakeCtx {
  constructor() { this.currentTime = 0; this.state = 'running'; this.sampleRate = 44100; this.destination = new FakeNode(); }
  createGain() { return new FakeGain(); }
  createOscillator() { return new FakeOsc(); }
  createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
  createBufferSource() { return new FakeSrc(); }
  createBiquadFilter() { return new FakeFilter(); }
  createPeriodicWave() { return {}; }
  resume() { return Promise.resolve().then(() => { this.state = 'running'; }); }
}
const tick = () => new Promise((r) => setImmediate(r));

function cleanup(mgr) { mgr.stopMusic(); mgr._stopSfxNodes(); mgr._sfxPlaying = false; }
function makeMgr(t, settings = {}) {
  const ctx = new FakeCtx();
  const mgr = new AudioManager({ getCtx: () => ctx, settings });
  t.after(() => cleanup(mgr));
  return { ctx, mgr };
}

test('джингл ставит фоновую музыку на паузу и возвращает её после окончания', (t) => {
  const { mgr } = makeMgr(t);
  mgr.unlock();
  mgr.playMusic('ambient_calm');
  assert.equal(mgr.currentMusicId, 'ambient_calm');
  assert.ok(mgr.musicNodes.length > 0);
  const musicNodes = mgr.musicNodes.slice();

  mgr.playSfx('decree_sign');
  assert.equal(mgr._sfxPlaying, true);
  assert.equal(mgr.currentMusicId, null, 'во время джингла музыка молчит');
  assert.equal(mgr._resumeMusicId, 'ambient_calm');
  assert.ok(musicNodes.every((n) => n.disconnected), 'узлы фоновой музыки остановлены');
  assert.ok(mgr.sfxNodes.length > 0 && mgr.sfxNodes.every((n) => !n.disconnected));

  // джингл закончился → фоновая музыка вернулась
  mgr._stopSfxAndResume();
  assert.equal(mgr._sfxPlaying, false);
  assert.equal(mgr.currentMusicId, 'ambient_calm');
  assert.ok(mgr.musicNodes.length > 0 && mgr.musicNodes.every((n) => !n.disconnected));
  cleanup(mgr);
});

test('новая музыка во время джингла не стартует сразу, а запоминается и играет после', (t) => {
  const { mgr } = makeMgr(t);
  mgr.unlock();
  mgr.playMusic('ambient_calm');
  mgr.playSfx('decree_sign');
  mgr.playMusic('ambient_crisis');
  assert.equal(mgr.currentMusicId, null, 'пока звучит джингл — тишина в музыкальном канале');
  assert.equal(mgr._resumeMusicId, 'ambient_crisis');
  mgr._stopSfxAndResume();
  assert.equal(mgr.currentMusicId, 'ambient_crisis');
  cleanup(mgr);
});

test('новый джингл обрывает предыдущий — джинглы не накладываются', (t) => {
  const { mgr } = makeMgr(t);
  mgr.unlock();
  mgr.playMusic('ambient_calm');
  mgr.playSfx('decree_sign');
  const first = mgr.sfxNodes.slice();
  assert.ok(first.length > 0);
  mgr.playSfx('money_gain');
  assert.ok(first.every((n) => n.disconnected), 'узлы первого джингла остановлены');
  assert.equal(mgr._sfxPlaying, true);
  assert.notEqual(mgr.sfxNodes, first);
  assert.ok(mgr.sfxNodes.length > 0 && mgr.sfxNodes.every((n) => !n.disconnected));
  cleanup(mgr);
});

test('одиночный трек (инаугурация) не перезапускается после джингла', (t) => {
  const { mgr } = makeMgr(t);
  mgr.unlock();
  mgr.playMusic('tribute_bonnie'); // loop:false
  assert.equal(mgr.currentMusicId, 'tribute_bonnie');
  assert.equal(mgr.loopTimer, null);
  mgr.playSfx('select_char');
  assert.equal(mgr._resumeMusicId, null, 'одиночные треки не ставятся на повтор');
  mgr._stopSfxAndResume();
  assert.equal(mgr.currentMusicId, null);
  assert.equal(mgr._sfxPlaying, false);
  cleanup(mgr);
});

test('playMusic с cutSfx прерывает джингл и сразу запускает музыку (финал)', (t) => {
  const { mgr } = makeMgr(t);
  mgr.unlock();
  mgr.playMusic('ambient_calm');
  mgr.playSfx('crisis_coup');
  const sfx = mgr.sfxNodes.slice();
  mgr.playMusic('tribute_funeral', { cutSfx: true });
  assert.equal(mgr._sfxPlaying, false);
  assert.ok(sfx.every((n) => n.disconnected));
  assert.equal(mgr.currentMusicId, 'tribute_funeral');
  assert.ok(mgr.musicNodes.length > 0 && mgr.musicNodes.every((n) => !n.disconnected));
  cleanup(mgr);
});

test('музыка ждёт первого жеста (AudioContext suspended) и стартует после resume()', async (t) => {
  const { ctx, mgr } = makeMgr(t);
  ctx.state = 'suspended';
  mgr.playMusic('ambient_calm');
  assert.equal(mgr._pendingMusicId, 'ambient_calm');
  assert.equal(mgr.musicNodes.length, 0, 'в спящем контексте ничего не запланировано');
  mgr.unlock();
  await tick();
  assert.equal(mgr._pendingMusicId, null);
  assert.equal(mgr.currentMusicId, 'ambient_calm');
  assert.ok(mgr.musicNodes.length > 0);
  cleanup(mgr);
});

test('выключение SFX во время джингла возвращает музыку; выключение музыки — стоп', (t) => {
  const { mgr } = makeMgr(t);
  mgr.unlock();
  mgr.playMusic('ambient_calm');
  mgr.playSfx('decree_sign');
  mgr.configure({ sfxOn: false });
  assert.equal(mgr._sfxPlaying, false);
  assert.equal(mgr.currentMusicId, 'ambient_calm');
  mgr.configure({ musicOn: false });
  assert.equal(mgr.currentMusicId, null);
  cleanup(mgr);
});

test('громкости музыки и SFX независимы', (t) => {
  const { mgr } = makeMgr(t, { musicVolume: 0.5, sfxVolume: 0.8 });
  mgr.unlock();
  assert.ok(Math.abs(mgr.musicMaster.gain.value - 0.425) < 1e-9);
  assert.ok(Math.abs(mgr.sfxMaster.gain.value - 0.72) < 1e-9);
  mgr.configure({ musicOn: false });
  assert.equal(mgr.musicMaster.gain.value, 0);
  assert.ok(Math.abs(mgr.sfxMaster.gain.value - 0.72) < 1e-9);
  mgr.configure({ sfxOn: false });
  assert.equal(mgr.sfxMaster.gain.value, 0);
  cleanup(mgr);
});

test('музыка не запускается при выключенном musicOn; джингл не играет при выключенном sfxOn', (t) => {
  const { mgr } = makeMgr(t, { musicOn: false, sfxOn: false });
  mgr.unlock();
  mgr.playMusic('ambient_calm');
  assert.equal(mgr.currentMusicId, null);
  assert.equal(mgr.musicNodes.length, 0);
  mgr.playSfx('decree_sign');
  assert.equal(mgr._sfxPlaying, false);
  assert.equal(mgr.sfxNodes.length, 0);
  cleanup(mgr);
});

test('iOS: до жеста AudioContext не создаётся, playMusic/playSfx ставятся в очередь', async (t) => {
  let created = 0;
  const ctx = new FakeCtx();
  ctx.state = 'suspended';
  const session = { type: 'auto' };
  const mgr = new AudioManager({ getCtx: () => { created++; return ctx; }, audioSession: session });
  t.after(() => cleanup(mgr));

  // загрузка страницы / программные вызовы до касания — контекст не создаём (иначе iOS Safari его «заморозит»)
  mgr.playMusic('tribute_bonnie');
  mgr.playSfx('select_char');
  assert.equal(created, 0, 'getCtx не вызывается вне жеста');
  assert.equal(mgr.ctx, null);
  assert.equal(mgr._pendingMusicId, 'tribute_bonnie');

  // первый жест (touchstart/touchend/pointerdown/click): создаём контекст, включаем медиа-режим iOS и возобновляем
  mgr.unlock();
  assert.equal(created, 1);
  assert.equal(session.type, 'playback', 'audioSession=playback — звук не глушится переключателем «Без звука»');
  await tick();
  assert.equal(mgr._pendingSfxId, null);
  assert.equal(mgr._sfxPlaying, true, 'отложенный джингл сыграл после resume()');
  assert.ok(mgr.sfxNodes.length > 0);
  cleanup(mgr);
});

test('iOS: джингл до жеста играет после unlock(), затем поднимается отложенная музыка', async (t) => {
  let created = 0;
  const ctx = new FakeCtx();
  const session = { type: 'auto' };
  const mgr = new AudioManager({ getCtx: () => { created++; return ctx; }, audioSession: session });
  t.after(() => cleanup(mgr));
  mgr.playMusic('ambient_calm');
  mgr.playSfx('decree_sign');
  assert.equal(mgr._pendingSfxId, 'decree_sign');
  assert.equal(created, 0);
  mgr.unlock();
  assert.equal(created, 1);
  assert.equal(mgr._sfxPlaying, true);
  assert.equal(mgr._resumeMusicId, 'ambient_calm');
  mgr._stopSfxAndResume();
  assert.equal(mgr.currentMusicId, 'ambient_calm');
  assert.ok(mgr.musicNodes.length > 0);
  cleanup(mgr);
});

test('iOS: контекст в состоянии interrupted/suspended возобновляется по жесту и проигрывает отложенное', async (t) => {
  const ctx = new FakeCtx();
  ctx.state = 'interrupted';
  const mgr = new AudioManager({ getCtx: () => ctx, audioSession: { type: 'auto' } });
  t.after(() => cleanup(mgr));
  mgr.unlock(); // первый жест создаёт контекст
  mgr.playMusic('ambient_calm'); // контекст уснул (звонок/сворачивание)
  assert.equal(mgr._pendingMusicId, 'ambient_calm');
  assert.equal(mgr.musicNodes.length, 0);
  mgr.unlock(); // следующее касание возобновляет
  await tick();
  assert.equal(ctx.state, 'running');
  assert.equal(mgr.currentMusicId, 'ambient_calm');
  assert.ok(mgr.musicNodes.length > 0);
  cleanup(mgr);
});
