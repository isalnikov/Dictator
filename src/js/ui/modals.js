// Модалки: меню, настройки, подтверждения.
import { t } from '../core/i18n.js';
import { fmtMoney } from '../core/format.js';
import { GUARD_HIRE_COST, GUARD_HIRE_STEP, HELICOPTER_COST } from '../core/engine.js';
import { FOREIGN_AID_AMOUNT, aidCooldownLeft } from '../core/aid.js';
import { LOCALES, getLocale } from '../core/i18n.js';
import { localizedChar } from '../core/content.js';
import { SECRET_CHARACTERS, SUPER_SECRET_CHARACTER, CHAR_BY_ID } from '../data/characters.js';
import { BATKA_WINS_REQUIRED } from '../core/save.js';
import { ART } from '../data/art.js';
import { esc } from './html.js';

/**
 * Модалка подтверждения: текст зависит от S.confirmKind
 * (resign — отставка, escape — побег, reset — сброс всех данных, ambition — уход на пике).
 * Кнопки: confirm-yes / confirm-cancel (диспетчеризует handleAction в app.js).
 */
function confirmHTML(S) {
  const texts = {
    resign: t('confirm.resign'),
    escape: t('confirm.escape'),
    reset: t('confirm.reset'),
    ambition: t('confirm.ambition'),
  };
  return `<div class="modal-card" role="dialog" aria-modal="true" aria-label="${t('confirm.yes')}">
    <div class="modal-text">${esc(texts[S.confirmKind] || '')}</div>
    <div class="modal-actions">
      <button type="button" class="btn btn-danger" data-action="confirm-yes">${t('confirm.yes')}</button>
      <button type="button" class="btn" data-action="confirm-cancel">${t('confirm.cancel')}</button>
    </div>
  </div>`;
}

/**
 * Модалка «Как играть»: 6 шагов-памятка. Показывается один раз после выбора президента;
 * кнопка «Понятно» (tutorial-close) помечает настройку tutorialSeen в настройках.
 */
function tutorialHTML() {
  const steps = ['tut.step1', 'tut.step2', 'tut.step3', 'tut.step4', 'tut.step5', 'tut.step6'];
  return `<div class="modal-card tutorial-card" role="dialog" aria-modal="true" aria-label="${t('tut.title')}" data-testid="tutorial">
    <div class="modal-title">${t('tut.title')}</div>
    <p class="tut-lead">${t('tut.lead')}</p>
    <ol class="tut-steps">
      ${steps.map((k) => `<li>${t(k)}</li>`).join('')}
    </ol>
    <div class="modal-actions">
      <button type="button" class="btn btn-primary" data-action="tutorial-close" data-testid="tutorial-go">${t('tut.go')}</button>
    </div>
  </div>`;
}

/**
 * Модалка меню (≡): «Продолжить», покупка охраны/вертолёта (только в активной игре,
 * цены из engine), «Уйти на пике» (если личная цель выполнена — goalDone),
 * туториал, настройки, новая игра, отставка/побег (с подтверждением в app.js).
 */
function menuHTML(S) {
  const inGame = S.screen === 'game' && S.game && S.game.phase !== 'ended';
  const goalDone = inGame && S.game.counters && S.game.counters.goalDone;
  const heli = !!(inGame && S.game.flags && S.game.flags.helicopter);
  const aidCd = inGame ? aidCooldownLeft(S.game) : 0;
  return `<div class="modal-card" role="dialog" aria-modal="true" aria-label="${t('menu.title')}">
    <div class="modal-title">${t('menu.title')}</div>
    <div class="menu-list">
      <button type="button" class="btn btn-primary" data-action="menu-resume">${t('menu.resume')}</button>
      ${goalDone ? `<button type="button" class="btn btn-primary" data-action="menu-ambition" data-testid="menu-ambition">★ ${t('menu.ambition')}</button>` : ''}
      ${inGame ? `<button type="button" class="btn" data-action="menu-foreign-aid" data-testid="menu-foreign-aid" ${aidCd > 0 ? 'disabled' : ''}>${aidCd > 0 ? t('menu.foreignAidCooldown', { n: aidCd }) : t('menu.foreignAid', { amount: fmtMoney(FOREIGN_AID_AMOUNT) })}</button>
      <button type="button" class="btn" data-action="menu-hire-guard" data-testid="menu-hire-guard">${t('menu.hireGuard', { step: GUARD_HIRE_STEP, cost: fmtMoney(GUARD_HIRE_COST) })}</button>
      <button type="button" class="btn" data-action="menu-buy-helicopter" data-testid="menu-buy-helicopter" ${heli ? 'disabled' : ''}>${heli ? t('menu.helicopterOwned') : t('menu.helicopter', { cost: fmtMoney(HELICOPTER_COST) })}</button>` : ''}
      <button type="button" class="btn" data-action="menu-tutorial" data-testid="menu-tutorial">${t('menu.tutorial')}</button>
      <button type="button" class="btn" data-action="menu-settings">${t('menu.settings')}</button>
      <button type="button" class="btn" data-action="menu-newgame">${t('menu.newGame')}</button>
      ${inGame ? `<button type="button" class="btn" data-action="menu-resign">${t('menu.resign')}</button>
      <button type="button" class="btn btn-danger" data-action="menu-escape">${t('menu.escape')}</button>` : ''}
      <button type="button" class="btn btn-ghost" data-action="modal-close">${t('menu.close')}</button>
    </div>
  </div>`;
}

