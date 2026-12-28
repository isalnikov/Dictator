// Игровой экран: верхняя панель, показатели, карточка события/исхода, фракции, способность, лента.
import { CHAR_BY_ID } from '../data/characters.js';
import { EVENT_BY_ID } from '../data/events/index.js';
import { ART } from '../data/art.js';
import { METERS } from '../data/meters.js';
import { t } from '../core/i18n.js';
import { fmtInt, fmtStat, fmtDelta, statLabel, MAIN_STATS, EXTRA_STATS, deltaClass } from '../core/format.js';
import { currentEvent, abilityCooldownLeft } from '../core/engine.js';
import { allFactions, riskHints } from '../core/factions.js';
import { buildNewspaper } from '../core/newspaper.js';
import { monthLabel } from '../core/state.js';
import { localizedChar, localizedEvent, localizedFaction, localizedMeter } from '../core/content.js';
import { esc, signed } from './html.js';

const DELTA_ORDER = ['treasury', 'popularity', 'stability', 'economy', 'army', 'services', 'oligarchs', 'bureaucracy', 'media', 'inflation', 'corruption', 'reputation', 'wealth', 'usa', 'china', 'eu'];
const PCT_MAIN = ['popularity', 'stability', 'economy', 'inflation', 'corruption'];
const FACTION_ART = { people: 'crowd', army: 'army', oligarchs: 'market', services: 'tv', bureaucracy: 'parliament', media: 'press', foreign: 'globe' };
const TYPE_ART = { political: 'parliament', economic: 'market', international: 'globe', absurd: 'newyear' };

/** Ключ иллюстрации события: явный art → иконка фракции для требований → иконка типа. */
export function artKeyForEvent(ev) {
  if (!ev) return null;
  if (ev.art) return ev.art;
  if (ev.type === 'demand' && ev.faction) return FACTION_ART[ev.faction] || 'palace';
  return TYPE_ART[ev.type] || 'palace';
}

/** Значение показателя для чипа: fmtStat сам подставляет единицы («%» или «млн ₽»). */
function chipValue(key, v) {
  return fmtStat(key, v);
}

/**
 * Основные чипы показателей (MAIN_STATS) для верхней панели: казна выделена,
 * показатели ниже 25% подсвечиваются как опасные; в конце — кнопка «Ещё»
 * (раскрывает доп. панель через S.moreOpen).
 */
function statChipsHTML(st) {
  const chips = MAIN_STATS.map((key) => {
    const v = st.stats[key];
    const low = key !== 'treasury' && v < 25;
    const cls = `chip${key === 'treasury' ? ' is-treasury' : ''}${low ? ' is-low' : ''}`;
    return `<div class="${cls}" data-stat="${key}">
      <span class="chip-label">${statLabel(key)}</span>
      <span class="chip-value">${chipValue(key, v)}</span>
    </div>`;
  }).join('');
  const moreLabel = `<span aria-hidden="true">${S_moreOpen ? '▴' : '▾'}</span>`;
  return `<div class="chips">${chips}
    <button type="button" class="chip chip-more" data-action="toggle-more" aria-expanded="${S_moreOpen ? 'true' : 'false'}">${t('game.more')} ${moreLabel}</button>
  </div>`;
}

// S_moreOpen устанавливается из renderGame (простая передача через замыкание модуля)
let S_moreOpen = false;

/**
 * Раскрывающаяся панель «Ещё»: дополнительные показатели (EXTRA_STATS, низкие подсвечены)
 * и проценты риска концовок (переворот/революция/импичмент/банкротство) с пометками
 * о защите (охрана) и шансе на вертолёт.
 */
