// Уникальные механики 8 секретных президентов (T-072): пассивки, шкалы (state.meters),
// завершение шкал. Чистые функции над state; детерминированный ГПСЧ subRng(state, 'mech').
import { CHAR_BY_ID } from '../data/characters.js';
import { METER_KEYS } from '../data/meters.js';
import { Rng, hashSeed } from './rng.js';

// Округление до 0.1 и зажим шкал в 0–100 (у шкал нет софт-капа, в отличие от показателей).
const round1 = (x) => Math.round(x * 10) / 10;
const clampMeter = (v) => Math.max(0, Math.min(100, round1(v)));

/** Гарантирует, что state.meters — объект (защита после загрузки старых сохранений); возвращает его. */
export function ensureMeters(state) {
  if (!state.meters || typeof state.meters !== 'object') state.meters = {};
  return state.meters;
}

/** Инициализация шкал персонажа при старте партии (для остальных персонажей meters пуст). */
export function initMeters(state) {
  ensureMeters(state);
  const ch = CHAR_BY_ID[state.charId];
  if (ch && ch.meter && state.meters[ch.meter.key] == null) state.meters[ch.meter.key] = ch.meter.start;
  return state.meters;
}

/** Значение шкалы по ключу (0, если шкала ещё не заведена). */
export function meterValue(state, key) {
  ensureMeters(state);
  return state.meters[key] ?? 0;
}

/** Применяет дельты шкал (0–100, без софт-капа) и возвращает фактические изменения. */
export function applyMeters(state, meters) {
  ensureMeters(state);
  const applied = {};
  if (!meters || typeof meters !== 'object') return applied;
  for (const [k, dv] of Object.entries(meters)) {
    if (!METER_KEYS.includes(k)) continue;
    const d = Number(dv);
    if (!Number.isFinite(d) || d === 0) continue;
    const before = state.meters[k] ?? 0;
    const after = clampMeter(before + d);
    state.meters[k] = after;
    const real = round1(after - before);
    if (real !== 0) applied[k] = round1((applied[k] || 0) + real);
  }
  return applied;
}

/**
 * Завершение шкал: «Пятилетка» и «План захвата мира» при достижении 100%.
 * Возвращает { effects, meters, texts } — эффекты применяет движок (applyEffects).
 */
export function settleMeters(state) {
  ensureMeters(state);
  const effects = {};
  const meters = {};
  const texts = [];
  const addEff = (e) => {
    for (const [k, v] of Object.entries(e)) effects[k] = round1((effects[k] || 0) + v);
  };

  if ((state.meters.plan ?? 0) >= 100) {
    state.meters.plan = clampMeter(state.meters.plan - 100);
    meters.plan = round1((meters.plan || 0) - 100);
    addEff({ economy: 8, army: 7, stability: 4, treasury: 50, popularity: -3 });
    texts.push('Пятилетка выполнена на 100%! План — в отчёте, награда — в казне, на складах — пусто.');
  }
  if ((state.meters.scheme ?? 0) >= 100) {
    state.meters.scheme = 0;
    meters.scheme = round1((meters.scheme || 0) - 100);
    state.flags.schemeComplete = true;
    addEff({ treasury: 100, services: 8, popularity: 5, stability: 4, reputation: 8 });
    texts.push('ПЛАН ЗАХВАТА МИРА ОСУЩЕСТВЛЁН! Мир (наконец-то) ваш. Карен всё ещё сомневается.');
  }
  return { effects, meters, texts };
}

/**
 * Пассивные поправки к месячной экономике (вызываются из economy.js):
 * drift — добавки к дрейфам показателей; wealthMult — множитель личных денег от коррупции;
 * corruptionExtra / inflationExtra — добавки к дрейфам; fatigueStart — месяц начала усталости избирателей.
 */
