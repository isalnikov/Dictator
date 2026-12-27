// Агрегатор треков. Правит интегратор.
import ambient from './ambient.js';
import actions from './actions.js';
import folk from './folk.js';
import themesA from './themes-a.js';
import themesB from './themes-b.js';
import crises from './crises.js';
import tribute from './tribute.js';
import themesSecret from './themes-secret.js';

export const ALL_TRACKS = [...ambient, ...actions, ...folk, ...themesA, ...themesB, ...themesSecret, ...crises, ...tribute];
export const TRACKS = Object.fromEntries(ALL_TRACKS.map((t) => [t.id, t]));

// Полный перечень 39 треков (ТЗ: docs/spec/MUSIC.md).
export const REQUIRED_TRACK_IDS = [
  // I. Народные и праздничные (6)
  'folk_kalinka', 'folk_kazachok', 'folk_korobeiniki', 'folk_olovianka', 'folk_military_march', 'folk_newyear_waltz',
  // II. Темы президентов (15)
  'theme_obama', 'theme_trump', 'theme_putin', 'theme_boss_baby', 'theme_boris', 'theme_musk', 'theme_kim',
  'theme_homer', 'theme_mr_bean', 'theme_shrek', 'theme_vader', 'theme_napoleon', 'theme_general_divan',
  'theme_king_pelmeni', 'theme_professor_chaos',
  // II-b. Темы секретных президентов (8, T-072+)
  'theme_lenin', 'theme_stalin', 'theme_bender', 'theme_borat', 'theme_vito', 'theme_megamind', 'theme_plankton', 'theme_cartman',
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
