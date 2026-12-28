// Локализация (T-087): полнота UI и контента для en/es, отсутствие кириллицы, работа переключения языка.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateI18n, abilityTexts, TARGET_LOCALES, UI_DICTS } from '../../tools/check-i18n.mjs';
import { LOCALES, setLocale, getLocale, t, hasKey, allKeys } from '../../src/js/core/i18n.js';
import { clearContentCache, localizedEvent, localizedChar, localizedEnding, localizedFaction, localizedMeter, tx, contentFor } from '../../src/js/core/content.js';
import { EVENTS } from '../../src/js/data/events/index.js';
import { ALL_CHARACTERS, CHAR_BY_ID } from '../../src/js/data/characters.js';
import { ENDINGS, ENDING_BY_ID } from '../../src/js/data/endings.js';
import { FACTIONS } from '../../src/js/data/factions.js';
import { METERS, METER_KEYS } from '../../src/js/data/meters.js';
import { ABILITY_RUNNERS } from '../../src/js/core/abilities.js';
import { createInitialState, monthLabel } from '../../src/js/core/state.js';
import * as engine from '../../src/js/core/engine.js';
import { buildNewspaper } from '../../src/js/core/newspaper.js';
import { checkEnding } from '../../src/js/core/endings.js';
import { fmtStat, fmtDelta, fmtMoney } from '../../src/js/core/format.js';

const CYR = /[А-Яа-яЁё]/;

/** Проверяет, что в строке нет кириллицы и мусорных значений. */
function noCyr(where, v) {
  assert.equal(typeof v, 'string', `${where}: не строка`);
  assert.ok(v.trim().length > 0, `${where}: пусто`);
  assert.ok(!CYR.test(v), `${where}: кириллица: ${v.slice(0, 80)}`);
  assert.ok(!/undefined|\[object Object\]/.test(v), `${where}: мусор: ${v.slice(0, 80)}`);
}

test('локали: ru/en/es, переключение языка и фолбэк на ru', () => {
  assert.deepEqual(LOCALES, ['ru', 'en', 'es']);
  assert.deepEqual(TARGET_LOCALES, ['en', 'es']);
  setLocale('ru');
  assert.equal(getLocale(), 'ru');
  assert.equal(t('game.more'), 'Ещё');
  setLocale('en');
  assert.equal(getLocale(), 'en');
  assert.notEqual(t('game.more'), 'Ещё');
  assert.ok(!CYR.test(t('game.more')));
  setLocale('es');
  assert.ok(!CYR.test(t('game.more')));
  assert.equal(getLocale(), 'es');
  setLocale('xx');
  assert.equal(getLocale(), 'es', 'неизвестный язык игнорируется');
  assert.equal(t('no.such.key'), 'no.such.key');
  setLocale('ru');
});

test('UI-словари en/es: все ключи ru переведены, без кириллицы, плейсхолдеры совпадают', () => {
  setLocale('ru');
  const ruKeys = allKeys('ru').sort();
  for (const loc of TARGET_LOCALES) {
    const dict = UI_DICTS[loc];
    assert.deepEqual(Object.keys(dict).sort(), ruKeys, `${loc}: набор ключей совпадает с ru`);
    for (const k of ruKeys) {
      const v = dict[k];
      assert.equal(typeof v, 'string', `${loc}.${k}`);
      assert.ok(v.trim().length > 0, `${loc}.${k}: пусто`);
      assert.ok(!CYR.test(v), `${loc}.${k}: кириллица в переводе: ${String(v).slice(0, 60)}`);
      const ph = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
      assert.equal(ph(v), ph(dict[k] && UI_DICTS.ru[k]), `${loc}.${k}: плейсхолдеры`);
      assert.ok(hasKey(k, loc), `${loc}: hasKey(${k})`);
    }
    assert.ok(hasKey('settings.lang.' + loc, loc));
    assert.ok(Object.keys(dict).length > 200, 'словарь содержит все ключи UI');
  }
});