function morePanelHTML(st) {
  const cells = EXTRA_STATS.map((key) => {
    const v = st.stats[key];
    const low = v < 25 && key !== 'wealth' && !['usa', 'china', 'eu'].includes(key);
    return `<div class="mini-stat${low ? ' is-low' : ''}">
      <div class="ms-label">${statLabel(key)}</div>
      <div class="ms-value">${chipValue(key, v)}</div>
    </div>`;
  }).join('');
  const r = riskHints(st);
  const risk = (v, k) => `<span class="${v >= 40 ? 'risk-high' : ''}">${t('game.risk.' + k)}: <b>${v}%</b></span>`;
  const notes = [];
  if (r.defend) notes.push(`<span class="risk-note">🛡 ${t('game.risk.repelNote')}</span>`);
  if (r.helicopter) notes.push(`<span class="risk-note">🚁 ${t('game.risk.heliNote')}</span>`);
  if (!notes.length && Math.max(r.coup, r.revolution, r.impeachment, r.bankruptcy) < 5) notes.push(`<span class="risk-note">${t('game.risk.calm')}</span>`);
  return `<div class="more-panel" id="more-panel">
    <div class="more-grid">${cells}</div>
    <div class="more-risks" data-testid="risks"><span class="mr-title">${t('game.risks')}:</span>${risk(r.coup, 'coup')}${risk(r.revolution, 'revolution')}${risk(r.impeachment, 'impeachment')}${risk(r.bankruptcy, 'bankruptcy')}${notes.join('')}</div>
  </div>`;
}

/**
 * Полоса месячного отчёта: доходы/расходы/итог экономики и отложенные эффекты
 * (первый из pending, остальные — в «+N» и title-подсказке). В месяц 1 отчёта ещё нет —
 * рисуем пустую заглушку той же высоты, чтобы карточка ниже не прыгала.
 */
function monthReportHTML(st) {
  const r = st.monthReport;
  if (!r) {
    // Месяц 1: отчёт ещё не считался, но полоса всегда на месте — карточка ниже не прыгает
    return `<div class="month-report is-placeholder" data-testid="month-report">
      <span class="mr-title">${t('game.monthReport')}</span>
      <span class="mr-note">${t('game.monthReportEmpty')}</span>
    </div>`;
  }
  const net = r.economy.net;
  const first = r.pending[0];
  const pending = first
    ? `<span class="mr-pending" title="${esc(r.pending.map((p) => p.text).join(' · '))}">${t('game.delayed')}: ${esc(first.text)}${r.pending.length > 1 ? ` +${r.pending.length - 1}` : ''}</span>`
    : '<span class="mr-pending"></span>';
  return `<div class="month-report" data-testid="month-report">
    <span class="mr-title">${t('game.monthReport')}</span>
    <span class="mr-eco">${t('game.income')}: <b>+${fmtInt(r.economy.income)}</b></span>
    <span class="mr-eco">${t('game.expenses')}: <b>−${fmtInt(r.economy.expenses)}</b></span>
    <span class="mr-eco">${t('game.net')}: <b class="${net >= 0 ? 'up' : 'down'}">${net > 0 ? '+' : net < 0 ? '−' : ''}${fmtInt(Math.abs(net))}</b></span>
    ${pending}
  </div>`;
}

/**
 * Чипы дельт исхода: сначала показатели страны в фиксированном порядке DELTA_ORDER,
 * затем дельты шкал секретного президента (meters). Пустые дельты отфильтровываются;
 * если ничего не изменилось — строка не рендерится.
 */
function deltaChipsHTML(deltas, meterDeltas) {
  const keys = DELTA_ORDER.filter((k) => deltas && deltas[k]);
  const mkeys = Object.keys(meterDeltas || {}).filter((k) => meterDeltas[k]);
  if (!keys.length && !mkeys.length) return '';
  const statChips = keys.map((k) => `
    <span class="delta-chip ${deltaClass(deltas[k])}" data-delta="${k}">
      <span class="dc-label">${statLabel(k)}</span> ${fmtDelta(k, deltas[k])}
    </span>`).join('');
  const meterChips = mkeys.map((k) => `
    <span class="delta-chip is-meter ${deltaClass(meterDeltas[k])}" data-meter-delta="${k}">
      <span class="dc-label">${statLabel(k)}</span> ${fmtDelta(k, meterDeltas[k])}
    </span>`).join('');
  return `<div class="deltas" data-testid="deltas">${statChips}${meterChips}</div>`;
}

