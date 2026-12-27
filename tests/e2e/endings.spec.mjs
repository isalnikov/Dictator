import { test, expect } from '@playwright/test';
import { collectErrors, expectNoErrors, gameState, startWithCharacter, choose } from './helpers.mjs';

async function forceByStats(page, charId, seed, mutate, minKeys) {
  await startWithCharacter(page, charId, seed);
  await page.evaluate((m) => { Object.assign(window.__dictator.S.game.stats, m); }, mutate);
  const idx = await page.evaluate((keys) => {
    const ev = window.__dictator.currentEvent();
    let best = 0, bestV = Infinity;
    ev.options.forEach((o, i) => {
      const v = keys.reduce((a, k) => a + (o.effects[k] || 0), 0);
      if (v < bestV) { bestV = v; best = i; }
    });
    return best;
  }, minKeys);
  await page.locator('.option').nth(idx).click();
  await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
}

async function forceByStatsIdx(page, minKeys) {
  const idx = await page.evaluate((keys) => {
    const ev = window.__dictator.currentEvent();
    let best = 0, bestV = Infinity;
    ev.options.forEach((o, i) => {
      const v = keys.reduce((a, k) => a + (o.effects[k] || 0), 0);
      if (v < bestV) { bestV = v; best = i; }
    });
    return best;
  }, minKeys);
  await page.locator('.option').nth(idx).click();
  await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
}

async function expectEndingScreen(page, endingId, titlePart, { viaBanner = true } = {}) {
  if (viaBanner) {
    await expect(page.locator('.ending-banner')).toBeVisible();
    await page.locator('[data-action="to-ending"]').click();
  }
  await expect(page.locator(`.screen.ending[data-ending="${endingId}"]`)).toBeVisible();
  await expect(page.locator('[data-testid="ending-title"]')).toContainText(titlePart);
  await expect(page.locator('[data-testid="ending-grade"]')).toHaveText(/^[SABCD]$/);
  await expect(page.locator('[data-testid="ending-nickname"]')).not.toBeEmpty();
  await expect(page.locator('.ending-stats .es-cell')).toHaveCount(9);
  await expect(page.locator('.ending-actions [data-action="restart-same"]')).toBeVisible();
  await expect(page.locator('.ending-actions [data-action="to-select"]')).toBeVisible();
  const scores = await page.evaluate(() => JSON.parse(localStorage.getItem('dictator_ny_scores_v1') || '[]'));
  expect(scores.length).toBeGreaterThanOrEqual(1);
  expect(scores[0].endingId).toBe(endingId);
  expect(await page.evaluate(() => localStorage.getItem('dictator_ny_save_v1'))).toBeNull();
}