test('полнота локализации контента (события, персонажи, концовки, фракции, шкалы, тексты способностей)', () => {
  const r = validateI18n();
  assert.ok(r.abilityTextsCount >= 30, 'тексты способностей собраны');
  assert.deepEqual(r.errors, [], 'ошибки локализации:\n' + r.errors.slice(0, 20).join('\n'));
  for (const loc of TARGET_LOCALES) {
    const st = r.stats[loc];
    assert.equal(st.events, EVENTS.length, `${loc}: все события`);
    assert.equal(st.characters, ALL_CHARACTERS.length, `${loc}: все персонажи`);
    assert.equal(st.endings, ENDINGS.length, `${loc}: все концовки`);
    assert.equal(st.factions, FACTIONS.length, `${loc}: все фракции`);
    assert.equal(st.meters, METER_KEYS.length, `${loc}: все шкалы`);
    assert.equal(st.texts, r.abilityTextsCount, `${loc}: все тексты способностей`);
    assert.ok(st.uiKeys > 200);
  }
});

test('en/es: локализованные события сохраняют структуру, id, эффекты и не содержат кириллицы', () => {
  for (const loc of TARGET_LOCALES) {
    setLocale(loc);
    for (const ev of EVENTS) {
      const le = localizedEvent(ev);
      assert.equal(le.id, ev.id);
      assert.equal(le.effects, ev.effects);
      assert.equal(le.cond, ev.cond);
      noCyr(`${loc}:${ev.id}.title`, le.title);
      noCyr(`${loc}:${ev.id}.text`, le.text);
      assert.equal(le.options.length, ev.options.length);
      le.options.forEach((o, i) => {
        const ro = ev.options[i];
        noCyr(`${loc}:${ev.id}.o${i}.label`, o.label);
        noCyr(`${loc}:${ev.id}.o${i}.result`, o.result);
        if (ro.hint) noCyr(`${loc}:${ev.id}.o${i}.hint`, o.hint);
        assert.equal(o.effects, ro.effects, 'эффекты не меняются переводом');
        assert.equal((o.delayed || []).length, (ro.delayed || []).length);
        (o.delayed || []).forEach((d, j) => { noCyr(`${loc}:${ev.id}.o${i}.d${j}`, d.text); assert.deepEqual(d.effects, ro.delayed[j].effects); });
      });
      // если русский заголовок содержит кириллицу, перевод обязан отличаться (латиница/без кириллицы)
      if (CYR.test(ev.title)) assert.notEqual(le.title, ev.title);
    }
    // события РАЗНЫХ id не должны получить одинаковый перевод (защита от копипасты)
    const titles = EVENTS.map((e) => localizedEvent(e).title);
    assert.ok(new Set(titles).size >= EVENTS.length * 0.95, `${loc}: уникальных заголовков ${new Set(titles).size}/${EVENTS.length}`);
  }
  setLocale('ru');
});

