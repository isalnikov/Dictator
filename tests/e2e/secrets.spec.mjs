// Секретные президенты (T-072): коллекция, разблокировка за переизбрание, игра за секретного персонажа.
import { test, expect, devices } from '@playwright/test';
import { DIST, gameUrl, freshUrl, unlockedUrl, collectErrors, expectNoErrors, gameState, startWithCharacter, dismissTutorial } from './helpers.mjs';
import { SECRET_CHARACTERS, CHARACTERS } from '../../src/js/data/characters.js';

const SECRETS_KEY = 'dictator_ny_secrets_v1';

async function openSecrets(page) {
  await page.locator('[data-testid="open-secrets"]').click();
  await expect(page.locator('[data-testid="secrets-modal"]')).toBeVisible();
}

test.describe('Секретные президенты', () => {
  test('основная сетка 4×4 не изменилась: 16 ячеек, секретных среди них нет', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(freshUrl('sec-grid'));
    await expect(page.locator('.sel-grid .sel-card')).toHaveCount(16);
    const ids = await page.locator('.sel-grid .sel-card').evaluateAll((els) => els.map((e) => e.dataset.char));
    for (const ch of SECRET_CHARACTERS) expect(ids).not.toContain(ch.id);
    for (const ch of CHARACTERS) expect(ids).toContain(ch.id);
    await expect(page.locator('[data-testid="secrets-count"]')).toHaveText('0/9');
    await expectNoErrors(errors);
  });

  test('коллекция по умолчанию: 8 закрытых карточек с загадками, без портретов и имён', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(freshUrl('sec-locked'));
    await openSecrets(page);
    await expect(page.locator('.secret-card')).toHaveCount(9);
    await expect(page.locator('.secret-card.is-locked')).toHaveCount(9);
    await expect(page.locator('.secret-card.is-open')).toHaveCount(0);
    await expect(page.locator('.secret-card.is-super.is-locked')).toHaveCount(1);
    await expect(page.locator('[data-testid="secret-card-batka"]')).toContainText('Победы: 0 из 5');
    await expect(page.locator('.secret-card img')).toHaveCount(0);
    const text = await page.locator('[data-testid="secrets-modal"]').innerText();
    for (const ch of SECRET_CHARACTERS) expect(text).not.toContain(ch.name);
    expect(text).not.toContain('Александр Лукашенко');
    expect(text.toLowerCase()).toContain('закрыт');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="secrets-modal"]')).toHaveCount(0);
    await page.screenshot({ path: 'docs/screenshots/e2e/secrets-locked-desktop.png' });
    await expectNoErrors(errors);
  });

  test('?unlock=all открывает всех 8 в коллекции; выбор секретного запускает партию со шкалой и бейджем', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(unlockedUrl('sec-all'));
    await expect(page.locator('[data-testid="secrets-count"]')).toHaveText('9/9');
    await openSecrets(page);
    await expect(page.locator('.secret-card.is-open')).toHaveCount(9);
    const imgs = await page.locator('.secret-card.is-open img').evaluateAll((els) => els.map((i) => ({ ok: i.complete && i.naturalWidth > 0, src: i.src.slice(0, 30) })));
    expect(imgs.length).toBe(9);
    expect(imgs.every((i) => i.ok && i.src.startsWith('data:image/png;base64,'))).toBe(true);
    await expect(page.locator('[data-testid="secret-card-lenin"]')).toContainText('Владимир Ленин');
    await page.screenshot({ path: 'docs/screenshots/e2e/secrets-open-desktop.png' });

    // выбираем Ленина из коллекции
    await page.locator('[data-testid="secret-card-lenin"]').click();
    await expect(page.locator('.screen.game')).toBeVisible({ timeout: 6000 });
    await dismissTutorial(page);
    await expect(page.locator('.tb-ruler b')).toHaveText('Владимир Ленин');
    await expect(page.locator('[data-testid="secret-badge"]')).toBeVisible();
    await expect(page.locator('[data-testid="meter"]')).toBeVisible();
    await expect(page.locator('[data-testid="meter-value"]')).toHaveText('20%');
    let st = await gameState(page);
    expect(st.charId).toBe('lenin');
    expect(st.month).toBe(1);

    // способность «Мировая революция» двигает шкалу «Мировой пожар» (20 + 14 = 34) и запускает кулдаун
    await page.locator('[data-testid="ability-btn"]').click();
    await expect(page.locator('[data-testid="meter-value"]')).toHaveText('34%');
    st = await page.evaluate(() => ({ meter: window.__dictator.S.game.meters.revolution, lastUsed: window.__dictator.S.game.ability.lastUsed }));
    expect(st.meter).toBe(34);
    expect(st.lastUsed).toBe(1);
    await expect(page.locator('[data-testid="ability-btn"]')).toBeDisabled();
    // ход и следующий месяц: шкала растёт пассивно (+2)
    await page.locator('.option').first().click();
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    const meter2 = await page.evaluate(() => window.__dictator.S.game.meters.revolution);
    expect(meter2).toBeGreaterThanOrEqual(36);
    await page.screenshot({ path: 'docs/screenshots/e2e/secret-lenin-game.png' });
    await expectNoErrors(errors);
  });

  test('переизбрание открывает ровно одного случайного секретного; попап, сохранение в localStorage, без повторов', async ({ page }) => {
    const errors = collectErrors(page);
    await startWithCharacter(page, 'shrek', 'sec-unlock');
    // ускоряем партию до 48-го месяца и завершаем переизбранием
    await page.evaluate(() => {
      const a = window.__dictator;
      a.S.game.month = 48;
      a.S.game.stats.popularity = 80; a.S.game.stats.stability = 80;
      a.S.game.stats.army = 60; a.S.game.stats.media = 60; a.S.game.stats.oligarchs = 55; a.S.game.stats.bureaucracy = 55;
      a.S.game.stats.treasury = 500;
    });
    await page.locator('.option').first().click();
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    if (await page.locator('.ending-banner').count()) await page.locator('[data-action="to-ending"]').click();
    else await page.locator('[data-action="next-month"]').click();
    // если первым ходом не переизбрание (например, концовка из-за события) — доводим до переизбрания принудительно
    if (!(await page.locator('.screen.ending[data-ending="reelection"]').count())) {
      await page.evaluate(() => {
        const a = window.__dictator;
        if (a.S.game && a.S.game.phase !== 'ended') { a.S.game.month = 49; a.S.game.stats.popularity = 80; a.S.game.stats.stability = 80; }
      });
    }
    await expect(page.locator('.screen.ending[data-ending="reelection"]')).toBeVisible();
    await expect(page.locator('[data-testid="unlock-modal"]')).toBeVisible();
    await expect(page.locator('[data-testid="unlock-name"]')).not.toHaveText('');
    const unlocked = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '[]'), SECRETS_KEY);
    expect(unlocked.length).toBe(1);
    expect(SECRET_CHARACTERS.map((c) => c.id)).toContain(unlocked[0]);
    const popupName = await page.locator('[data-testid="unlock-name"]').innerText();
    expect(popupName.toUpperCase()).toContain(unlocked[0] === 'vito' ? 'ВИТО' : popupName.split(' ')[0].toUpperCase());
    await page.screenshot({ path: 'docs/screenshots/e2e/secret-unlock-modal.png' });

    // повторный вызов finalizeEnding не выдаёт второго персонажа
    await page.evaluate(() => window.__dictator.finalizeEnding());
    const unlocked2 = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '[]'), SECRETS_KEY);
    expect(unlocked2.length).toBe(1, 'одно переизбрание = один персонаж');

    // закрываем попап и переходим к выбору: счётчик 1/8, в коллекции 1 открытый
    await page.locator('[data-testid="unlock-close"]').click();
    await expect(page.locator('[data-testid="unlock-modal"]')).toHaveCount(0);
    await page.locator('[data-action="to-select"]').click();
    await expect(page.locator('.screen.select')).toBeVisible();
    await expect(page.locator('[data-testid="secrets-count"]')).toHaveText('1/9');
    await openSecrets(page);
    await expect(page.locator('.secret-card.is-open')).toHaveCount(1);
    await expect(page.locator('.secret-card.is-locked')).toHaveCount(8);
    // открытый персонаж выбирается из коллекции
    const card = page.locator('.secret-card.is-open');
    const name = await card.locator('.secret-name').innerText();
    await card.click();
    await expect(page.locator('.screen.game')).toBeVisible({ timeout: 6000 });
    await expect(page.locator('.tb-ruler b')).toHaveText(new RegExp(name.split(' ')[0], 'i'));
    await expect(page.locator('[data-testid="secret-badge"]')).toBeVisible();
    await expectNoErrors(errors);
  });

  test('коллекция сохраняется после перезагрузки; закрытый персонаж не запускается по data-char', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(gameUrl('sec-persist'));
    await page.evaluate((k) => localStorage.setItem(k, JSON.stringify(['lenin', 'borat'])), SECRETS_KEY);
    await page.reload();
    await expect(page.locator('.screen.select')).toBeVisible();
    await expect(page.locator('[data-testid="secrets-count"]')).toHaveText('2/9');
    await openSecrets(page);
    await expect(page.locator('.secret-card.is-open')).toHaveCount(2);
    await expect(page.locator('[data-testid="secret-card-lenin"]')).toContainText('Владимир Ленин');
    await expect(page.locator('[data-testid="secret-card-borat"]')).toContainText('Борат');
    await page.keyboard.press('Escape');
    // попытка выбрать закрытого (нет карточки в основной сетке)
    await expect(page.locator('.sel-card[data-char="stalin"]')).toHaveCount(0);
    await page.evaluate(() => window.__dictator.pick('stalin'));
    await expect(page.locator('.screen.select')).toBeVisible();
    await expect(page.locator('.screen.game')).toHaveCount(0);
    await expectNoErrors(errors);
  });

  test('8 переизбраний открывают всех 8 без дублей; 9-е — никого', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(freshUrl('sec-eight'));
    const result = await page.evaluate((k) => {
      const out = [];
      for (let i = 0; i < 9; i++) {
        // имитируем сохранение результата переизбрания: каждый раз чистим guard и вызываем finalizeEnding
        const a = window.__dictator;
        a.S.game = { charId: 'obama', seed: 'x', month: 49, phase: 'ended', stats: { treasury: 100, popularity: 50, stability: 50, economy: 50, wealth: 0, media: 50 }, counters: { promisesKept: 0, eventsSeen: 0, choices: 0 }, ending: { id: 'reelection', reason: 'r', result: { months: 49, score: 900 + i, grade: 'A', nickname: 'Обама X', stats: { treasury: 100, popularity: 50, stability: 50, economy: 50, wealth: 0, media: 50 }, counters: { promisesKept: 0, eventsSeen: 0, choices: 0 } } } };
        a.S.screen = 'ending'; a.S.scoreAddedFor = null; a.S.unlockedSecrets = [];
        // S.unlockedSecrets кэш мог устареть — refreshSecrets внутри finalizeEnding нет, но save.unlockRandomSecret читает storage
        localStorage.setItem(k, localStorage.getItem(k) || '[]');
        a.finalizeEnding();
        const un = JSON.parse(localStorage.getItem(k) || '[]');
        out.push(un.length);
      }
      return { counts: out, ids: JSON.parse(localStorage.getItem(k) || '[]') };
    }, SECRETS_KEY);
    // 5-я победа открывает ещё и супер-секретного Батьку: 1,2,3,4 → 6 (5-й секретный + batka) → 7 → 8 → 9 → 9
    expect(result.counts).toEqual([1, 2, 3, 4, 6, 7, 8, 9, 9]);
    expect(new Set(result.ids).size).toBe(9);
    expect(result.ids.slice().sort()).toEqual([...SECRET_CHARACTERS.map((c) => c.id), 'batka'].sort());
    await expectNoErrors(errors);
  });
});

