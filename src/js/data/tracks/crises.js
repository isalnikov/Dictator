// Кризисы (6) и финалы (4): короткие джинглы loop:false, характеры — см. docs/spec/TRACKS_SCHEMA.md.
export default [
  {
    // Тревожные фанфары: ре минор, хроматическая тревога C#, финал — нависающая мажорная кварта-терция A-dur.
    id: 'crisis_coup',
    title: 'Государственный переворот',
    bpm: 144,
    loop: false,
    gain: 0.95,
    patterns: {
      lead: 'D4:2 F4:2 A4:2 D5:4 C#5:2 D5:2 F5:4 E5:2 D5:2 C#5:2 A4:2 F4:2 A4:2 C#5:2 E5:2 A5:6 -:2',
      bass: 'D2:4 A2:4 D2:4 F2:4 D2:4 A2:4 A2:4 E3:4 A2:10',
      drums: 'K...S...K...S...K...S...K...S...K..S.S..O.',
    },
  },
  {
    // Бунт: скандирующий мотив над Am-педалью, маршевые барабаны с двойным ударом.
    id: 'crisis_revolt',
    title: 'Народный бунт',
    bpm: 152,
    loop: false,
    gain: 0.95,
    patterns: {
      lead: 'E5:2 E5:2 G5:2 A5:4 G5:2 E5:2 D5:4 E5:2 G5:2 A5:4 C6:2 B5:2 A5:6 -:2',
      bass: 'A2:2 A2:2 E3:2 A2:2 A2:2 A2:2 G2:2 A2:2 A2:2 A2:2 E3:2 A2:2 F2:2 E3:2 A2:2 E3:2 A2:6',
      drums: 'K.SKSKS.K.SKSKS.K.SKSKS.K.SKSKS.KSS.O.',
    },
  },
  {
    // Падающие аккорды: диатонический нисходящий спуск c-moll, падающие трезвучия строго под басом, медленный doom-темп.
    id: 'crisis_economic',
    title: 'Экономический крах',
    bpm: 100,
    loop: false,
    gain: 0.9,
    patterns: {
      lead: 'G4:2 C5:2 Bb4:2 G4:2 F4:2 Eb4:2 C4:2 Bb3:4 G3:4 F3:2 Eb3:2 D3:2 Eb3:2 C3:8 -:2',
      bass: 'C3:4 Bb2:4 Ab2:4 G2:4 F2:4 Eb2:4 D2:4 C2:4 C3:8',
      arp: 'C4:2 Eb4:2 Bb3:2 D4:2 Ab3:2 C4:2 G3:2 Bb3:2 F3:2 Ab3:2 Eb3:2 G3:2 D3:2 F3:2 C4:2 Eb4:2 C4:8',
      drums: 'K.......S.......K.......S.......S...O...',
    },
  },
  {
    // Репортёрская суета: нервный хроматико-блюзовый бег, суетливые ударные.
    id: 'crisis_scandal',
    title: 'Скандал',
    bpm: 160,
    loop: false,
    gain: 0.9,
    patterns: {
      lead: 'C5:2 B4:2 C5:2 Eb5:2 D5:2 C5:2 B4:2 G4:2 C5:1 B4:1 C5:1 Eb5:2 G5:2 Eb5:2 D5:2 C5:2 B4:2 C5:4 Eb5:2 D5:2 C5:2 B4:2 C5:4 -:1',
      bass: 'C3:2 G2:2 C3:2 G2:2 Ab2:2 G2:2 Ab2:2 G2:2 C3:2 G2:2 C3:2 G2:2 Eb3:2 G3:2 Eb3:2 G2:2 C3:2 G2:2 C3:2 G2:2 Ab2:2 G2:2 C3:2 C3:2',
      drums: 'K.H.S.H.K.H.S.H.K.H.S.H.K.H.S.HS.H.S.H.K.H.S.HO.',
    },
  },
  {
    // Резкий удар: хроматический подкат (хэты четвертями) — пауза в лиде (шаги 18–20) — удар бочки K@20 с открытым хэтом O@21 — обвал вниз.
    id: 'crisis_assassination',
    title: 'Покушение',
    bpm: 150,
    loop: false,
    gain: 0.95,
    patterns: {
      lead: 'E4:2 Eb4:2 E4:2 F4:2 Gb4:2 G4:2 Ab4:2 A4:2 B4:2 -:2 D5:4 C#5:2 C5:2 B4:2 Bb4:2 A4:4 G4:2 F#4:2 G4:8',
      bass: 'E2:2 E2:2 E2:2 E2:2 E2:2 E2:2 E2:2 E2:2 -:8 A2:4 D3:4 G2:4 D2:4 A2:4 D2:4',
      drums: 'H...H...H...H.......KO...S.S.S.S.S.S............',
    },
  },
  {
    // Стремительный побег: устремлённые восходящие арпеджио e-moll, галопирующий ритм.
    id: 'crisis_escape',
    title: 'Побег',
    bpm: 168,
    loop: false,
    gain: 0.9,
    patterns: {
      lead: 'E4:1 G4:1 B4:1 E5:2 B4:2 G4:2 E5:2 G5:2 B5:4 -:2 E5:1 D5:1 B4:1 G4:2 E4:4 B4:2 G5:2 E5:4 E5:8 -:4',
      bass: 'E2:2 E3:2 G2:2 E3:2 A2:2 E3:2 B2:2 E3:2 E2:2 E3:2 G2:2 E3:2 A2:2 E3:2 B2:2 E3:2 C2:2 E3:2 G2:2 E3:2 A2:2 E3:2 B2:2 E3:2',
      drums: 'K.H.K.H.S.H.K.H.K.H.K.H.S.H.K.HS.H.K.H.S.H.K.HO.',
    },
  },
  {
    // Победный гимн: широкая фанфарная тема C-dur, развитие и мажорное утверждение.
    id: 'reelection',
    title: 'Переизбрание',
    bpm: 120,
    loop: false,
    gain: 1.0,
    patterns: {
      lead: 'C5:2 E5:2 G5:2 C6:4 G5:2 E5:2 G5:2 C6:6 -:2 E5:2 F5:2 G5:2 A5:4 G5:2 F5:2 E5:4 D5:2 E5:2 F5:2 G5:4 C6:4 B5:2 A5:2 G5:4 E5:2 G5:2 C6:8',
      bass: 'C3:4 G3:4 C3:4 G3:4 C3:4 G3:4 C3:4 G3:4 F3:4 G3:4 C3:4 G3:4 A2:4 E3:4 G3:2 F3:2 G3:4 C3:4 G3:4 C3:4',
      drums: 'K...S...K...S...K...S...K...S...K...S...K...S...K...S...K...S...K..S..S..O..',
    },
  },
  {
    // Триумф: яркая фанфара D-dur с арпеджио, восходящая кульминация и победный аккорд.
    id: 'glory',
    title: 'Триумф',
    bpm: 132,
    loop: false,
    gain: 1.0,
    patterns: {
      lead: 'D5:2 F#5:2 A5:2 D6:4 A5:2 F#5:2 D6:4 E6:2 D6:2 A5:2 F#5:2 D6:6 -:2 A5:2 B5:2 C#6:2 D6:8',
      bass: 'D3:4 A2:4 D3:4 A2:4 G2:4 D3:4 A2:4 A2:4 A2:4 D3:4 D3:8',
      arp: 'D4:2 F#4:2 A4:2 F#4:2 D4:2 F#4:2 A4:2 F#4:2 G3:2 B3:2 D4:2 B3:2 G3:2 B3:2 D4:2 B3:2 A3:2 C#4:2 E4:2 C#4:2 D4:2 F#4:2 A4:2 F#4:2',
      drums: 'K...S...K...S...K...S...K...S...K..S..S..O......',
    },
  },
  {
    // Грустный туш: медленное нисходящее e-moll, обречённая поступь, редкий бой.
    id: 'shameful_resignation',
    title: 'Позорная отставка',
    bpm: 84,
    loop: false,
    gain: 0.85,
    patterns: {
      lead: 'A4:4 G4:2 F4:2 E4:4 D4:2 E4:2 C4:6 B3:2 A3:2 E4:4 A3:6 -:4',
      bass: 'A2:4 C3:4 F2:4 C3:4 D3:4 A2:4 E2:4 A2:4 A2:8',
      drums: 'K.......K.......K...S...K.......K...S...',
    },
  },
  {
    // Мрачный финал: тяжёлые ступени d-moll вниз, глухие удары, затухание.
    id: 'defeat',
    title: 'Поражение',
    bpm: 76,
    loop: false,
    gain: 0.9,
    patterns: {
      lead: 'D5:4 C5:2 Bb4:2 A4:4 G4:2 F4:2 Eb4:4 D4:6 C4:2 D4:2 A3:4 D4:8 -:4',
      bass: 'D3:8 Bb2:8 G2:8 A2:8 D3:8 D3:6',
      drums: 'K.......K.......K.......K.......K.......O.....',
    },
  },
];