/**
 * Модалка настроек: тумблеры и ползунки музыки/звуков (данные шлют input-события
 * в app.onInput), выбор языка (пока только ru) и опасный сброс всех данных.
 */
function settingsHTML(S) {
  const set = S.settings;
  const langBtns = LOCALES.map((l) => `<button type="button" class="btn btn-sm ${l === getLocale() ? 'btn-primary' : ''}" data-action="set-locale" data-locale="${l}" data-testid="lang-${l}">${esc(t('settings.lang.' + l))}</button>`).join('');
  return `<div class="modal-card" role="dialog" aria-modal="true" aria-label="${t('settings.title')}">
    <div class="modal-title">${t('settings.title')}</div>
    <div class="setting-row">
      <label for="set-music">${t('settings.music')}</label>
      <div class="setting-controls">
        <button type="button" class="toggle ${set.musicOn ? 'is-on' : ''}" data-action="settings-music-toggle" data-testid="music-toggle">${set.musicOn ? t('settings.on') : t('settings.off')}</button>
        <input id="set-music" type="range" min="0" max="100" step="5" value="${Math.round(set.musicVolume * 100)}" data-setting="musicVolume" aria-label="${t('settings.musicVolume')}">
      </div>
    </div>
    <div class="setting-row">
      <label for="set-sfx">${t('settings.sfx')}</label>
      <div class="setting-controls">
        <button type="button" class="toggle ${set.sfxOn ? 'is-on' : ''}" data-action="settings-sfx-toggle" data-testid="sfx-toggle">${set.sfxOn ? t('settings.on') : t('settings.off')}</button>
        <input id="set-sfx" type="range" min="0" max="100" step="5" value="${Math.round(set.sfxVolume * 100)}" data-setting="sfxVolume" aria-label="${t('settings.sfxVolume')}">
      </div>
    </div>
    <div class="setting-row">
      <label>${t('settings.language')}</label>
      <div class="setting-controls settings-lang">${langBtns}</div>
    </div>
    <div class="setting-row">
      <label>${t('settings.soundTest')}</label>
      <div class="setting-controls">
        <button type="button" class="btn btn-sm" data-action="test-sound" data-testid="test-sound">♪ ${t('settings.soundTestButton')}</button>
      </div>
    </div>
    <p class="settings-hint">${t('settings.soundHint')}</p>
    <div class="modal-actions">
      <button type="button" class="btn btn-danger" data-action="settings-reset-save" data-testid="reset-save">${t('settings.reset')}</button>
      <button type="button" class="btn btn-primary" data-action="modal-close">${t('settings.back')}</button>
    </div>
  </div>`;
}

/**
 * Модалка «Секретная коллекция»: все 8 секретных персонажей. Открытые — кликабельные
 * карточки (pick-secret: начать игру за него); закрытые — «?» и загадка unlockHint.
 * Сверху — счётчик N/8 и отметка «все открыты».
 */
function secretCardHTML(raw, open, S) {
  const c = localizedChar(raw);
  const isSuper = !!c.superSecret;
  const cls = `secret-card${open ? ' is-open' : ' is-locked'}${isSuper ? ' is-super' : ''}`;
  const tag = isSuper ? `<span class="secret-super-tag" aria-hidden="true">${t('secrets.superTagShort')}</span>` : '';
  if (open) {
    const img = ART[`portrait:${c.portrait}`] || '';
    return `<button type="button" class="${cls}" data-action="pick-secret" data-char="${c.id}" data-testid="secret-card-${c.id}" style="--accent:${c.color}" title="${esc(c.title)} · ${esc(c.tagline)}">
      <span class="secret-portrait"><img src="${img}" alt="" draggable="false">${tag}</span>
      <span class="secret-name">${esc(c.name)}</span>
      <span class="secret-role">${esc(c.title)}</span>
    </button>`;
  }
  const role = isSuper
    ? `${t('secrets.superRole', { n: S.wins || 0, total: BATKA_WINS_REQUIRED })} · ${esc(c.unlockHint || '')}`
    : esc(c.unlockHint || '');
  return `<div class="${cls}" data-testid="secret-card-${c.id}">
    <span class="secret-portrait"><span class="secret-lock" aria-hidden="true">?</span>${tag}</span>
    <span class="secret-name">${esc(isSuper ? t('secrets.superTag') : t('secrets.locked'))}</span>
    <span class="secret-role">${role}</span>
  </div>`;
}

