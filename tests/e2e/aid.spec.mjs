// Иностранная помощь: кнопка в меню ≡, запрос денег у партнёров и кулдаун 8 месяцев.
import { test, expect } from '@playwright/test';
import { freshUrl, collectErrors, expectNoErrors, dismissTutorial } from './helpers.mjs';

test('иностранная помощь в меню: запрос, тост, кулдаун 8 месяцев', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto(freshUrl('aid-e2e'));
  await page.locator('.sel-card[data-char="obama"]').click();
  await expect(page.locator('.screen.game')).toBeVisible({ timeout: 6000 });
  await dismissTutorial(page);
  await page.locator('[data-action="open-menu"]').click();
  const btn = page.locator('[data-testid="menu-foreign-aid"]');
  await expect(btn).toBeVisible();
  await expect(btn).toBeEnabled();
  await expect(btn).toContainText('партнёр');
  await btn.click();
  await expect(page.locator('[data-testid="toast"]')).toBeVisible();
  const st = await page.evaluate(() => {
    const g = window.__dictator.S.game;
    return { last: g.flags.lastAidMonth, log: g.log[g.log.length - 1], modal: window.__dictator.S.modal };
  });
  expect(st.last).toBe(1);
  expect(st.modal).toBe('menu');
  expect(st.log.kind).toBe('action');
  expect(st.log.text).toMatch(/Иностранная помощь|Партнёры отказали/);
  await expect(btn).toBeDisabled();
  await expect(btn).toContainText('8 мес.');
  await expectNoErrors(errors);
});
