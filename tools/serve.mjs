// Локальный HTTP-сервер для игры в Wi-Fi сети (телефон/другие устройства).
// Запуск: node tools/serve.mjs [порт]   (по умолчанию 8080; слушает 0.0.0.0 — все интерфейсы)
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(root, 'dist/dictator_new_year_edition.html');
// Порт: переменная окружения PORT → аргумент командной строки → 8080 по умолчанию.
const PORT = Number(process.env.PORT || process.argv[2] || 8080);

if (!existsSync(FILE)) {
  console.error('Нет файла dist/dictator_new_year_edition.html — сначала выполните: npm run build');
  process.exit(1);
}

/** Собирает IPv4-адреса всех внешних (не loopback) сетевых интерфейсов —
 *  для вывода Wi-Fi-ссылок, по которым игра доступна с телефона и других устройств. */
function lanAddresses() {
  const out = [];
  for (const [name, list] of Object.entries(networkInterfaces())) {
    for (const a of list || []) {
      if (a.family === 'IPv4' && !a.internal) out.push({ name, address: a.address });
    }
  }
  return out;
}

// HTTP-обработчик: отдаёт только собранный HTML игры (single-file приложение).
// "/" и псевдонимы (/index.html, /dictator, …) → игра; всё остальное → 404.
const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end('Method Not Allowed'); return; }
  if (url === '/' || url === '/index.html' || url === '/dictator' || url === '/dictator_new_year_edition.html' || url === '/favicon.ico') {
    if (url === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    const html = readFileSync(FILE);
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': html.length,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : html);
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404 — здесь только игра: /');
});

// Понятные подсказки при занятом (EADDRINUSE) или недоступном (EACCES) порте.
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`Порт ${PORT} занят. Запустите с другим портом: node tools/serve.mjs 8081`);
  } else if (e.code === 'EACCES') {
    console.error(`Нет прав на порт ${PORT}. Попробуйте порт > 1024, например: node tools/serve.mjs 8080`);
  } else {
    console.error('Ошибка сервера:', e.message);
  }
  process.exit(1);
});

// При старте печатает локальный и LAN-адреса (для телефона/других устройств в сети).
server.listen(PORT, '0.0.0.0', () => {
  const lan = lanAddresses();
  console.log('DICTATOR: New Year Edition — сервер запущен');
  console.log(`  на этом компьютере:  http://localhost:${PORT}/`);
  if (lan.length === 0) {
    console.log('  Wi-Fi адрес не найден — проверьте подключение к сети');
  } else {
    for (const a of lan) console.log(`  в Wi-Fi сети (${a.name}):  http://${a.address}:${PORT}/`);
  }
  console.log('  Ctrl+C — остановить сервер');
});
