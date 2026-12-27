// Игровые действия (6 джинглов): выбор персонажа, инаугурация, указ, деньги, переговоры, цель.
export default [
  {
    id: 'select_char',
    title: 'Выбор президента',
    bpm: 126,
    loop: false,
    gain: 0.95,
    patterns: {
      lead: 'B4:2 E5:2 G5:2 B5:4 A5:2 B5:2 E5:2 G5:2 B5:4 D6:2 B5:2 E6:6 -:8',
      bass: 'E3:4 E3:4 G3:4 G3:4 E3:4 E3:4 B3:4 B3:4 E3:8 -:8',
      drums: 'K...S...K...S...K...S...K.K.S...K...S...',
    },
  },
  {
    id: 'inauguration',
    title: 'Инаугурация',
    bpm: 112,
    loop: false,
    gain: 0.95,
    patterns: {
      lead: 'C5:2 C5:2 C5:2 E5:2 G5:6 G5:2 E5:2 G5:2 C6:8 -:8',
      bass: 'C3:4 C3:4 C3:4 C3:4 G3:4 G3:4 C3:8 -:8',
      arp: 'E4:4 G4:4 C5:4 E4:4 D4:4 G4:4 E4:8 -:8',
      drums: 'K...S...K...S...K...S...K...S...',
    },
  },
  {
    id: 'decree_sign',
    title: 'Подписание указа',
    bpm: 132,
    loop: false,
    gain: 0.9,
    patterns: {
      lead: 'C5:2 E5:2 G5:3 -:1 C6:2 G5:2 E5:2 C5:2 G4:2 C5:2 -:4',
      bass: 'C3:4 G3:4 C3:4 -:4',
      drums: 'K...S.......',
    },
  },
  {
    id: 'money_gain',
    title: 'Получение денег',
    bpm: 150,
    loop: false,
    gain: 0.9,
    patterns: {
      lead: 'B5:1 E6:1 B5:1 E6:1 G6:3 -:2 C6:2 E6:2 G6:4',
      bass: 'E3:4 A3:4 C4:6',
      drums: '..H...H...H.....',
    },
  },
  {
    id: 'negotiation',
    title: 'Успешные переговоры',
    bpm: 120,
    loop: false,
    gain: 0.9,
    patterns: {
      lead: 'A4:2 C5:2 E5:2 A5:2 G5:2 E5:2 C5:2 E5:2 A5:4 -:4',
      bass: 'A2:4 E3:4 A2:4 E3:4 A2:8',
      drums: 'K...H...S...H...K...H...',
    },
  },
  {
    id: 'goal_done',
    title: 'Личная цель выполнена',
    bpm: 132,
    loop: false,
    gain: 0.95,
    patterns: {
      lead: 'C5:2 E5:2 G5:2 C6:4 B5:2 C6:2 D6:4 E6:6 -:6',
      bass: 'C3:4 C3:4 F3:4 G3:4 C3:8 -:6',
      arp: 'E4:4 G4:4 A4:4 B4:4 C5:8 -:6',
      drums: 'K...S...K...S...K.K.S...',
    },
  },
];
