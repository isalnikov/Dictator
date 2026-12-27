import { test, expect } from '@playwright/test';
import { collectErrors, expectNoErrors, gameState, startWithCharacter, choose, bestOptionIndex, gameUrl, dismissTutorial } from './helpers.mjs';

test.describe('Игровой цикл', () => {
  test('карточка события → выбор → исход с дельтами и газетой → следующий месяц с отчётом', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'trump', 'flow-1');

    // Стартовый экран: 4 ключевых показателя, карточка события, 2–3 варианта, фракции, лента
    await expect(page.locator('.chip')).toHaveCount(5); // 4 показателя + «Ещё»
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    await expect(page.locator('[data-testid="event-title"]')).not.toBeEmpty();
    const nOpts = await page.locator('.option').count();
    expect(nOpts).toBeGreaterThanOrEqual(2);
    expect(nOpts).toBeLessThanOrEqual(3);
    await expect(page.locator('.faction-panel .fac-row')).toHaveCount(7);
    await expect(page.locator('.feed-list li').first()).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/e2e/game-desktop.png' });

    const before = await gameState(page);
    await choose(page, 0);
    await expect(page.locator('[data-testid="outcome-label"]')).not.toBeEmpty();
    await expect(page.locator('[data-testid="outcome-result"]')).not.toBeEmpty();
    expect(await page.locator('[data-testid="deltas"] .delta-chip').count()).toBeGreaterThan(0);
    await expect(page.locator('[data-testid="newspaper"]')).toBeVisible();
    await expect(page.locator('.newspaper .np-head')).toContainText('THE RITIMBA TIMES');
    await expect(page.locator('.newspaper .np-lines li')).toHaveCount(2);
    await page.screenshot({ path: 'docs/screenshots/e2e/outcome-desktop.png' });

    const after = await gameState(page);
    expect(after.phase === 'outcome' || after.phase === 'ended').toBe(true);
    expect(after.month).toBe(before.month);

    await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('.screen.game')).toBeVisible();
    await expect(page.locator('[data-testid="month-report"]')).toBeVisible();
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    const m2 = await gameState(page);
    expect(m2.month).toBe(2);
    await page.screenshot({ path: 'docs/screenshots/e2e/month2-desktop.png' });
    await expectNoErrors(errors);
  });

  test('«Ещё»: раскрывает 12 доп. показателей и оценку рисков', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'obama', 'more-1');
    await expect(page.locator('#more-panel')).toHaveCount(0);
    await page.locator('[data-action="toggle-more"]').click();
    await expect(page.locator('#more-panel')).toBeVisible();
    await expect(page.locator('#more-panel .mini-stat')).toHaveCount(13);
    await expect(page.locator('#more-panel .more-risks')).toContainText('переворот');
    await expect(page.locator('#more-panel .more-risks')).toContainText('банкротство');
    await page.screenshot({ path: 'docs/screenshots/e2e/game-more-desktop.png' });
    await page.locator('[data-action="toggle-more"]').click();
    await expect(page.locator('#more-panel')).toHaveCount(0);
    await expectNoErrors(errors);
  });

  test('способность персонажа: эффект, заметка, кулдаун', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'trump', 'ab-1');
    const btn = page.locator('[data-testid="ability-btn"]');
    await expect(btn).toBeEnabled();
    await expect(btn).toContainText('The Greatest Deal');
    await btn.click();
    // результат способности показывается тостом (не сдвигая карточку) и пишется в ленту
    await expect(page.locator('[data-testid="toast"]')).toContainText('The Greatest Deal');
    await expect(page.locator('[data-testid="toast"]')).toContainText('Сделка века');
    await expect(btn).toBeDisabled();
    await expect(btn).toContainText('через 5 мес.');
    const st = await gameState(page);
    expect(st.stats.treasury).toBeGreaterThan(540);
    await expectNoErrors(errors);
  });

  test('меню, настройки: музыка и звуки переключаются независимо и сохраняются после reload', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'putin', 'set-1');
    await page.locator('[data-action="open-menu"]').click();
    await expect(page.locator('.modal .modal-title')).toHaveText('Меню');
    await expect(page.locator('[data-action="menu-resign"]')).toBeVisible();
    await expect(page.locator('[data-action="menu-escape"]')).toBeVisible();
    await page.locator('[data-action="menu-settings"]').click();
    await expect(page.locator('.modal .modal-title')).toHaveText('Настройки');
    const musicToggle = page.locator('[data-testid="music-toggle"]');
    const sfxToggle = page.locator('[data-testid="sfx-toggle"]');
    await expect(musicToggle).toHaveText('Вкл');
    await expect(sfxToggle).toHaveText('Вкл');
    await musicToggle.click();
    await expect(musicToggle).toHaveText('Выкл');
    await expect(sfxToggle).toHaveText('Вкл'); // SFX независим
    let s = await page.evaluate(() => JSON.parse(localStorage.getItem('dictator_ny_settings_v1')));
    expect(s.musicOn).toBe(false);
    expect(s.sfxOn).toBe(true);
    await sfxToggle.click();
    await expect(sfxToggle).toHaveText('Выкл');
    s = await page.evaluate(() => JSON.parse(localStorage.getItem('dictator_ny_settings_v1')));
    expect(s.sfxOn).toBe(false);
    // ползунок громкости
    await page.locator('#set-music').fill('25');
    s = await page.evaluate(() => JSON.parse(localStorage.getItem('dictator_ny_settings_v1')));
    expect(s.musicVolume).toBeCloseTo(0.25, 2);
    await page.screenshot({ path: 'docs/screenshots/e2e/settings-desktop.png' });
    await page.locator('[data-action="modal-close"]').click();
    await expect(page.locator('.modal')).toHaveCount(0);
    // перезагрузка — настройки сохранились, партия продолжается автоматически (без экрана выбора)
    await page.reload();
    await expect(page.locator('.screen.game')).toBeVisible();
    await expect(page.locator('.screen.select')).toHaveCount(0);
    const s2 = await page.evaluate(() => JSON.parse(localStorage.getItem('dictator_ny_settings_v1')));
    expect(s2.musicOn).toBe(false);
    expect(s2.sfxOn).toBe(false);
    expect(s2.musicVolume).toBeCloseTo(0.25, 2);
    // в шапке отражено выключенное состояние музыки и звуков
    await expect(page.locator('[data-action="toggle-music"]')).toHaveClass(/is-off/);
    await expect(page.locator('[data-action="toggle-sfx"]')).toHaveClass(/is-off/);
    await expectNoErrors(errors);
  });

  test('перезагрузка страницы сохраняет прогресс: возвращаемся в ту же партию, а не на выбор президента', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'putin', 'reload-continue');
    await choose(page, 0);
    await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    const before = await gameState(page);
    expect(before.month).toBe(2);
    const titleBefore = await page.locator('[data-testid="event-title"]').innerText();
    // перезагружаем — должны остаться в игре с тем же состоянием
    await page.reload();
    await expect(page.locator('.screen.game')).toBeVisible();
    await expect(page.locator('.screen.select')).toHaveCount(0);
    const after = await gameState(page);
    expect(after.month).toBe(2);
    expect(after.charId).toBe('putin');
    expect(after.phase).toBe('event');
    expect(after.stats).toEqual(before.stats);
    await expect(page.locator('.tb-ruler b')).toHaveText('Владимир Путин');
    await expect(page.locator('[data-testid="event-title"]')).toHaveText(titleBefore);
    // партия продолжается: выбор → исход → следующий месяц
    await choose(page, 0);
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    expect((await gameState(page)).month).toBe(3);
    // «Новая игра» из меню открывает выбор президента, а «Продолжить» возвращает в сохранённую партию
    await page.locator('[data-action="open-menu"]').click();
    await page.locator('[data-action="menu-newgame"]').click();
    await expect(page.locator('.screen.select')).toBeVisible();
    await expect(page.locator('[data-action="continue"]')).toContainText('Продолжить · месяц 3');
    await page.locator('[data-action="continue"]').click();
    await expect(page.locator('.screen.game')).toBeVisible();
    expect((await gameState(page)).month).toBe(3);
    await expectNoErrors(errors);
  });

  test('сохранение: сброс сохранения через настройки; после сброса reload открывает экран выбора', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'boris', 'save-1');
    await choose(page, 0);
    await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    expect((await gameState(page)).month).toBe(2);
    await page.reload();
    await expect(page.locator('.screen.game')).toBeVisible();
    const st2 = await gameState(page);
    expect(st2.month).toBe(2);
    expect(st2.charId).toBe('boris');
    await expect(page.locator('.tb-ruler b')).toHaveText('Борис Джонсон');
    // сброс сохранения через настройки
    await page.locator('[data-action="open-menu"]').click();
    await page.locator('[data-action="menu-settings"]').click();
    await page.locator('[data-testid="reset-save"]').click();
    await expect(page.locator('.modal .modal-text')).toContainText('Сбросить сохранение');
    await page.locator('[data-action="confirm-yes"]').click();
    await expect(page.locator('.modal')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('dictator_ny_save_v1'))).toBeNull();
    // после сброса перезагрузка ведёт на экран выбора без «Продолжить»
    await page.reload();
    await expect(page.locator('.screen.select')).toBeVisible();
    await expect(page.locator('.sel-card')).toHaveCount(16);
    await expect(page.locator('[data-action="continue"]')).toHaveCount(0);
    await expectNoErrors(errors);
  });

  test('после выбора президента показывается памятка «Как играть»; закрывается и открывается из меню', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(gameUrl('tut-1'));
    await page.locator('.sel-card[data-char="obama"]').click();
    await expect(page.locator('.screen.game')).toBeVisible();
    const tut = page.locator('[data-testid="tutorial"]');
    await expect(tut).toBeVisible();
    await expect(tut.locator('.modal-title')).toHaveText('Как играть');
    await expect(tut.locator('.tut-steps li')).toHaveCount(6);
    await expect(tut).toContainText('продержаться у власти как можно дольше');
    await expect(tut).toContainText('Следующий месяц');
    await expect(tut).toContainText('переизбрание');
    await page.screenshot({ path: 'docs/screenshots/e2e/tutorial-desktop.png' });
    await page.locator('[data-testid="tutorial-go"]').click();
    await expect(page.locator('.modal')).toHaveCount(0);
    await expect(page.locator('.option').first()).toBeVisible();
    // флаг «памятка показана» сохранён
    const seen = await page.evaluate(() => JSON.parse(localStorage.getItem('dictator_ny_settings_v1')).tutorialSeen);
    expect(seen).toBe(true);
    // памятка снова доступна из меню ≡
    await page.locator('[data-action="open-menu"]').click();
    await expect(page.locator('[data-testid="menu-tutorial"]')).toBeVisible();
    await page.locator('[data-testid="menu-tutorial"]').click();
    await expect(page.locator('[data-testid="tutorial"]')).toBeVisible();
    await page.locator('[data-testid="tutorial-go"]').click();
    await expect(page.locator('.modal')).toHaveCount(0);
    await expectNoErrors(errors);
  });

  test('24 месяца подряд проходятся через UI (эвристический выбор варианта)', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = collectErrors(page);
    const combos = [
      ['homer', 'm24-a'], ['homer', 'm24-b'], ['obama', 'm24-c'], ['trump', 'm24-d'],
      ['boris', 'm24-e'], ['shrek', 'm24-f'], ['king_pelmeni', 'm24-g'], ['survivor', 'm24-h'],
    ];
    let best = 0;
    for (const [charId, seed] of combos) {
      if (charId === 'survivor') continue;
      await page.goto(gameUrl(seed));
      await page.locator(`.sel-card[data-char="${charId}"]`).click();
      await expect(page.locator('.screen.game')).toBeVisible();
      await dismissTutorial(page);
      let months = 0;
      for (let m = 1; m <= 24; m++) {
        if (await page.locator('.ending-banner').count()) break;
        const idx = await bestOptionIndex(page);
        await page.locator('.option').nth(idx).click();
        await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
        if (await page.locator('.ending-banner').count()) { months = m; break; }
        await page.locator('[data-action="next-month"]').click();
        await page.waitForTimeout(60);
        if (await page.locator('.screen.ending').count()) { months = m; break; }
        await expect(page.locator('.screen.game')).toBeVisible();
        const st = await gameState(page);
        if (st.phase === 'ended') { months = m; break; }
        months = st.month;
      }
      best = Math.max(best, months);
      if (months >= 24) break;
    }
    expect(best, 'ни одна из попыток не дожила до 24 месяцев').toBeGreaterThanOrEqual(24);
    await expectNoErrors(errors);
  });

  test('длинная партия: 12+ ходов без NaN и без ошибок консоли', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectErrors(page);
    await startWithCharacter(page, 'musk', 'long-1');
    for (let m = 1; m <= 12; m++) {
      if (await page.locator('.ending-banner').count()) break;
      const idx = await bestOptionIndex(page);
      await page.locator('.option').nth(idx).click();
      await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
      const st = await gameState(page);
      for (const [k, v] of Object.entries(st.stats)) expect(Number.isFinite(v), `${k} конечен`).toBe(true);
      if (await page.locator('.ending-banner').count()) break;
      await page.locator('[data-action="next-month"]').click();
      await page.waitForTimeout(50);
      if (await page.locator('.screen.ending').count()) break;
      await expect(page.locator('.screen.game')).toBeVisible();
    }
    await expectNoErrors(errors);
  });
});
