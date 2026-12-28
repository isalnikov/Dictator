// Газета «The Ritimba Times»: заголовок и 2–3 заметки, выведенные из исхода хода.
// Чистая функция: используется в UI и тестируется в Node.

// Шаблоны заметок газеты: GOOD — при хорошем исходе хода, BAD — при плохом,
// NEUTRAL — фоновые. Выбор детерминированный (по seed номера выпуска и «настроения»).
// Тексты заметок и прощальных строк живут в словаре i18n (news.good.N / news.bad.N /
// news.neutral.N / news.ending.<id>), поэтому газета выходит на активном языке игры.
import { t } from './i18n.js';

// Собирает локализованный список заметок категории (good/bad/neutral) для текущего языка.
function pickList(name, count) {
  const out = [];
  for (let i = 0; i < count; i++) out.push(t(`news.${name}.${i}`));
  return out;
}

// Выбор из списка по числу n: детерминированный, корректно работает с отрицательными n.
function rngPick(list, n) {
  return list[(((n % list.length) + list.length) % list.length)];
}

/**
 * «Настроение» хода: взвешенная сумма дельт (популярность сильнее всего,
 * казна — слабее всех: /20). > 0.5 — тон хороший, < −0.5 — плохой, иначе нейтральный.
 */
function mainLine(deltas) {
  const parts = [];
  if (deltas && typeof deltas === 'object') {
    const mood = (deltas.popularity || 0) + (deltas.stability || 0) * 0.6 + (deltas.economy || 0) * 0.4 + (deltas.reputation || 0) * 0.3 + (deltas.treasury || 0) / 20;
    parts.push(mood);
  }
  return parts.length ? parts[0] : 0;
}

/**
 * buildNewspaper({issue, headline, deltas, endingId}) → {issue, headline, lines[], endingLine?}
 * headline — заголовок (обычно заголовок события), lines — 2 заметки (хорошая/плохая/нейтральная по знаку дельт).
 */
export function buildNewspaper({ issue = 1, headline = '', deltas = {}, endingId = null } = {}) {
  const mood = mainLine(deltas);
  // Пул: 30 хороших + 30 плохих + 48 нейтральных заметок. Номер выпуска ведёт выбор
  // по кругу с шагом 7 (взаимно прост с 30 и 48): за 24 месяца игры ни одна заметка не
  // повторяется. Вторая заметка всегда нейтральная со сдвигом 24 (половина пула 48):
  // множества первых нейтральных (7·i mod 48) и вторых (7·i + 24 mod 48) не пересекаются.
  const seed = issue * 7;
  const GOOD = pickList('good', 30);
  const BAD = pickList('bad', 30);
  const NEUTRAL = pickList('neutral', 48);
  const firstList = mood > 0.5 ? GOOD : mood < -0.5 ? BAD : NEUTRAL;
  const first = rngPick(firstList, seed);
  let second = rngPick(NEUTRAL, seed + 24);
  if (second === first) second = rngPick(NEUTRAL, seed + 25);
  const out = { issue: String(issue).padStart(2, '0'), headline, lines: [first, second], endingLine: null };
  if (endingId) {
    const line = t(`news.ending.${endingId}`);
    if (line !== `news.ending.${endingId}`) out.endingLine = line; // ключ есть в словаре
  }
  return out;
}
