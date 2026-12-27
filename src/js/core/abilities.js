// Специальные способности 15 персонажей. Ключ = id персонажа (ability.id совпадает с id персонажа).
// run(state, rng) → { effects, text, delayed? }. Кулдаун берётся из data/characters.js (ability.cooldown).

export const ABILITY_RUNNERS = {
  obama: {
    run: () => ({
      effects: { popularity: 7, media: 8, reputation: 6, usa: 5, eu: 5 },
      text: '«Yes, we can!» — Надежда снова в моде: улицы аплодируют, пресса в восторге.',
    }),
  },
  trump: {
    run: () => ({
      effects: { treasury: 110, oligarchs: 9, reputation: -4, inflation: 1 },
      text: '«The Greatest Deal» — Сделка века: деньги пришли, объяснять детали никому не обязательно.',
    }),
  },
  putin: {
    run: () => ({
      effects: { services: 10, army: 6, stability: 5 },
      text: '«Совещание в закрытом кабинете» — Спецслужбы доложили всё. Даже то, что вы не спрашивали.',
    }),
  },
  boss_baby: {
    run: () => ({
      effects: { treasury: 70, bureaucracy: 8, oligarchs: 6, economy: 5 },
      text: '«Совет директоров» — Требование фракции отклонено по регламенту. Всем спасибо, все свободны.',
    }),
  },
  boris: {
    run: () => ({
      effects: { reputation: 8, usa: 10, eu: -8, popularity: 6, media: 4 },
      text: '«Get Brexit Done!» — Курс внешней политики изменён. Какой именно — уточним позже.',
    }),
  },
  musk: {
    run: (state, rng) => (rng.chance(0.55)
      ? { effects: { treasury: 180, economy: 8, reputation: 8, media: 5 }, text: '«Колонизация Марса» — Марсианская колония привлекла инвестиции! Акции «Марс-Ойл» взлетели.' }
      : { effects: { treasury: -120, popularity: -6, economy: -5, reputation: -4 }, text: '«Колонизация Марса» — Ракета взорвалась на старте. Вместе с бюджетом.' }),
  },
  kim: {
    run: () => ({
      effects: { army: 12, stability: 5, treasury: -30, popularity: -2 },
      text: '«Великий парад» — Парад прошёл блестяще. Генералы плачут от умиления. По расписанию.',
    }),
  },
  homer: {
    run: () => ({
      effects: { treasury: -35, popularity: 12, stability: 4, inflation: 1.5 },
      text: '«Донатсы для всех!» — Народ счастлив. Казна в недоумении. D\'oh!',
    }),
  },
  mr_bean: {
    run: () => ({
      effects: { stability: 10, services: 6, popularity: 5 },
      text: '«Я ничего не трогал!» — Заговор раскрыт случайно. Виновных никто не понял, но они сознались.',
    }),
  },
  shrek: {
    run: () => ({
      effects: { popularity: 10, stability: 8, economy: 4 },
      text: '«Это моё болото!» — Регионы успокоились: в болоте снова порядок.',
    }),
  },
  vader: {
    run: () => ({
      effects: { army: 12, services: 10, popularity: -6, media: -5 },
      text: '«I am your father» — Армия и спецслужбы перешли на тёмную сторону. Дисциплина идеальная.',
    }),
  },
  napoleon: {
    run: () => ({
      effects: { bureaucracy: 8, economy: 7, stability: 5, treasury: -25 },
      text: '«Кодекс Наполеона» — Реформы подписаны. Аппарат впервые работает без напоминаний.',
    }),
  },
  general_divan: {
    run: (state, rng) => (rng.chance(0.7)
      ? { effects: { army: 10, stability: 3 }, text: '«Диванный приказ» — Приказ с дивана исполнен! Даже генералы удивились.' }
      : { effects: { army: 3, stability: -5, popularity: -3 }, text: '«Диванный приказ» — Половина приказа ушла не туда. Какая именно — неясно.' }),
  },
  king_pelmeni: {
    run: () => ({
      effects: { treasury: -60, popularity: 14, stability: 4, inflation: 2 },
      text: '«Пельмени для всех!» — Очередь за пельменями растянулась до границы. Сыт — значит доволен.',
    }),
  },
  professor_chaos: {
    run: (state, rng) => (rng.chance(0.5)
      ? { effects: { treasury: 150, economy: 10, reputation: 5 }, text: '«Эксперимент» — Изобретение работает! Кажется, это безопасно.' }
      : { effects: { treasury: -80, stability: -7, popularity: -5, economy: -3 }, text: '«Эксперимент» — Лаборатория накрыла половину города. В хорошем смысле... почти.' }),
  },
};
