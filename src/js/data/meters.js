// Шкалы секретных президентов (0–100). Хранятся в state.meters, показываются в HUD рядом с фракциями.
export const METERS = {
  revolution: { key: 'revolution', name: 'Мировой пожар', short: 'Пожар', color: '#d0452f', desc: 'Экспорт революции: растёт от революционных решений и способности Ленина.' },
  plan: { key: 'plan', name: 'Пятилетка', short: 'Пятилетка', color: '#c98f3d', desc: 'Выполнение плана: при 100% — награда, шкала сбрасывается.' },
  family: { key: 'family', name: 'Сила семьи', short: 'Семья', color: '#b08a5a', desc: 'Личная лояльность и долги перед семьёй: тает на 1% в месяц.' },
  tech: { key: 'tech', name: 'Технологии', short: 'Технологии', color: '#4f9fd8', desc: 'Технологический уровень страны: ускоряет экономику.' },
  scheme: { key: 'scheme', name: 'План захвата мира', short: 'План', color: '#6fbf4a', desc: 'Секретный план: при 100% — осуществлён, шкала сбрасывается.' },
};

export const METER_KEYS = Object.keys(METERS);

export function meterInfo(key) {
  return METERS[key] || null;
}