test.describe('Супер-секретный Батька (5 побед)', () => {
  test('4 победы: Батька закрыт с прогрессом «4 из 5»; 5-я победа открывает его с попапом «БАТЬКА ДОПУЩЕН К УПРАВЛЕНИЮ!»', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`${DIST}?seed=batka-5&fresh=1&wins=4`);
    await page.waitForSelector('.sel-card');
    await expect(page.locator('[data-testid="secrets-count"]')).toHaveText('0/9');
    await openSecrets(page);
    await expect(page.locator('[data-testid="secret-card-batka"]')).toContainText('Победы: 4 из 5');
    await expect(page.locator('.secret-card.is-super.is-open')).toHaveCount(0);
    await page.keyboard.press('Escape');

    // 5-я победа: переизбрание
    await page.locator('.sel-card[data-char="shrek"]').click();
    await expect(page.locator('.screen.game')).toBeVisible({ timeout: 6000 });
    await dismissTutorial(page);
    await page.evaluate(() => {
      const a = window.__dictator;
      a.S.game.month = 48;
      Object.assign(a.S.game.stats, { popularity: 80, stability: 80, army: 60, media: 60, oligarchs: 55, bureaucracy: 55, treasury: 500 });
    });
    await page.locator('.option').first().click();
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    if (await page.locator('.ending-banner').count()) await page.locator('[data-action="to-ending"]').click();
    else await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('.screen.ending[data-ending="reelection"]')).toBeVisible();
    // попап именно Батьки (приоритетнее обычного секретного)
    await expect(page.locator('[data-testid="unlock-modal"][data-unlock-kind="batka"]')).toBeVisible();
    await expect(page.locator('[data-testid="unlock-modal"]')).toContainText('БАТЬКА ДОПУЩЕН К УПРАВЛЕНИЮ');
    await expect(page.locator('[data-testid="unlock-name"]')).toHaveText('Александр Лукашенко');
    const state = await page.evaluate((k) => ({ secrets: JSON.parse(localStorage.getItem(k) || '[]'), wins: JSON.parse(localStorage.getItem('dictator_ny_wins_v1') || '0') }), SECRETS_KEY);
    expect(state.wins).toBe(5);
    expect(state.secrets).toContain('batka');
    expect(state.secrets.length).toBe(2); // Батька + один случайный секретный за эту победу
    await page.screenshot({ path: 'docs/screenshots/e2e/batka-unlock-modal.png' });

    // повторный finalizeEnding не засчитывает победу дважды
    await page.evaluate(() => window.__dictator.finalizeEnding());
    const wins2 = await page.evaluate(() => JSON.parse(localStorage.getItem('dictator_ny_wins_v1') || '0'));
    expect(wins2).toBe(5);
    await page.locator('[data-testid="unlock-close"]').click();
    await page.locator('[data-action="to-select"]').click();
    await expect(page.locator('.screen.select')).toBeVisible();
    await expect(page.locator('[data-testid="secrets-count"]')).toHaveText('2/9');
    await openSecrets(page);
    await expect(page.locator('[data-testid="secret-card-batka"].is-open')).toHaveCount(1);
    await expect(page.locator('[data-testid="secret-card-batka"]')).toContainText('Александр Лукашенко');
    await page.screenshot({ path: 'docs/screenshots/e2e/batka-collection-desktop.png' });

    // запускаем Батьку из коллекции
    await page.locator('[data-testid="secret-card-batka"]').click();
    await expect(page.locator('.screen.game')).toBeVisible({ timeout: 6000 });
    await dismissTutorial(page);
    await expect(page.locator('.tb-ruler b')).toHaveText('Александр Лукашенко');
    await expect(page.locator('[data-testid="secret-badge"]')).toContainText(/супер-секретный/i);
    await expect(page.locator('[data-testid="meter"]')).toContainText('Картофель');
    await expect(page.locator('[data-testid="meter-value"]')).toHaveText('60%');
    await page.locator('[data-testid="ability-btn"]').click();
    await expect(page.locator('[data-testid="meter-value"]')).toHaveText('78%');
    await page.locator('.option').first().click();
    await expect(page.locator('[data-testid="outcome-card"]')).toBeVisible();
    await page.locator('[data-action="next-month"]').click();
    await expect(page.locator('[data-testid="event-card"]')).toBeVisible();
    const meter2 = await page.evaluate(() => window.__dictator.S.game.meters.potato);
    expect(meter2).toBeGreaterThanOrEqual(80); // 78 + 2/мес пассивно
    await page.screenshot({ path: 'docs/screenshots/e2e/batka-game.png' });
    await expectNoErrors(errors);
  });

  test('Батька не открывается за обычную победу, если побед меньше 5; счётчик побед сохраняется после reload', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`${DIST}?seed=batka-save&fresh=1&wins=2`);
    await page.waitForSelector('.sel-card');
    await page.reload();
    await expect(page.locator('.screen.select')).toBeVisible();
    await openSecrets(page);
    await expect(page.locator('[data-testid="secret-card-batka"]')).toContainText('Победы: 2 из 5');
    await expect(page.locator('.secret-card.is-super.is-open')).toHaveCount(0);
    await expectNoErrors(errors);
  });
});

