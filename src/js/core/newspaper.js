// Газета «The Ritimba Times»: заголовок и 2–3 заметки, выведенные из исхода хода.
// Чистая функция: используется в UI и тестируется в Node.

const GOOD = [
  'Эксперты называют это «историческим успехом». Сами эксперты, впрочем, назначены вами.',
  'Министерство пропаганды довольно. Оппозиция что-то бормочет, но её не слышно.',
  'Биржа отреагировала ростом. Что именно выросло — уточняется.',
  'Народ ликует. По крайней мере, так указано в отчёте.',
];
const BAD = [
  'Граждане выражают «сдержанное недоумение». На площадях сдержанно.',
  'Министр экономики просит не паниковать. Министр юстиции просит не верить министру экономики.',
  'Аналитики говорят о «росте напряжённости». Аналитики всегда так говорят.',
  'Очереди замечены у касс, у банкоматов и у выхода из министерств.',
];
const NEUTRAL = [
  'Погода в столице переменная. Как и настроение элит.',
  'Светская хроника: олигарх Х. снова купил остров. На этот раз — по частям.',
  'Курс национальной валюты стабилен относительно самого себя.',
  'Делегация парламента уехала в неизвестном направлении. Вероятно, изучать опыт.',
  'В стране объявлен год чего-то важного. Название придумают позже.',
];
const ENDING_LINES = {
  coup: 'Генералы благодарят вас за сотрудничество. Дальнейшее общение — через адвоката.',
  revolution: 'Толпа несёт вас на руках. Направление уточняется.',
  impeachment: 'Парламент нашёл в себе силы объединиться. Спасибо вам за это.',
  bankruptcy: 'Кредиторы выражают признательность. Ваш портрет продан с молотка.',
  resignation: 'Пресс-служба сообщает: вы устали и хотите побыть с семьёй.',
  escape: 'Ваш частный самолёт только что покинул воздушное пространство страны.',
  reelection: 'Народ проголосовал за вас. Дважды проверили — за вас.',
  ambition: 'Личная мечта сбылась. Осталось придумать новую.',
};

function rngPick(list, n) {
  return list[(((n % list.length) + list.length) % list.length)];
}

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
  const seed = (issue * 7 + Math.round(Math.abs(mood) * 3) + headline.length) >>> 0;
  const first = mood > 0.5 ? rngPick(GOOD, seed) : mood < -0.5 ? rngPick(BAD, seed) : rngPick(NEUTRAL, seed);
  let second = rngPick(NEUTRAL, seed + 2);
  if (second === first) second = rngPick(NEUTRAL, seed + 3);
  const out = { issue: String(issue).padStart(2, '0'), headline, lines: [first, second], endingLine: null };
  if (endingId && ENDING_LINES[endingId]) out.endingLine = ENDING_LINES[endingId];
  return out;
}
