// E2E краевых условий: двойные клики, битые сохранения, клавиатура, модалки, единицы измерения, экстремумы.
import { test, expect } from '@playwright/test';
import { collectErrors, expectNoErrors, gameState, gameUrl, startWithCharacter, choose, dismissTutorial } from './helpers.mjs';

test.describe('Краевые условия (UI)', () => {
  test('двойной клик по карточке персонажа не запускает две партии', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(gameUrl('edge-dbl'));
    await page.locator('.sel-card[data-char="obama"]').dblclick();
    await expect(page.locator('.screen.game')).toBeVisible();
    await expect(page.locator('.screen.game')).toHaveCount(1);
    const info = await page.evaluate(() => ({ counter: window.__dictator.S.gameCounter, seen: window.__dictator.S.game.counters.eventsSeen, month: window.__dictator.S.game.month }));
    expect(info.counter).toBe(1);
    expect(info.seen).toBe(1);
    expect(info.month).toBe(1);
    await expectNoErrors(errors);
  });

  test('двойной клик по варианту не применяет эффект дважды', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'trump', 'edge-opt');
    await page.evaluate(() => { const b = document.querySelector('.option'); b.click(); b.click(); });
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    const cnt = await page.evaluate(() => ({ choices: window.__dictator.S.game.counters.choices, phase: window.__dictator.S.game.phase }));
    expect(cnt.choices).toBe(1);
    await expect(page.locator('[data-testid="outcome-card"]')).toHaveCount(1);
    await expectNoErrors(errors);
  });

  test('двойной клик «Следующий месяц» двигает месяц ровно на один', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'obama', 'edge-next');
    await choose(page, 0);
    await page.evaluate(() => { const b = document.querySelector('[data-action="next-month"]'); b.click(); b.click(); });
    await page.waitForTimeout(120);
    const st = await gameState(page);
    expect(st.month).toBe(2);
    await expectNoErrors(errors);
  });

  test('клик «Новая игра» из меню возвращает к выбору; выбор другого персонажа начинает новую партию', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'obama', 'edge-new');
    await choose(page, 0);
    await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    await page.locator('[data-action="open-menu"]').click();
    await page.locator('[data-action="menu-newgame"]').click();
    await expect(page.locator('.screen.select')).toBeVisible();
    await expect(page.locator('.sel-card')).toHaveCount(16);
    await page.locator('.sel-card[data-char="shrek"]').click();
    await expect(page.locator('.screen.game')).toBeVisible();
    await dismissTutorial(page);
    const st = await gameState(page);
    expect(st.charId).toBe('shrek');
    expect(st.month).toBe(1);
    await expectNoErrors(errors);
  });

  test('битое сохранение и битые рекорды в localStorage: нет «Продолжить», нет ошибок, новая игра работает', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(gameUrl('edge-corrupt'));
    await page.evaluate(() => {
      localStorage.setItem('dictator_ny_save_v1', '{broken json');
      localStorage.setItem('dictator_ny_scores_v1', '{"not":"array"}');
    });
    await page.reload();
    await expect(page.locator('.sel-card')).toHaveCount(16);
    await expect(page.locator('[data-action="continue"]')).toHaveCount(0);
    // сохранение с чужой версией тоже не предлагается
    await page.evaluate(() => {
      localStorage.setItem('dictator_ny_save_v1', JSON.stringify({ v: 999, charId: 'obama', month: 3, stats: { treasury: 1, popularity: 1, stability: 1, economy: 1 }, pending: [], log: [] }));
    });
    await page.reload();
    await expect(page.locator('[data-action="continue"]')).toHaveCount(0);
    // и игра всё равно запускается
    await page.locator('.sel-card[data-char="putin"]').click();
    await expect(page.locator('.screen.game')).toBeVisible();
    await dismissTutorial(page);
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    await expectNoErrors(errors);
  });

  test('клавиши 1–3 выбирают вариант решения', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'obama', 'edge-keys');
    const labels = await page.locator('.opt-label').allInnerTexts();
    expect(labels.length).toBeGreaterThanOrEqual(2);
    await page.keyboard.press('2');
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    await expect(page.locator('[data-testid="outcome-label"]')).toHaveText(labels[1]);
    // в фазе исхода цифры уже ничего не делают
    const before = await page.evaluate(() => window.__dictator.S.game.counters.choices);
    await page.keyboard.press('1');
    await page.waitForTimeout(50);
    const after = await page.evaluate(() => window.__dictator.S.game.counters.choices);
    expect(after).toBe(before);
    await expectNoErrors(errors);
  });

  test('Escape и клик по фону закрывают модалку; клик внутри карточки — нет', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'obama', 'edge-modal');
    await page.locator('[data-action="open-menu"]').click();
    await expect(page.locator('.modal')).toBeVisible();
    await page.locator('.modal .modal-title').click();
    await expect(page.locator('.modal')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal')).toHaveCount(0);
    await page.locator('[data-action="open-menu"]').click();
    await page.locator('.modal').click({ position: { x: 8, y: 8 } });
    await expect(page.locator('.modal')).toHaveCount(0);
    await expect(page.locator('.screen.game')).toBeVisible();
    await expectNoErrors(errors);
  });

  test('способность в кулдауне не срабатывает повторно (защита на уровне движка)', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'trump', 'edge-ab');
    await page.locator('[data-testid="ability-btn"]').click();
    await expect(page.locator('[data-testid="toast"]')).toBeVisible();
    const after = await page.evaluate(() => ({ treasury: window.__dictator.S.game.stats.treasury, used: window.__dictator.S.game.counters.abilitiesUsed }));
    expect(after.used).toBe(1);
    // принудительно «включаем» отключённую кнопку и жмём — движок обязан отказать
    await page.evaluate(() => { const b = document.querySelector('[data-testid="ability-btn"]'); b.disabled = false; b.click(); });
    await page.waitForTimeout(120);
    const now = await page.evaluate(() => ({ treasury: window.__dictator.S.game.stats.treasury, used: window.__dictator.S.game.counters.abilitiesUsed }));
    expect(now.used).toBe(1);
    expect(now.treasury).toBe(after.treasury);
    await expectNoErrors(errors);
  });

  test('все показатели и дельты имеют единицы измерения (%, млн ₽)', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'homer', 'edge-units');
    await page.locator('[data-action="toggle-more"]').click();
    const values = await page.locator('.mini-stat .ms-value').allInnerTexts();
    expect(values.length).toBe(13);
    for (const v of values) expect(v, 'единицы в «Ещё»: ' + v).toMatch(/(%|млн ₽)$/);
    const chips = await page.locator('.chips .chip:not(.chip-more) .chip-value').allInnerTexts();
    expect(chips.length).toBe(4);
    for (const v of chips) expect(v, 'единицы в чипе: ' + v).toMatch(/(%|млн ₽)$/);
    await page.locator('[data-action="toggle-more"]').click();
    await choose(page, 0);
    const deltas = await page.locator('[data-testid="deltas"] .delta-chip').allInnerTexts();
    expect(deltas.length).toBeGreaterThan(0);
    for (const v of deltas) expect(v, 'единицы в дельте: ' + v).toMatch(/(%|млн)$/);
    await expectNoErrors(errors);
  });

  test('экстремальные значения (казна 99 999 / −9 999) отображаются без NaN и переполнения', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'musk', 'edge-ext');
    await page.evaluate(() => { const g = window.__dictator.S.game; g.stats.treasury = 99999; g.stats.wealth = 99999; g.stats.popularity = 100; g.stats.inflation = 100; window.__dictator.render(); });
    await expect(page.locator('[data-stat="treasury"] .chip-value')).toHaveText('99 999 млн ₽');
    await page.evaluate(() => { const g = window.__dictator.S.game; g.stats.treasury = -9999; window.__dictator.render(); });
    await expect(page.locator('[data-stat="treasury"] .chip-value')).toContainText('9 999');
    const bad = await page.evaluate(() => document.body.innerText.match(/NaN|Infinity|undefined/));
    expect(bad).toBeNull();
    const sw = await page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, iw: window.innerWidth }));
    expect(sw.sw).toBeLessThanOrEqual(sw.iw);
    await expectNoErrors(errors);
  });

  test('охрана и вертолёт: покупка в меню, штурм отбит охраной+армией, вертолёт спасает от переворота', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'obama', 'edge-army');
    // меню: кнопки охраны и вертолёта
    await page.locator('[data-action="open-menu"]').click();
    await expect(page.locator('[data-testid="menu-hire-guard"]')).toContainText('Нанять охрану +10% — 35 млн ₽');
    await expect(page.locator('[data-testid="menu-buy-helicopter"]')).toContainText('Купить вертолёт — 150 млн ₽');
    // нанимаем охрану 3 раза: 30 → 60; казна 500 → 395
    for (let i = 0; i < 3; i++) await page.locator('[data-testid="menu-hire-guard"]').click();
    let st = await gameState(page);
    expect(st.stats.guard).toBe(60);
    expect(st.stats.treasury).toBe(395);
    // покупаем вертолёт: 395 → 245; кнопка становится «куплен»
    await page.locator('[data-testid="menu-buy-helicopter"]').click();
    await expect(page.locator('[data-testid="menu-buy-helicopter"]')).toBeDisabled();
    await expect(page.locator('[data-testid="menu-buy-helicopter"]')).toContainText('Вертолёт куплен');
    st = await gameState(page);
    expect(st.stats.treasury).toBe(245);
    expect(await page.evaluate(() => window.__dictator.S.game.flags.helicopter)).toBe(true);
    await page.locator('[data-action="menu-resume"]').click();
    // штурм дворца: популярность 0, охрана 60 + армия 50 = 110 → отбит
    await page.evaluate(() => { const s = window.__dictator.S.game.stats; s.popularity = 0; s.stability = 40; window.__dictator.render(); });
    const idx = await page.evaluate(() => {
      const ev = window.__dictator.currentEvent();
      let b = 0, bv = Infinity;
      ev.options.forEach((o, i) => { const v = o.effects.popularity || 0; if (v < bv) { bv = v; b = i; } });
      return b;
    });
    await page.locator('.option').nth(idx).click();
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    await expect(page.locator('.ending-banner')).toHaveCount(0);
    const afterRepel = await page.evaluate(() => ({ guard: window.__dictator.S.game.stats.guard, phase: window.__dictator.S.game.phase }));
    expect(afterRepel.guard).toBe(40);
    expect(afterRepel.phase).not.toBe('ended');
    // успокаиваем улицу, идём в следующий месяц
    await page.evaluate(() => { const s = window.__dictator.S.game.stats; s.popularity = 70; s.stability = 60; });
    await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('.screen.game')).toBeVisible();
    // теперь переворот: армия 0, вертолёт куплен → бегство на вертолёте вместо переворота
    await page.evaluate(() => { window.__dictator.S.game.stats.army = 0; window.__dictator.render(); });
    const idx2 = await page.evaluate(() => {
      const ev = window.__dictator.currentEvent();
      let b = 0, bv = Infinity;
      ev.options.forEach((o, i) => { const v = o.effects.army || 0; if (v < bv) { bv = v; b = i; } });
      return b;
    });
    await page.locator('.option').nth(idx2).click();
    await expect(page.locator('.ending-banner')).toBeVisible();
    await page.locator('[data-action="to-ending"]').click();
    await expect(page.locator('.screen.ending[data-ending="escape"]')).toBeVisible();
    await expect(page.locator('.ending-reason')).toContainText('вертолёт');
    await expect(page.locator('[data-testid="ending-title"]')).toContainText('Бегство');
    await expectNoErrors(errors);
  });

  test('риски в «Ещё» меняются при изменении показателей; охрана и вертолёт дают пометки', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'obama', 'edge-risks');
    await page.locator('[data-action="toggle-more"]').click();
    const risks = page.locator('[data-testid="risks"]');
    await expect(risks).toContainText('переворот: 0%');
    await expect(risks).toContainText('революция: 0%');
    await expect(risks).toContainText('пока спокойно');
    // показатели в опасной зоне → риски растут
    await page.evaluate(() => { const s = window.__dictator.S.game.stats; s.army = 25; s.popularity = 25; s.treasury = -250; window.__dictator.render(); });
    const txt = await risks.innerText();
    const num = (re, t) => Number(re.exec(t)[1]);
    const coup = num(/переворот: (\d+)%/, txt);
    const rev = num(/революция: (\d+)%/, txt);
    const bank = num(/банкротство: (\d+)%/, txt);
    expect(coup).toBeGreaterThan(20);
    expect(rev).toBeGreaterThan(20);
    expect(bank).toBe(50);
    // охрана 60 + армия 50 = 110 → штурм отобьют: риск революции ниже и есть пометка
    await page.evaluate(() => { const s = window.__dictator.S.game.stats; s.guard = 60; s.army = 50; s.popularity = 25; window.__dictator.render(); });
    const txt2 = await risks.innerText();
    expect(txt2).toContain('штурм дворца отобьют');
    expect(num(/революция: (\d+)%/, txt2)).toBeLessThan(num(/революция: (\d+)%/, txt));
    // вертолёт → пометка
    await page.evaluate(() => { window.__dictator.S.game.flags.helicopter = true; window.__dictator.render(); });
    await expect(risks).toContainText('вертолёт спасёт');
    await expectNoErrors(errors);
  });

  test('клавиатура: стрелки ↑↓ выбирают вариант, Enter и Пробел подтверждают; в исходе Enter/Пробел жмут «Следующий месяц»', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'obama', 'edge-arrows');
    const labels = await page.locator('.opt-label').allInnerTexts();
    expect(labels.length).toBe(3);
    // по умолчанию подсвечен первый вариант
    await expect(page.locator('.option').nth(0)).toHaveClass(/is-kbd/);
    // вниз → второй, ещё вниз → третий, вниз → снова первый (по кругу)
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('.option').nth(1)).toHaveClass(/is-kbd/);
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('.option').nth(2)).toHaveClass(/is-kbd/);
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('.option').nth(0)).toHaveClass(/is-kbd/);
    await page.keyboard.press('ArrowUp');
    await expect(page.locator('.option').nth(2)).toHaveClass(/is-kbd/);
    // Enter подтверждает подсвеченный (третий) вариант
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    await expect(page.locator('[data-testid="outcome-label"]')).toHaveText(labels[2]);
    // в исходе основная кнопка подсвечена, Enter жмёт «Следующий месяц»
    await expect(page.locator('[data-action="next-month"]')).toHaveClass(/is-kbd/);
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    expect((await gameState(page)).month).toBe(2);
    // в новом месяце снова подсвечен первый вариант; стрелка вниз + Пробел подтверждают второй
    await expect(page.locator('.option').nth(0)).toHaveClass(/is-kbd/);
    const labels2 = await page.locator('.opt-label').allInnerTexts();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press(' ');
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    await expect(page.locator('[data-testid="outcome-label"]')).toHaveText(labels2[1]);
    // Пробел в исходе → следующий месяц
    await page.keyboard.press('Space');
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    expect((await gameState(page)).month).toBe(3);
    await expectNoErrors(errors);
  });

  test('звук: джингл ставит фоновую музыку на паузу и возвращает её после окончания (без наложения)', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'obama', 'edge-audio');
    await choose(page, 0);
    await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    // ждём, пока короткий джингл отыграет и включится фоновый эмбиент
    await page.waitForFunction(() => !window.__dictator.audio._sfxPlaying && ['ambient_calm', 'ambient_crisis'].includes(window.__dictator.audio.currentMusicId), null, { timeout: 9000 });
    const idle = await page.evaluate(() => ({ sfx: window.__dictator.audio._sfxPlaying, music: window.__dictator.audio.currentMusicId }));
    expect(idle.sfx).toBe(false);
    expect(['ambient_calm', 'ambient_crisis']).toContain(idle.music);
    // нанимаем охрану (джингл money_gain): фоновая музыка уходит на паузу — наложения нет
    await page.locator('[data-action="open-menu"]').click();
    await page.locator('[data-testid="menu-hire-guard"]').click();
    const during = await page.evaluate(() => ({ sfx: window.__dictator.audio._sfxPlaying, music: window.__dictator.audio.currentMusicId, resume: window.__dictator.audio._resumeMusicId }));
    expect(during.sfx).toBe(true);
    expect(during.music).toBeNull();
    expect(['ambient_calm', 'ambient_crisis']).toContain(during.resume);
    // джингл отыграл → фоновая музыка вернулась
    await page.waitForFunction(() => !window.__dictator.audio._sfxPlaying && ['ambient_calm', 'ambient_crisis'].includes(window.__dictator.audio.currentMusicId), null, { timeout: 6000 });
    await page.locator('[data-action="menu-resume"]').click();
    await expectNoErrors(errors);
  });
});