test('en/es: персонажи, концовки, фракции, шкалы и тексты способностей без кириллицы', () => {
  const texts = abilityTexts();
  for (const loc of TARGET_LOCALES) {
    setLocale(loc);
    for (const ch of ALL_CHARACTERS) {
      const lc = localizedChar(ch);
      for (const f of ['name', 'short', 'title', 'tagline', 'weakness']) noCyr(`${loc}:${ch.id}.${f}`, lc[f]);
      assert.equal(lc.traits.length, ch.traits.length);
      lc.traits.forEach((x, i) => noCyr(`${loc}:${ch.id}.trait${i}`, x));
      assert.ok(lc.phrases.length >= ch.phrases.length);
      lc.phrases.forEach((x, i) => noCyr(`${loc}:${ch.id}.phrase${i}`, x));
      noCyr(`${loc}:${ch.id}.ability.name`, lc.ability.name);
      noCyr(`${loc}:${ch.id}.ability.desc`, lc.ability.desc);
      noCyr(`${loc}:${ch.id}.goal.desc`, lc.goal.desc);
      if (ch.passive) { noCyr(`${loc}:${ch.id}.passive.name`, lc.passive.name); noCyr(`${loc}:${ch.id}.passive.desc`, lc.passive.desc); }
      if (ch.unlockHint) noCyr(`${loc}:${ch.id}.unlockHint`, lc.unlockHint);
      assert.equal(lc.id, ch.id);
      assert.equal(lc.portrait, ch.portrait);
      assert.equal(lc.theme, ch.theme);
      if (ch.meter) noCyr(`${loc}:${ch.id}.meter.name`, lc.meter.name);
    }
    for (const e of ENDINGS) {
      const le = localizedEnding(e);
      noCyr(`${loc}:ending.${e.id}.title`, le.title);
      noCyr(`${loc}:ending.${e.id}.text`, le.text);
      noCyr(`${loc}:ending.${e.id}.epithet`, le.epithet);
    }
    for (const f of FACTIONS) { const lf = localizedFaction(f); noCyr(`${loc}:faction.${f.id}`, lf.name); noCyr(`${loc}:faction.${f.id}.want`, lf.want); }
    for (const k of METER_KEYS) { const lm = localizedMeter(METERS[k]); noCyr(`${loc}:meter.${k}`, lm.name); noCyr(`${loc}:meter.${k}.desc`, lm.desc); }
    for (const ru of texts) noCyr(`${loc}:abilityText`, tx(ru));
  }
  setLocale('ru');
});

test('движок и газета на en/es: локализованные причина финала, исход, лог, газета и месяцы', () => {
  for (const loc of TARGET_LOCALES) {
    setLocale(loc); clearContentCache();
    // месяцы
    const ml = monthLabel(1);
    assert.ok(!CYR.test(ml), `${loc}: monthLabel(1)=${ml}`);
    assert.ok(/2027/.test(ml));
    // старт партии и текущее событие — на нужном языке
    const st = engine.startGame('obama', 'i18n-' + loc);
    const ev = engine.currentEvent(st);
    assert.ok(!CYR.test(ev.title), `${loc}: title`);
    assert.ok(st.log.some((l) => !CYR.test(l.text) && l.kind === 'event'), `${loc}: стартовый лог локализован`);
    // выбор варианта: outcome и отложенные последствия — на языке игры
    const out = engine.chooseOption(st, 0);
    assert.ok(!CYR.test(out.label)); assert.ok(!CYR.test(out.result));
    for (const d of out.delayed || []) assert.ok(!CYR.test(d.text));
    // газета
    const np = buildNewspaper({ issue: 1, headline: ev.title, deltas: out.deltas, endingId: 'coup' });
    np.lines.forEach((l) => assert.ok(!CYR.test(l), `${loc}: газета: ${l.slice(0, 50)}`));
    assert.ok(np.endingLine && !CYR.test(np.endingLine), `${loc}: прощальная строка газеты`);
    // способность: текст на языке игры
    const st2 = engine.startGame('batka', 'i18n-ab-' + loc);
    const ar = engine.useAbility(st2);
    assert.equal(ar.ok, true);
    assert.ok(!CYR.test(ar.text), `${loc}: текст способности`);
    assert.ok(!CYR.test(ar.name), `${loc}: имя способности`);
    // причины концовок
    const coup = createInitialState('obama', 'i18n-coup-' + loc); coup.stats.army = 5;
    const ce = checkEnding(coup);
    assert.equal(ce.id, 'coup');
    assert.ok(!CYR.test(ce.reason), `${loc}: причина переворота`);
    // финал «переизбрание» и «картофельная держава»
    const s3 = createInitialState('obama', 'i18n-re-' + loc); s3.month = 48; s3.phase = 'outcome'; engine.nextMonth(s3);
    assert.equal(s3.ending.id, 'reelection');
    assert.ok(!CYR.test(s3.ending.reason), `${loc}: причина переизбрания`);
    assert.ok(!CYR.test(s3.ending.result.nickname), `${loc}: прозвище: ${s3.ending.result.nickname}`);
    const s4 = createInitialState('batka', 'i18n-pe-' + loc); s4.month = 48; s4.phase = 'outcome'; s4.meters.potato = 95; engine.nextMonth(s4);
    assert.equal(s4.ending.id, 'potato_empire');
    assert.ok(!CYR.test(s4.ending.reason));
    // фракции в riskHints / именах
    const lc = localizedChar(CHAR_BY_ID.batka);
    assert.ok(!CYR.test(lc.name));
    assert.equal(contentFor(loc) !== null, true);
  }
  setLocale('ru');
});

