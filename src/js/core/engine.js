// Движок игры: месячный цикл, выбор варианта, способности, концовки.
import { createInitialState, subRng, TERM_MONTHS, monthLabel } from './state.js';
import { applyEffects, mergeDeltas, clampStat } from './effects.js';
import { computeEconomy } from './economy.js';
import { pickEvent } from './picker.js';
import { checkEnding, goalMet, REBEL_POWER } from './endings.js';
import { buildResult } from './scoring.js';
import { ABILITY_RUNNERS } from './abilities.js';
import { ensureMeters, applyMeters, settleMeters, monthlyMechanics } from './mechanics.js';
import { CHAR_BY_ID } from '../data/characters.js';
import { EVENTS, EVENT_BY_ID } from '../data/events/index.js';
import { t } from './i18n.js';
import { fmtMoney } from './format.js';
import { resolveThreats } from './threats.js';
import { localizedEvent, localizedChar, tx } from './content.js';

export { createInitialState };

/**
 * Добавляет запись в журнал state.log (мутирует state); журнал обрезается
 * до последних 60 записей, чтобы состояние не росло бесконечно.
 */
export function addLog(state, text, kind = 'info') {
  state.log.push({ month: state.month, text, kind });
  if (state.log.length > 60) state.log.splice(0, state.log.length - 60);
}

// Ранний месяц, с которого личная цель может быть зафиксирована как достижение.
export const GOAL_MIN_MONTH = 12;

/**
 * Личная цель: фиксируется как достижение (counters.goalDone) не раньше 12-го месяца власти.
 * Партия при этом продолжается; игрок может «уйти на пике» из меню (retireOnTop).
 */
export function updateGoal(state) {
  if (state.counters.goalDone) return false;
  if (state.month < GOAL_MIN_MONTH) return false;
  if (!goalMet(state)) return false;
  state.counters.goalDone = 1;
  addLog(state, t('log.goal_done', { goal: localizedChar(CHAR_BY_ID[state.charId]).goal.desc }), 'goal');
  return true;
}

/** Уход на пике: доступен только после выполнения личной цели; даёт концовку «Амбиция». */
export function retireOnTop(state) {
  if (state.phase === 'ended' || !state.counters.goalDone) return state;
  endGame(state, { id: 'ambition', reason: t('reason.ambition_retire') });
  return state;
}

/**
 * Новая партия: создаёт состояние и сразу выбирает событие первого месяца.
 * Если событие не найдено (пустой пул) — партия завершается сразу.
 */
export function startGame(charId, seed = Date.now()) {
  const state = createInitialState(charId, seed);
  const ev = pickEvent(EVENTS, state, subRng(state, 'pick'));
  if (ev) {
    state.current = { id: ev.id };
    state.used[ev.id] = state.month;
    state.lastEventId = ev.id;
    state.counters.eventsSeen += 1;
    addLog(state, t('log.month1', { title: localizedEvent(ev).title }), 'event');
  }
  state.phase = ev ? 'event' : 'ended';
  return state;
}

/** Начало месяца state.month: отложенные эффекты → экономика → проверка конца → выбор события. */
export function startMonth(state) {
  const report = { pending: [], economy: null, deltas: {}, meterDeltas: {}, notes: [], threats: [] };
  ensureMeters(state);
  const metersBefore = { ...state.meters };

  // 1. Отложенные последствия
  const due = state.pending.filter((p) => p.due <= state.month);
  state.pending = state.pending.filter((p) => p.due > state.month);
  for (const p of due) {
    const d = applyEffects(state, p.effects);
    applyMeters(state, p.meters);
    report.pending.push({ text: p.text, deltas: d });
    report.deltas = mergeDeltas(report.deltas, d);
    addLog(state, p.text, 'delayed');
  }

  // 2. Экономика
  const econ = computeEconomy(state);
  const econDeltas = applyEffects(state, { ...econ.drifts, treasury: econ.net });
  report.economy = { income: econ.income, expenses: econ.expenses, net: econ.net };
  report.deltas = mergeDeltas(report.deltas, econDeltas);

  // 2b. Механики секретных президентов: пассивки, шкалы, завершение шкал
  const mech = monthlyMechanics(state);
  if (Object.keys(mech.effects).length) report.deltas = mergeDeltas(report.deltas, applyEffects(state, mech.effects));
  applyMeters(state, mech.meters);
  for (const n of mech.notes) { report.notes.push(n); addLog(state, n, 'mechanic'); }
  const settled = settleMeters(state);
  if (Object.keys(settled.effects).length) report.deltas = mergeDeltas(report.deltas, applyEffects(state, settled.effects));
  for (const t of settled.texts) { report.notes.push(t); addLog(state, `⚙ ${t}`, 'mechanic'); }
  for (const k of Object.keys(state.meters)) {
    const diff = Math.round((state.meters[k] - (metersBefore[k] ?? 0)) * 10) / 10;
    if (diff !== 0) report.meterDeltas[k] = diff;
  }

  // 2c. Партизанские рейды и нападения соседей: силы + везение; отбитая угроза даёт престиж,
  // провал бьёт по показателям (и может привести к революции/перевороту в шаге 3).
  const threats = resolveThreats(state);
  if (threats.length) {
    report.threats = threats;
    for (const th of threats) {
      report.deltas = mergeDeltas(report.deltas, th.deltas);
      report.notes.push(th.text);
    }
  }
  state.monthReport = report;

  // 3. Достижение личной цели и концовка (например, банкротство после списаний)
  updateGoal(state);
  resolveEnd(state);
  if (state.phase === 'ended') return state;

  // 4. Событие месяца
  const ev = pickEvent(EVENTS, state, subRng(state, 'pick'));
  if (!ev) {
    endGame(state, { id: 'resignation', reason: t('reason.no_events') });
    return state;
  }
  state.current = { id: ev.id };
  state.outcome = null;
  state.phase = 'event';
  state.used[ev.id] = state.month;
  state.lastEventId = ev.id;
  state.counters.eventsSeen += 1;
  addLog(state, `${monthLabel(state.month)}: ${localizedEvent(ev).title}`, 'event');
  return state;
}

