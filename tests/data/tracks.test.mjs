import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, ALL_TRACKS, REQUIRED_TRACK_IDS } from '../../src/js/data/tracks/index.js';
import { validateTrack, leadIntervals, similarity } from '../../tools/validate-tracks.mjs';
import { ALL_CHARACTERS } from '../../src/js/data/characters.js';
import { ENDINGS } from '../../src/js/data/endings.js';

test('все 53 обязательных трека (39 + 4 дани + 8 тем секретных + тема и фанфара Батьки) определены и валидны', () => {
  assert.equal(REQUIRED_TRACK_IDS.length, 53);
  const errors = [];
  const seen = new Set();
  for (const t of ALL_TRACKS) {
    validateTrack(t, errors);
    assert.ok(!seen.has(t.id), 'дубль ' + t.id);
    seen.add(t.id);
  }
  assert.deepEqual(errors, []);
  for (const id of REQUIRED_TRACK_IDS) {
    assert.ok(TRACKS[id], 'нет трека ' + id);
    assert.equal(TRACKS[id].id, id);
  }
});

test('трек-маппинг: темы персонажей, концовки, кризисы', () => {
  for (const c of ALL_CHARACTERS) assert.ok(TRACKS[c.theme], `${c.id}: тема ${c.theme}`);
  for (const e of ENDINGS) {
    const ok = !!TRACKS[e.music] || e.tone === 'bad';
    assert.ok(ok, `${e.id}: музыка ${e.music}`);
  }
  for (const id of ['fanfare_batka', 'theme_batka', 'crisis_coup', 'crisis_revolt', 'crisis_economic', 'crisis_scandal', 'crisis_assassination', 'crisis_escape', 'tribute_bonnie', 'tribute_volga', 'tribute_anthem', 'tribute_funeral', 'ambient_calm', 'ambient_crisis', 'select_char', 'inauguration', 'decree_sign', 'money_gain', 'negotiation', 'goal_done']) {
    assert.ok(TRACKS[id], id);
  }
});

test('анти-клонирование: темы персонажей не похожи друг на друга', () => {
  const themes = ALL_CHARACTERS.map((c) => TRACKS[c.theme]);
  for (let i = 0; i < themes.length; i++) {
    for (let j = i + 1; j < themes.length; j++) {
      const s = similarity(leadIntervals(themes[i]), leadIntervals(themes[j]));
      assert.ok(s < 0.85 || Math.abs(leadIntervals(themes[i]).length - leadIntervals(themes[j]).length) > 2, `${themes[i].id} ~ ${themes[j].id}: ${s.toFixed(2)}`);
    }
  }
});

test('общая длительность библиотеки и распределение loop/джингл', () => {
  const loops = ALL_TRACKS.filter((t) => t.loop);
  const jingles = ALL_TRACKS.filter((t) => !t.loop);
  assert.ok(loops.length >= 32, 'лупы: 24 темы + 2 фона + 6 народных');
  assert.ok(jingles.length >= 17, 'джинглы: действия 6 + кризисы 6 + финалы 4 + фанфара Батьки 1');
  assert.ok(TRACKS.fanfare_batka && TRACKS.fanfare_batka.loop === false, 'фанфара Батьки — джингл');
  assert.ok(ALL_TRACKS.length === REQUIRED_TRACK_IDS.length, 'лишних/недостающих треков нет');
});
