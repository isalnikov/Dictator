// Экран финала: причина, справка, оценка, прозвище, таблица рекордов.
import { ENDING_BY_ID } from '../data/endings.js';
import { CHAR_BY_ID } from '../data/characters.js';
import { t } from '../core/i18n.js';
import { fmtInt } from '../core/format.js';
import { esc } from './html.js';
import { localizedChar, localizedEnding } from '../core/content.js';

/**
 * Рендер экрана финала: причина окончания, текст концовки, прозвище, оценка и очки,
 * таблица итогов (9 ячеек), таблица рекордов (новая запись подсвечивается) и кнопки
 * «Ещё раз» / «Сменить президента».
 * @param {object} S состояние приложения (S.game.ending — результат партии, S.scores — рекорды)
 * @returns {string} HTML экрана
 */
export function renderEnding(S) {
  const st = S.game;
  const e = st.ending;
  const def = localizedEnding(ENDING_BY_ID[e.id]);
  const ch = localizedChar(CHAR_BY_ID[st.charId]);
  const res = e.result;
  const tone = def.tone || 'neutral';

  const cells = [
    [t('ending.months'), `${res.months}`],
    [t('ending.score'), fmtInt(res.score)],
    [t('ending.grade'), res.grade],
    [t('ending.treasury'), `${fmtInt(res.stats.treasury)} ${t('unit.million')}`],
    [t('ending.wealth'), `${fmtInt(res.stats.wealth)} ${t('unit.million')}`],
    [t('ending.promises'), `${res.counters.promisesKept}`],
    [t('ending.events'), `${res.counters.eventsSeen}`],
    [t('ending.choices'), `${res.counters.choices}`],
    [t('stat.popularity'), `${fmtInt(res.stats.popularity)}%`],
  ];

  // Таблица рекордов: свежая запись (ключ совпадает с S.newScoreKey) помечается классом is-new
  const scores = S.scores || [];
  const scoresHTML = scores.length
    ? `<ol>${scores.map((s, i) => `
        <li class="${s.key && s.key === S.newScoreKey ? 'is-new' : ''}">
          <span class="sc-pos">${i + 1}</span>
          <span class="sc-nick">${esc(s.nickname)}</span>
          <span class="sc-meta">· ${esc(s.charName || '')} · ${esc(t('ending.monthsShort', { n: s.months }))}</span>
          <span class="sc-score">${fmtInt(s.score)}</span>
        </li>`).join('')}</ol>`
    : `<div class="empty">${t('ending.scoresEmpty')}</div>`;

  return `
  <div class="screen ending tone-${tone}" data-ending="${esc(e.id)}">
    <div class="ending-hero">
      <div class="ending-kicker">${t('ending.kicker')} · ${esc(ch.name)}</div>
      <h1 data-testid="ending-title">${esc(def.title)}</h1>
      <div class="ending-reason"><b>${t('ending.reason')}:</b> ${esc(e.reason)}</div>
      <p class="ending-text">${esc(def.text)}</p>
    </div>

    <div class="ending-nickname" data-testid="ending-nickname">${esc(res.nickname)}</div>
    <div class="ending-grade">
      <span class="grade-letter" data-testid="ending-grade">${esc(res.grade)}</span>
      <span class="score-num">${fmtInt(res.score)} ${t('ending.score').toLowerCase()}</span>
    </div>

    <div class="ending-stats">
      ${cells.map(([label, value], i) => `<div class="es-cell${i < 3 ? ' is-accent' : ''}">
        <div class="es-label">${esc(label)}</div>
        <div class="es-value">${esc(String(value))}</div>
      </div>`).join('')}
    </div>

    <div class="ending-actions">
      <button type="button" class="btn btn-primary" data-action="restart-same">${t('ending.again')} — ${esc(ch.short || ch.name)}</button>
      <button type="button" class="btn" data-action="to-select">${t('ending.change')}</button>
    </div>

    <section class="scores" aria-label="${t('ending.scores')}">
      <h2>${t('ending.scores')}</h2>
      ${scoresHTML}
    </section>
  </div>`;
}
