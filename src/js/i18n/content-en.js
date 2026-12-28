// Контент-переводы (en). Собирает события из чанков, мета-данные и тексты способностей.
import core from './en/events-core.js';
import political from './en/events-political.js';
import economic from './en/events-economic.js';
import international from './en/events-international.js';
import absurd from './en/events-absurd.js';
import personal_a from './en/events-personal-a.js';
import personal_b from './en/events-personal-b.js';
import demands_a from './en/events-demands-a.js';
import demands_b from './en/events-demands-b.js';
import secret_a1 from './en/events-secret-a1.js';
import secret_a2 from './en/events-secret-a2.js';
import secret_b1 from './en/events-secret-b1.js';
import secret_b2 from './en/events-secret-b2.js';
import secret_super from './en/events-secret-super.js';
import meta from './en/meta.js';
import texts from './en/texts.js';

export const CONTENT_EN = {
  events: { ...core, ...political, ...economic, ...international, ...absurd, ...personal_a, ...personal_b, ...demands_a, ...demands_b, ...secret_a1, ...secret_a2, ...secret_b1, ...secret_b2, ...secret_super },
  characters: meta.characters || {},
  endings: meta.endings || {},
  factions: meta.factions || {},
  meters: meta.meters || {},
  texts: texts || {},
};
