// Модалки: меню, настройки, подтверждения.
import { t } from '../core/i18n.js';
import { GUARD_HIRE_COST, GUARD_HIRE_STEP, HELICOPTER_COST } from '../core/engine.js';
import { LOCALES } from '../core/i18n.js';
import { esc } from './html.js';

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

function menuHTML(S) {
  const inGame = S.screen === 'game' && S.game && S.game.phase !== 'ended';
  const goalDone = inGame && S.game.counters && S.game.counters.goalDone;
  const heli = !!(inGame && S.game.flags && S.game.flags.helicopter);
  return `<div class="modal-card" role="dialog" aria-modal="true" aria-label="${t('menu.title')}">
    <div class="modal-title">${t('menu.title')}</div>
    <div class="menu-list">
      <button type="button" class="btn btn-primary" data-action="menu-resume">${t('menu.resume')}</button>
      ${goalDone ? `<button type="button" class="btn btn-primary" data-action="menu-ambition" data-testid="menu-ambition">★ ${t('menu.ambition')}</button>` : ''}
      ${inGame ? `<button type="button" class="btn" data-action="menu-hire-guard" data-testid="menu-hire-guard">${t('menu.hireGuard', { step: GUARD_HIRE_STEP, cost: GUARD_HIRE_COST })}</button>
      <button type="button" class="btn" data-action="menu-buy-helicopter" data-testid="menu-buy-helicopter" ${heli ? 'disabled' : ''}>${heli ? t('menu.helicopterOwned') : t('menu.helicopter', { cost: HELICOPTER_COST })}</button>` : ''}
      <button type="button" class="btn" data-action="menu-tutorial" data-testid="menu-tutorial">${t('menu.tutorial')}</button>
      <button type="button" class="btn" data-action="menu-settings">${t('menu.settings')}</button>
      <button type="button" class="btn" data-action="menu-newgame">${t('menu.newGame')}</button>
      ${inGame ? `<button type="button" class="btn" data-action="menu-resign">${t('menu.resign')}</button>
      <button type="button" class="btn btn-danger" data-action="menu-escape">${t('menu.escape')}</button>` : ''}
      <button type="button" class="btn btn-ghost" data-action="modal-close">${t('menu.close')}</button>
    </div>
  </div>`;
}

function settingsHTML(S) {
  const set = S.settings;
  const langBtns = LOCALES.map((l) => `<button type="button" class="btn btn-sm ${l === 'ru' ? 'btn-primary' : ''}" data-action="set-locale" data-locale="${l}">${esc(t('settings.lang.' + l))}</button>`).join('');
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
    <div class="modal-actions">
      <button type="button" class="btn btn-danger" data-action="settings-reset-save" data-testid="reset-save">${t('settings.reset')}</button>
      <button type="button" class="btn btn-primary" data-action="modal-close">${t('settings.back')}</button>
    </div>
  </div>`;
}

export function renderModal(S) {
  if (!S.modal) return '';
  let card = '';
  if (S.modal === 'confirm') card = confirmHTML(S);
  else if (S.modal === 'menu') card = menuHTML(S);
  else if (S.modal === 'settings') card = settingsHTML(S);
  else if (S.modal === 'tutorial') card = tutorialHTML(S);
  if (!card) return '';
  return `<div class="modal" data-action="modal-backdrop">${card}</div>`;
}