test('ru: локализация возвращает исходные русские объекты (нулевая деградация)', () => {
  setLocale('ru');
  const ev = EVENTS[0];
  assert.equal(localizedEvent(ev), ev);
  assert.equal(localizedChar(CHAR_BY_ID.obama), CHAR_BY_ID.obama);
  assert.equal(localizedEnding(ENDING_BY_ID.reelection), ENDING_BY_ID.reelection);
  assert.equal(localizedFaction(FACTIONS[0]), FACTIONS[0]);
  assert.equal(localizedMeter(METERS.revolution), METERS.revolution);
  assert.equal(tx('любой текст'), 'любой текст');
  assert.equal(contentFor('ru'), null);
  // t() на ru возвращает исходные русские строки
  assert.equal(t('news.title'), 'THE RITIMBA TIMES');
  assert.match(t('settings.lang.ru'), /Рус/);
});

test('переключение языка на лету: один и тот же state читается на новом языке', () => {
  setLocale('ru');
  const st = engine.startGame('lenin', 'i18n-switch');
  const ruTitle = engine.currentEvent(st).title;
  setLocale('en'); clearContentCache();
  const enTitle = engine.currentEvent(st).title;
  setLocale('es'); clearContentCache();
  const esTitle = engine.currentEvent(st).title;
  assert.ok(CYR.test(ruTitle) && !CYR.test(enTitle) && !CYR.test(esTitle));
  assert.notEqual(enTitle, esTitle);
  const enCh = localizedChar(CHAR_BY_ID.lenin);
  assert.ok(!CYR.test(enCh.goal.desc));
  setLocale('ru');
});

test('валюта локализуется: ₽ только в ru, в en/es — $ (локальный символ)', () => {
  setLocale('ru');
  assert.equal(fmtStat('treasury', 500), '500 млн ₽');
  assert.equal(fmtStat('treasury', -500), '−500 млн ₽');
  assert.equal(fmtDelta('treasury', -45), '−45 млн');
  assert.equal(fmtMoney(35), '35 млн ₽');
  assert.match(t('reason.guard_no_money', { cost: fmtMoney(35) }), /35 млн ₽/);

  setLocale('en');
  assert.equal(fmtStat('treasury', 500), '$500M');
  assert.equal(fmtStat('treasury', -500), '−$500M');
  assert.equal(fmtStat('wealth', 270), '$270M');
  assert.equal(fmtDelta('treasury', -45), '−$45M');
  assert.equal(fmtDelta('treasury', 60), '+$60M');
  assert.equal(fmtMoney(35), '$35M');
  assert.equal(t('reason.guard_no_money', { cost: fmtMoney(35) }), 'Not enough money in the treasury: hiring guard costs $35M.');
  assert.equal(t('menu.hireGuard', { step: 10, cost: fmtMoney(35) }), 'Hire guard +10% — $35M');
  assert.equal(t('menu.helicopter', { cost: fmtMoney(150) }), 'Buy helicopter — $150M');
  assert.ok(!/₽/.test(t('tut.step5')), 'tut.step5 без рубля');
  assert.ok(/\$500M/.test(t('tut.step5')));

  setLocale('es');
  assert.equal(fmtStat('treasury', 500), '$500 M');
  assert.equal(fmtDelta('treasury', -45), '−$45 M');
  assert.equal(fmtMoney(35), '$35 M');
  assert.equal(t('menu.helicopter', { cost: fmtMoney(150) }), 'Comprar helicóptero — $150 M');
  assert.ok(!/₽/.test(t('tut.step5')), 'tut.step5 без рубля');
  assert.ok(/\$500 M/.test(t('tut.step5')));

  // ни в одном UI-ключе и тексте персонажей en/es нет ₽
  for (const loc of TARGET_LOCALES) {
    setLocale(loc);
    for (const k of allKeys(loc)) assert.ok(!/₽/.test(t(k)), `${loc}.${k}: знак рубля`);
    for (const ch of ALL_CHARACTERS) {
      const lc = localizedChar(ch);
      for (const s of [lc.tagline, lc.weakness, ...lc.traits, ...lc.phrases, lc.ability.desc, lc.goal.desc, lc.passive?.desc || '']) {
        assert.ok(!/₽/.test(s), `${loc}:${ch.id}: знак рубля: ${String(s).slice(0, 80)}`);
      }
    }
  }
  setLocale('ru');
  clearContentCache();
});

