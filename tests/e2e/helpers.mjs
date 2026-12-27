// Общие помощники e2e-тестов.
import { expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export const DIST = pathToFileURL(resolve('dist/dictator_new_year_edition.html')).href;

export function gameUrl(seed = 'e2e') {
  return `${DIST}?seed=${encodeURIComponent(seed)}`;
}

/** URL с чистым localStorage (сброс сохранения и настроек до загрузки) — для независимых прогонов. */
export function freshUrl(seed = 'e2e') {
  return `${DIST}?seed=${encodeURIComponent(seed)}&fresh=1`;
}

/** URL с чистой коллекцией и всеми открытыми секретными президентами (?fresh=1&unlock=all) — для тестов секретов. */
export function unlockedUrl(seed = 'e2e') {
  return `${DIST}?seed=${encodeURIComponent(seed)}&fresh=1&unlock=all`;
}

/** Подписка на ошибки консоли/страницы. Возвращает массив ошибок. */
export function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + (e.message || e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('console.error: ' + m.text());
  });
  return errors;
}

export async function expectNoErrors(errors) {
  expect(errors, 'ошибки консоли/страницы:\n' + errors.join('\n')).toEqual([]);
}

/** Закрыть памятку «Как играть», если она открыта (показывается после выбора президента). */
export async function dismissTutorial(page) {
  const go = page.locator('[data-testid="tutorial-go"]');
  if (await go.count()) await go.click();
}

/** Открыть игру, выбрать персонажа кликом, дождаться игрового экрана (и закрыть памятку). */
export async function startWithCharacter(page, charId, seed = 'e2e') {
  await page.goto(gameUrl(seed));
  await page.locator(`.sel-card[data-char="${charId}"]`).click();
  await expect(page.locator('.screen.game')).toBeVisible();
  await dismissTutorial(page);
}

/** Текущее состояние партии из окна (для проверок). */
export async function gameState(page) {
  return page.evaluate(() => {
    const a = window.__dictator;
    const g = a && a.S.game;
    return g ? { month: g.month, phase: g.phase, charId: g.charId, stats: { ...g.stats }, ending: g.ending ? g.ending.id : null, pending: g.pending.length } : null;
  });
}

/** Кликнуть вариант по индексу и дождаться исхода. */
export async function choose(page, idx = 0) {
  await page.locator('.option').nth(idx).click();
  await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
}

/** Эвристика выбора варианта: максимизирует немедленную «выживаемость» (как survivor-стратегия). */
export async function bestOptionIndex(page) {
  return page.evaluate(() => {
    const a = window.__dictator;
    const st = a.S.game;
    const ev = a.currentEvent();
    if (!ev) return 0;
    const score = (s) => Math.min(
      (s.treasury + 500) / 50 * 4, (s.army - 10) / 8 * 4,
      Math.min(s.popularity - 5, (s.popularity - 15) + (s.stability - 10)) / 10 * 4,
      Math.min(s.media - 8 + (s.oligarchs - 15), (s.media + s.oligarchs + s.bureaucracy) / 3 - 12) / 8 * 4,
      40,
    ) + s.popularity * 0.12 + s.stability * 0.12 + s.army * 0.1 + s.services * 0.06 + s.oligarchs * 0.08
      + s.bureaucracy * 0.08 + s.media * 0.08 + s.reputation * 0.05 + s.economy * 0.12 + s.treasury / 60
      - s.inflation * 0.1 - s.corruption * 0.08;
    let best = 0, bestV = -Infinity;
    ev.options.forEach((o, i) => {
      const c = { ...st.stats };
      for (const [k, v] of Object.entries(o.effects || {})) c[k] = (c[k] ?? 0) + v;
      for (const d of o.delayed || []) for (const [k, v] of Object.entries(d.effects || {})) c[k] = (c[k] ?? 0) + v * 0.45;
      const v = score(c);
      if (v > bestV) { bestV = v; best = i; }
    });
    return best;
  });
}
