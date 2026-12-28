// Экран выбора персонажа: сетка 4×4 (15 персонажей + RANDOM), имя под сеткой, без кнопки подтверждения.
import { CHARACTERS, CHAR_BY_ID, COLLECTIBLE_IDS } from '../data/characters.js';
import { ART } from '../data/art.js';
import { t } from '../core/i18n.js';
import { esc } from './html.js';
import { localizedChar } from '../core/content.js';

/**
 * Портрет персонажа для карточки выбора: <img> с артом из ART,
 * либо запасная буква имени, если арта нет.
 * @param {object} c персонаж из CHARACTERS
 * @returns {string} HTML
 */
function portraitHTML(c) {
  const art = ART[`portrait:${c.portrait}`];
  return art
    ? `<img src="${art}" alt="" draggable="false">`
    : `<span class="sel-initial" aria-hidden="true">${esc((c.name || '?')[0])}</span>`;
}

/** HTML блока с именем/слоганом выбранного (наведённого) персонажа. */
export function plateInfo(id) {
  const hovered = id && CHAR_BY_ID[id] ? localizedChar(CHAR_BY_ID[id]) : null;
  if (hovered) {
    return `<div class="plate-name">${hovered.secret ? '★ ' : ''}${esc(hovered.name)}</div>
       <div class="plate-title">${esc(hovered.title)} · ${esc(hovered.tagline)}</div>`;
  }
  if (id === 'random') {
    return `<div class="plate-name">${t('select.randomName')}</div><div class="plate-title">${t('select.randomTitle')}</div>`;
  }
  return `<div class="plate-name">${t('select.prompt')}</div><div class="plate-title">${t('select.hint')}</div>`;
}

/**
 * Рендер экрана выбора персонажа: сетка 4×4 (15 карточек + RANDOM), верхняя панель
 * (секретная коллекция ★, музыка, настройки), нижняя «тарелка» с именем наведённого
 * персонажа и кнопка «Продолжить» при наличии сохранения.
 * @param {object} S состояние приложения (S.plate — подсветка, S.picking — анимация выбора,
 *                 S.unlockedSecrets — открытая коллекция, S.saveInfo — сохранение)
 * @returns {string} HTML экрана; кнопки помечены data-action, их обрабатывает app.onClick
 */
export function renderSelect(S) {
  const saveInfo = S.saveInfo;

  const cards = CHARACTERS.map(localizedChar).map((c) => `
    <button type="button" class="sel-card${S.picking === c.id ? ' is-picking' : ''}${S.plate === c.id ? ' is-active' : ''}"
      data-action="pick-char" data-char="${c.id}" style="--accent:${c.color}"
      aria-label="${esc(c.name)} — ${esc(c.title)}" ${S.picking ? 'disabled' : ''}>
      <span class="sel-portrait">${portraitHTML(c)}</span>
      <span class="sel-name${(c.short || c.name).length > 14 ? ' is-long' : ''}">${esc(c.short || c.name)}</span>
    </button>`).join('');

  const randomCard = `
    <button type="button" class="sel-card sel-random${S.plate === 'random' ? ' is-active' : ''}${S.picking === 'random' ? ' is-picking' : ''}"
      data-action="pick-char" data-char="random" aria-label="${t('select.randomName')}" ${S.picking ? 'disabled' : ''}>
      <span class="sel-portrait"><span class="qmark" aria-hidden="true">?</span></span>
      <span class="sel-name">${t('select.randomShort')}</span>
    </button>`;

  const plate = plateInfo(S.plate);
  const unlockedCount = (S.unlockedSecrets || []).length;
  const secretsTotal = COLLECTIBLE_IDS.length; // 8 секретных + супер-секретный Батька
  const secretsLabel = t('select.secretsTitle');

  return `
  <div class="screen select">
    <header class="sel-head">
      <div class="logo">
        <span class="logo-main">${t('app.title')}</span>
        <span class="logo-sub">${t('app.subtitle')}</span>
      </div>
      <div class="sel-head-actions">
        <button type="button" class="icon-btn secret-btn" data-action="open-secrets" data-testid="open-secrets"
          title="${secretsLabel}" aria-label="${secretsLabel}: ${t('secrets.count', { n: unlockedCount, total: secretsTotal })}">★<span class="secret-count" data-testid="secrets-count">${unlockedCount}/${secretsTotal}</span></button>
        <button type="button" class="icon-btn ${S.settings.musicOn ? '' : 'is-off'}" data-action="toggle-music"
          title="${t('settings.music')}" aria-label="${t('settings.music')}">♪</button>
        <button type="button" class="icon-btn" data-action="open-settings" title="${t('settings.title')}" aria-label="${t('settings.title')}">⚙</button>
      </div>
    </header>

    <main class="sel-body">
      <h1 class="sel-title">${t('select.prompt')}</h1>
      <div class="sel-grid" role="group" aria-label="${t('select.prompt')}">
        ${cards}${randomCard}
      </div>
      <div class="sel-plate">
        <div class="plate-info">${plate}</div>
        <div class="plate-actions">
          ${saveInfo ? `<button type="button" class="btn btn-primary btn-sm" data-action="continue">${t('select.continueMonth', { n: saveInfo.month })}</button>` : ''}
        </div>
      </div>
      <div class="sel-hint">${t('select.keyboardHint')}</div>
    </main>
  </div>`;
}
