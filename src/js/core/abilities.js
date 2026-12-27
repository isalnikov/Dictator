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
      effects: { treasury: 55, oligarchs: 8, reputation: -4, inflation: 1.5 },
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
      effects: { treasury: 35, bureaucracy: 6, oligarchs: 6, economy: 4 },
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
    run: (state, rng) => (rng.chance(0.5)
      ? { effects: { treasury: 120, economy: 6, reputation: 6, media: 4 }, text: '«Колонизация Марса» — Марсианская колония привлекла инвестиции! Акции «Марс-Ойл» взлетели.' }
      : { effects: { treasury: -100, popularity: -5, economy: -4, reputation: -4 }, text: '«Колонизация Марса» — Ракета взорвалась на старте. Вместе с бюджетом.' }),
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
      effects: { bureaucracy: 5, economy: 4, stability: 5, treasury: -35 },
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
      : { effects: { treasury: -80, stability: -7, popularity: -5, economy: -3 }, text: '«Эксперимент» — Лаборатория накрыла половину города. В хорошем смысле… почти.' }),
  },

  // ---------- Секретные президенты (T-072) ----------
  lenin: {
    run: (state) => {
      const hot = (state.meters?.revolution ?? 0) >= 60;
      return {
        effects: { popularity: hot ? 8 : 6, china: 5, usa: -7, eu: -6, media: -3 },
        meters: { revolution: 14 },
        text: hot
          ? '«Мировая революция» — Пожар охватил полмира! Броневик на площади, сочувствующие в телеграмме, послы в панике.'
          : '«Мировая революция» — Листовки, броневик и экспорт революции. Соседи уже переписывают гимны.',
      };
    },
  },
  stalin: {
    run: () => ({
      effects: { army: 6, economy: 4, bureaucracy: 2, treasury: -35, popularity: -4 },
      meters: { plan: 22 },
      text: '«Пятилетний план» — План на пятилетку подписан за один вечер. Норма выработки повышена, энтузиазм — по разнарядке.',
    }),
  },
  bender: {
    run: (state, rng) => (rng.chance(0.55)
      ? { effects: { treasury: 60, wealth: 10, corruption: 3, economy: 2 }, text: '«У меня есть план!» — Схема сработала: деньги пришли, комиссия нашла вас сама.' }
      : { effects: { treasury: -50, wealth: 5, corruption: 5, popularity: -4, media: -4 }, text: '«У меня есть план!» — Схема не сработала: бюджет похудел, а личный счёт всё равно пополнился. Мелочь, а приятно.' }),
  },
  borat: {
    run: (state, rng) => (rng.chance(0.5)
      ? { effects: { usa: 9, china: 9, eu: 9, reputation: 8, treasury: 60, popularity: 5 }, text: '«Great Success!» — Иностранные лидеры в восторге, контракты подписаны, послы аплодируют стоя.' }
      : { effects: { reputation: -7, stability: -4, usa: -6, eu: -6, china: 4, popularity: 6 }, text: '«Great Success!» — На пресс-конференции случился скандал. Дома смеются, за границей хватаются за голову.' }),
  },
  vito: {
    run: (state) => {
      const close = (state.meters?.family ?? 0) >= 70;
      return {
        effects: { oligarchs: 8, bureaucracy: 6, services: 5, treasury: -25, media: -3, popularity: -3, ...(close ? { stability: 5 } : {}) },
        meters: { family: 10 },
        text: close
          ? '«Предложение, от которого нельзя отказаться» — Враждующие элиты сели за один стол. Семья довольна, стабильность окрепла.'
          : '«Предложение, от которого нельзя отказаться» — Конверт передан, ручка подписана, нужные люди кивнули.',
      };
    },
  },
  megamind: {
    run: (state, rng) => (rng.chance(0.6)
      ? { effects: { economy: 6, reputation: 5, treasury: 40, media: 3 }, meters: { tech: 15 }, text: '«Гениальный план» — Изобретение работает! Презентация прошла блестяще.' }
      : { effects: { treasury: -45, stability: -4, popularity: -3, economy: -3 }, meters: { tech: 5 }, text: '«Гениальный план» — Лаборатория взлетела на воздух. Это было запланировано! Технология всё равно получена.' }),
  },
  plankton: {
    run: (state, rng) => (rng.chance(0.55)
      ? { effects: { treasury: 35, services: 5, popularity: 3, economy: 2 }, meters: { scheme: 8 }, text: '«КРАБСБУРГЕР!» — Операция прошла блестяще: формула украдена, казна пополнена, никто ничего не заметил.' }
      : { effects: { treasury: -25, popularity: -5, stability: -4, media: -4 }, meters: { scheme: -12 }, text: '«КРАБСБУРГЕР!» — Операция провалилась: охрана поймала вас за секунду до триумфа.' }),
  },
  cartman: {
    run: () => ({
      effects: { popularity: 9, media: 5, stability: -2, oligarchs: -3, bureaucracy: -2, treasury: -20 },
      text: '«Я не виноват!» — Вина переложена на олигархов и бюрократов. Народ доволен, рейтинг шоу растёт.',
    }),
  },
};
