// Партизанские рейды и нападения соседей (в духе оригинального Dictator):
// в начале месяца с некоторым шансом происходит угроза; исход боя решает сумма сил
// (охрана, армия, спецслужбы/репутация) плюс немного везения. Отбитая угроза даёт
// престиж и небольшой расход сил, провал бьёт по показателям и может привести к финалу.
import { applyEffects } from './effects.js';
import { subRng } from './state.js';
import { t } from './i18n.js';

export const PARTISAN_BASE_CHANCE = 0.05; // базовый шанс рейда в месяц (5%)
export const NEIGHBOR_BASE_CHANCE = 0.03; // базовый шанс вторжения соседей (3%)
export const THREAT_LUCK = 10; // «немного везения»: −10…+10 к силе обороны
export const MAX_PARTISAN_CHANCE = 0.25;
export const MAX_NEIGHBOR_CHANCE = 0.20;

/** Добавляет запись в журнал (локальная копия, чтобы не было цикла с engine.js). */
function addLog(state, text, kind = 'threat') {
  state.log.push({ month: state.month, text, kind });
  if (state.log.length > 60) state.log.splice(0, state.log.length - 60);
}

/**
 * Месячные шансы угроз (0–1): растут при слабой стабильности/популярности (партизаны)
 * и слабой армии/плохих отношениях (соседи), с потолком, чтобы не превращаться в кашу.
 */
export function threatChances(state) {
  const s = state.stats;
  const partisans = Math.min(
    MAX_PARTISAN_CHANCE,
    PARTISAN_BASE_CHANCE
      + Math.max(0, 45 - s.stability) * 0.004
      + Math.max(0, 45 - s.popularity) * 0.003
      + Math.max(0, (s.corruption || 0) - 50) * 0.001,
  );
  const bestRelation = Math.max(Number(s.usa) || 0, Number(s.china) || 0, Number(s.eu) || 0);
  const neighbors = Math.min(
    MAX_NEIGHBOR_CHANCE,
    NEIGHBOR_BASE_CHANCE
      + Math.max(0, 40 - s.army) * 0.003
      + Math.max(0, 40 - bestRelation) * 0.002
      + Math.max(0, state.month - 24) * 0.0005,
  );
  return { partisans, neighbors };
}

/**
 * Чистый расчёт боя: сила обороны = сумма сил + везение (luck −10…+10),
 * сила нападающих = база (растёт с месяцем) + бросок (0…enemyMax).
 * @returns {{defense:number, attack:number, repelled:boolean}}
 */
export function resolveBattle(state, kind, luck = 0, enemyRoll = 0) {
  const s = state.stats;
  let base;
  let attackBase;
  if (kind === 'partisans') {
    base = (s.guard || 0) * 0.6 + s.army * 0.7 + (s.services || 0) * 0.25;
    attackBase = 42 + state.month * 0.35;
  } else {
    base = s.army * 0.9 + (s.guard || 0) * 0.35 + (s.services || 0) * 0.25 + (s.reputation || 0) * 0.1;
    attackBase = 48 + state.month * 0.3;
  }
  const defense = Math.round(base + luck);
  const attack = Math.round(attackBase + enemyRoll);
  return { defense, attack, repelled: defense >= attack };
}

const THREAT_EFFECTS = {
  partisans: {
    repelled: { reputation: 1 },
    failed: { treasury: -15, reputation: -2 },
  },
  neighbors: {
    repelled: { reputation: 1 },
    failed: { treasury: -25, reputation: -3 },
  },
};

/**
 * Разрешает одну конкретную угрозу (kind: 'partisans' | 'neighbors') с переданным rng.
 * Мутирует state (показатели, счётчики, флаг последней угрозы, журнал).
 * @returns {{kind:string, repelled:boolean, defense:number, attack:number, luck:number, deltas:object}}
 */
export function resolveThreat(state, kind, rng) {
  const isPartisan = kind === 'partisans';
  const useRng = rng || subRng(state, 'threat');
  const luck = useRng.int(THREAT_LUCK * 2 + 1) - THREAT_LUCK;
  const enemyRoll = useRng.int(isPartisan ? 23 : 26);
  const battle = resolveBattle(state, kind, luck, enemyRoll);
  const effects = THREAT_EFFECTS[kind][battle.repelled ? 'repelled' : 'failed'];
  const deltas = applyEffects(state, effects);
  state.counters = state.counters || {};
  if (battle.repelled) state.counters.threatsRepelled = (state.counters.threatsRepelled || 0) + 1;
  else state.counters.threatsFailed = (state.counters.threatsFailed || 0) + 1;
  const byKind = state.counters.threatsByKind || (state.counters.threatsByKind = {});
  byKind[kind] = (byKind[kind] || 0) + 1;
  state.flags.lastThreat = { month: state.month, kind, repelled: battle.repelled };
  const luckText = luck > 0 ? `+${luck}` : String(luck);
  const key = `log.threat.${kind}_${battle.repelled ? 'repelled' : 'failed'}`;
  const text = t(key, { def: battle.defense, atk: battle.attack, luck: luckText });
  addLog(state, text, 'threat');
  return { kind, repelled: battle.repelled, defense: battle.defense, attack: battle.attack, luck, deltas, text };
}

/**
 * Месячная проверка угроз: независимо бросает партизан и соседей (шансы из threatChances),
 * разрешает сработавшие. Возвращает массив событий (пусто — тихий месяц).
 */
export function resolveThreats(state, rng) {
  const useRng = rng || subRng(state, 'threat');
  const chances = threatChances(state);
  const events = [];
  if (useRng.chance(chances.partisans)) events.push(resolveThreat(state, 'partisans', useRng));
  if (useRng.chance(chances.neighbors)) events.push(resolveThreat(state, 'neighbors', useRng));
  return events;
}
