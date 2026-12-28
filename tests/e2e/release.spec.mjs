// Релизный артефакт (T-081): минифицированный final/dictator_new_year_edition.html работает в браузере.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { collectErrors, expectNoErrors, dismissTutorial } from './helpers.mjs';

const FINAL = pathToFileURL(resolve('final/dictator_new_year_edition.html')).href;

test.describe('Релизная сборка (final/)', () => {
  test('минифицированный HTML открывается офлайн, выбирает секретного героя, способность двигает шкалу', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`${FINAL}?seed=rel-1&fresh=1&unlock=all`);
    await expect(page.locator('.sel-card')).toHaveCount(16);
    await expect(page.locator('[data-testid="secrets-count"]')).toHaveText('9/9');
    await expect(page.locator('.logo-main')).toHaveText('DICTATOR');
    await page.locator('[data-testid="open-secrets"]').click();
    await expect(page.locator('[data-testid="secrets-modal"]')).toBeVisible();
    await expect(page.locator('.secret-card.is-open')).toHaveCount(9);
    await page.locator('[data-testid="secret-card-lenin"]').click();
    await expect(page.locator('.screen.game')).toBeVisible({ timeout: 6000 });
    await dismissTutorial(page);
    await expect(page.locator('.tb-ruler b')).toHaveText('Владимир Ленин');
    await expect(page.locator('[data-testid="meter-value"]')).toHaveText('20%');
    await page.locator('[data-testid="ability-btn"]').click();
    await expect(page.locator('[data-testid="meter-value"]')).toHaveText('34%');
    await page.locator('.option').first().click();
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    await expectNoErrors(errors);
  });

  test('релизный HTML: 16 ячеек основной сетки, случайный выбор запускает партию', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`${FINAL}?seed=rel-2&fresh=1`);
    await page.locator('.sel-card.sel-random').click();
    await expect(page.locator('.screen.game')).toBeVisible({ timeout: 6000 });
    await dismissTutorial(page);
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    await expectNoErrors(errors);
  });
});
