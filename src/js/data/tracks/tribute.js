// Дань оригиналу (4 джингла loop:false): собственные чиптюн-аранжировки мелодий
// из первой игры Dictator (1982–1983). Все произведения — общественное достояние
// (шотландская и русская народные песни, гимн США Дж. С. Смита, Похоронный марш Шопена).
// Мелодии даны узнаваемо (интервалы и ритм оригиналов), бас и барабаны — аранжировка.
export default [
  {
    // My Bonnie Lies Over the Ocean (шотландская народная, 1881) — инаугурация, старт партии.
    // Соль мажор, 3/4: куплет «My Bonnie lies over the ocean, my Bonnie lies over the sea»
    // (8 тактов с затактом «My»): вальсовый бас (корень–квинта–корень) и кик-снейр-хэт.
    id: 'tribute_bonnie',
    title: 'Мой Бонни (My Bonnie Lies Over the Ocean)',
    bpm: 128,
    loop: false,
    gain: 0.95,
    patterns: {
      lead: 'D4:4 B4:4 A4:4 G4:4 A4:4 G4:4 E4:4 D4:4 B3:12 -:4 D4:4 B4:4 A4:4 G4:4 G4:4 F#4:4 G4:4 A4:16 -:8',
      bass: 'D3:4 G2:4 D3:4 G2:4 C3:4 G3:4 C3:4 G2:4 D3:4 G2:4 G2:4 D3:4 D3:4 G2:4 D3:4 G2:4 A2:4 E3:4 A2:4 D3:4 A3:4 D3:4 D3:4 A3:4 D3:4',
      drums: '....K...S...H...K...S...H...K...S...H...K...S...H...K...S...H...K...S...H...K...S...H...K...S...O...',
    },
  },
  {
    // Song of the Volga Boatmen / «Эй, ухнем» (русская народная, собр. М. Балакирев, 1866) —
    // помощь «восточного блока»/КНР. Ре минор, 4/4, медленный тяжёлый «бурлацкий» шаг:
    // припев «Эй, ухнем! Эй, ухнем! Ещё разик, ещё раз!» (4 такта).
    id: 'tribute_volga',
    title: 'Эй, ухнем (Song of the Volga Boatmen)',
    bpm: 84,
    loop: false,
    gain: 0.95,
    patterns: {
      lead: 'C5:2 A4:2 D5:4 A4:6 -:2 C5:2 A4:2 D5:4 A4:6 -:2 C5:4 F5:4 E5:2 F5:1 E5:1 D5:4 C5:2 A4:2 D5:4 A4:6 -:2',
      bass: 'A2:4 D2:4 D3:4 A2:4 A2:4 D2:4 D3:4 A2:4 A2:4 F2:4 C3:4 D2:4 A2:4 D2:4 D3:4 D2:4',
      drums: 'K...S...K.K.S...K...S...K.K.S...K..KS..KK..KS..HK...S...K.K.S.O.',
    },
  },
  {
    // The Star-Spangled Banner (муз. John Stafford Smith, 1773/1814) — помощь США.
    // До мажор, 3/4: первый период «O say can you see… at the twilight's last gleaming»
    // (8 тактов с затактом; характерная повышенная IV ступень F#4 на слове «what»).
    id: 'tribute_anthem',
    title: 'Гимн США (The Star-Spangled Banner)',
    bpm: 128,
    loop: false,
    gain: 0.95,
    patterns: {
      lead: 'G4:3 E4:1 C4:4 E4:4 G4:4 C5:8 E5:3 D5:1 C5:4 E4:4 F#4:4 G4:8 G4:2 G4:2 E5:6 D5:2 C5:4 B4:8 A4:2 B4:2 C5:8 G4:4 E4:4 C4:8',
      bass: 'G2:4 C3:4 G3:4 C3:4 A2:4 E3:4 A2:4 A2:4 E3:4 D3:4 G2:4 D3:4 G2:4 C3:4 G3:4 C3:4 G2:4 D3:4 G2:4 C3:4 G3:4 C3:4 C3:4 E3:4 C3:4',
      drums: '....K...S...K.H.K...S...K.H.K...S...K.H.K...S...K.H.K...S...K.H.K...S...K.H.K...S...K.H.K...S...O...',
    },
  },
  {
    // Chopin, Marche funèbre (Соната № 2 сиb-moll, op. 35, ч. 3) — печальный финал.
    // Сиb минор (натуральный), 4/4: такты 1–2 «дум-да-да-дум-дууум» на педали Bb
    // (i–VI: Bb–Gb), такты 7–8 нисходящая фраза Bb–Ab–Gb–F–F дважды и каденция F–Db–Bb.
    id: 'tribute_funeral',
    title: 'Похоронный марш (Chopin, Funeral March)',
    bpm: 92,
    loop: false,
    gain: 0.92,
    patterns: {
      lead: 'Bb3:4 Bb3:3 Bb3:1 Bb3:8 Bb3:4 Bb3:3 Bb3:1 Bb3:8 Bb4:3 Ab4:1 Gb4:3 F4:1 F4:4 -:4 Bb4:3 Ab4:1 Gb4:3 F4:1 F4:4 Db4:4 Bb3:8',
      bass: 'Bb2:4 Gb2:4 Bb2:4 Gb2:4 Bb2:4 Gb2:4 Bb2:4 Gb2:4 Bb2:4 Gb2:4 Bb2:4 Gb2:4 Bb2:4 Gb2:4 Bb2:4 Gb2:4 Bb2:8',
      drums: 'K...S...K...S...K...S...K...S...K...S...K...S...K...S...K...S...K...S.S.',
    },
  },
];
