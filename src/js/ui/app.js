// Контроллер приложения: состояние UI, рендер, обработка действий, клавиатура, звук, сохранения.
import { CHARACTERS, CHAR_BY_ID } from '../data/characters.js';
import { ENDING_BY_ID } from '../data/endings.js';
import { t, setLocale, getLocale, LOCALES } from '../core/i18n.js';
import { localizedChar } from '../core/content.js';
import * as engine from '../core/engine.js';
import * as save from '../core/save.js';
import { requestForeignAid } from '../core/aid.js';
import { fmtMoney } from '../core/format.js';
import { AudioManager } from '../audio/manager.js';
import { renderSelect, plateInfo } from './select.js';
import { renderGame } from './game.js';
import { renderEnding } from './ending.js';
import { renderModal } from './modals.js';
import { esc } from './html.js';

// Длительность анимации «выбор персонажа» (мс) — за это время карточка подсвечивается, потом старт партии
const PICK_ANIMATION_MS = 380;

/**
 * Factory контроллера приложения — ядро UI-слоя.
 * Держит всё состояние экрана (S), рендерит HTML в root, разбирает клики/клавиатуру
 * через делегирование (data-action), управляет звуком (AudioManager), сохранениями
 * (core/save: партия, настройки, рекорды, коллекция секретов) и модалками.
 * @param {HTMLElement} root DOM-узел для монтирования (обычно #app)
 * @param {object} [opts] { storage — хранилище (по умолчанию localStorage),
 *                          audio — плеер (по умолчанию новый AudioManager),
 *                          seed — детерминированный seed партии }
 * @returns {object} api: { S, audio, render, pick, startNewGame, ..., destroy } —
 *   используется тестами и main.js; destroy снимает все слушатели.
 * Побочные эффекты: подписка на события, запись в localStorage, звук, таймеры.
 */