/** Текущее событие (фаза 'event') по его id из EVENT_BY_ID, либо null. */
export function currentEvent(state) {
  // Возвращаем локализованную копию события (для ru — исходный объект)
  return state.current ? localizedEvent(EVENT_BY_ID[state.current.id]) : null;
}

/**
 * Игрок выбрал вариант текущего события (фаза 'event'): применяет эффекты и шкалы,
 * ставит отложенные последствия, считает «обещания», проверяет цель и концовку.
 * Мутирует state, переводит фазу в 'outcome'.
 * @returns объект outcome для экрана результата или null при неверном вызове.
 */
export function chooseOption(state, idx) {
  if (state.phase !== 'event' || !state.current) return null;
  const ev = currentEvent(state);
  if (!ev) return null;
  const opt = ev.options[idx];
  if (!opt) return null;

  const deltas = applyEffects(state, opt.effects);
  ensureMeters(state);
  const metricDeltas = applyMeters(state, opt.meters);
  // «Обещания»: крупный рост стабильности (эффект ≥ 5) ИЛИ популярности (эффект ≥ 7),
  // причём соответствующий показатель должен реально вырасти (не 0 из-за потолка 100).
  // Используем знаковые пороги: падение популярности не должно засчитываться через |x|.
  const effStability = Number(opt.effects?.stability) || 0;
  const effPopularity = Number(opt.effects?.popularity) || 0;
  const stabilityGrew = effStability >= 5 && (deltas.stability || 0) > 0;
  const popularityGrew = effPopularity >= 7 && (deltas.popularity || 0) > 0;
  if (stabilityGrew || popularityGrew) {
    state.counters.promisesKept += 1;
  }

  const delayed = [];
  // Отложенные последствия: сработают через in месяцев (не раньше чем через 1),
  // хранятся в state.pending и применяются в начале месяца (startMonth, шаг 1).
  for (const d of opt.delayed || []) {
    const inMonths = Math.max(1, Math.round(d.in || 1));
    const p = { due: state.month + inMonths, effects: d.effects || {}, text: d.text || '', src: ev.id };
    if (d.meters) p.meters = d.meters;
    state.pending.push(p);
    delayed.push({ in: inMonths, text: d.text || '' });
  }

  // Завершение шкал (например, «Пятилетка» или «План захвата мира» дошли до 100%)
  const settled = settleMeters(state);
  const settledDeltas = settled.effects && Object.keys(settled.effects).length ? applyEffects(state, settled.effects) : {};
  if (Object.keys(settledDeltas).length) {
    const merged = mergeDeltas(deltas, settledDeltas);
    for (const k of Object.keys(deltas)) delete deltas[k];
    Object.assign(deltas, merged);
  }
  for (const t of settled.texts) addLog(state, `⚙ ${t}`, 'mechanic');

  if (opt.flag) state.flags[opt.flag] = true;
  state.counters.choices += 1;
  addLog(state, t('log.choice', { title: ev.title, label: opt.label }), 'choice');

  state.outcome = {
    eventId: ev.id,
    optionIdx: idx,
    label: opt.label,
    result: opt.result || '',
    deltas,
    meterDeltas: metricDeltas,
    notes: settled.texts,
    delayed,
    endingId: null,
  };
  state.current = null;
  state.phase = 'outcome';

  updateGoal(state);
  const res = resolveEnd(state);
  if (res && (res.ended || res.helicopter)) state.outcome.endingId = state.ending.id;
  return state.outcome;
}

