// Выбор события месяца: условия, кулдауны, веса, давление со временем.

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

  const demands = pool.filter((e) => e.type === 'demand');
  const regular = pool.filter((e) => e.type !== 'demand');
  const wantDemand = demands.length > 0 && (regular.length === 0 || rng.chance(0.42));
  const cands = wantDemand ? demands : (regular.length ? regular : demands);

  const pressure = 1 + Math.min(1, state.month / 36);
  return rng.weighted(cands, (e) => (e.weight ?? 1) * (e.severe ? pressure : 1));
}

export function demandsForFaction(events, factionId) {
  return events.filter((e) => e.type === 'demand' && e.faction === factionId);
}
