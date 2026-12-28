// Агрегатор треков: собирает группы (ambient, actions, folk, themes-a/b, themes-secret,
// crises, tribute) в единый словарь TRACKS по id. Каждый файл группы экспортирует
// default-массив треков { id, title, bpm, loop, gain?, patterns: {...} } — контракт
// см. в synth-core.js; валидатор — tools/validate-tracks.mjs. Файлом правит интегратор.
import ambient from './ambient.js';
import actions from './actions.js';
import folk from './folk.js';
import themesA from './themes-a.js';
import themesB from './themes-b.js';
import crises from './crises.js';
import tribute from './tribute.js';
import themesSecret from './themes-secret.js';
import superSecret from './super.js';

/** Все треки плоским списком (для валидатора и симуляций). */
export const ALL_TRACKS = [...ambient, ...actions, ...folk, ...themesA, ...themesB, ...themesSecret, ...superSecret, ...crises, ...tribute];
/**
 * TRACKS — словарь треков по id: основной источник для AudioManager (фоновая музыка,
 * персональные темы, джинглы). Ключи используют и данные (endings.music, characters.theme).
 */
export const TRACKS = Object.fromEntries(ALL_TRACKS.map((t) => [t.id, t]));

// Полный перечень 39 треков (ТЗ: docs/spec/MUSIC.md). QA-чеклист: каждый id обязан
// существовать в TRACKS — проверяет tools/validate-tracks.mjs (расхождения = ошибка сборки).
export const REQUIRED_TRACK_IDS = [
  // I. Народные и праздничные (6)
  'folk_kalinka', 'folk_kazachok', 'folk_korobeiniki', 'folk_olovianka', 'folk_military_march', 'folk_newyear_waltz',
  // II. Темы президентов (15)
  'theme_obama', 'theme_trump', 'theme_putin', 'theme_boss_baby', 'theme_boris', 'theme_musk', 'theme_kim',
  'theme_homer', 'theme_mr_bean', 'theme_shrek', 'theme_vader', 'theme_napoleon', 'theme_general_divan',
  'theme_king_pelmeni', 'theme_professor_chaos',
  // II-b. Темы секретных президентов (8, T-072+)
  'theme_lenin', 'theme_stalin', 'theme_bender', 'theme_borat', 'theme_vito', 'theme_megamind', 'theme_plankton', 'theme_cartman',
  // II-c. Супер-секретный Батька (2: тема + фанфара открытия)
  'theme_batka', 'fanfare_batka',
  // III. Действия (6)
  'select_char', 'inauguration', 'decree_sign', 'money_gain', 'negotiation', 'goal_done',
  // IV. Кризисы (6)
  'crisis_coup', 'crisis_revolt', 'crisis_economic', 'crisis_scandal', 'crisis_assassination', 'crisis_escape',
  // V. Результаты (4)
  'reelection', 'glory', 'shameful_resignation', 'defeat',
  // VI. Фон (2)
  'ambient_calm', 'ambient_crisis',
  // VII. Дань оригиналу (4): общественное достояние, собственные аранжировки
  'tribute_bonnie', 'tribute_volga', 'tribute_anthem', 'tribute_funeral',
];
