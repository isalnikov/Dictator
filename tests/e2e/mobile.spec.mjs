import { test, expect, devices } from '@playwright/test';
import { collectErrors, expectNoErrors, gameState, gameUrl, choose, dismissTutorial } from './helpers.mjs';

const { defaultBrowserType, ...iPhone16PM } = devices['iPhone 16 Pro Max'];

async function dismissTutorialTap(page, shot) {
  const go = page.locator('[data-testid="tutorial-go"]');
  if (await go.count()) {
    if (shot) await page.screenshot({ path: shot });
    await go.tap();
  }
}

test.describe('iPhone 16 Pro Max (440×763, DPR 3, touch)', () => {
  test.use(iPhone16PM);

  test('выбор персонажа помещается без прокрутки, без горизонтального скролла, тап-таргеты ≥ 44px', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(gameUrl('mob-1'));
    await expect(page.locator('.sel-card')).toHaveCount(16);
    const m = await page.evaluate(() => ({
      sw: document.scrollingElement.scrollWidth, iw: window.innerWidth,
      sh: document.scrollingElement.scrollHeight, ih: window.innerHeight,
      dpr: window.devicePixelRatio,
      themeColor: document.querySelector('meta[name="theme-color"]')?.content,
    }));
    expect(m.sw).toBeLessThanOrEqual(m.iw);
    expect(m.dpr).toBe(3);
    expect(m.themeColor).toBe('#171D27');
    expect(m.sh, 'экран выбора целиком помещается в видимой области iPhone 16 Pro Max').toBeLessThanOrEqual(m.ih);
    // тап-таргеты
    const boxes = await page.locator('.sel-card').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height }; }));
    expect(boxes.length).toBe(16);
    for (const b of boxes) { expect(b.w).toBeGreaterThanOrEqual(44); expect(b.h).toBeGreaterThanOrEqual(44); }
    // длинное имя не обрезано
    await expect(page.locator('.sel-card[data-char="king_pelmeni"] .sel-name')).toHaveText('Король Пельменей');
    const trunc = await page.locator('.sel-card[data-char="king_pelmeni"] .sel-name').evaluate((e) => e.scrollWidth > e.clientWidth + 1);
    expect(trunc, 'имя «Король Пельменей» не обрезано').toBe(false);
    await page.screenshot({ path: 'docs/screenshots/iphone/select.png' });

    // тап по карточке сразу запускает игру
    await page.locator('.sel-card[data-char="homer"]').tap();
    await expect(page.locator('.screen.game')).toBeVisible({ timeout: 6000 });
    // памятка «Как играть» после выбора президента на iPhone
    await expect(page.locator('[data-testid="tutorial"]')).toBeVisible();
    const tutBox = await page.locator('[data-testid="tutorial"]').boundingBox();
    expect(tutBox.width).toBeLessThanOrEqual(440);
    await dismissTutorialTap(page, 'docs/screenshots/iphone/tutorial.png');
    const st = await gameState(page);
    expect(st.charId).toBe('homer');
    // игровой экран: нет горизонтального скролла, крупные кнопки-варианты
    const g = await page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, iw: window.innerWidth }));
    expect(g.sw).toBeLessThanOrEqual(g.iw);
    const opt = await page.locator('.option').first().boundingBox();
    expect(opt.height).toBeGreaterThanOrEqual(48);
    const iconBtn = await page.locator('.icon-btn').first().boundingBox();
    expect(iconBtn.width).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: 'docs/screenshots/iphone/game.png' });

    await page.locator('.option').first().tap();
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    const o = await page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, iw: window.innerWidth }));
    expect(o.sw).toBeLessThanOrEqual(o.iw);
    await page.screenshot({ path: 'docs/screenshots/iphone/outcome.png' });

    await page.locator('[data-action="next-month"]').tap();
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    await page.locator('[data-action="toggle-more"]').tap();
    await expect(page.locator('#more-panel')).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/iphone/game-more.png' });
    await expectNoErrors(errors);
  });

  test('настройки и финал на iPhone: модалка влезает, слайдеры и тумблеры удобны', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(gameUrl('mob-2'));
    await page.locator('.sel-card[data-char="trump"]').tap();
    await expect(page.locator('.screen.game')).toBeVisible();
    await dismissTutorialTap(page);
    await page.locator('[data-action="open-menu"]').tap();
    await page.screenshot({ path: 'docs/screenshots/iphone/menu.png' });
    await page.locator('[data-action="menu-settings"]').tap();
    await expect(page.locator('.modal .modal-title')).toHaveText('Настройки');
    const modalBox = await page.locator('.modal-card').boundingBox();
    expect(modalBox.width).toBeLessThanOrEqual(440);
    expect(modalBox.x).toBeGreaterThanOrEqual(0);
    const tg = await page.locator('[data-testid="music-toggle"]').boundingBox();
    expect(tg.height).toBeGreaterThanOrEqual(44);
    const thumb = await page.locator('#set-music').boundingBox();
    expect(thumb.width).toBeGreaterThanOrEqual(60);
    await page.screenshot({ path: 'docs/screenshots/iphone/settings.png' });
    await page.locator('[data-action="modal-close"]').tap();
    // финал
    await page.locator('[data-action="open-menu"]').tap();
    await page.locator('[data-action="menu-resign"]').tap();
    await page.locator('[data-action="confirm-yes"]').tap();
    await expect(page.locator('.screen.ending')).toBeVisible();
    const e = await page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, iw: window.innerWidth }));
    expect(e.sw).toBeLessThanOrEqual(e.iw);
    await page.screenshot({ path: 'docs/screenshots/iphone/ending.png', fullPage: true });
    await expectNoErrors(errors);
  });

  test('геометрия на iPhone: карточка одной высоты в обеих фазах, кнопки на месте, без обрезки', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(gameUrl('mob-layout'));
    await page.locator('.sel-card[data-char="obama"]').tap();
    await expect(page.locator('.screen.game')).toBeVisible();
    await dismissTutorialTap(page);
    // координаты считаем относительно документа (страница на телефоне прокручивается к кнопке)
    const cardBox = () => page.locator('.main-col .card').evaluate((e) => { const r = e.getBoundingClientRect(); return { y: Math.round(r.top + window.scrollY), height: Math.round(r.height) }; });
    const card1 = await cardBox();
    const optsInfo = () => page.locator('.option').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top + window.scrollY), h: Math.round(r.height) }; }));
    const opts1 = await optsInfo();
    expect(opts1.length).toBe(3);
    expect(new Set(opts1.map((o) => o.h)).size).toBe(1);
    const over1 = await page.evaluate(() => Array.from(document.querySelectorAll('.event-card, .month-report')).map((e) => e.scrollHeight - e.clientHeight));
    expect(Math.max(...over1)).toBeLessThanOrEqual(1);
    await page.locator('.option').first().tap();
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    const card2 = await cardBox();
    expect(card2.height).toBe(card1.height);
    expect(card2.y).toBe(card1.y);
    const np = await page.locator('[data-testid="newspaper"]').boundingBox();
    expect(Math.round(np.height)).toBe(192);
    const over2 = await page.evaluate(() => Array.from(document.querySelectorAll('.outcome-card, .newspaper')).map((e) => e.scrollHeight - e.clientHeight));
    expect(Math.max(...over2)).toBeLessThanOrEqual(1);
    await page.locator('[data-action="next-month"]').tap();
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    const opts2 = await optsInfo();
    expect(opts2.map((o) => o.top)).toEqual(opts1.map((o) => o.top));
    const over3 = await page.evaluate(() => Array.from(document.querySelectorAll('.event-card, .month-report')).map((e) => e.scrollHeight - e.clientHeight));
    expect(Math.max(...over3)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: 'docs/screenshots/iphone/month2-fixed-layout.png' });
    await expectNoErrors(errors);
  });
});

test.describe('Узкий экран 360×740', () => {
  test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  test('нет горизонтального скролла на выборе и в игре', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(gameUrl('mob-3'));
    await expect(page.locator('.sel-card')).toHaveCount(16);
    await page.locator('.sel-card[data-char="vader"]').tap();
    await expect(page.locator('.screen.game')).toBeVisible();
    await dismissTutorialTap(page);
    await page.locator('.option').first().tap();
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    const m = await page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, iw: window.innerWidth }));
    expect(m.sw).toBeLessThanOrEqual(m.iw);
    await expectNoErrors(errors);
  });

});
