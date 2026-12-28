// Выбор события месяца: условия, кулдауны, веса, давление со временем.

/**
 * События, доступные в этом месяце: once ещё не использованы, персонаж подходит,
 * месяц в диапазоне [minMonth, maxMonth], кулдаун (по умолчанию 8 мес.) прошёл,
 * условие e.cond(state) выполнено.
 */
export function eligibleEvents(events, state) {
  return events.filter((e) => {
    if (e.once && state.used[e.id] != null) return false;
    if (e.char && !e.char.includes(state.charId)) return false;
    if (e.minMonth && state.month < e.minMonth) return false;
    if (e.maxMonth && state.month > e.maxMonth) return false;
    if (state.used[e.id] != null) {
      const cd = e.cooldown ?? 8;
      if (state.month - state.used[e.id] < cd) return false;
    }
    if (e.cond && !e.cond(state)) return false;
    return true;
  });
}

/**
 * Выбор события месяца через rng.weighted: исключает прошлое событие (без повторов подряд),
 * среди требований фракции и обычных событий чередует их (~42% на требования),
 * «суровые» события получают рост веса со временем (давление месяца, до ×2 к 36-му).
 * @returns событие или null, если пул пуст даже после размягчения кулдаунов.
 */
export function pickEvent(events, state, rng) {
  let pool = eligibleEvents(events, state).filter((e) => e.id !== state.lastEventId);

  // Пул иссяк — «размягчаем» кулдауны (но once-события и условия уважаем).
  if (pool.length === 0) {
    pool = events.filter((e) => (
      (!e.once || state.used[e.id] == null)
      && (!e.char || e.char.includes(state.charId))
      && (!e.minMonth || state.month >= e.minMonth)
      && (!e.maxMonth || state.month <= e.maxMonth)
      && (!e.cond || e.cond(state))
      && e.id !== state.lastEventId
    ));
  }
  if (pool.length === 0) return null;

  // Требования фракций (давление) появляются с вероятностью 42%, если есть обычные события.
  const demands = pool.filter((e) => e.type === 'demand');
  const regular = pool.filter((e) => e.type !== 'demand');
  const wantDemand = demands.length > 0 && (regular.length === 0 || rng.chance(0.42));
  const cands = wantDemand ? demands : (regular.length ? regular : demands);

  // Давление времени: к 36-му месяцу вес суровых событий удваивается — поздние месяцы опаснее.
  const pressure = 1 + Math.min(1, state.month / 36);
  return rng.weighted(cands, (e) => (e.weight ?? 1) * (e.severe ? pressure : 1));
}

// Все события-требования фракции (для панели «Ещё» — что от неё хотят).
export function demandsForFaction(events, factionId) {
  return events.filter((e) => e.type === 'demand' && e.faction === factionId);
}
