// Локализация (T-087): переключение языка в настройках, игра на en/es, сохранение выбора после reload, ?lang=...
import { test, expect } from '@playwright/test';
import { DIST, freshUrl, collectErrors, expectNoErrors, dismissTutorial } from './helpers.mjs';

const CYR = /[А-Яа-яЁё]/;
const noCyr = (s) => !CYR.test(String(s || ''));

async function openSettings(page) {
  const menu = page.locator('[data-action="open-menu"]');
  if (await menu.count()) await menu.click();
  await page.locator('[data-action="menu-settings"], [data-action="open-settings"]').first().click();
  await expect(page.locator('[data-testid="music-toggle"]')).toBeVisible();
}

test.describe('Локализация (en/es)', () => {
  test('переключение языка в настройках на лету: выбор → en → игра → es → reload сохраняет язык', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(freshUrl('i18n-ui'));
    await expect(page.locator('.screen.select')).toBeVisible();
    const ruTitle = await page.locator('.sel-title').innerText();
    expect(CYR.test(ruTitle)).toBe(true);

    // Настройки → English
    await page.locator('[data-action="open-settings"]').click();
    await expect(page.locator('[data-testid="lang-en"]')).toBeVisible();
    await expect(page.locator('[data-testid="lang-es"]')).toBeVisible();
    await expect(page.locator('[data-testid="test-sound"]')).toBeVisible();
    await page.locator('[data-testid="test-sound"]').click(); // проверка звука доступна в настройках (iOS)
    await page.locator('[data-testid="lang-en"]').click();
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('en');
    await expect(page.locator('.modal-title')).not.toHaveText(/Настройки/);
    await page.locator('[data-action="modal-close"]').click();
    const enTitle = await page.locator('.sel-title').innerText();
    expect(enTitle).not.toBe(ruTitle);
    expect(noCyr(enTitle)).toBe(true);
    // подсказка/подпись под сеткой тоже на английском
    expect(noCyr(await page.locator('.sel-hint').innerText())).toBe(true);

    // играем за Обаму на английском
    await page.locator('.sel-card[data-char="obama"]').click();
    await expect(page.locator('.screen.game')).toBeVisible({ timeout: 6000 });
    // памятка «Как играть» на английском
    await expect(page.locator('[data-testid="tutorial"]')).toBeVisible();
    expect(noCyr(await page.locator('[data-testid="tutorial"]').innerText())).toBe(true);
    await dismissTutorial(page);
    await expect(page.locator('.tb-ruler b')).toHaveText('Barack Obama');
    expect(noCyr(await page.locator('.tb-country').innerText())).toBe(true);
    expect(noCyr(await page.locator('[data-testid="event-title"]').innerText())).toBe(true);
    expect(noCyr(await page.locator('[data-testid="event-text"]').innerText())).toBe(true);
    expect(noCyr(await page.locator('[data-testid="options"]').innerText())).toBe(true);
    expect(noCyr(await page.locator('.side-col').innerText())).toBe(true);
    // валюта локализована: в английском — $, без знака рубля
    const enTreasury = await page.locator('[data-stat="treasury"]').innerText();
    expect(enTreasury).toContain('$');
    expect(enTreasury).not.toContain('₽');
    expect(enTreasury).not.toMatch(/M ₽|млн/);
    const enEventTitle = await page.locator('[data-testid="event-title"]').innerText();

    // выбор варианта → исход и газета на английском
    await page.locator('.option').first().click();
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    expect(noCyr(await page.locator('[data-testid="outcome-label"]').innerText())).toBe(true);
    expect(noCyr(await page.locator('[data-testid="outcome-result"]').innerText())).toBe(true);
    expect(noCyr(await page.locator('[data-testid="newspaper"]').innerText())).toBe(true);
    await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();

    // переключаем на испанский через меню ≡ → Настройки
    await page.locator('[data-action="open-menu"]').click();
    await page.locator('[data-action="menu-settings"]').click();
    await page.locator('[data-testid="lang-es"]').click();
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('es');
    await page.locator('[data-action="modal-close"]').click(); // «Назад» в настройках сразу возвращает в игру
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    const esEventTitle = await page.locator('[data-testid="event-title"]').innerText();
    expect(noCyr(esEventTitle)).toBe(true);
    expect(esEventTitle).not.toBe(enEventTitle);
    expect(noCyr(await page.locator('.tb-country').innerText())).toBe(true);
    expect(noCyr(await page.locator('[data-testid="options"]').innerText())).toBe(true);
    expect(noCyr(await page.locator('.side-col').innerText())).toBe(true);
    const esTreasury = await page.locator('[data-stat="treasury"]').innerText();
    expect(esTreasury).toContain('$');
    expect(esTreasury).not.toContain('₽');
    const savedLocale = await page.evaluate(() => JSON.parse(localStorage.getItem('dictator_ny_settings_v1') || '{}').locale);
    expect(savedLocale).toBe('es');

    // reload без ?fresh=1 (он очищает localStorage): автопродолжение партии на сохранённом испанском
    await page.goto(`${DIST}?seed=i18n-ui`);
    await expect(page.locator('.screen.game')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('es');
    expect(noCyr(await page.locator('.tb-country').innerText())).toBe(true);
    expect(noCyr(await page.locator('[data-testid="event-title"]').innerText())).toBe(true);
    await expectNoErrors(errors);
  });

  test('?lang=es: экран выбора, секретная коллекция и партия за Батьку на испанском', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`${DIST}?seed=i18n-es&fresh=1&lang=es&unlock=all`);
    await expect(page.locator('.screen.select')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('es');
    expect(noCyr(await page.locator('.sel-title').innerText())).toBe(true);
    expect(noCyr(await page.locator('.plate-info').innerText())).toBe(true);
    await page.locator('[data-testid="open-secrets"]').click();
    await expect(page.locator('[data-testid="secrets-modal"]')).toBeVisible();
    expect(noCyr(await page.locator('[data-testid="secrets-modal"]').innerText())).toBe(true);
    await page.locator('[data-testid="secret-card-batka"]').click();
    await expect(page.locator('.screen.game')).toBeVisible({ timeout: 6000 });
    await dismissTutorial(page);
    await expect(page.locator('.tb-ruler b')).toHaveText('Aleksandr Lukashenko');
    expect(noCyr(await page.locator('.tb-ruler').innerText())).toBe(true);
    expect(noCyr(await page.locator('[data-testid="meter"]').innerText())).toBe(true);
    await expect(page.locator('[data-testid="meter-value"]')).toHaveText('60%');
    await page.locator('.option').first().click();
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    expect(noCyr(await page.locator('[data-testid="outcome-card"]').innerText())).toBe(true);
    expect(noCyr(await page.locator('[data-testid="newspaper"]').innerText())).toBe(true);
    await expectNoErrors(errors);
  });

  test('?lang=en: английский интерфейс и финал «Великая картофельная держава» → The Great Potato Power', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`${DIST}?seed=i18n-en-end&fresh=1&lang=en`);
    await expect(page.locator('.screen.select')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('en');
    expect(noCyr(await page.locator('.sel-title').innerText())).toBe(true);
    await page.locator('.sel-card[data-char="shrek"]').click();
    await expect(page.locator('.screen.game')).toBeVisible({ timeout: 6000 });
    await dismissTutorial(page);
    await expect(page.locator('.tb-ruler b')).toHaveText('Shrek');
    // доводим до переизбрания за Батьку (картофельная держава) на английском
    await page.evaluate(() => { const a = window.__dictator; a.startNewGame('batka'); });
    await expect(page.locator('.screen.game')).toBeVisible();
    const tut = page.locator('[data-testid="tutorial-go"]');
    if (await tut.count()) await tut.click();
    await page.evaluate(() => { const a = window.__dictator; a.S.game.month = 48; Object.assign(a.S.game.stats, { popularity: 82, stability: 80, army: 60, media: 62, oligarchs: 58, bureaucracy: 55, treasury: 600 }); a.S.game.meters.potato = 95; });
    await page.locator('.option').first().click();
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    if (await page.locator('.ending-banner').count()) await page.locator('[data-action="to-ending"]').click();
    else await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('.screen.ending[data-ending="potato_empire"]')).toBeVisible();
    await expect(page.locator('[data-testid="ending-title"]')).toHaveText('The Great Potato Power');
    expect(noCyr(await page.locator('.ending').innerText())).toBe(true);
    // закрываем попап открытия секретного (если появился) и проверяем таблицу рекордов
    const close = page.locator('[data-testid="unlock-close"]');
    if (await close.count()) await close.click();
    await expect(page.locator('.screen.ending')).toBeVisible();
    await expectNoErrors(errors);
  });
});
