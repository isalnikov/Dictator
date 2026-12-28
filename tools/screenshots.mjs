// Скриншоты по ходу игры (desktop 1440×900 + iPhone 16 Pro Max 440×763).
// Запуск: node tools/screenshots.mjs   → docs/screenshots/playthrough/*.png
// Требует собранный dist (node tools/build.mjs) и установленный playwright с Chrome.
import { chromium, devices } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';

const DIST = pathToFileURL(resolve('dist/dictator_new_year_edition.html')).href;
const OUT = 'docs/screenshots/playthrough';
mkdirSync(OUT, { recursive: true });

// Эвристика выбора варианта (как в e2e/симуляторе «выживала»): проецирует состояние
// после каждого варианта (эффекты + отложенные с весом 0.45) и выбирает максимум
// «запас до концовок + здоровье страны». Возвращает индекс лучшего варианта.
async function bestOptionIndex(page) {
  return page.evaluate(() => {
    const a = window.__dictator; const st = a.S.game; const ev = a.currentEvent();
    if (!ev) return 0;
    const score = (s) => Math.min((s.treasury + 500) / 50 * 4, (s.army - 10) / 8 * 4, Math.min(s.popularity - 5, (s.popularity - 15) + (s.stability - 10)) / 10 * 4, Math.min(s.media - 8 + (s.oligarchs - 15), (s.media + s.oligarchs + s.bureaucracy) / 3 - 12) / 8 * 4, 40)
      + s.popularity * 0.12 + s.stability * 0.12 + s.army * 0.1 + s.services * 0.06 + s.oligarchs * 0.08 + s.bureaucracy * 0.08 + s.media * 0.08 + s.reputation * 0.05 + s.economy * 0.12 + s.treasury / 60 - s.inflation * 0.1 - s.corruption * 0.08;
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

/** Проигрывает N месяцев: на каждом шаге — клик по лучшему варианту (эвристика выше),
 *  затем «следующий месяц». shots.afterChoice/afterMonth — номера месяцев, после которых
 *  делаются скриншоты. Прерывается при банере концовки или отсутствии вариантов. */
async function playMonths(page, months, shots = {}) {
  for (let m = 1; m <= months; m++) {
    if (await page.locator('.ending-banner').count()) break;
    if (await page.locator('.option').count() === 0) break;
    const idx = await bestOptionIndex(page);
    await page.locator('.option').nth(idx).click();
    await page.waitForSelector('[data-testid="outcome-card"]');
    if (shots.afterChoice && shots.afterChoice.includes(m)) {
      await page.screenshot({ path: `${OUT}/${shots.tag}-month${m}-outcome.png`, fullPage: true });
    }
    if (await page.locator('.ending-banner').count()) break;
    await page.locator('[data-action="next-month"]').click();
    await page.waitForTimeout(80);
    if (await page.locator('.screen.ending').count()) break;
    await page.waitForSelector('.screen.game');
    if (shots.afterMonth && shots.afterMonth.includes(m)) {
      await page.screenshot({ path: `${OUT}/${shots.tag}-month${m + 1}-game.png`, fullPage: true });
    }
  }
}

/** Десктопный прогон (1440×900, seed=shots-d): экран выбора → игра → панель «Ещё» →
 *  способность → 10 месяцев → меню/настройки → отставка → экран концовки.
 *  Параллельно собирает ошибки страницы/консоли (инцидентный контроль качества). */
async function desktopRun(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${DIST}?seed=shots-d`);
  await page.waitForTimeout(200);
  await page.locator('.sel-card[data-char="trump"]').hover();
  await page.waitForTimeout(100);
  await page.screenshot({ path: `${OUT}/desktop-01-select.png` });
  await page.locator('.sel-card[data-char="trump"]').click();
  await page.waitForSelector('.screen.game');
  await page.screenshot({ path: `${OUT}/desktop-02-month1-game.png`, fullPage: true });
  // «Ещё» — все показатели с единицами
  await page.locator('[data-action="toggle-more"]').click();
  await page.screenshot({ path: `${OUT}/desktop-03-more-panel.png` });
  await page.locator('[data-action="toggle-more"]').click();
  // способность
  await page.locator('[data-testid="ability-btn"]').click();
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT}/desktop-04-ability.png`, fullPage: true });
  // выбор → исход → месяц 2
  await playMonths(page, 1, { tag: 'desktop', afterChoice: [1] });
  await page.screenshot({ path: `${OUT}/desktop-05-month2-game.png`, fullPage: true });
  // играем до 10-го месяца, снимая ключевые моменты
  await playMonths(page, 9, { tag: 'desktop', afterChoice: [5, 10], afterMonth: [9] });
  const st = await page.evaluate(() => ({ month: window.__dictator.S.game.month, phase: window.__dictator.S.game.phase, ending: window.__dictator.S.game.ending?.id }));
  if (st.phase !== 'ended') {
    await page.locator('[data-action="toggle-more"]').click();
    await page.screenshot({ path: `${OUT}/desktop-06-midgame-more.png`, fullPage: true });
    await page.locator('[data-action="toggle-more"]').click();
  }
  // настройки
  await page.locator('[data-action="open-menu"]').click();
  await page.screenshot({ path: `${OUT}/desktop-07-menu.png` });
  await page.locator('[data-action="menu-settings"]').click();
  await page.screenshot({ path: `${OUT}/desktop-08-settings.png` });
  await page.locator('[data-action="modal-close"]').click();
  // финал: отставка (если игра ещё идёт) → экран итогов
  if (st.phase !== 'ended') {
    await page.locator('[data-action="open-menu"]').click();
    await page.locator('[data-action="menu-resign"]').click();
    await page.locator('[data-action="confirm-yes"]').click();
  }
  await page.waitForSelector('.screen.ending');
  await page.screenshot({ path: `${OUT}/desktop-09-ending.png`, fullPage: true });
  console.log('desktop done; month:', st.month, 'ending:', st.ending || 'resignation', 'errors:', errors.length);
  await ctx.close();
}

/** Мобильный прогон (профиль iPhone 16 Pro Max, seed=shots-i): выбор персонажа,
 *  игра, панель «Ещё», 4 месяца, низ страницы (профиль/фракции), отставка, концовка. */
async function iphoneRun(browser) {
  const { defaultBrowserType, ...iphone } = devices['iPhone 16 Pro Max'];
  const ctx = await browser.newContext({ ...iphone });
  const page = await ctx.newPage();
  await page.goto(`${DIST}?seed=shots-i`);
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/iphone-01-select.png` });
  await page.locator('.sel-card[data-char="king_pelmeni"]').tap();
  await page.waitForSelector('.screen.game');
  await page.screenshot({ path: `${OUT}/iphone-02-game.png` });
  await page.locator('[data-action="toggle-more"]').tap();
  await page.waitForTimeout(100);
  await page.screenshot({ path: `${OUT}/iphone-03-more.png`, fullPage: true });
  await page.locator('[data-action="toggle-more"]').tap();
  await playMonths(page, 4, { tag: 'iphone', afterChoice: [2] });
  await page.screenshot({ path: `${OUT}/iphone-04-month5-game.png` });
  // профиль (низ страницы): фракции, способность, лента
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(100);
  await page.screenshot({ path: `${OUT}/iphone-05-game-bottom.png` });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('[data-action="open-menu"]').tap();
  await page.locator('[data-action="menu-resign"]').tap();
  await page.locator('[data-action="confirm-yes"]').tap();
  await page.waitForSelector('.screen.ending');
  await page.screenshot({ path: `${OUT}/iphone-06-ending.png`, fullPage: true });
  console.log('iphone done');
  await ctx.close();
}

// CLI: два прогона (desktop + iphone) в одном браузере; finally гарантирует его закрытие.
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  await desktopRun(browser);
  await iphoneRun(browser);
} finally {
  await browser.close();
}