/**
 * Модалка «Секретная коллекция»: 8 секретных президентов + супер-секретный Батька (9-я карточка).
 * Открытые — с портретом/именем и выбором (data-action="pick-secret"); закрытые — «?» и загадка
 * (у Батьки ещё прогресс «Победы: n из 5»).
 */
function secretsHTML(S) {
  const unlocked = S.unlockedSecrets || [];
  const all = [...SECRET_CHARACTERS, SUPER_SECRET_CHARACTER];
  const total = all.length;
  const cards = all.map((c) => secretCardHTML(c, unlocked.includes(c.id), S)).join('');
  return `<div class="modal-card secrets-card" role="dialog" aria-modal="true" aria-label="${t('secrets.title')}" data-testid="secrets-modal">
    <div class="modal-title">★ ${t('secrets.title')}</div>
    <p class="secrets-lead">${t('secrets.lead')}</p>
    <div class="secrets-count" data-testid="secrets-modal-count">${t('secrets.count', { n: unlocked.length, total })}${unlocked.length >= total ? ` · ${t('secrets.allOpen')}` : ''}</div>
    <div class="secret-grid">${cards}</div>
    <div class="modal-actions">
      <button type="button" class="btn" data-action="modal-close">${t('secrets.close')}</button>
    </div>
  </div>`;
}

/**
 * Попап открытия персонажа: обычный секретный («НОВЫЙ ПЕРСОНАЖ ОТКРЫТ!») или
 * супер-секретный Батька (S.unlockKind === 'batka' — «БАТЬКА ДОПУЩЕН К УПРАВЛЕНИЮ!»).
 */
function unlockHTML(S) {
  const c = localizedChar(CHAR_BY_ID[S.unlockChar]);
  if (!c) return '';
  const img = ART[`portrait:${c.portrait}`] || '';
  const isBatka = S.unlockKind === 'batka' || c.superSecret;
  const kicker = isBatka ? t('unlock.batkaKicker') : t('unlock.kicker');
  const text = isBatka ? t('unlock.batkaText') : t('unlock.text');
  return `<div class="modal-card unlock-card${isBatka ? ' is-super' : ''}" role="dialog" aria-modal="true" aria-label="${esc(kicker)}" data-testid="unlock-modal" data-unlock-kind="${isBatka ? 'batka' : 'secret'}" style="--accent:${c.color}">
    <div class="unlock-kicker">★ ${esc(kicker)} ★</div>
    <div class="unlock-portrait"><img src="${img}" alt="" draggable="false"></div>
    <div class="unlock-name" data-testid="unlock-name">${esc(c.name)}</div>
    <div class="unlock-title">${esc(c.title)} · «${esc(c.tagline)}»</div>
    <p class="unlock-text">${esc(text)}</p>
    <div class="modal-actions">
      <button type="button" class="btn btn-primary" data-action="unlock-close" data-testid="unlock-close">${t('unlock.go')}</button>
    </div>
  </div>`;
}

/**
 * Точка входа модалок: по S.modal ('confirm'|'menu'|'settings'|'tutorial'|'secrets'|'unlock')
 * выбирает карточку и оборачивает в подложку с data-action="modal-backdrop"
 * (клик по подложке закрывает модалку — см. app.handleAction).
 * @param {object} S состояние приложения
 * @returns {string} HTML или '' если модалка не открыта/неизвестна
 */
export function renderModal(S) {
  if (!S.modal) return '';
  let card = '';
  if (S.modal === 'confirm') card = confirmHTML(S);
  else if (S.modal === 'menu') card = menuHTML(S);
  else if (S.modal === 'settings') card = settingsHTML(S);
  else if (S.modal === 'tutorial') card = tutorialHTML(S);
  else if (S.modal === 'secrets') card = secretsHTML(S);
  else if (S.modal === 'unlock') card = unlockHTML(S);
  if (!card) return '';
  return `<div class="modal" data-action="modal-backdrop">${card}</div>`;
}