test('газета: пул из 108 заметок (30 good / 30 bad / 48 neutral), за 24 месяца без повторов', () => {
  const COUNTS = { good: 30, bad: 30, neutral: 48 };
  for (const loc of ['ru', 'en', 'es']) {
    setLocale(loc);
    for (const [cat, count] of Object.entries(COUNTS)) {
      for (let i = 0; i < count; i++) {
        const v = t(`news.${cat}.${i}`);
        assert.ok(v && v !== `news.${cat}.${i}`, `${loc}: нет news.${cat}.${i}`);
        assert.ok(v.length > 15, `${loc}: короткая news.${cat}.${i}`);
        assert.ok(!CYR.test(v) || loc === 'ru', `${loc}: кириллица в news.${cat}.${i}`);
      }
      assert.equal(t(`news.${cat}.${count}`), `news.${cat}.${count}`, `${loc}: лишний ключ news.${cat}.${count}`);
    }
    // в каждой партии (24 месяца) при любом настроении ходов заметки не повторяются
    for (const mood of ['good', 'bad', 'neutral']) {
      const deltas = mood === 'good' ? { popularity: 6, stability: 3 } : mood === 'bad' ? { popularity: -8, stability: -4 } : {};
      const seen = new Set();
      for (let issue = 1; issue <= 24; issue++) {
        const np = buildNewspaper({ issue, headline: 'H', deltas });
        assert.equal(np.lines.length, 2);
        assert.notEqual(np.lines[0], np.lines[1]);
        for (const line of np.lines) {
          assert.ok(!seen.has(line), `${loc}/${mood}: повтор заметки в выпуске ${issue}: ${line.slice(0, 50)}`);
          seen.add(line);
        }
      }
      assert.equal(seen.size, 48, `${loc}/${mood}: 48 уникальных заметок за 24 месяца`);
    }
    // смешанные настроения: нейтральные слоты первых и вторых заметок не пересекаются
    const seen = new Set();
    for (let issue = 1; issue <= 24; issue++) {
      const d = issue % 3 === 0 ? { popularity: 6 } : issue % 3 === 1 ? { popularity: -8 } : {};
      for (const line of buildNewspaper({ issue, headline: 'H', deltas: d }).lines) {
        assert.ok(!seen.has(line), `${loc}: повтор при смешанном настроении в выпуске ${issue}: ${line.slice(0, 50)}`);
        seen.add(line);
      }
    }
    assert.equal(seen.size, 48);
  }
  setLocale('ru');
});
