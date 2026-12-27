// Контроллер приложения: состояние UI, рендер, обработка действий, клавиатура, звук, сохранения.
import { CHARACTERS, CHAR_BY_ID } from '../data/characters.js';
import { ENDING_BY_ID } from '../data/endings.js';
import { t } from '../core/i18n.js';
import * as engine from '../core/engine.js';
import * as save from '../core/save.js';
import { AudioManager } from '../audio/manager.js';
import { renderSelect, plateInfo } from './select.js';
import { renderGame } from './game.js';
import { renderEnding } from './ending.js';
import { renderModal } from './modals.js';
import { esc } from './html.js';

const PICK_ANIMATION_MS = 380;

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
    unlockedSecrets: save.getUnlockedSecrets(storage), // открытые секретные президенты (коллекция)
    unlockChar: null, // персонаж, только что открытый за переизбрание (для попапа)
    unlockKey: null, // ключ финала, к которому относится попап открытия
  };
  audio.configure(S.settings);

  // ---------- утилиты ----------
  function refreshSaveInfo() {
    const g = save.loadGame(storage);
    S.saveInfo = g ? { month: g.month, charId: g.charId } : null;
  }

  function persist() {
    if (S.game && S.game.phase !== 'ended') save.saveGame(storage, S.game);
    save.saveSettings(storage, S.settings);
  }

  function refreshSecrets() {
    S.unlockedSecrets = save.getUnlockedSecrets(storage);
  }

  function toast(text, kind = 'info') {
    S.toast = { text, kind };
    render();
    clearTimeout(timers.toast);
    timers.toast = setTimeout(() => {
      S.toast = null;
      render();
    }, 2600);
  }

  function scrollTop() {
    try { window.scrollTo(0, 0); } catch { /* ignore */ }
  }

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

  function updatePlate(id) {
    if (S.screen !== 'select' || S.picking) return;
    S.plate = id;
    root.querySelectorAll('.sel-card').forEach((c) => c.classList.toggle('is-active', c.dataset.char === id));
    const info = root.querySelector('.plate-info');
    if (info) info.innerHTML = plateInfo(id);
  }

  // ---------- звук ----------
  function updateMusic() {
    if (S.screen !== 'game' || !S.game) return;
    const st = S.game;
    if (st.phase === 'ended') return;
    const id = (st.stats.stability < 30 || st.stats.popularity < 25) ? 'ambient_crisis' : 'ambient_calm';
    audio.playMusic(id);
  }

  function toggleMusic() {
    S.settings.musicOn = !S.settings.musicOn;
    audio.configure(S.settings);
    if (S.settings.musicOn && S.screen === 'game') updateMusic();
    persist();
    toast(t(S.settings.musicOn ? 'toast.musicOn' : 'toast.musicOff'));
  }

  function toggleSfx() {
    S.settings.sfxOn = !S.settings.sfxOn;
    audio.configure(S.settings);
    persist();
    toast(t(S.settings.sfxOn ? 'toast.sfxOn' : 'toast.sfxOff'));
  }

  // ---------- выбор персонажа ----------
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

  function continueGame() {
    const g = save.loadGame(storage);
    if (!g) { toast('Сохранение не найдено', 'error'); return; }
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

  function finalizeEnding() {
    const st = S.game;
    if (!st || !st.ending) return;
    const res = st.ending.result;
    const key = `${st.ending.id}:${res.months}:${res.score}:${res.grade}`;
    let unlockedNew = null;
    const wasUnlockOpen = S.modal === 'unlock' && S.unlockKey === key && !!S.unlockChar;
    if (S.scoreAddedFor !== key) {
      const entry = {
        key,
        nickname: res.nickname,
        charId: st.charId,
        charName: CHAR_BY_ID[st.charId].name,
        months: res.months,
        score: res.score,
        grade: res.grade,
        endingId: st.ending.id,
      };
      S.scores = save.addScore(storage, entry);
      S.scoreAddedFor = key;
      S.newScoreKey = key;
      // Успешное переизбрание открывает ровно одного случайного ещё закрытого секретного президента
      if (st.ending.id === 'reelection') {
        unlockedNew = save.unlockRandomSecret(storage);
        refreshSecrets();
      }
    }
    save.clearSave(storage);
    refreshSaveInfo();
    S.screen = 'ending';
    S.modal = null;
    S.moreOpen = false;
    S.abilityNote = null;
    S.endingShown = true;
    if (unlockedNew) { S.unlockChar = unlockedNew; S.unlockKey = key; S.modal = 'unlock'; }
    else if (wasUnlockOpen) { S.modal = 'unlock'; }
    else { S.unlockChar = null; S.unlockKey = null; }
    const def = ENDING_BY_ID[st.ending.id];
    // Дань оригиналу: печальный финал (переворот, революция, импичмент, банкротство) — Похоронный марш Шопена
    const musicId = def && def.tone === 'bad' ? 'tribute_funeral' : (def && def.music);
    if (musicId) audio.playMusic(musicId, { cutSfx: true }); // финальная тема прерывает джингл исхода
    render();
    scrollTop();
  }

  // ---------- действия ----------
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
      case 'unlock-close': S.modal = null; S.unlockChar = null; render(); break;
      case 'continue': continueGame(); break;
      case 'choose': choose(Number(el.dataset.idx)); break;
      case 'next-month': nextMonth(); break;
      case 'to-ending': finalizeEnding(); break;
      case 'ability': useAbility(); break;
      case 'toggle-more': S.moreOpen = !S.moreOpen; render(); break;
      case 'toggle-music': toggleMusic(); break;
      case 'toggle-sfx': toggleSfx(); break;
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
      case 'set-locale':
        if (el.dataset.locale === 'ru') { S.modal = null; render(); }
        break;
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

  function onClick(e) {
    audio.unlock(); // первый жест разблокирует звук (в т.ч. отложенную после перезагрузки музыку)
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const action = el.dataset.action;
    handleAction(action, el, e);
  }

  function onMouseOver(e) {
    if (S.screen !== 'select' || S.picking) return;
    const card = e.target.closest('.sel-card');
    if (card) updatePlate(card.dataset.char);
  }

  function onFocusIn(e) {
    if (S.screen !== 'select' || S.picking) return;
    const card = e.target.closest('.sel-card');
    if (card) updatePlate(card.dataset.char);
  }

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
        if (idx < 0) idx = 0;
        else {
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

  // Первый жест на экране выбора разблокирует звук и запускает вступление — My Bonnie (дань оригиналу)
  function onPointerDown() {
    if (S.screen === 'select' && !S.picking) {
      audio.unlock();
      if (!audio.currentMusicId) audio.playMusic('tribute_bonnie');
    }
  }

  root.addEventListener('click', onClick);
  root.addEventListener('pointerdown', onPointerDown);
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
    destroy() {
      root.removeEventListener('click', onClick);
      root.removeEventListener('pointerdown', onPointerDown);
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
