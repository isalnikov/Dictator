// Месячная экономика: доходы, расходы, дрейф показателей. Чистые вычисления без мутаций.
function r2(x) {
  return Math.round(x * 100) / 100;
}

/**
 * Возвращает { income, expenses, net, drifts }.
 * drifts — дельты показателей за месяц (включая прирост личных денег от коррупции).
 */
export function computeEconomy(state) {
  const s = state.stats;
  const growth = 1 + Math.min(0.5, state.month * 0.006); // инфляция ожиданий: расходы растут со временем
  const income = Math.round(
    (70 + s.economy * 1.5) * (1 - s.corruption / 220) * (1 - Math.max(0, s.inflation - 15) / 150),
  );
  const expenses = Math.round(
    (60 + s.army * 0.45 + s.services * 0.35 + s.bureaucracy * 0.4 + s.stability * 0.1) * growth,
  );
  const net = income - expenses;

  const drifts = {};
  drifts.inflation = r2(
    (s.economy < 40 ? 0.7 : s.economy > 65 ? -0.5 : -0.15)
    + (s.corruption > 60 ? 0.25 : 0)
    + (state.month > 24 ? 0.15 : 0),
  );
  drifts.corruption = r2(
    (s.bureaucracy < 35 ? 0.5 : s.bureaucracy > 65 ? -0.3 : 0)
    + (s.media < 35 ? 0.2 : 0)
    - (s.media > 70 ? 0.15 : 0),
  );
  drifts.economy = r2(
    (s.inflation > 25 ? -0.7 : s.inflation < 9 ? 0.35 : -0.1)
    + (s.corruption > 60 ? -0.45 : s.corruption < 30 ? 0.25 : 0),
  );
  drifts.popularity = r2(
    (s.inflation > 20 ? -0.6 : 0)
    + (s.economy > 65 ? 0.25 : s.economy < 35 ? -0.5 : 0)
    + (s.media > 60 ? 0.15 : s.media < 30 ? -0.2 : 0),
  );
  drifts.stability = r2(
    (s.popularity < 25 ? -0.6 : 0)
    + (s.army < 25 ? -0.5 : 0)
    + (s.reputation < 25 ? -0.3 : 0)
    + (s.media > 60 && s.popularity > 60 ? 0.15 : 0),
  );
  drifts.wealth = r2(s.corruption * 0.02);

  return { income, expenses, net, drifts };
}