/**
 * Переход к следующему месяцу (вызывается из экрана результата).
 * После TERM_MONTHS месяцев власти — концовка «Переизбрание», иначе новый цикл месяца.
 */
export function nextMonth(state) {
  if (state.phase !== 'outcome') return state;
  state.month += 1;
  state.outcome = null;
  state.current = null;
  if (state.month > TERM_MONTHS) {
    // Особая концовка супер-секретного Батьки (T-082): переизбрание с «Картофелем» ≥ 80
    if (state.charId === 'batka' && (state.meters?.potato ?? 0) >= 80) {
      endGame(state, {
        id: 'potato_empire',
        reason: t('reason.potato_empire', { n: TERM_MONTHS }),
      });
    } else {
      endGame(state, { id: 'reelection', reason: t('reason.reelection', { n: TERM_MONTHS }) });
    }
    return state;
  }
  return startMonth(state);
}

/** Победа на перевыборах (учитывается для открытия Батьки за 5 побед): обычное переизбрание или «Картофельная держава». */
export const ELECTION_WIN_ENDINGS = ['reelection', 'potato_empire'];
export function isElectionWin(endingId) {
  return ELECTION_WIN_ENDINGS.includes(endingId);
}

/** Кулдаун способности: сколько месяцев осталось ждать (0 — можно использовать). */
export function abilityCooldownLeft(state) {
  const ch = CHAR_BY_ID[state.charId];
  if (!ch) return 0;
  const cd = ch.ability.cooldown;
  const since = state.month - state.ability.lastUsed;
  return Math.max(0, cd - since);
}

/**
 * Запуск способности персонажа (только фаза 'event', с учётом кулдауна).
 * Применяет эффекты/шкалы, ставит отложенные последствия, завершает шкалы,
 * проверяет цель и концовку. Мутирует state.
 * @returns {ok:true, name, text, deltas, meterDeltas, endingId} либо {ok:false, reason}.
 */
export function useAbility(state) {
  if (state.phase !== 'event') {
    return { ok: false, reason: t('reason.ability_phase') };
  }
  const ch = localizedChar(CHAR_BY_ID[state.charId]);
  const runner = ABILITY_RUNNERS[state.charId];
  if (!ch || !runner) return { ok: false, reason: t('reason.ability_none') };
  const left = abilityCooldownLeft(state);
  if (left > 0) return { ok: false, reason: t('reason.ability_cooldown', { n: left }) };

  const res = runner.run(state, subRng(state, 'ability'));
  const deltas = applyEffects(state, res.effects);
  ensureMeters(state);
  const meterDeltas = applyMeters(state, res.meters);
  for (const d of res.delayed || []) {
    const inMonths = Math.max(1, Math.round(d.in || 1));
    const p = { due: state.month + inMonths, effects: d.effects || {}, text: d.text || '', src: 'ability' };
    if (d.meters) p.meters = d.meters;
    state.pending.push(p);
  }
  // Завершение шкал после способности (Сталин: «Пятилетка»; Планктон: «План захвата мира»)
  const settled = settleMeters(state);
  const settledDeltas = settled.effects && Object.keys(settled.effects).length ? applyEffects(state, settled.effects) : {};
  if (Object.keys(settledDeltas).length) {
    const merged = mergeDeltas(deltas, settledDeltas);
    for (const k of Object.keys(deltas)) delete deltas[k];
    Object.assign(deltas, merged);
  }
  for (const t of settled.texts) addLog(state, `⚙ ${t}`, 'mechanic');
  const localText = tx(res.text);
  const text = settled.texts.length ? `${localText} ${settled.texts.join(' ')}` : localText;

  state.ability.lastUsed = state.month;
  state.counters.abilitiesUsed += 1;
  addLog(state, `✦ ${ch.ability.name}: ${text}`, 'ability');

  // Итог по шкале после завершения (например, plan 100 → 0): показываем фактическую дельту
  const meterTotal = { ...meterDeltas };
  for (const [k, v] of Object.entries(settled.meters || {})) {
    const sum = Math.round(((meterTotal[k] || 0) + v) * 10) / 10;
    if (sum === 0) delete meterTotal[k]; else meterTotal[k] = sum;
  }

  updateGoal(state);
  const eres = resolveEnd(state);
  const ending = eres && (eres.ended || eres.helicopter) ? state.ending.id : null;
  return { ok: true, name: ch.ability.name, text, deltas, meterDeltas: meterTotal, endingId: ending };
}

// ---------- действия в меню: охрана и вертолёт (как в оригинальном Dictator) ----------
export const GUARD_HIRE_COST = 35; // Цена одного найма охраны, млн ₽.
export const GUARD_HIRE_STEP = 10; // Прирост охраны за найм, % (максимум 100).
export const HELICOPTER_COST = 150; // Цена вертолёта (страховка от свержения), млн ₽.
// Концовки свержения, от которых спасает вертолёт (заменяются на «Бегство»).
const OVERTHROW_ENDINGS = ['coup', 'revolution', 'impeachment'];