const { defaultBrowserType, ...iPhone16PM } = devices['iPhone 16 Pro Max'];

test.describe('Секретные президенты на iPhone 16 Pro Max', () => {
  test.use(iPhone16PM);

  test('коллекция открывается, не вылезает по ширине, карточки ≥ 44px; секретный запускается тапом', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(unlockedUrl('sec-mob'));
    await expect(page.locator('[data-testid="secrets-count"]')).toHaveText('9/9');
    const selMetrics = await page.evaluate(() => ({ sh: document.scrollingElement.scrollHeight, ih: window.innerHeight, sw: document.scrollingElement.scrollWidth, iw: window.innerWidth }));
    expect(selMetrics.sh).toBeLessThanOrEqual(selMetrics.ih);
    expect(selMetrics.sw).toBeLessThanOrEqual(selMetrics.iw);
    await page.locator('[data-testid="open-secrets"]').tap();
    await expect(page.locator('[data-testid="secrets-modal"]')).toBeVisible();
    const m = await page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, iw: window.innerWidth }));
    expect(m.sw).toBeLessThanOrEqual(m.iw);
    const boxes = await page.locator('.secret-card').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height }; }));
    expect(boxes.length).toBe(9);
    for (const b of boxes) { expect(b.w).toBeGreaterThanOrEqual(44); expect(b.h).toBeGreaterThanOrEqual(44); }
    await page.screenshot({ path: 'docs/screenshots/iphone/secrets.png' });
    await page.locator('[data-testid="secret-card-cartman"]').tap();
    await expect(page.locator('.screen.game')).toBeVisible({ timeout: 6000 });
    const tut = page.locator('[data-testid="tutorial-go"]');
    if (await tut.count()) await tut.tap();
    await expect(page.locator('.tb-ruler b')).toHaveText('Эрик Картман');
    await page.screenshot({ path: 'docs/screenshots/iphone/secret-game.png' });
    await expectNoErrors(errors);
  });
});