export function createApp(root, opts = {}) {
  const storage = opts.storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  const audio = opts.audio ?? new AudioManager({ settings: save.loadSettings(storage) });
  const timers = { pick: null, toast: null };

  const S = {
    screen: 'select', // select | game | ending
    game: null,
    settings: save.loadSettings(storage),
    moreOpen: false,
    modal: null, // null | menu | settings | confirm
    confirmKind: null, // resign | escape | reset
    plate: null,
    picking: null,
    toast: null,
    saveInfo: null,
    scores: [],
    newScoreKey: null,
    scoreAddedFor: null,
    endingShown: false,
    abilityNote: null,
    gameCounter: 0,
    kbdIdx: 0, // подсвеченный клавиатурой вариант ответа (стрелки ↑↓)
    unlockedSecrets: save.getUnlockedSecrets(storage), // открытые секретные президенты (коллекция: 8 + Батька)
    wins: save.getWins(storage), // успешных перевыборов накоплено (5 → открывается супер-секретный Батька)
    unlockChar: null, // персонаж, только что открытый за переизбрание (для попапа)
    unlockKind: null, // 'secret' | 'batka' — какой попап показать
    unlockKey: null, // ключ финала, к которому относится попап открытия
  };
  // Язык интерфейса и контента: из настроек (или принудительно из ?lang=...), до первого рендера
  const initialLocale = [...LOCALES].includes(opts.locale) ? opts.locale : (LOCALES.includes(S.settings.locale) ? S.settings.locale : 'ru');
  S.settings.locale = initialLocale;
  setLocale(initialLocale);
  if (opts.locale && LOCALES.includes(opts.locale)) save.saveSettings(storage, S.settings); // ?lang=… запоминаем
  audio.configure(S.settings);

  // ---------- утилиты ----------
  // Перечитывает инфо о сохранении партии (месяц/персонаж) — для кнопки «Продолжить» на экране выбора
  function refreshSaveInfo() {
    const g = save.loadGame(storage);
    S.saveInfo = g ? { month: g.month, charId: g.charId } : null;
  }

  // Persist: пишет партию (кроме завершённой) и настройки в localStorage
  function persist() {
    if (S.game && S.game.phase !== 'ended') save.saveGame(storage, S.game);
    save.saveSettings(storage, S.settings);
  }

  // Синхронизирует список открытых секретных персонажей из хранилища
  function refreshSecrets() {
    S.unlockedSecrets = save.getUnlockedSecrets(storage);
    S.wins = save.getWins(storage);
  }

  // Всплывающее сообщение на 2.6 с (kind: 'info' | 'error'); рендерит и убирает само через таймер
  function toast(text, kind = 'info') {
    S.toast = { text, kind };
    render();
    clearTimeout(timers.toast);
    timers.toast = setTimeout(() => {
      S.toast = null;
      render();
    }, 2600);
  }

  // Прокрутка наверх после смены экрана (карточка события всегда в зоне видимости)
  function scrollTop() {
    try { window.scrollTo(0, 0); } catch { /* ignore */ }
  }

  // Полная перерисовка: выбирает шаблон экрана по S.screen, добавляет модалку и тост,
  // заменяет innerHTML целиком и обновляет клавиатурную подсветку
  function render() {
    let html = '';
    if (S.screen === 'select') html = renderSelect(S);
    else if (S.screen === 'game' && S.game) html = renderGame(S);
    else if (S.screen === 'ending' && S.game && S.game.ending) html = renderEnding(S);
    html += renderModal(S);
    if (S.toast) html += `<div class="toast${S.toast.kind === 'error' ? ' is-error' : ''}" role="status" data-testid="toast">${esc(S.toast.text)}</div>`;
    root.innerHTML = html;
    syncKbdHighlight();
  }

  // Подсветка клавиатурного выбора: в фазе события — вариант ответа, в фазе исхода — основная кнопка
  function syncKbdHighlight() {
    if (S.screen !== 'game' || !S.game) return;
    const st = S.game;
    if (st.phase === 'event') {
      const opts = Array.from(root.querySelectorAll('.option'));
      if (!opts.length) return;
      if (!(S.kbdIdx >= 0) || S.kbdIdx >= opts.length) S.kbdIdx = 0;
      opts.forEach((el, i) => el.classList.toggle('is-kbd', i === S.kbdIdx));
    } else {
      const primary = root.querySelector('.outcome-actions .btn-primary');
      if (primary) primary.classList.add('is-kbd');
    }
  }

  // Точечное обновление «тарелки» под сеткой выбора без полного рендера:
  // подсветка карточки + имя/слоган наведённого персонажа (игнорируется во время анимации выбора)
  function updatePlate(id) {
    if (S.screen !== 'select' || S.picking) return;
    S.plate = id;
    root.querySelectorAll('.sel-card').forEach((c) => c.classList.toggle('is-active', c.dataset.char === id));
    const info = root.querySelector('.plate-info');
    if (info) info.innerHTML = plateInfo(id);
  }

  // ---------- звук ----------
  // Фоновая музыка игрового экрана: при низких стабильности/популярности — тревожный эмбиент,
  // иначе спокойный. Молчит вне игры и на завершённой партии (финал ставит свою тему)
  function updateMusic() {
    if (S.screen !== 'game' || !S.game) return;
    const st = S.game;
    if (st.phase === 'ended') return;
    const id = (st.stats.stability < 30 || st.stats.popularity < 25) ? 'ambient_crisis' : 'ambient_calm';
    audio.playMusic(id);
  }

  // Переключатель фоновой музыки: меняет настройку, применяет к плееру, сохраняет и сообщает тостом
  function toggleMusic() {
    S.settings.musicOn = !S.settings.musicOn;
    audio.configure(S.settings);
    if (S.settings.musicOn && S.screen === 'game') updateMusic();
    persist();
    toast(t(S.settings.musicOn ? 'toast.musicOn' : 'toast.musicOff'));
  }

  // То же для звуковых эффектов (джинглы)
  function toggleSfx() {
    S.settings.sfxOn = !S.settings.sfxOn;
    audio.configure(S.settings);
    persist();
    toast(t(S.settings.sfxOn ? 'toast.sfxOn' : 'toast.sfxOff'));
  }

  // ---------- выбор персонажа ----------
  /**
   * Выбрать президента: 'random' подменяется случайным из CHARACTERS; секретные
   * доступны только если открыты в коллекции. Ставит анимацию выбора (PICK_ANIMATION_MS)
   * и через таймер запускает startNewGame. side-эффекты: звук (разблокировка + джингл), рендер.
   */
  function pick(charId) {
    if (S.picking) return;
    let id = charId;
    if (id === 'random') {
      const arr = CHARACTERS;
      id = arr[Math.floor(Math.random() * arr.length)].id;
    }
    const ch = CHAR_BY_ID[id];
    if (!ch) return;
    // секретный президент доступен только после открытия в коллекции
    if (ch.secret && !S.unlockedSecrets.includes(id)) return;
    S.picking = charId;
    S.plate = charId;
    render();
    audio.unlock();
    audio.playSfx('select_char');
    clearTimeout(timers.pick);
    timers.pick = setTimeout(() => {
      S.picking = null;
      startNewGame(id);
    }, PICK_ANIMATION_MS);
  }

  /**
   * Начать новую партию за персонажа charId: создаёт игру через engine (seed детерминирован
   * из opts.seed, иначе из времени), сбрасывает UI-флаги, может показать туториал (первый раз),
   * пишет сохранение, ставит инаугурационный трек и рендерит игровой экран.
   */
  function startNewGame(charId) {
    const ch = CHAR_BY_ID[charId];
    if (!ch) return;
    S.gameCounter += 1;
    const seed = opts.seed != null
      ? `${opts.seed}:${charId}:${S.gameCounter}`
      : `${Date.now()}:${Math.floor(Math.random() * 1e9)}`;
    S.game = engine.startGame(charId, seed);
    S.screen = 'game';
    S.moreOpen = false;
    // Короткая памятка «Как играть» после выбора президента — один раз (потом доступна из меню ≡)
    S.modal = S.settings.tutorialSeen ? null : 'tutorial';
    S.confirmKind = null;
    S.endingShown = false;
    S.abilityNote = null;
    S.newScoreKey = null;
    S.scoreAddedFor = null;
    S.unlockChar = null;
    S.kbdIdx = 0;
    persist();
    audio.unlock();
    // Дань оригиналу: инаугурация — My Bonnie Lies Over the Ocean; со 2-го месяца — фоновый эмбиент
    audio.playMusic('tribute_bonnie');
    render();
    scrollTop();
  }

  // Продолжить сохранённую партию: грузит из localStorage, сбрасывает модалки/флаги,
  // восстанавливает фоновую музыку по текущим показателям
  function continueGame() {
    const g = save.loadGame(storage);
    if (!g) { toast(t('toast.saveNotFound'), 'error'); return; }
    S.game = g;
    S.screen = 'game';
    S.modal = null;
    S.moreOpen = false;
    S.endingShown = false;
    S.abilityNote = null;
    S.kbdIdx = 0;
    audio.unlock();
    updateMusic();
    render();
    scrollTop();
  }

  // ---------- игровой цикл ----------
  /**
   * Выбрать вариант ответа idx в фазе события: передаёт в engine.chooseOption (меняет
   * состояние партии: дельты, лента, outcome/ending), подбирает джингл (финальная тема /
   * дань-гимн при помощи США или «восточного блока» / указ), сохраняет и рендерит.
   */
  function choose(idx) {
    const st = S.game;
    if (!st || st.phase !== 'event') return;
    const out = engine.chooseOption(st, idx);
    if (!out) return;
    S.moreOpen = false;
    S.abilityNote = null;
    S.kbdIdx = 0;
    audio.unlock();
    if (out.endingId) {
      const def = ENDING_BY_ID[out.endingId];
      if (def && def.music) audio.playSfx(def.music);
    } else if ((out.deltas.usa || 0) >= 5) {
      audio.playSfx('tribute_anthem'); // дань оригиналу: помощь США
    } else if ((out.deltas.china || 0) >= 5) {
      audio.playSfx('tribute_volga'); // дань оригиналу: помощь «восточного блока»
    } else {
      audio.playSfx('decree_sign');
    }
    persist();
    render();
  }

  /**
   * Перейти к следующему месяцу (фаза исхода): engine.nextMonth считает экономику,
   * прогресс угроз и новое событие. Если партия закончилась без готового исхода —
   * сразу финализирует концовку; иначе обновляет музыку, сохраняет и рендерит.
   */
  function nextMonth() {
    const st = S.game;
    if (!st || st.phase !== 'outcome') return;
    engine.nextMonth(st);
    S.abilityNote = null;
    S.moreOpen = false;
    S.kbdIdx = 0;
    if (st.phase === 'ended' && !st.outcome) {
      finalizeEnding();
      return;
    }
    updateMusic();
    persist();
    render();
    scrollTop();
  }

  /**
   * Использовать способность персонажа: engine.useAbility (проверяет кулдаун и фазу).
   * Отказ — тост с причиной; если способность привела к концовке — финализируем;
   * иначе звучит персональная тема, результат показываем тостом (карточка не сдвигается)
   * и пишем в ленту. side-эффекты: звук, persist.
   */
  function useAbility() {
    const st = S.game;
    if (!st) return;
    const r = engine.useAbility(st);
    if (!r.ok) { toast(r.reason, 'error'); return; }
    audio.unlock();
    if (r.endingId) {
      const def = ENDING_BY_ID[r.endingId];
      if (def && def.music) audio.playSfx(def.music);
      finalizeEnding();
      return;
    }
    // Фирменный момент: при использовании способности звучит персональная тема персонажа.
    // Результат показываем тостом (не сдвигая карточку) и пишем в ленту.
    audio.playSfx(CHAR_BY_ID[st.charId].theme);
    persist();
    toast(`${r.name}: ${r.text}`);
  }

  /**
   * Завершить партию и показать экран финала:
   *  1. строит ключ результата (ид концовки:месяцы:очки:оценка) — защита от двойного
   *     добавления рекорда при повторных вызовах (scoreAddedFor);
   *  2. при первом добавлении пишет рекорд (save.addScore) и, если это переизбрание,
   *     открывает одного случайного ещё закрытого секретного президента (скрытая коллекция);
   *  3. стирает сохранение партии, переключает экран на 'ending', может показать
   *     модалку «НОВЫЙ ПЕРСОНАЖ ОТКРЫТ!»;
   *  4. ставит финальную музыку (плохие концовки — Похоронный марш, обрывая джингл).
   */
  function finalizeEnding() {
    const st = S.game;
    if (!st || !st.ending) return;
    const res = st.ending.result;
    const key = `${st.ending.id}:${res.months}:${res.score}:${res.grade}`;
    let unlockedNew = null;
    let unlockedKind = null;
    let unlockedBatka = false;
    const wasUnlockOpen = S.modal === 'unlock' && S.unlockKey === key && !!S.unlockChar;
    if (S.scoreAddedFor !== key) {
      const entry = {
        key,
        nickname: res.nickname,
        charId: st.charId,
        charName: localizedChar(CHAR_BY_ID[st.charId]).name,
        months: res.months,
        score: res.score,
        grade: res.grade,
        endingId: st.ending.id,
      };
      S.scores = save.addScore(storage, entry);
      S.scoreAddedFor = key;
      S.newScoreKey = key;
      // Победа на перевыборах (обычная или «Картофельная держава»): +1 к счётчику побед.
      // 5-я победа открывает супер-секретного Батьку (навсегда), и каждое переизбрание —
      // ровно одного случайного ещё закрытого секретного президента.
      if (engine.isElectionWin(st.ending.id)) {
        S.wins = save.addWin(storage);
        if (S.wins >= save.BATKA_WINS_REQUIRED) {
          if (save.unlockSuperSecret(storage)) unlockedBatka = true;
        }
        const newly = save.unlockRandomSecret(storage);
        refreshSecrets();
        if (unlockedBatka) { unlockedNew = 'batka'; unlockedKind = 'batka'; }
        else if (newly) { unlockedNew = newly; unlockedKind = 'secret'; }
      }
    }
    save.clearSave(storage);
    refreshSaveInfo();
    S.screen = 'ending';
    S.modal = null;
    S.moreOpen = false;
    S.abilityNote = null;
    S.endingShown = true;
    if (unlockedNew) { S.unlockChar = unlockedNew; S.unlockKind = unlockedKind; S.unlockKey = key; S.modal = 'unlock'; }
    else if (wasUnlockOpen) { S.modal = 'unlock'; }
    else { S.unlockChar = null; S.unlockKind = null; S.unlockKey = null; }
    const def = ENDING_BY_ID[st.ending.id];
    // Дань оригиналу: печальный финал (переворот, революция, импичмент, банкротство) — Похоронный марш Шопена
    const musicId = def && def.tone === 'bad' ? 'tribute_funeral' : (def && def.music);
    if (musicId) audio.playMusic(musicId, { cutSfx: true }); // финальная тема прерывает джингл исхода
    // Торжественная фанфара открытия Батьки (single-melody: ставит финальную музыку на паузу и возвращает её)
    if (unlockedBatka) audio.playSfx('fanfare_batka');
    render();
    scrollTop();
  }

  // ---------- действия ----------
  /**
   * Центральный диспетчер UI-действий: все кнопки/элементы размечены data-action,
   * сюда приходит (action, элемент, исходное событие). Мутирует S, при необходимости
   * дёргает engine/save/audio и рендерит. Неизвестные действия игнорируются.
   */
  function handleAction(action, el, e) {
    switch (action) {
      case 'pick-char': pick(el.dataset.char); break;
      case 'open-secrets': refreshSecrets(); S.modal = 'secrets'; render(); break;
      case 'pick-secret': {
        const sid = el.dataset.char;
        if (!sid || !S.unlockedSecrets.includes(sid)) break;
        S.modal = null;
        pick(sid);
        break;
      }
      case 'unlock-close': S.modal = null; S.unlockChar = null; S.unlockKind = null; render(); break;
      case 'continue': continueGame(); break;
      case 'choose': choose(Number(el.dataset.idx)); break;
      case 'next-month': nextMonth(); break;
      case 'to-ending': finalizeEnding(); break;
      case 'ability': useAbility(); break;
      case 'toggle-more': S.moreOpen = !S.moreOpen; render(); break;
      case 'toggle-music': toggleMusic(); break;
      case 'toggle-sfx': toggleSfx(); break;
      case 'test-sound': audio.unlock(); audio.playSfx('select_char'); toast(t('toast.soundTest')); break;
      case 'open-menu': S.modal = 'menu'; render(); break;
      case 'open-settings': S.modal = 'settings'; render(); break;
      case 'modal-close': S.modal = null; S.confirmKind = null; render(); break;
      case 'tutorial-close':
        S.settings.tutorialSeen = true;
        save.saveSettings(storage, S.settings);
        S.modal = null;
        render();
        break;
      case 'menu-tutorial': S.modal = 'tutorial'; render(); break;
      case 'modal-backdrop':
        if (e.target === el) { S.modal = null; S.confirmKind = null; render(); }
        break;
      case 'menu-resume': S.modal = null; render(); break;
      case 'menu-settings': S.modal = 'settings'; render(); break;
      case 'menu-newgame':
        S.modal = null; S.game = null; S.screen = 'select'; S.plate = null; refreshSecrets();
        refreshSaveInfo(); audio.stopMusic(); audio.unlock(); audio.playMusic('tribute_bonnie', { cutSfx: true }); render(); break;
      case 'menu-ambition': S.modal = 'confirm'; S.confirmKind = 'ambition'; render(); break;
      case 'menu-foreign-aid': {
        const r = requestForeignAid(S.game);
        if (!r.ok) { toast(r.reason, 'error'); break; }
        audio.unlock();
        audio.playSfx(r.success ? 'money_gain' : 'crisis_economic');
        S.modal = 'menu';
        persist();
        toast(r.success
          ? t('toast.aidReceived', { amount: fmtMoney(r.amount), partner: t('aid.partner.' + r.partner) })
          : t('toast.aidRefused', { partner: t('aid.partner.' + r.partner) }));
        break;
      }
      case 'menu-hire-guard': {
        const r = engine.hireGuard(S.game);
        if (!r.ok) { toast(r.reason, 'error'); break; }
        audio.unlock();
        audio.playSfx('money_gain');
        S.modal = 'menu';
        persist();
        toast(t('toast.guardHired'));
        break;
      }
      case 'menu-buy-helicopter': {
        const r = engine.buyHelicopter(S.game);
        if (!r.ok) { toast(r.reason, 'error'); break; }
        audio.unlock();
        audio.playSfx('crisis_escape');
        S.modal = 'menu';
        persist();
        toast(t('toast.helicopterBought'));
        break;
      }
      case 'menu-resign': S.modal = 'confirm'; S.confirmKind = 'resign'; render(); break;
      case 'menu-escape': S.modal = 'confirm'; S.confirmKind = 'escape'; render(); break;
      case 'settings-reset-save': S.modal = 'confirm'; S.confirmKind = 'reset'; render(); break;
      case 'settings-music-toggle':
        S.settings.musicOn = !S.settings.musicOn;
        audio.configure(S.settings); persist(); render(); break;
      case 'settings-sfx-toggle':
        S.settings.sfxOn = !S.settings.sfxOn;
        audio.configure(S.settings); persist(); render(); break;
      case 'set-locale': {
        // Переключение языка на лету: меняем локаль, запоминаем в настройках и перерисовываем экран
        const loc = el.dataset.locale;
        if (LOCALES.includes(loc)) {
          setLocale(loc);
          S.settings.locale = loc;
          save.saveSettings(storage, S.settings);
          render();
        }
        break;
      }
      case 'confirm-cancel':
        S.modal = (S.screen === 'game' && S.confirmKind !== 'reset') ? 'menu' : null;
        S.confirmKind = null; render(); break;
      case 'confirm-yes': {
        const kind = S.confirmKind;
        S.confirmKind = null;
        if (kind === 'resign' || kind === 'escape' || kind === 'ambition') {
          if (kind === 'resign') engine.resign(S.game);
          else if (kind === 'escape') engine.escape(S.game);
          else engine.retireOnTop(S.game);
          finalizeEnding();
        } else if (kind === 'reset') {
          save.resetAll(storage);
          S.scores = []; S.saveInfo = null; S.newScoreKey = null;
          S.modal = null;
          // не вызываем persist(): он бы заново записал текущую партию в сохранение
          save.saveSettings(storage, S.settings);
          toast(t('confirm.reset'));
        }
        break;
      }
      case 'restart-same': {
        const id = S.game ? S.game.charId : null;
        if (id) startNewGame(id);
        break;
      }
      case 'to-select':
        S.game = null; S.screen = 'select'; S.plate = null; S.modal = null; refreshSecrets();
        refreshSaveInfo(); audio.stopMusic(); audio.unlock(); audio.playMusic('tribute_bonnie', { cutSfx: true }); render(); break;
      default: break;
    }
  }

  /**
   * Делегированный обработчик кликов: ищет ближайшего предка с data-action,
   * пропускает disabled-кнопки и передаёт управление handleAction.
   * Первый жест также разблокирует WebAudio (политика браузеров).
   */
  function onClick(e) {
    audio.unlock(); // первый жест разблокирует звук (в т.ч. отложенную после перезагрузки музыку)
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const action = el.dataset.action;
    handleAction(action, el, e);
  }

  // Наведение мышью на карточку выбора — обновить «тарелку» с именем/слоганом
  function onMouseOver(e) {
    if (S.screen !== 'select' || S.picking) return;
    const card = e.target.closest('.sel-card');
    if (card) updatePlate(card.dataset.char);
  }

  // Фокус с клавиатуры (Tab) на карточке выбора — то же обновление «тарелки»
  function onFocusIn(e) {
    if (S.screen !== 'select' || S.picking) return;
    const card = e.target.closest('.sel-card');
    if (card) updatePlate(card.dataset.char);
  }

  // Ползунки громкости в настройках (data-setting): нормализует 0–100 → 0–1,
  // применяет к плееру и сразу сохраняет настройки
  function onInput(e) {
    const el = e.target.closest('[data-setting]');
    if (!el) return;
    const key = el.dataset.setting;
    if (key === 'musicVolume' || key === 'sfxVolume') {
      S.settings[key] = Math.max(0, Math.min(1, Number(el.value) / 100));
      audio.configure(S.settings);
      save.saveSettings(storage, S.settings);
    }
  }

  // Глобальный обработчик клавиатуры (слушает document):
  //  — Escape: закрыть модалку (подтверждение возвращает в меню);
  //  — экран выбора: стрелки ходят по сетке 4×4 с заворачиванием, Enter/Пробел — выбрать;
  //  — экран игры: ↑/↓ — варианты ответа по кругу, 1/2/3 — прямой выбор,
  //    Enter/Пробел — подтвердить (но не мешаем «родному» клику, если фокус на другой кнопке).
  function onKeyDown(e) {
    audio.unlock();
    if (e.key === 'Escape') {
      if (S.modal) {
        S.modal = S.confirmKind ? 'menu' : null;
        S.confirmKind = null;
        render();
      }
      return;
    }
    if (S.modal) return;
    if (S.screen === 'select') {
      const ids = [...CHARACTERS.map((c) => c.id), 'random'];
      if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        let idx = S.plate ? ids.indexOf(S.plate) : -1;
        if (idx < 0) idx = 0; // ничего не подсвечено — старт с первой ячейки
        else {
          // движение по сетке 4×4: строка/столбец с заворачиванием по кругу
          const row = Math.floor(idx / 4), col = idx % 4;
          if (e.key === 'ArrowRight') idx = row * 4 + (col + 1) % 4;
          if (e.key === 'ArrowLeft') idx = row * 4 + (col + 3) % 4;
          if (e.key === 'ArrowDown') idx = ((row + 1) % 4) * 4 + col;
          if (e.key === 'ArrowUp') idx = ((row + 3) % 4) * 4 + col;
        }
        updatePlate(ids[idx]);
        const card = root.querySelector(`.sel-card[data-char="${ids[idx]}"]`);
        if (card) card.focus();
      } else if ((e.key === 'Enter' || e.key === ' ') && S.plate && !S.picking) {
        e.preventDefault();
        pick(S.plate);
      }
      return;
    }
    if (S.screen === 'game' && S.game) {
      const st = S.game;
      const active = document.activeElement;
      const activeIsButton = !!(active && active.tagName === 'BUTTON' && root.contains(active));
      const activeIsOption = activeIsButton && active.classList.contains('option');

      // Стрелки ↑/↓ — навигация по вариантам ответа (по кругу), фокус и подсветка переезжают вместе с выбором
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && st.phase === 'event') {
        const opts = Array.from(root.querySelectorAll('.option'));
        if (!opts.length) return;
        e.preventDefault();
        const cur = (S.kbdIdx >= 0 && S.kbdIdx < opts.length) ? S.kbdIdx : 0;
        const next = e.key === 'ArrowDown' ? (cur + 1) % opts.length : (cur + opts.length - 1) % opts.length;
        S.kbdIdx = next;
        opts.forEach((el, i) => el.classList.toggle('is-kbd', i === next));
        opts[next].focus();
        return;
      }

      // Enter / Пробел — подтвердить выбор: вариант ответа в фазе события или «Следующий месяц» в исходе.
      // Если фокус стоит на другой кнопке (способность, «Ещё», меню, ссылки) — не мешаем её родному клику.
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        if (st.phase === 'event') {
          if (activeIsButton && !activeIsOption) return;
          e.preventDefault();
          choose(S.kbdIdx || 0);
          return;
        }
        if (st.phase === 'outcome') {
          if (activeIsButton) return;
          e.preventDefault();
          const primary = root.querySelector('.outcome-actions .btn-primary');
          if (primary) primary.click();
          return;
        }
      }

      if (st.phase === 'event' && ['1', '2', '3'].includes(e.key)) {
        e.preventDefault();
        choose(Number(e.key) - 1);
      }
    }
  }

  // Жест пользователя (pointerdown/touchstart/touchend) разблокирует звук на iOS Safari:
  // AudioContext создаётся/возобновляется строго внутри обработчика касания.
  // На экране выбора первый жест ещё и запускает вступление — My Bonnie (дань оригиналу).
  function onPointerDown() {
    audio.unlock();
    if (S.screen === 'select' && !S.picking) {
      if (!audio.currentMusicId) audio.playMusic('tribute_bonnie');
    }
  }
  function onTouchGesture() {
    audio.unlock(); // touchstart/touchend — основной жест для WebAudio в iOS Safari
  }

  root.addEventListener('click', onClick);
  root.addEventListener('pointerdown', onPointerDown);
  root.addEventListener('touchstart', onTouchGesture, { passive: true });
  root.addEventListener('touchend', onTouchGesture, { passive: true });
  root.addEventListener('mouseover', onMouseOver);
  root.addEventListener('focusin', onFocusIn);
  root.addEventListener('input', onInput);
  document.addEventListener('keydown', onKeyDown);

  refreshSaveInfo();
  S.scores = save.getScores(storage);

  // Перезагрузка страницы не выбрасывает на выбор президента: если есть валидное сохранение —
  // сразу продолжаем партию с сохранённого месяца (незавершённую игру).
  if (S.saveInfo) {
    const g = save.loadGame(storage);
    if (g && g.phase !== 'ended') {
      S.game = g;
      S.screen = 'game';
      S.kbdIdx = 0;
      if (!S.settings.tutorialSeen) S.modal = 'tutorial';
      updateMusic(); // заиграет после первого жеста (AudioContext ждёт разблокировки)
    }
  }
  render();

  // Публичный API контроллера: состояние и методы — для тестов и main.js (?start=...)
  const api = {
    S,
    audio,
    render,
    pick,
    startNewGame,
    continueGame,
    choose,
    nextMonth,
    useAbility,
    finalizeEnding,
    refreshSaveInfo,
    currentEvent: () => (S.game ? engine.currentEvent(S.game) : null),
    // Отписка от всех слушателей и очистка таймеров — для тестов/размонтирования
    destroy() {
      root.removeEventListener('click', onClick);
      root.removeEventListener('pointerdown', onPointerDown);
      root.removeEventListener('touchstart', onTouchGesture);
      root.removeEventListener('touchend', onTouchGesture);
      root.removeEventListener('mouseover', onMouseOver);
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('input', onInput);
      document.removeEventListener('keydown', onKeyDown);
      clearTimeout(timers.pick);
      clearTimeout(timers.toast);
    },
  };
  return api;
}