/**
 * Проверяет концовку и применяет её (для startMonth / chooseOption / useAbility).
 * Особые случаи: штурм дворца отбит охраной и армией (repel) и бегство на вертолёте (helicopter → escape).
 */
function resolveEnd(state) {
  const end = checkEnding(state);
  if (!end) return null;

  // Штурм дворца отбит: охрана + армия удержали оборону → последствия вместо концовки
  if (end.repel) {
    state.flags.repelMonth = state.month;
    const deltas = applyEffects(state, { guard: -20, army: -10, stability: -5, popularity: -3 });
    addLog(state, `⚔ ${end.reason}`, 'repel');
    return { upheld: true, deltas };
  }

  // Вертолёт: при перевороте/революции/импичменте вы успеваете улететь (забираете 30% казны)
  if (state.flags.helicopter && OVERTHROW_ENDINGS.includes(end.id)) {
    const stolen = Math.max(0, Math.round(state.stats.treasury * 0.3));
    if (stolen > 0) {
      state.stats.treasury = clampStat('treasury', state.stats.treasury - stolen);
      state.stats.wealth = clampStat('wealth', state.stats.wealth + stolen);
    }
    endGame(state, {
      id: 'escape',
      reason: t('reason.escape_heli', { stolen: stolen > 0 ? t('reason.stolen', { n: fmtMoney(stolen) }) : '' }),
    });
    return { helicopter: true, ended: 'escape' };
  }

  endGame(state, end);
  return { ended: end.id };
}

/** Нанять охрану: +10% за 35 млн ₽ (не больше 100%). Охрана вместе с армией отбивает штурм дворца. */
export function hireGuard(state) {
  if (state.phase === 'ended') return { ok: false, reason: t('reason.ended') };
  if (state.stats.guard >= 100) return { ok: false, reason: t('reason.guard_max') };
  if (state.stats.treasury < GUARD_HIRE_COST) return { ok: false, reason: t('reason.guard_no_money', { cost: fmtMoney(GUARD_HIRE_COST) }) };
  state.stats.treasury = clampStat('treasury', state.stats.treasury - GUARD_HIRE_COST);
  state.stats.guard = clampStat('guard', state.stats.guard + GUARD_HIRE_STEP);
  addLog(state, t('log.guard_hired', { step: GUARD_HIRE_STEP, guard: Math.round(state.stats.guard), cost: fmtMoney(GUARD_HIRE_COST) }), 'action');
  return { ok: true, cost: GUARD_HIRE_COST, guard: state.stats.guard };
}

/** Купить вертолёт: 150 млн ₽. Спасает от переворота, революции и импичмента (концовка «Бегство»). */
export function buyHelicopter(state) {
  if (state.phase === 'ended') return { ok: false, reason: t('reason.ended') };
  if (state.flags.helicopter) return { ok: false, reason: t('reason.heli_owned') };
  if (state.stats.treasury < HELICOPTER_COST) return { ok: false, reason: t('reason.heli_no_money', { cost: fmtMoney(HELICOPTER_COST) }) };
  state.stats.treasury = clampStat('treasury', state.stats.treasury - HELICOPTER_COST);
  state.flags.helicopter = true;
  addLog(state, t('log.helicopter_bought', { cost: fmtMoney(HELICOPTER_COST) }), 'action');
  return { ok: true, cost: HELICOPTER_COST };
}

/** Добровольная отставка. */
export function resign(state) {
  if (state.phase === 'ended') return state;
  endGame(state, { id: 'resignation', reason: t('reason.resign') });
  return state;
}

/** Бегство из страны: забирает 30% положительной казны в личные деньги. */
export function escape(state) {
  if (state.phase === 'ended') return state;
  const stolen = Math.max(0, Math.round(state.stats.treasury * 0.3));
  if (stolen > 0) {
    state.stats.treasury = clampStat('treasury', state.stats.treasury - stolen);
    state.stats.wealth = clampStat('wealth', state.stats.wealth + stolen);
  }
  endGame(state, {
    id: 'escape',
    reason: t('reason.escape', { stolen: stolen > 0 ? t('reason.stolen', { n: fmtMoney(stolen) }) : t('reason.empty_pockets') }),
  });
  return state;
}

/**
 * Завершает партию: фиксирует концовку и итоговый результат (buildResult),
 * ставит фазу 'ended'. Повторный вызов после завершения игнорируется.
 */
export function endGame(state, { id, reason }) {
  if (state.phase === 'ended' && state.ending) return state;
  state.ending = { id, reason, result: buildResult(state, id) };
  state.phase = 'ended';
  addLog(state, t('log.ending', { reason }), 'ending');
  return state;
}