/** Шкала секретного президента (Мировой пожар / Пятилетка / Сила семьи / Технологии / План захвата мира). */
function meterHTML(st, ch) {
  if (!ch.meter) return '';
  const info = localizedMeter(METERS[ch.meter.key]);
  const v = Math.max(0, Math.min(100, Number(st.meters?.[ch.meter.key]) || 0));
  const icon = ch.meter.key === 'potato' ? `<img class="meter-icon" src="${ART['art:potato'] || ''}" alt="" width="30" height="19" draggable="false">` : '';
  return `<section class="panel meter-panel${ch.meter.key === 'potato' ? ' is-potato' : ''}" data-testid="meter" data-meter="${esc(ch.meter.key)}" title="${esc(info?.desc || '')}">
    <div class="panel-title">${icon}${esc(ch.passive ? ch.passive.name : (info?.name || t('game.meter')))}</div>
    <div class="meter-row">
      <span class="meter-name">${esc(info?.name || ch.meter.name)}</span>
      <span class="meter-val" data-testid="meter-value">${Math.round(v)}%</span>
    </div>
    <span class="meter-bar"><i style="width:${v}%;background:${info?.color || 'var(--gold)'}"></i></span>
  </section>`;
}

/**
 * Газета исхода: заголовок и строки строятся core/newspaper из дельт и месяца,
 * финал получает отдельную строку (np.endingLine).
 */
function newspaperHTML(st, outcome, ev) {
  const np = buildNewspaper({ issue: st.month, headline: ev ? ev.title : '', deltas: outcome.deltas, endingId: outcome.endingId });
  return `<div class="newspaper" data-testid="newspaper">
    <div class="np-head"><span>${t('news.title')}</span><span class="np-issue">${t('news.issue', { n: np.issue })}</span></div>
    <div class="np-title">${esc(np.headline)}</div>
    <ul class="np-lines">${np.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
    ${np.endingLine ? `<div class="np-ending">${esc(np.endingLine)}</div>` : ''}
  </div>`;
}

/**
 * Карточка текущего события (фаза 'event'): иллюстрация по artKeyForEvent,
 * у личных событий — ещё и портрет президента; ниже — кнопки вариантов ответа
 * (data-action="choose" data-idx, клавиши 1/2/3 дублируют).
 */
function eventCardHTML(st, ch) {
  const ev = currentEvent(st);
  if (!ev) return '';
  const artKey = artKeyForEvent(ev);
  const art = artKey ? ART[`art:${artKey}`] : null;
  const showPortrait = ev.type === 'personal';
  const portrait = showPortrait ? ART[`portrait:${ch.portrait}`] : null;
  const typeBadge = `<span class="badge badge-gold">${t('type.' + ev.type)}</span>`;
  const options = ev.options.map((o, i) => `
    <button type="button" class="option" data-action="choose" data-idx="${i}">
      <span class="opt-key" aria-hidden="true">${i + 1}</span>
      <span class="opt-text">
        <span class="opt-label">${esc(o.label)}</span>
        ${o.hint ? `<span class="opt-hint">${esc(o.hint)}</span>` : ''}
      </span>
    </button>`).join('');

  return `<article class="card event-card" data-testid="event-card" data-event-id="${esc(ev.id)}">
    <div class="card-art">
      ${art ? `<img class="art-icon" src="${art}" alt="" draggable="false">` : ''}
      ${portrait ? `<img class="art-portrait" src="${portrait}" alt="" draggable="false">` : ''}
      <span class="art-caption">${esc(t('type.' + ev.type))}</span>
    </div>
    <div class="card-body">
      <div class="badges">${typeBadge}<span class="badge">${t('ending.months')}: ${st.month}</span></div>
      <h2 class="card-title" data-testid="event-title">${esc(ev.title)}</h2>
      <p class="card-text" data-testid="event-text">${esc(ev.text)}</p>
      <div class="options" data-testid="options">${options}</div>
    </div>
  </article>`;
}

