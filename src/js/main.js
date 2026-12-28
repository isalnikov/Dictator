// Точка входа игры: читает параметры URL, настраивает иконки, монтирует приложение в #app.
// Поддерживаемые query-параметры (отладка/тесты):
//   ?fresh          — очистить localStorage перед стартом;
//   ?unlock=all|id1,id2 — дописать id'ы в коллекцию секретных президентов;
//   ?seed=...       — детерминированный ГСД для партии;
//   ?start=<charId> — сразу начать игру за указанного персонажа.
// Экспорт { app } нужен тестам (доступ к состоянию и методам контроллера).
import { createApp } from './ui/app.js';
import { ART } from './data/art.js';
import { COLLECTIBLE_IDS } from './data/characters.js';
import { getUnlockedSecrets, saveUnlockedSecrets, setWins, unlockSuperSecret } from './core/save.js';

const root = typeof document !== 'undefined' ? document.getElementById('app') : null;
const qp0 = typeof location !== 'undefined' && location.search ? new URLSearchParams(location.search) : null;
if (qp0 && qp0.get('fresh')) { try { localStorage.clear(); } catch { /* ignore */ } }
// Тестовый/отладочный доступ к коллекции: ?unlock=all | id1,id2 (добавляет к уже открытым; 'batka' — супер-секретный)
if (qp0 && qp0.get('unlock')) {
  try {
    const raw = qp0.get('unlock');
    const all = raw === 'all';
    const ids = all ? COLLECTIBLE_IDS : raw.split(',').map((x) => x.trim()).filter((id) => COLLECTIBLE_IDS.includes(id));
    saveUnlockedSecrets(localStorage, [...new Set([...getUnlockedSecrets(localStorage), ...ids])]);
    if (all || ids.includes('batka')) { unlockSuperSecret(localStorage); setWins(localStorage, Math.max(5, Number(qp0.get('wins')) || 0)); }
  } catch { /* ignore */ }
}
// Тестовый параметр ?wins=N — задать счётчик побед на перевыборах (для проверки открытия Батьки)
if (qp0 && qp0.get('wins') != null && qp0.get('wins') !== '') {
  try { setWins(localStorage, Number(qp0.get('wins'))); } catch { /* ignore */ }
}

// Favicon и иконка для домашнего экрана iPhone — банановый флаг Республики Ритимбания
if (typeof document !== 'undefined' && ART['art:flag']) {
  for (const rel of ['icon', 'apple-touch-icon']) {
    const link = document.createElement('link');
    link.rel = rel;
    link.type = 'image/png';
    link.href = ART['art:flag'];
    document.head.appendChild(link);
  }
}
const params = typeof location !== 'undefined' && location.search ? new URLSearchParams(location.search) : null;
// Seed из URL делает случайность партий воспроизводимой (для симуляций и тестов)
const seed = params && params.get('seed') ? params.get('seed') : undefined;
const lang = params && params.get('lang') ? params.get('lang') : undefined; // ?lang=en — принудительный язык (для тестов/ссылок)
const app = root ? createApp(root, { seed, locale: lang }) : null;

if (typeof window !== 'undefined' && app) {
  window.__dictator = app;
  if (params && params.get('start') && params.get('start') !== '1') {
    // отладочный/тестовый запуск конкретного персонажа: ?start=trump
    app.startNewGame(params.get('start'));
  }
}

export { app };
