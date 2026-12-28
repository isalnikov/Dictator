// Скриншоты для релиз-нотов и публикации (интерфейс + геймплей + языки en/es), снимаются с РЕЛИЗНОГО файла final/.
// Запуск: node tools/release-shots.mjs   (или npm run shots)  → final/screenshots/*.png
// Требует: собранный final/dictator_new_year_edition.html (npm run release) и установленный Playwright с Chrome.
import { chromium, devices } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdirSync, readdirSync, statSync, unlinkSync, existsSync } from 'node:fs';

const FINAL = pathToFileURL(resolve('final/dictator_new_year_edition.html')).href;
const OUT = 'final/screenshots';
if (existsSync(OUT)) {
  for (const f of readdirSync(OUT)) if (f.endsWith('.png')) unlinkSync(`${OUT}/${f}`);
}
mkdirSync(OUT, { recursive: true });

/** Ждёт загрузки шрифтов и небольшой паузы, чтобы анимации/тосты успели отрисоваться. */
async function settle(page, ms = 220) {
  await page.evaluate(async () => { if (document.fonts && document.fonts.ready) await document.fonts.ready; });
  await page.waitForTimeout(ms);
}

/** Снимает скриншот в final/screenshots/<name>.png и печатает его размер. */
async function shot(page, name) {
  const file = `${OUT}/${name}.png`;
  await page.screenshot({ path: file });
  console.log(`${name}.png  ${(statSync(file).size / 1024).toFixed(0)} КБ`);
}

/** Принудительно ставит текущее событие (для стабильных, красивых кадров геймплея). */
async function forceEvent(page, id) {
  await page.evaluate((eventId) => {
    const a = window.__dictator;
    a.S.game.current = { id: eventId };
    a.S.game.phase = 'event';
    a.S.game.outcome = null;
    a.render();
  }, id);
  await settle(page, 150);
}

/** Доводит партию до переизбрания (48 мес.) с безопасными показателями, выбирает вариант и жмёт «Следующий месяц». */
async function forceReelection(page, { charId, potato } = {}) {
  await page.evaluate(({ cid, pot }) => {
    const a = window.__dictator;
    a.S.game.month = 48;
    Object.assign(a.S.game.stats, { popularity: 82, stability: 80, army: 60, media: 62, oligarchs: 58, bureaucracy: 55, treasury: 600 });
    if (pot != null) a.S.game.meters.potato = pot;
    if (cid) a.S.game.charId = cid;
  }, { cid: charId || null, pot: potato ?? null });
  await page.locator('.option').first().click();
  await page.waitForSelector('[data-testid="outcome-card"]');
  if (await page.locator('.ending-banner').count()) await page.locator('[data-action="to-ending"]').click();
  else await page.locator('[data-action="next-month"]').click();
  await page.waitForSelector('.screen.ending');
  await settle(page, 200);
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];

// ===================== DESKTOP 1440×900 =====================
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

// 01 — экран выбора персонажа (основная сетка 4×4, кнопка ★ коллекции)
await page.goto(`${FINAL}?seed=relnotes&fresh=1&unlock=all`);
await page.waitForSelector('.sel-card');
await settle(page, 300);
await shot(page, '01-select');

// 02 — секретная коллекция: 8 секретных + супер-секретный Батька
await page.locator('[data-testid="open-secrets"]').click();
await page.waitForSelector('[data-testid="secrets-modal"]');
await settle(page, 150);
await shot(page, '02-secret-collection');

// 03 — памятка «Как играть» после выбора Батьки
await page.locator('[data-testid="secret-card-batka"]').click();
await page.waitForSelector('.screen.game');
await page.waitForSelector('[data-testid="tutorial"]');
await settle(page, 250);
await shot(page, '03-tutorial');
await page.locator('[data-testid="tutorial-go"]').click();
await settle(page, 150);

// 04 — игровой экран: карточка события, шкала «Картофель», фракции, способность
await forceEvent(page, 'ev_sec_batka_potato_field');
await shot(page, '04-event-batka');

// 05 — использование способности «Картофельная мощь!» (тост + рост шкалы 60% → 78%)
await page.locator('[data-testid="ability-btn"]').click();
await settle(page, 180);
await shot(page, '05-ability');
await page.waitForTimeout(2850); // ждём, пока тост способности исчезнет (2.6 с), чтобы кадр исхода был чистым

// 06 — исход решения: дельты, отложенные последствия, газета THE RITIMBA TIMES
await forceEvent(page, 'ev_sec_batka_potato_field');
await page.locator('.option').first().click();
await page.waitForSelector('[data-testid="outcome-card"]');
await settle(page, 200);
await shot(page, '06-outcome-newspaper');

// 07 — «Ещё»: 12 дополнительных показателей и оценка рисков
await page.locator('[data-action="next-month"]').click();
await page.waitForSelector('[data-testid="event-card"]');
await page.locator('[data-action="toggle-more"]').click();
await page.waitForSelector('#more-panel');
await settle(page, 150);
await shot(page, '07-more-risks');