export function economyMods(state) {
  const ch = CHAR_BY_ID[state.charId];
  const mods = { drift: {}, wealthMult: 1, corruptionExtra: 0, inflationExtra: 0, fatigueStart: 6 };
  if (!ch || !ch.secret) return mods;
  const s = state.stats;
  const m = state.meters || {};
  const add = (k, v) => { mods.drift[k] = (mods.drift[k] || 0) + v; };
  // Базовая «устойчивость власти» секретных героев (компенсирует отсутствие опоры на системные события):
  // у каждого своя тематическая — революционный подъём, вертикаль, роботы, шоу-популизм и т.д.
  switch (ch.id) {
    case 'lenin':
      add('stability', 0.1);
      if (s.oligarchs <= 35) add('popularity', 0.4);
      else if (s.oligarchs > 55) add('popularity', -0.3);
      if ((m.revolution ?? 0) >= 70) add('popularity', 0.3);
      break;
    case 'stalin':
      add('stability', 0.5);
      add('popularity', 0.2);
      break;
    case 'bender':
      add('stability', 0.7);
      add('popularity', 0.35);
      add('economy', 0.12);
      mods.wealthMult = 2;
      mods.corruptionExtra = 0.15;
      break;
    case 'borat':
      add('stability', 1.1);
      add('popularity', 0.25);
      break;
    case 'vito':
      add('stability', 0.55);
      add('popularity', 0.25);
      if ((m.family ?? 0) >= 50) { add('oligarchs', 0.35); add('bureaucracy', 0.25); }
      else if ((m.family ?? 0) < 25) { add('oligarchs', -0.4); add('media', -0.2); }
      break;
    case 'megamind':
      add('stability', 0.55);
      add('popularity', 0.25);
      add('economy', (m.tech ?? 0) >= 50 ? 0.25 : 0.08);
      break;
    case 'plankton':
      add('stability', 0.65);
      add('popularity', 0.35);
      if ((m.scheme ?? 0) >= 60) add('services', 0.3);
      break;
    case 'cartman':
      add('stability', 0.75);
      add('popularity', 0.1);
      mods.fatigueStart = 10;
      mods.inflationExtra = 0.05;
      add('economy', -0.2);
      break;
    case 'batka':
      // Супер-секретный Батька: технологии хромают (экономика −0.15), картофель — опора власти
      // (бонусы при запасе ≥ 50, дефицит при < 20)
      add('economy', -0.3);
      if ((m.potato ?? 0) >= 50) add('stability', 0.15);
      else if ((m.potato ?? 0) < 20) add('popularity', -0.5);
      break;
    default:
      break;
  }
  return mods;
}

// Подписи направлений внешней политики для заметок «дипломатического хаоса» Бората.
const COUNTRY_LABEL = { usa: 'США', china: 'Китай', eu: 'ЕС' };

/**
 * Ежемесячные механики (после экономики, до проверки концовки):
 * рост/таяние шкал, дипломатический хаос Бората. Возвращает { effects, meters, notes }.
 */
export function monthlyMechanics(state) {
  ensureMeters(state);
  const ch = CHAR_BY_ID[state.charId];
  const out = { effects: {}, meters: {}, notes: [] };
  if (!ch || !ch.secret) return out;
  const s = state.stats;
  const rng = new Rng(hashSeed(`${state.seed}:${state.month}:mech`));
  const addEff = (e) => {
    for (const [k, v] of Object.entries(e)) out.effects[k] = round1((out.effects[k] || 0) + v);
  };
  const addM = (mm) => {
    for (const [k, v] of Object.entries(mm)) out.meters[k] = round1((out.meters[k] || 0) + v);
  };
  switch (ch.id) {
    case 'lenin':
      addM({ revolution: 2 });
      break;
    case 'stalin':
      addM({ plan: s.bureaucracy >= 35 ? 2.5 : 0.5 });
      break;
    case 'borat': {
      // Два РАЗНЫХ направления: одному +5, другому −4 (гарант отсутствия совпадения).
      const a = rng.pick(['usa', 'china', 'eu']);
      let b = rng.pick(['usa', 'china', 'eu']);
      if (b === a) b = ['usa', 'china', 'eu'][(['usa', 'china', 'eu'].indexOf(a) + 1 + rng.int(2)) % 3];
      addEff({ [a]: 5, [b]: -4 });
      if (rng.chance(0.25)) {
        addEff({ popularity: 2, stability: -2 });
        out.notes.push('Дипломатический хаос: очередной скандал — популярность +2, стабильность −2.');
      } else {
        out.notes.push(`Дипломатический хаос: ${COUNTRY_LABEL[a]} +5, ${COUNTRY_LABEL[b]} −4.`);
      }
      break;
    }
    case 'vito':
      addM({ family: -2.0 });
      break;
    case 'megamind':
      addM({ tech: s.economy >= 60 ? 2 : 1.2 });
      break;
    case 'plankton':
      addM({ scheme: s.services >= 55 ? 1.2 : 0.8 });
      break;
    case 'batka':
      addM({ potato: 2 });
      break;
    default:
      break;
  }
  return out;
}
