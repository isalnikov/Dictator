// Точка входа: монтирует приложение в #app.
import { createApp } from './ui/app.js';

const root = typeof document !== 'undefined' ? document.getElementById('app') : null;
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