// 08 — финал: особая концовка Батьки «Великая картофельная держава»
const pageEnd = await browser.newPage({ viewport: { width: 1440, height: 900 } });
pageEnd.on('pageerror', (e) => errors.push(String(e)));
pageEnd.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await pageEnd.goto(`${FINAL}?seed=relnotes-end&fresh=1&unlock=batka`);
await pageEnd.locator('.sel-card[data-char="shrek"]').click();
await pageEnd.waitForSelector('.screen.game');
const tutGo = pageEnd.locator('[data-testid="tutorial-go"]');
if (await tutGo.count()) await tutGo.click();
// сразу переключаемся на Батьку (открыт через ?unlock=batka) и доводим до переизбрания
await pageEnd.evaluate(() => { const a = window.__dictator; a.startNewGame('batka'); });
await pageEnd.waitForSelector('.screen.game');
const tut2 = pageEnd.locator('[data-testid="tutorial-go"]');
if (await tut2.count()) await tut2.click();
await forceReelection(pageEnd, { potato: 92 });
// попап открытия случайного секретного закрываем, чтобы показать чистый экран финала
const closePopup = pageEnd.locator('[data-testid="unlock-close"]');
if (await closePopup.count()) { await closePopup.click(); await settle(pageEnd, 150); }
await shot(pageEnd, '08-ending-potato-empire');

// 09 — попап «БАТЬКА ДОПУЩЕН К УПРАВЛЕНИЮ!» (5-я победа на перевыборах)
const pagePopup = await browser.newPage({ viewport: { width: 1440, height: 900 } });
pagePopup.on('pageerror', (e) => errors.push(String(e)));
await pagePopup.goto(`${FINAL}?seed=relnotes-popup&fresh=1&wins=4`);
await pagePopup.locator('.sel-card[data-char="shrek"]').click();
await pagePopup.waitForSelector('.screen.game');
const tut3 = pagePopup.locator('[data-testid="tutorial-go"]');
if (await tut3.count()) await tut3.click();
await forceReelection(pagePopup);
await pagePopup.waitForSelector('[data-testid="unlock-modal"][data-unlock-kind="batka"]');
await settle(pagePopup, 350);
await shot(pagePopup, '09-unlock-batka');

// 14 — английский интерфейс: экран выбора
const pageEn = await browser.newPage({ viewport: { width: 1440, height: 900 } });
pageEn.on('pageerror', (e) => errors.push(String(e)));
await pageEn.goto(`${FINAL}?seed=relnotes-en&fresh=1&lang=en&unlock=all`);
await pageEn.waitForSelector('.sel-card');
await settle(pageEn, 300);
await shot(pageEn, '14-english-select');

// 15 — испанский геймплей: карточка события Батьки и шкала «Patata»
const pageEs = await browser.newPage({ viewport: { width: 1440, height: 900 } });
pageEs.on('pageerror', (e) => errors.push(String(e)));
await pageEs.goto(`${FINAL}?seed=relnotes-es&fresh=1&lang=es&unlock=all`);
await pageEs.waitForSelector('.sel-card');
await pageEs.locator('[data-testid="open-secrets"]').click();
await pageEs.waitForSelector('[data-testid="secrets-modal"]');
await pageEs.locator('[data-testid="secret-card-batka"]').click();
await pageEs.waitForSelector('.screen.game');
const tutEs = pageEs.locator('[data-testid="tutorial-go"]');
if (await tutEs.count()) await tutEs.click();
await forceEvent(pageEs, 'ev_sec_batka_potato_field');
await settle(pageEs, 200);
await shot(pageEs, '15-spanish-game');

// ===================== iPhone 16 Pro Max (440×763, DPR 3) =====================
const { defaultBrowserType, ...iPhone16PM } = devices['iPhone 16 Pro Max'];
const ctx = await browser.newContext({ ...iPhone16PM });
const mp = await ctx.newPage();
mp.on('pageerror', (e) => errors.push(String(e)));
mp.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await mp.goto(`${FINAL}?seed=relnotes-mob&fresh=1&unlock=all`);
await mp.waitForSelector('.sel-card');
await settle(mp, 300);
await shot(mp, '10-mobile-select');
await mp.locator('[data-testid="open-secrets"]').tap();
await mp.waitForSelector('[data-testid="secrets-modal"]');
await settle(mp, 150);
await shot(mp, '11-mobile-collection');
await mp.locator('[data-testid="secret-card-batka"]').tap();
await mp.waitForSelector('.screen.game');
const tutM = mp.locator('[data-testid="tutorial-go"]');
if (await tutM.count()) await tutM.tap();
await forceEvent(mp, 'ev_sec_batka_potato_field');
const f12 = OUT + '/12-mobile-game.png';
await mp.screenshot({ path: f12, fullPage: true });
console.log('12-mobile-game.png  ' + (statSync(f12).size / 1024).toFixed(0) + ' КБ');
await mp.locator('.option').first().tap();
await mp.waitForSelector('[data-testid="outcome-card"]');
await settle(mp, 200);
const f13 = OUT + '/13-mobile-outcome.png';
await mp.screenshot({ path: f13, fullPage: true });
console.log('13-mobile-outcome.png  ' + (statSync(f13).size / 1024).toFixed(0) + ' КБ');

await ctx.close();
await browser.close();

if (errors.length) {
  console.error('Ошибки в консоли/на странице:', errors);
  process.exit(1);
}
const files = readdirSync(OUT).filter((f) => f.endsWith('.png')).sort();
const total = files.reduce((a, f) => a + statSync(`${OUT}/${f}`).size, 0);
console.log(`\nГотово: ${files.length} скриншотов в ${OUT}/ (${(total / 1024).toFixed(0)} КБ)`);