/**
 * Карточка исхода (фаза 'outcome' или показ финала до перехода на экран 'ending'):
 * выбранный вариант, текст результата, дельты, механические заметки (⚙), отложенные
 * эффекты, газета; при endingId — баннер и кнопка «К финалу» вместо «Следующий месяц».
 */
function outcomeCardHTML(st, ch) {
  const o = st.outcome;
  if (!o) return '';
  const ev = o.eventId ? localizedEvent(EVENT_BY_ID[o.eventId]) : null; // заголовок события — на языке игры
  const endingId = o.endingId;
  const title = ev ? ev.title : '';
  const html = `
  <article class="card outcome-card${endingId ? ' is-ending' : ''}" data-testid="outcome-card">
    <div class="card-body outcome">
      <div class="outcome-label">${t('game.yourChoice')}${title ? ` · ${esc(title)}` : ''}</div>
      <h2 class="card-title" data-testid="outcome-label">${esc(o.label)}</h2>
      <p class="card-text" data-testid="outcome-result">${esc(o.result)}</p>
      ${deltaChipsHTML(o.deltas, o.meterDeltas)}
      ${(o.notes || []).map((n) => `<div class="outcome-note" data-testid="outcome-note">⚙ ${esc(n)}</div>`).join('')}
      <div class="delayed-list">${(o.delayed || []).map((d) => `<div class="delayed-item"><b>${t('game.pendingIn', { n: d.in })}</b> — ${esc(d.text)}</div>`).join('')}</div>
      ${newspaperHTML(st, o, { title })}
      ${endingId ? `<div class="ending-banner" data-testid="ending-banner">${t('game.endingBanner')}</div>` : ''}
      <div class="outcome-actions">
        ${endingId
          ? `<button type="button" class="btn btn-primary" data-action="to-ending">${t('game.toEnding')}</button>`
          : `<button type="button" class="btn btn-primary" data-action="next-month">${t('game.nextMonth')}</button>`}
      </div>
    </div>
  </article>`;
  return html;
}

/**
 * Панель фракций: лояльность каждой (процент + полоска), цветовая маркировка
 * высокой (≥60) и низкой (≤30); в title — чего фракция хочет и её сила.
 */
function factionsHTML(st) {
  const list = allFactions(st);
  return `<section class="panel faction-panel" aria-label="${t('game.factions')}">
    <div class="panel-title">${t('game.factions')}</div>
    ${list.map((raw) => {
      const f = localizedFaction(raw);
      const cls = `fac-row${f.loyalty >= 60 ? ' is-high' : f.loyalty <= 30 ? ' is-low' : ''}`;
      return `<div class="${cls}" data-faction="${f.id}" title="${esc(f.want)} · ${t('game.factionPower', { n: f.power })}">
        <span class="fac-name">${esc(f.name)}</span>
        <span class="fac-val">${f.loyalty}%</span>
        <span class="fac-bar"><i style="width:${Math.max(0, Math.min(100, f.loyalty))}%"></i></span>
      </div>`;
    }).join('')}
  </section>`;
}

/**
 * Кнопка способности персонажа: активна только в фазе события при нулевом кулдауне,
 * иначе disabled с текстом «осталось N мес.».
 */
function abilityHTML(st, ch) {
  const left = abilityCooldownLeft(st);
  const ready = left === 0 && st.phase === 'event';
  const stateText = left > 0
    ? t('game.abilityCooldown', { n: left })
    : (st.phase === 'event' ? t('game.abilityReady') : t('game.ability'));
  return `<button type="button" class="ability-btn" data-action="ability" data-testid="ability-btn"
      title="${esc(ch.ability.desc)}" ${ready ? '' : 'disabled'}>
    <span class="ab-icon" aria-hidden="true">✦</span>
    <span class="ab-text">
      <span class="ab-name">${esc(ch.ability.name)}</span>
      <span class="ab-state">${esc(stateText)}</span>
    </span>
  </button>`;
}