test.describe('Все 8 концовок', () => {
  test('coup — военный переворот (армия ≤ 10)', async ({ page }) => {
    const errors = collectErrors(page);
    await forceByStats(page, 'trump', 'end-coup', { army: 0 }, ['army']);
    await expect(page.locator('[data-testid="ending-banner"]')).toBeVisible();
    await expectEndingScreen(page, 'coup', 'Военный переворот');
    await expect(page.locator('.ending-reason')).toContainText('Армия');
    await page.screenshot({ path: 'docs/screenshots/e2e/ending-coup-desktop.png' });
    await expectNoErrors(errors);
  });

  test('revolution — народная революция', async ({ page }) => {
    const errors = collectErrors(page);
    await forceByStats(page, 'obama', 'end-rev', { popularity: 0, stability: 0 }, ['popularity']);
    await expectEndingScreen(page, 'revolution', 'Народная революция');
    await expectNoErrors(errors);
  });

  test('impeachment — импичмент', async ({ page }) => {
    const errors = collectErrors(page);
    await forceByStats(page, 'boris', 'end-imp', { media: 0, oligarchs: 0, bureaucracy: 0 }, ['media', 'oligarchs', 'bureaucracy']);
    await expectEndingScreen(page, 'impeachment', 'Импичмент');
    await expectNoErrors(errors);
  });

  test('bankruptcy — банкротство (казна < −500)', async ({ page }) => {
    const errors = collectErrors(page);
    await forceByStats(page, 'musk', 'end-bank', { treasury: -560 }, ['treasury']);
    await expectEndingScreen(page, 'bankruptcy', 'банкротство');
    await expectNoErrors(errors);
  });

  test('ambition — личная цель (Обама: репутация ≥ 92 с 12-го месяца) → «Уйти на пике» из меню', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'obama', 'end-amb');
    await page.evaluate(() => { window.__dictator.S.game.stats.reputation = 99; });
    // до 12-го месяца цель не фиксируется, партия не заканчивается
    await page.locator('.option').first().click();
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    await expect(page.locator('.ending-banner')).toHaveCount(0);
    await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('.screen.game')).toBeVisible();
    await expect(page.locator('[data-testid="goal-note"]')).toHaveCount(0);
    // на 12-м месяце цель достигнута — партия продолжается, появляется пометка
    await page.evaluate(() => { window.__dictator.S.game.month = 12; window.__dictator.S.game.stats.reputation = 99; });
    await forceByStatsIdx(page, ['reputation']);
    await expect(page.locator('.ending-banner')).toHaveCount(0);
    await expect(page.locator('[data-testid="goal-note"]')).toBeVisible();
    await expect(page.locator('[data-testid="goal-note"]')).toContainText('Личная цель выполнена');
    await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('.screen.game')).toBeVisible();
    // пункт «Уйти на пике» в меню → подтверждение → концовка ambition
    await page.locator('[data-action="open-menu"]').click();
    await expect(page.locator('[data-testid="menu-ambition"]')).toBeVisible();
    await page.locator('[data-testid="menu-ambition"]').click();
    await expect(page.locator('.modal .modal-text')).toContainText('Уйти на пике');
    await page.locator('[data-action="confirm-yes"]').click();
    // «Уйти на пике» из меню сразу открывает экран финала (без баннера исхода)
    await expectEndingScreen(page, 'ambition', 'амбиция', { viaBanner: false });
    await page.screenshot({ path: 'docs/screenshots/e2e/ending-ambition-desktop.png' });
    await expectNoErrors(errors);
  });

  test('resignation — добровольная отставка через меню', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'putin', 'end-resign');
    await page.locator('[data-action="open-menu"]').click();
    await page.locator('[data-action="menu-resign"]').click();
    await expect(page.locator('.modal .modal-text')).toContainText('Подать в отставку');
    await page.locator('[data-action="confirm-cancel"]').click();
    await expect(page.locator('.modal .modal-title')).toHaveText('Меню'); // отмена возвращает в меню
    await page.locator('[data-action="menu-resign"]').click();
    await page.locator('[data-action="confirm-yes"]').click();
    await expect(page.locator('.screen.ending[data-ending="resignation"]')).toBeVisible();
    await expect(page.locator('[data-testid="ending-title"]')).toContainText('отставка');
    await expectNoErrors(errors);
  });

  test('escape — бегство из страны (забирает 30% казны)', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'homer', 'end-escape');
    await page.evaluate(() => { window.__dictator.S.game.stats.treasury = 400; window.__dictator.S.game.stats.wealth = 10; });
    await page.locator('[data-action="open-menu"]').click();
    await page.locator('[data-action="menu-escape"]').click();
    await page.locator('[data-action="confirm-yes"]').click();
    await expect(page.locator('.screen.ending[data-ending="escape"]')).toBeVisible();
    await expect(page.locator('.ending-reason')).toContainText('120');
    const st = await gameState(page);
    expect(st.stats.treasury).toBe(280);
    expect(st.stats.wealth).toBe(130);
    await expectNoErrors(errors);
  });

  test('reelection — переизбрание после 48 месяцев', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'shrek', 'end-reelect');
    await page.evaluate(() => { window.__dictator.S.game.month = 48; });
    const idx = await page.evaluate(() => {
      const ev = window.__dictator.currentEvent();
      return ev.options.findIndex((o) => (o.effects.popularity || 0) >= 0) >= 0 ? ev.options.findIndex((o) => (o.effects.popularity || 0) >= 0) : 0;
    });
    await page.locator('.option').nth(idx).click();
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    if (await page.locator('.ending-banner').count()) {
      await page.locator('[data-action="to-ending"]').click();
    } else {
      await page.locator('[data-action="next-month"]').click();
    }
    await expect(page.locator('.screen.ending[data-ending="reelection"]')).toBeVisible();
    await expect(page.locator('[data-testid="ending-title"]')).toContainText('Переизбрание');
    await page.screenshot({ path: 'docs/screenshots/e2e/ending-reelection-desktop.png' });
    await expectNoErrors(errors);
  });

  test('после финала: «Ещё раз» запускает ту же партию заново, «Сменить президента» возвращает к выбору', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'napoleon', 'end-again');
    await page.locator('[data-action="open-menu"]').click();
    await page.locator('[data-action="menu-resign"]').click();
    await page.locator('[data-action="confirm-yes"]').click();
    await expect(page.locator('.screen.ending')).toBeVisible();
    await page.locator('[data-action="restart-same"]').click();
    await expect(page.locator('.screen.game')).toBeVisible();
    const st = await gameState(page);
    expect(st.month).toBe(1);
    expect(st.charId).toBe('napoleon');
    // ещё раз до финала → «Сменить президента»
    await page.locator('[data-action="open-menu"]').click();
    await page.locator('[data-action="menu-resign"]').click();
    await page.locator('[data-action="confirm-yes"]').click();
    await expect(page.locator('.screen.ending')).toBeVisible();
    await page.locator('[data-action="to-select"]').click();
    await expect(page.locator('.screen.select')).toBeVisible();
    await expect(page.locator('.sel-card')).toHaveCount(16);
    await expectNoErrors(errors);
  });
});
