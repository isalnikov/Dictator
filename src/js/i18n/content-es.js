// Контент-переводы (es). Собирает события из чанков, мета-данные и тексты способностей.
import core from './es/events-core.js';
import political from './es/events-political.js';
import economic from './es/events-economic.js';
import international from './es/events-international.js';
import absurd from './es/events-absurd.js';
import personal_a from './es/events-personal-a.js';
import personal_b from './es/events-personal-b.js';
import demands_a from './es/events-demands-a.js';
import demands_b from './es/events-demands-b.js';
import secret_a1 from './es/events-secret-a1.js';
import secret_a2 from './es/events-secret-a2.js';
import secret_b1 from './es/events-secret-b1.js';
import secret_b2 from './es/events-secret-b2.js';
import secret_super from './es/events-secret-super.js';
import meta from './es/meta.js';
import texts from './es/texts.js';

export const CONTENT_ES = {
  events: { ...core, ...political, ...economic, ...international, ...absurd, ...personal_a, ...personal_b, ...demands_a, ...demands_b, ...secret_a1, ...secret_a2, ...secret_b1, ...secret_b2, ...secret_super },
  characters: meta.characters || {},
  endings: meta.endings || {},
  factions: meta.factions || {},
  meters: meta.meters || {},
  texts: texts || {},
};