/** Лента событий: последние 6 записей журнала, свежие сверху; пустая — заглушка. */
function feedHTML(st) {
  const items = st.log.slice(-6).reverse();
  return `<section class="panel feed" aria-label="${t('game.feed')}">
    <div class="panel-title">${t('game.feed')}</div>
    ${items.length
      ? `<ul class="feed-list">${items.map((l) => `<li class="is-${esc(l.kind)}">${esc(l.text)}</li>`).join('')}</ul>`
      : `<div class="feed-empty">${t('game.feedEmpty')}</div>`}
  </section>`;
}

/**
 * Рендер игрового экрана: верхняя панель (месяц, президент, звук/меню), чипы показателей
 * (+раскрываемая панель), отчёт месяца, главная карточка (событие или исход),
 * правая колонка (шкала секретного персонажа, фракции, способность, лента).
 * @param {object} S состояние приложения (S.game — состояние партии из engine)
 * @returns {string} HTML экрана
 */
export function renderGame(S) {
  const st = S.game;
  const ch = localizedChar(CHAR_BY_ID[st.charId]);
  const portrait = ART[`portrait:${ch.portrait}`];
  S_moreOpen = !!S.moreOpen;

  // Исход показываем и в фазе 'outcome', и в 'ended', пока экран финала ещё не отрисован
  // (иначе кнопка «К финалу» исчезнет раньше времени)
  const isOutcome = st.phase === 'outcome' || (st.phase === 'ended' && st.outcome && !S.endingShown);

  const mainCard = isOutcome ? outcomeCardHTML(st, ch) : eventCardHTML(st, ch);

  return `
  <div class="screen game">
    <div class="shell">
      <header class="topbar">
        <div class="tb-left">
          <img class="emblem" src="${ART['art:flag'] || ''}" alt="" width="38" height="27" draggable="false">
          <div class="tb-country"><b>${t('app.country')}</b><span>${esc(t('game.month', { n: st.month }))} · ${esc(monthLabel(st.month))}</span></div>
        </div>
        <div class="tb-ruler">
          <img src="${portrait || ''}" alt="">
          <div><b>${esc(ch.name)}</b><span>«${esc(ch.tagline)}»</span></div>
          ${ch.secret ? `<span class="badge badge-special secret-badge" data-testid="secret-badge">★ ${t(ch.superSecret ? 'game.superBadge' : 'game.secretBadge')}</span>` : ''}
          ${st.counters && st.counters.goalDone && !(st.phase === 'ended' && !st.outcome)
            ? `<span class="badge badge-gold goal-badge" data-testid="goal-note" title="${esc(t('game.goalNoteHint', { goal: ch.goal.desc }))}">★ ${esc(t('game.goalDone'))}</span>`
            : ''}
        </div>
        <div class="tb-actions">
          <button type="button" class="icon-btn ${S.settings.musicOn ? '' : 'is-off'}" data-action="toggle-music"
            title="${t('settings.music')}" aria-label="${t('settings.music')}">♪</button>
          <button type="button" class="icon-btn ${S.settings.sfxOn ? '' : 'is-off'}" data-action="toggle-sfx"
            title="${t('settings.sfx')}" aria-label="${t('settings.sfx')}">♫</button>
          <button type="button" class="icon-btn" data-action="open-menu" title="${t('menu.title')}" aria-label="${t('menu.title')}">≡</button>
        </div>
      </header>

      <section class="stats" aria-label="${t('app.country')}">
        ${statChipsHTML(st)}
        ${S.moreOpen ? morePanelHTML(st) : ''}
      </section>

      <div class="layout">
        <main class="main-col">
          ${monthReportHTML(st)}
          ${mainCard}
        </main>
        <aside class="side-col">
          ${meterHTML(st, ch)}
          ${factionsHTML(st)}
          ${abilityHTML(st, ch)}
          ${feedHTML(st)}
        </aside>
      </div>
    </div>
  </div>`;
}
