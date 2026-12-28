import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, SECRET_CHARACTERS, SUPER_SECRET_CHARACTER, ALL_CHARACTERS, SECRET_CHARACTER_IDS, SUPER_SECRET_IDS, COLLECTIBLE_IDS, CHAR_BY_ID } from '../../src/js/data/characters.js';
import { METER_KEYS } from '../../src/js/data/meters.js';
import { FACTIONS, FACTION_BY_ID } from '../../src/js/data/factions.js';
import { ENDINGS, ENDING_BY_ID } from '../../src/js/data/endings.js';
import { ART } from '../../src/js/data/art.js';
import { ABILITY_RUNNERS } from '../../src/js/core/abilities.js';
import { ALL_STATS, STAT_LIMITS } from '../../src/js/core/effects.js';
import { RANDOM_CHAR_ID } from '../../src/js/data/characters.js';

test('персонажи: 15 основных + 8 секретных + 1 супер-секретный, уникальные id, полный набор полей', () => {
  assert.equal(CHARACTERS.length, 15);
  assert.equal(new Set(CHARACTERS.map((c) => c.id)).size, 15);
  for (const c of CHARACTERS) {
    assert.ok(c.name && c.title && c.tagline, c.id);
    assert.ok(c.short && c.short.length <= 18, c.id + ' short');
    assert.match(c.color, /^#[0-9a-f]{6}$/i);
    assert.ok(Array.isArray(c.traits) && c.traits.length === 3, c.id + ' traits');
    assert.ok(c.weakness && c.weakness.length > 5, c.id + ' weakness');
    assert.ok(c.ability && c.ability.id === c.id && c.ability.name && c.ability.desc, c.id + ' ability');
    assert.ok(Number.isInteger(c.ability.cooldown) && c.ability.cooldown >= 2 && c.ability.cooldown <= 6, c.id + ' cooldown');
    assert.ok(c.goal && c.goal.id && c.goal.desc && c.goal.cond && Object.keys(c.goal.cond).length >= 1, c.id + ' goal');
    for (const [k, v] of Object.entries(c.goal.cond)) {
      assert.ok(ALL_STATS.includes(k), `${c.id}: цель по неизвестному показателю ${k}`);
      assert.ok(v > 0 && v <= (['wealth', 'treasury'].includes(k) ? 500 : 100), `${c.id}: порог ${k}=${v}`);
    }
    assert.ok(Array.isArray(c.phrases) && c.phrases.length >= 2, c.id + ' phrases');
    assert.match(c.theme, /^theme_[a-z_]+$/);
    assert.equal(CHAR_BY_ID[c.id], c);
  }
  assert.equal(CHAR_BY_ID[RANDOM_CHAR_ID], undefined, 'random — не игровой персонаж');
});

test('секретные президенты: 8 случайных + супер-секретный Батька, не пересекаются с основными, полный набор полей', () => {
  assert.equal(SECRET_CHARACTERS.length, 8);
  assert.equal(SECRET_CHARACTER_IDS.length, 8);
  assert.equal(SUPER_SECRET_IDS.length, 1);
  assert.equal(SUPER_SECRET_CHARACTER.id, 'batka');
  assert.equal(SUPER_SECRET_CHARACTER.superSecret, true);
  assert.equal(SUPER_SECRET_CHARACTER.rarity, 'super');
  assert.ok(!SECRET_CHARACTER_IDS.includes('batka'), 'Батька не открывается случайно за переизбрание');
  assert.deepEqual(COLLECTIBLE_IDS, [...SECRET_CHARACTER_IDS, 'batka']);
  assert.equal(ALL_CHARACTERS.length, 24);
  assert.equal(new Set(ALL_CHARACTERS.map((c) => c.id)).size, 24);
  const mainIds = new Set(CHARACTERS.map((c) => c.id));
  for (const c of SECRET_CHARACTERS) {
    assert.equal(c.secret, true, c.id);
    assert.ok(!mainIds.has(c.id), c.id + ' не должен быть в основной сетке');
    assert.ok(c.unlockHint && c.unlockHint.length > 5, c.id + ' unlockHint');
    assert.ok(c.passive && c.passive.name && c.passive.desc, c.id + ' passive');
    assert.ok(c.name && c.title && c.tagline && c.short && c.short.length <= 18, c.id);
    assert.match(c.color, /^#[0-9a-f]{6}$/i);
    assert.ok(Array.isArray(c.traits) && c.traits.length === 3, c.id + ' traits');
    assert.ok(c.weakness && c.weakness.length > 5, c.id);
    assert.ok(c.ability && c.ability.id === c.id && c.ability.name && c.ability.desc, c.id + ' ability');
    assert.ok(Number.isInteger(c.ability.cooldown) && c.ability.cooldown >= 2 && c.ability.cooldown <= 6, c.id);
    assert.ok(c.goal && c.goal.id && c.goal.desc && c.goal.cond && Object.keys(c.goal.cond).length >= 1, c.id);
    for (const [k, v] of Object.entries(c.goal.cond)) {
      assert.ok(ALL_STATS.includes(k), `${c.id}: цель по неизвестному показателю ${k}`);
      assert.ok(v > 0 && v <= (['wealth', 'treasury'].includes(k) ? 500 : 100), `${c.id}: порог ${k}=${v}`);
    }
    if (c.meter) {
      assert.ok(METER_KEYS.includes(c.meter.key), `${c.id}: неизвестная шкала ${c.meter.key}`);
      assert.ok(c.meter.start >= 0 && c.meter.start <= 100, c.id);
    }
    assert.ok(Array.isArray(c.phrases) && c.phrases.length >= 2, c.id);
    assert.match(c.theme, /^theme_[a-z_]+$/);
    assert.equal(CHAR_BY_ID[c.id], c);
  }
  // шкалы есть у 5 персонажей (Ленин, Сталин, Вито, Мегамозг, Планктон); Бендер использует wealth
  assert.deepEqual(SECRET_CHARACTERS.filter((c) => c.meter).map((c) => c.meter.key).sort(), ['family', 'plan', 'revolution', 'scheme', 'tech']);
  // у 5 персонажей с шкалами — своя проверка goal.check; Бендер тоже (казна ≥ −100)
  for (const id of ['lenin', 'bender', 'vito', 'megamind', 'plankton']) {
    assert.equal(typeof CHAR_BY_ID[id].goal.check, 'function', `${id}: goal.check`);
  }
  // супер-секретный Батька: шкала «Картофель», пассивка, способность, цель, тема, портрет
  const b = SUPER_SECRET_CHARACTER;
  assert.equal(b.meter.key, 'potato');
  assert.equal(b.ability.id, 'batka');
  assert.equal(b.theme, 'theme_batka');
  assert.equal(b.portrait, 'batka');
  assert.equal(typeof b.goal.check, 'function');
  assert.ok(b.tagline.includes('картошка'));
  assert.ok(METER_KEYS.includes('potato'));
});

test('стартовые дельты персонажей: только известные показатели, в разумных пределах', () => {
  for (const c of ALL_CHARACTERS) {
    for (const [k, v] of Object.entries(c.start || {})) {
      assert.ok(ALL_STATS.includes(k), `${c.id}: ${k}`);
      assert.ok(Number.isFinite(v), `${c.id}: ${k}=${v}`);
      const limit = ['treasury', 'wealth'].includes(k) ? 120 : (c.superSecret ? 45 : 25);
      assert.ok(Math.abs(v) <= limit, `${c.id}: ${k}=${v}`);
    }
  }
});

test('способности: обработчик есть у каждого персонажа и только у них', () => {
  const ids = ALL_CHARACTERS.map((c) => c.id).sort();
  const runIds = Object.keys(ABILITY_RUNNERS).sort();
  assert.deepEqual(runIds, ids);
  for (const id of ids) assert.equal(typeof ABILITY_RUNNERS[id].run, 'function');
});

test('фракции: 7 штук, показатели лояльности валидны', () => {
  assert.equal(FACTIONS.length, 7);
  assert.equal(new Set(FACTIONS.map((f) => f.id)).size, 7);
  const ids = FACTIONS.map((f) => f.id).sort();
  assert.deepEqual(ids, ['army', 'bureaucracy', 'foreign', 'media', 'oligarchs', 'people', 'services']);
  for (const f of FACTIONS) {
    assert.ok(ALL_STATS.includes(f.stat), f.id);
    assert.ok(f.basePower >= 30 && f.basePower <= 80, f.id);
    assert.ok(f.name && f.want && f.icon);
    assert.equal(FACTION_BY_ID[f.id], f);
  }
});

test('концовки: 9 штук (8 базовых + «Картофельная держава»), tone/music/эпитет заданы', () => {
  assert.equal(ENDINGS.length, 9);
  assert.equal(new Set(ENDINGS.map((e) => e.id)).size, 9);
  assert.deepEqual(ENDINGS.map((e) => e.id).sort(), ['ambition', 'bankruptcy', 'coup', 'escape', 'impeachment', 'potato_empire', 'reelection', 'resignation', 'revolution']);
  const pe = ENDING_BY_ID.potato_empire;
  assert.equal(pe.title, 'Великая картофельная держава');
  assert.match(pe.text, /Картошка — нет/);
  const tones = new Set(['good', 'neutral', 'bad']);
  for (const e of ENDINGS) {
    assert.ok(tones.has(e.tone), e.id);
    assert.ok(e.title.length > 3 && e.text.length > 20 && e.epithet.length > 2, e.id);
    assert.ok(e.music && e.icon, e.id);
    assert.equal(ENDING_BY_ID[e.id], e);
  }
  assert.equal(ENDINGS.filter((e) => e.tone === 'bad').length, 4);
});

test('арт: портреты всех 24 персонажей (15 + 8 секретных + Батька), 15 иконок событий, флаг', () => {
  for (const c of ALL_CHARACTERS) {
    const key = `portrait:${c.portrait}`;
    assert.ok(ART[key] && ART[key].startsWith('data:image/png;base64,'), key);
  }
  const icons = ['palace', 'crowd', 'army', 'summit', 'press', 'treasury', 'food', 'lab', 'parliament', 'newyear', 'prison', 'market', 'globe', 'tv', 'potato'];
  for (const k of icons) assert.ok(ART['art:' + k], 'art:' + k);
  assert.ok(ART['art:flag'], 'art:flag');
  // портреты уникальны (не один и тот же файл)
  const portraits = ALL_CHARACTERS.map((c) => ART[`portrait:${c.portrait}`]);
  assert.equal(new Set(portraits).size, 24);
});
