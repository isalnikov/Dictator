// Месячная экономика: доходы, расходы, дрейф показателей. Чистые вычисления без мутаций.
import { economyMods } from './mechanics.js';
// Округление до сотых — дрейфы хранятся с небольшой точностью, чтобы не копить шум.
function r2(x) {
  return Math.round(x * 100) / 100;
}

/**
 * Вклад усталости избирателей в месячные дрейфы (отрицательные числа или 0).
 * f = max(0, month − fatigueStart); при f = 0 усталости нет.
 * @param {number} month месяц власти (1..)
 * @param {number} [fatigueStart=6] месяц, с которого начинается отсчёт (Картман — 10)
 * @returns {{popularity:number, stability:number}}
 */
export function fatigueDrifts(month, fatigueStart = 6) {
  const f = Math.max(0, month - fatigueStart);
  if (f <= 0) return { popularity: 0, stability: 0 };
  return {
    popularity: -r2(1.5 + f * 0.092),
    stability: -r2(0.6 + f * 0.066),
  };
}

/**
 * Месячный бюджет и дрейфы показателей. Чистая функция: state не мутирует,
 * все дельты возвращаются наружу — применяет их движок (startMonth).
 * @returns {{income:number, expenses:number, net:number, drifts:Object}}
 */
export function computeEconomy(state) {
  const s = state.stats;
  // Пассивные поправки секретных президентов (Ленин, Бендер, Вито, Мегамозг, Планктон, Картман)
  const mods = economyMods(state);
  // Баланс (после симуляций, docs/reports/BALANCE.md):
  // — содержание силового блока умеренное, чтобы «силовик» не разорялся мгновенно;
  // — инфляция ожиданий: расходы растут ~0.8% в месяц;
  // — усталость избирателей: с 7-го месяца (после 6-го) популярность и стабильность постепенно тают,
  //   и удержаться до переизбрания (48 мес.) становится всё труднее.
  // Рост расходов: +0.8% за месяц, потолок +60% (накопленная «инфляция ожиданий»).
  const growth = 1 + Math.min(0.6, state.month * 0.008);
  // Доход: база 75 + экономика×1.5; режется коррупцией (до ~−45%) и высокой инфляцией (свыше 15%).
  const income = Math.round(
    (75 + s.economy * 1.5) * (1 - s.corruption / 220) * (1 - Math.max(0, s.inflation - 15) / 150),
  );
  // Расходы: содержание армии, охраны, служб, аппарата и стабильности + база; всё умножается на growth.
  const expenses = Math.round(
    (60 + s.army * 0.26 + (s.guard || 0) * 0.1 + s.services * 0.22 + s.bureaucracy * 0.27 + s.stability * 0.1) * growth,
  );
  const net = income - expenses;

  const drifts = {};
  // Инфляция: слабая экономика гонит её вверх, сильная — вниз; коррупция и поздние месяцы добавляют.
  drifts.inflation = r2(
    (s.economy < 40 ? 0.7 : s.economy > 65 ? -0.5 : -0.15)
    + (s.corruption > 60 ? 0.25 : 0)
    + (state.month > 24 ? 0.15 : 0),
  );
  // Коррупция: растёт при слабом аппарате и слабой прессе; сильная пресса (>70) её сдерживает.
  drifts.corruption = r2(
    (s.bureaucracy < 35 ? 0.5 : s.bureaucracy > 65 ? -0.3 : 0)
    + (s.media < 35 ? 0.2 : 0)
    - (s.media > 70 ? 0.15 : 0),
  );
  // Экономика: высокая инфляция её топит, низкая — растит; коррупция >60 вредит, <30 помогает.
  drifts.economy = r2(
    (s.inflation > 25 ? -0.7 : s.inflation < 9 ? 0.35 : -0.1)
    + (s.corruption > 60 ? -0.45 : s.corruption < 30 ? 0.25 : 0),
  );
  // Популярность: инфляция >20 бьёт; сильная экономика и живые медиа поддерживают, провал — роняют.
  drifts.popularity = r2(
    (s.inflation > 20 ? -0.6 : 0)
    + (s.economy > 65 ? 0.25 : s.economy < 35 ? -0.5 : 0)
    + (s.media > 60 ? 0.15 : s.media < 30 ? -0.2 : 0),
  );
  // Стабильность: проседает от низкой популярности, слабой армии и репутации;
  // связка «живые медиа + высокая популярность» слегка стабилизирует.
  drifts.stability = r2(
    (s.popularity < 25 ? -0.6 : 0)
    + (s.army < 25 ? -0.5 : 0)
    + (s.reputation < 25 ? -0.3 : 0)
    + (s.media > 60 && s.popularity > 60 ? 0.15 : 0),
  );
  // Личные деньги: 2% от коррупции в месяц (множитель wealthMult — у Бендера ×2).
  drifts.wealth = r2(s.corruption * 0.02 * (mods.wealthMult || 1));
  // Пассивки секретных президентов: добавки к дрейфам коррупции/инфляции и любые кастомные дрейфы.
  drifts.corruption = r2((drifts.corruption || 0) + (mods.corruptionExtra || 0));
  drifts.inflation = r2((drifts.inflation || 0) + (mods.inflationExtra || 0));
  for (const [k, v] of Object.entries(mods.drift || {})) drifts[k] = r2((drifts[k] || 0) + v);

  // Усталость избирателей: действует с месяца (fatigueStart + 1); по умолчанию fatigueStart = 6,
  // то есть с 7-го месяца власти. f = month − fatigueStart:
  //   популярность −(1.5 + 0.092·f) в месяц, стабильность −(0.6 + 0.066·f) в месяц.
  // Фактические значения: мес. 7 → −1.59 / −0.67; мес. 24 → −3.16 / −1.79;
  // мес. 48 → −5.36 / −3.37. Картман («Respect My Authority!») сдвигает старт на 10
  // (усталость с 11-го месяца) ценой +0.05 инфляции и −0.2 экономики в месяц.
  const fat = fatigueDrifts(state.month, mods.fatigueStart ?? 6);
  if (fat.popularity) drifts.popularity = r2((drifts.popularity || 0) + fat.popularity);
  if (fat.stability) drifts.stability = r2((drifts.stability || 0) + fat.stability);

  return { income, expenses, net, drifts };
}
