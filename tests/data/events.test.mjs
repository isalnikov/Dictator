import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS, EVENT_BY_ID, EVENT_GROUPS } from '../../src/js/data/events/index.js';
import { validateEvent, ART_KEYS, EFFECT_KEYS, FACTION_IDS, CHAR_IDS, TYPES } from '../../tools/validate-events.mjs';
import { createInitialState } from '../../src/js/core/state.js';
import { CHARACTERS } from '../../src/js/data/characters.js';

const byType = (t) => EVENTS.filter((e) => e.type === t);

test('все события проходят схему валидатора (0 ошибок)', () => {
  const errors = [];
  EVENTS.forEach((ev, i) => validateEvent(ev, i, errors));
  assert.deepEqual(errors, []);
});

test('id уникальны, EVENT_BY_ID соответствует EVENTS', () => {
  const ids = EVENTS.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(Object.keys(EVENT_BY_ID).length, EVENTS.length);
  for (const id of ids) assert.ok(EVENT_BY_ID[id]);
});

test('объёмы контента по ТЗ: ≥ 50 событий и ≥ 40 требований', () => {
  const demands = byType('demand');
  const regular = EVENTS.filter((e) => e.type !== 'demand');
  assert.ok(regular.length >= 50, `событий ${regular.length} < 50`);
  assert.ok(demands.length >= 40, `требований ${demands.length} < 40`);
  assert.ok(byType('political').length >= 15);
  assert.ok(byType('economic').length >= 12);
  assert.ok(byType('international').length >= 10);
  assert.ok(byType('absurd').length >= 12);
  assert.ok(byType('personal').length >= 30);
});

test('для каждой фракции ≥ 6 требований, faction валиден', () => {
  for (const f of FACTION_IDS) {
    const list = EVENTS.filter((e) => e.type === 'demand' && e.faction === f);
    assert.ok(list.length >= 6, `фракция ${f}: ${list.length} < 6`);
    for (const e of list) {
      assert.equal(e.options.length >= 2, true);
    }
  }
  for (const e of byType('demand')) assert.ok(FACTION_IDS.includes(e.faction));
});

test('персональные события: у каждого персонажа ≥ 2, char валиден', () => {
  for (const ch of CHARACTERS) {
    const list = EVENTS.filter((e) => e.type === 'personal' && e.char.includes(ch.id));
    assert.ok(list.length >= 2, `${ch.id}: ${list.length} персональных событий`);
  }
  for (const e of byType('personal')) {
    assert.ok(Array.isArray(e.char) && e.char.length >= 1);
    for (const c of e.char) assert.ok(CHAR_IDS.includes(c));
  }
  // не-personal не имеют char
  for (const e of EVENTS.filter((x) => x.type !== 'personal')) assert.equal(e.char, undefined);
});

test('каждый вариант: effects валидны, непустые, result непустой', () => {
  for (const ev of EVENTS) {
    assert.ok(ev.options.length >= 2 && ev.options.length <= 3, ev.id);
    for (const o of ev.options) {
      assert.ok(o.label && o.label.trim().length > 0, ev.id);
      assert.ok(o.result && o.result.trim().length > 0, ev.id);
      assert.ok(o.effects && typeof o.effects === 'object', ev.id);
      const keys = Object.keys(o.effects);
      assert.ok(keys.length >= 1, `${ev.id}: вариант без эффектов`);
      for (const k of keys) {
        assert.ok(EFFECT_KEYS.includes(k), `${ev.id}: неизвестный ключ ${k}`);
        assert.ok(Number.isFinite(o.effects[k]) && o.effects[k] !== 0, `${ev.id}: ${k}=${o.effects[k]}`);
      }
      for (const d of o.delayed || []) {
        assert.ok(Number.isInteger(d.in) && d.in >= 2 && d.in <= 12, `${ev.id}: delayed.in=${d.in}`);
        assert.ok(d.text && d.text.length > 5);
        assert.ok(Object.keys(d.effects).length >= 1);
      }
    }
  }
});

test('art и cond: доля событий с иллюстрациями и условиями', () => {
  const withArt = EVENTS.filter((e) => e.art).length;
  const withCond = EVENTS.filter((e) => typeof e.cond === 'function').length;
  assert.ok(withArt / EVENTS.length >= 0.3, `art ${withArt}/${EVENTS.length}`);
  assert.ok(withCond / EVENTS.length >= 0.3, `cond ${withCond}/${EVENTS.length}`);
  for (const e of EVENTS) if (e.art) assert.ok(ART_KEYS.includes(e.art), `${e.id}: art ${e.art}`);
  let delayedOpts = 0, totalOpts = 0;
  for (const e of EVENTS) for (const o of e.options) { totalOpts++; if (o.delayed && o.delayed.length) delayedOpts++; }
  assert.ok(delayedOpts / totalOpts >= 0.2, `delayed ${delayedOpts}/${totalOpts}`);
});

test('cond вызываются без ошибок и возвращают boolean на разных состояниях', () => {
  const states = CHARACTERS.map((c) => createInitialState(c.id, 'cond'));
  const extreme = createInitialState('obama', 'cond-x');
  extreme.month = 40; extreme.stats.treasury = -450; extreme.stats.inflation = 90; extreme.stats.corruption = 90;
  extreme.stats.popularity = 3; extreme.stats.army = 5; extreme.stats.stability = 2; extreme.stats.media = 1;
  extreme.stats.oligarchs = 2; extreme.stats.bureaucracy = 3; extreme.stats.economy = 5; extreme.stats.reputation = 3;
  extreme.flags.someFlag = true;
  states.push(extreme);
  const rich = createInitialState('musk', 'cond-r');
  rich.month = 20; rich.stats.treasury = 900; rich.stats.popularity = 95; rich.stats.stability = 95; rich.stats.economy = 95;
  rich.stats.inflation = 1; rich.stats.corruption = 1; rich.stats.army = 95; rich.stats.services = 95;
  states.push(rich);
  for (const e of EVENTS) {
    if (!e.cond) continue;
    for (const s of states) {
      const r = e.cond(s);
      assert.equal(typeof r, 'boolean', `${e.id}: cond вернула ${typeof r}`);
    }
  }
});

test('группы событий не пустые (кроме допустимых), типы соответствуют группам', () => {
  for (const [g, arr] of Object.entries(EVENT_GROUPS)) {
    assert.ok(Array.isArray(arr), g);
    assert.ok(arr.length > 0, `группа ${g} пуста`);
  }
  for (const e of EVENT_GROUPS.political) assert.equal(e.type, 'political');
  for (const e of EVENT_GROUPS.economic) assert.equal(e.type, 'economic');
  for (const e of EVENT_GROUPS.international) assert.equal(e.type, 'international');
  for (const e of EVENT_GROUPS.absurd) assert.equal(e.type, 'absurd');
  for (const e of [...EVENT_GROUPS.personalA, ...EVENT_GROUPS.personalB]) assert.equal(e.type, 'personal');
  for (const e of [...EVENT_GROUPS.demandsA, ...EVENT_GROUPS.demandsB]) assert.equal(e.type, 'demand');
});

test('все типы событий представлены', () => {
  for (const t of TYPES) assert.ok(byType(t).length > 0, t);
});
