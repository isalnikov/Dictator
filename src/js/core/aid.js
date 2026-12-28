// Иностранная помощь (как в оригинальном Dictator): в меню можно попросить денег
// у США или внешних партнёров. Не чаще раза в 8 месяцев; шанс зависит от отношений
// с лучшим партнёром (США/КНР/ЕС), при отказе отношения слегка портятся.
import { applyEffects } from './effects.js';
import { subRng } from './state.js';
import { t } from './i18n.js';
import { fmtMoney } from './format.js';

export const FOREIGN_AID_AMOUNT = 90; // млн в казну за успешный запрос
export const FOREIGN_AID_COOLDOWN = 8; // месяцев между запросами
export const FOREIGN_AID_MIN_RELATION = 35; // ниже — партнёры даже не рассматривают просьбу
export const FOREIGN_AID_PARTNERS = ['usa', 'china', 'eu'];

/** Добавляет запись в журнал (локальная копия, чтобы не было цикла с engine.js). */
function addLog(state, text, kind = 'action') {
  state.log.push({ month: state.month, text, kind });
  if (state.log.length > 60) state.log.splice(0, state.log.length - 60);
}

/** Лучший партнёр по текущим отношениям: { id, stat, relation }; при равенстве — США, КНР, ЕС. */
export function bestAidPartner(state) {
  let best = { id: 'usa', stat: 'usa', relation: Number(state.stats.usa) || 0 };
  for (const id of FOREIGN_AID_PARTNERS.slice(1)) {
    const relation = Number(state.stats[id]) || 0;
    if (relation > best.relation) best = { id, stat: id, relation };
  }
  return best;
}

/** Сколько месяцев до следующего запроса (0 — можно просить сейчас). */
export function aidCooldownLeft(state) {
  const last = state.flags && state.flags.lastAidMonth;
  if (last == null) return 0;
  return Math.max(0, FOREIGN_AID_COOLDOWN - (state.month - last));
}

/** Шанс успеха (0.2–0.85): растёт с отношениями с выбранным партнёром. */
export function aidChance(state, partner = bestAidPartner(state)) {
  return Math.min(0.85, Math.max(0.2, 0.15 + partner.relation * 0.007));
}

/**
 * Запрос иностранной помощи. Мутирует state:
 *  - успех: +90 млн в казну и +к отношениям с партнёром (+5, с софт-капом);
 *  - отказ: отношения с партнёром −2, денег нет;
 *  - в любом случае запускается кулдаун 8 месяцев.
 * @returns {{ok:true, success:boolean, partner:string, amount:number, chance:number, deltas:object} | {ok:false, reason:string}}
 */
export function requestForeignAid(state) {
  if (state.phase === 'ended') return { ok: false, reason: t('reason.ended') };
  const cd = aidCooldownLeft(state);
  if (cd > 0) return { ok: false, reason: t('reason.aid_cooldown', { n: cd }) };
  const partner = bestAidPartner(state);
  if (partner.relation < FOREIGN_AID_MIN_RELATION) {
    return {
      ok: false,
      reason: t('reason.aid_no_trust', { relation: Math.round(partner.relation), min: FOREIGN_AID_MIN_RELATION }),
    };
  }
  state.flags.lastAidMonth = state.month;
  const chance = aidChance(state, partner);
  const success = subRng(state, 'aid').chance(chance);
  const partnerName = t(`aid.partner.${partner.id}`);
  if (success) {
    const deltas = applyEffects(state, { treasury: FOREIGN_AID_AMOUNT, [partner.stat]: 5 });
    state.counters.aidReceived = (state.counters.aidReceived || 0) + 1;
    addLog(state, t('log.aid_received', { partner: partnerName, amount: fmtMoney(FOREIGN_AID_AMOUNT) }), 'action');
    return { ok: true, success: true, partner: partner.id, amount: FOREIGN_AID_AMOUNT, chance, deltas };
  }
  const deltas = applyEffects(state, { [partner.stat]: -2 });
  addLog(state, t('log.aid_refused', { partner: partnerName }), 'action');
  return { ok: true, success: false, partner: partner.id, amount: 0, chance, deltas };
}
