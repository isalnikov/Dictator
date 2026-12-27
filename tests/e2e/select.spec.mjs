import { test, expect } from '@playwright/test';
import { gameUrl, freshUrl, collectErrors, expectNoErrors, gameState } from './helpers.mjs';
import { CHARACTERS } from '../../src/js/data/characters.js';

test.describe('Экран выбора персонажа', () => {
  test('16 ячеек (15 + ?), портреты загружены, hover показывает имя, нет ошибок консоли', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(gameUrl('select-1'));
    await expect(page.locator('.sel-card')).toHaveCount(16);
    await expect(page.locator('.sel-card.sel-random')).toHaveCount(1);
    // все 15 портретов — настоящие картинки, а не emoji/заглушки
    const imgs = await page.locator('.sel-card:not(.sel-random) img').evaluateAll((els) => els.map((i) => ({ ok: i.complete && i.naturalWidth > 0, src: i.src.slice(0, 30) })));
    expect(imgs.length).toBe(15);
    expect(imgs.every((i) => i.ok && i.src.startsWith('data:image/png;base64,'))).toBe(true);
    // hover → имя под сеткой
    await page.locator('.sel-card[data-char="trump"]').hover();
    await expect(page.locator('.plate-name')).toHaveText('Дональд Трамп');
    await expect(page.locator('.plate-title')).toContainText('Сделаем страну великой снова');
    await page.locator('.sel-card[data-char="shrek"]').hover();
    await expect(page.locator('.plate-name')).toHaveText('Шрек');
    await page.locator('.sel-card[data-char="random"]').hover();
    await expect(page.locator('.plate-name')).toHaveText('Случайный президент');
    // кнопки подтверждения нет — клик сразу запускает игру
    await expect(page.locator('[data-action="confirm-pick"]')).toHaveCount(0);
    await page.screenshot({ path: 'docs/screenshots/e2e/select-desktop.png' });
    await expectNoErrors(errors);
  });

  test('каждый из 15 персонажей выбирается кликом и начинает свою партию', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    for (const ch of CHARACTERS) {
      // fresh=1: каждый прогон начинается с чистого хранилища (иначе reload откроет прошлую партию)
      await page.goto(freshUrl('pick-' + ch.id));
      await page.locator(`.sel-card[data-char="${ch.id}"]`).click();
      await expect(page.locator('.screen.game')).toBeVisible({ timeout: 5000 });
      await expect(page.locator('.tb-ruler b')).toHaveText(ch.name);
      const st = await gameState(page);
      expect(st.charId).toBe(ch.id);
      expect(st.month).toBe(1);
      expect(st.phase).toBe('event');
    }
    await expectNoErrors(errors);
  });

  test('RANDOM (?) выбирает одного из 15 валидных персонажей и запускает игру', async ({ page }) => {
    const errors = collectErrors(page);
    const ids = new Set(CHARACTERS.map((c) => c.id));
    for (let i = 0; i < 4; i++) {
      await page.goto(freshUrl('rand-' + i));
      await page.locator('.sel-card.sel-random').click();
      await expect(page.locator('.screen.game')).toBeVisible({ timeout: 5000 });
      const st = await gameState(page);
      expect(ids.has(st.charId)).toBe(true);
      await expect(page.locator('.tb-ruler b')).not.toHaveText('');
    }
    await expectNoErrors(errors);
  });

  test('клавиатура: стрелки перемещают выбор, Enter запускает игру', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(gameUrl('kbd'));
    await page.keyboard.press('ArrowRight'); // первый элемент — Обама
    await expect(page.locator('.plate-name')).toHaveText('Барак Обама');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.plate-name')).toHaveText('Дональд Трамп');
    await page.keyboard.press('ArrowDown'); // вниз по сетке: 2-й столбец, 2-й ряд — Илон Маск
    await expect(page.locator('.plate-name')).toHaveText('Илон Маск');
    await page.keyboard.press('Enter');
    await expect(page.locator('.screen.game')).toBeVisible({ timeout: 5000 });
    const st = await gameState(page);
    expect(st.charId).toBe('musk');
    await expectNoErrors(errors);
  });

  test('клавиатура: Пробел на выборе персонажа запускает игру', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(gameUrl('kbd-space'));
    await page.keyboard.press('ArrowRight'); // Обама
    await expect(page.locator('.plate-name')).toHaveText('Барак Обама');
    await page.keyboard.press('Space');
    await expect(page.locator('.screen.game')).toBeVisible({ timeout: 5000 });
    const st = await gameState(page);
    expect(st.charId).toBe('obama');
    await expectNoErrors(errors);
  });
});
