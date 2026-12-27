// Общий индекс событий. Правит интегратор.
import core from './core.js';
import political from './political.js';
import economic from './economic.js';
import international from './international.js';
import absurd from './absurd.js';
import personalA from './personal-a.js';
import personalB from './personal-b.js';
import demandsA from './demands-a.js';
import demandsB from './demands-b.js';
import secretA from './secret-a.js';
import secretB from './secret-b.js';

export const EVENT_GROUPS = {
  core,
  political,
  economic,
  international,
  absurd,
  personalA,
  personalB,
  demandsA,
  demandsB,
  secretA,
  secretB,
};

export const EVENTS = [
  ...core,
  ...political,
  ...economic,
  ...international,
  ...absurd,
  ...personalA,
  ...personalB,
  ...demandsA,
  ...demandsB,
  ...secretA,
  ...secretB,
];

export const EVENT_BY_ID = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
