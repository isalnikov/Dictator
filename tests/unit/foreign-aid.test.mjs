// Иностранная помощь (как в оригинальном Dictator): запрос денег у США/КНР/ЕС из меню,
// не чаще раза в 8 месяцев, шанс зависит от отношений с лучшим партнёром.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FOREIGN_AID_AMOUNT, FOREIGN_AID_COOLDOWN, FOREIGN_AID_MIN_RELATION,
  bestAidPartner, aidChance, aidCooldownLeft, requestForeignAid,
} from '../../src/js/core/aid.js';
import { createInitialState } from '../../src/js/core/state.js';
import * as engine from '../../src/js/core/engine.js';

test('помощь: параметры, выбор лучшего партнёра и шанс от отношений', () => {
  assert.equal(FOREIGN_AID_COOLDOWN, 8);
  assert.equal(FOREIGN_AID_AMOUNT, 90);
  assert.equal(FOREIGN_AID_MIN_RELATION, 35);
  const st = createInitialState('obama', 'aid-p');
  st.stats.usa = 50; st.stats.china = 50; st.stats.eu = 50;
  assert.equal(aidCooldownLeft(st), 0);
  const p = bestAidPartner(st);
  assert.equal(p.id, 'usa', 'при равных отношениях (50/50/50) первый — США');
  assert.equal(p.relation, 50);
  const c = aidChance(st);
  assert.ok(c > 0.4 && c < 0.6, `шанс при 50: ${c}`);
  st.stats.china = 85; st.stats.usa = 20; st.stats.eu = 30;
  const p2 = bestAidPartner(st);
  assert.equal(p2.id, 'china');
  assert.equal(p2.relation, 85);
  assert.ok(aidChance(st) > c, 'выше отношения — выше шанс');
});

test('помощь: успех даёт деньги и +к отношениям, отказ — только −2 к отношениям', () => {
  const outcomes = { success: null, fail: null };
  for (let i = 0; i < 40 && (!outcomes.success || !outcomes.fail); i++) {
    const st = createInitialState('obama', `aid-${i}`);
    const r = requestForeignAid(st);
    assert.equal(r.ok, true);
    assert.equal(st.flags.lastAidMonth, 1, 'попытка запускает кулдаун');
    assert.equal(st.log.length, 1);
    assert.equal(st.log[0].kind, 'action');
    if (r.success) {
      assert.equal(r.amount, FOREIGN_AID_AMOUNT);
      assert.equal(st.stats.treasury, 500 + FOREIGN_AID_AMOUNT);
      assert.ok(r.deltas.treasury === FOREIGN_AID_AMOUNT);
      assert.ok(r.deltas[r.partner] > 0, 'отношения с партнёром выросли');
      assert.match(st.log[0].text, /помощ/);
      outcomes.success = outcomes.success || { r, st };
    } else {
      assert.equal(r.amount, 0);
      assert.equal(st.stats.treasury, 500, 'казнa не изменилась');
      assert.equal(r.deltas[r.partner], -2);
      assert.match(st.log[0].text, /отказ/);
      outcomes.fail = outcomes.fail || { r, st };
    }
  }
  assert.ok(outcomes.success && outcomes.fail, 'за 40 seed встречаются и успех, и отказ');
});

test('помощь: кулдаун 8 месяцев, повторный запрос отклоняется', () => {
  const st = createInitialState('obama', 'aid-cd');
  assert.equal(requestForeignAid(st).ok, true);
  assert.equal(aidCooldownLeft(st), 8);
  const again = requestForeignAid(st);
  assert.equal(again.ok, false);
  assert.match(again.reason, /8/);
  st.month = 8;
  assert.equal(aidCooldownLeft(st), 1);
  assert.equal(requestForeignAid(st).ok, false);
  st.month = 9;
  assert.equal(aidCooldownLeft(st), 0);
  assert.equal(requestForeignAid(st).ok, true);
  assert.equal(st.flags.lastAidMonth, 9);
});

test('помощь: нет доверия (все отношения < 35), завершённая партия', () => {
  const st = createInitialState('obama', 'aid-low');
  st.stats.usa = 20; st.stats.china = 30; st.stats.eu = 34;
  const r = requestForeignAid(st);
  assert.equal(r.ok, false);
  assert.match(r.reason, /35|довер/);
  assert.equal(st.flags.lastAidMonth, undefined, 'отказ без кулдауна');
  assert.equal(st.stats.treasury, 500);

  const ended = createInitialState('obama', 'aid-end');
  engine.resign(ended);
  assert.equal(requestForeignAid(ended).ok, false);
});
