// 7 фракций. Лояльность = соответствующий показатель; сила растёт со временем и при высокой лояльности.
export const FACTIONS = [
  { id: 'people', name: 'Народ', stat: 'popularity', basePower: 55, icon: 'people', want: 'Еда, зарплаты и спокойствие' },
  { id: 'army', name: 'Армия', stat: 'army', basePower: 60, icon: 'army', want: 'Жалованье, техника и влияние' },
  { id: 'oligarchs', name: 'Олигархи', stat: 'oligarchs', basePower: 55, icon: 'oligarchs', want: 'Низкие налоги и контракты' },
  { id: 'services', name: 'Спецслужбы', stat: 'services', basePower: 50, icon: 'services', want: 'Финансирование и полномочия' },
  { id: 'bureaucracy', name: 'Бюрократия', stat: 'bureaucracy', basePower: 45, icon: 'bureaucracy', want: 'Привилегии и бюджеты' },
  { id: 'media', name: 'Медиа', stat: 'media', basePower: 45, icon: 'media', want: 'Свобода или контроль' },
  { id: 'foreign', name: 'Внешние державы', stat: 'reputation', basePower: 40, icon: 'foreign', want: 'Союзы, ресурсы и влияние' },
];

export const FACTION_BY_ID = Object.fromEntries(FACTIONS.map((f) => [f.id, f]));
