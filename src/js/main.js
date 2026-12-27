// Точка входа: монтирует приложение в #app.
import { createApp } from './ui/app.js';
import { ART } from './data/art.js';

const root = typeof document !== 'undefined' ? document.getElementById('app') : null;
const qp0 = typeof location !== 'undefined' && location.search ? new URLSearchParams(location.search) : null;
if (qp0 && qp0.get('fresh')) { try { localStorage.clear(); } catch { /* ignore */ } }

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
const seed = params && params.get('seed') ? params.get('seed') : undefined;
const app = root ? createApp(root, { seed }) : null;

if (typeof window !== 'undefined' && app) {
  window.__dictator = app;
  if (params && params.get('start') && params.get('start') !== '1') {
    // отладочный/тестовый запуск конкретного персонажа: ?start=trump
    app.startNewGame(params.get('start'));
  }
}

export { app };
