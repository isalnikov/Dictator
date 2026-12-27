// Фоновая музыка (2 трека): спокойное управление и напряжённый кризис. Лупы.
export default [
  {
    id: 'ambient_calm',
    title: 'Спокойное управление',
    bpm: 92,
    loop: true,
    gain: 0.9,
    patterns: {
      lead: 'E5:4 G5:4 E5:2 D5:2 C5:4 D5:4 E5:4 G5:4 A5:2 G5:2 E5:4 D5:4 C5:4 D5:2 E5:2 C5:4 -:8',
      bass: 'C3:4 G3:4 C3:4 G3:4 A2:4 E3:4 A2:4 E3:4 F2:4 C3:4 F2:4 C3:4 G2:4 D3:4 G2:4 D3:4',
      arp: 'C4:8 E4:8 G4:8 E4:8 A3:8 C4:8 E4:8 C4:8 F3:8 A3:8 C4:8 A3:8 G3:8 B3:8 D4:8 B3:8',
      drums: 'K.......H.......K.......H...H...K.......H.......K.......H...H...',
    },
  },
  {
    id: 'ambient_crisis',
    title: 'Напряжённый кризис',
    bpm: 92,
    loop: true,
    gain: 0.9,
    patterns: {
      lead: 'D5:2 F5:2 A5:2 F5:2 E5:2 D5:2 C#5:2 D5:2 D5:2 F5:2 A5:2 G5:2 F5:2 E5:2 D5:2 A4:2 D5:2 F5:2 A5:2 F5:2 E5:2 D5:2 C#5:2 D5:2 D5:2 F5:2 A5:2 G5:2 F5:2 E5:2 D5:2 A4:2',
      bass: 'D3:4 D3:4 A2:4 A2:4 Bb2:4 Bb2:4 A2:4 A2:4 D3:4 D3:4 A2:4 A2:4 Bb2:4 Bb2:4 A2:4 A2:4',
      arp: 'D4:4 A4:4 D4:4 A4:4 Bb3:4 F4:4 Bb3:4 F4:4 D4:4 A4:4 D4:4 A4:4 Bb3:4 F4:4 A3:4 E4:4',
      drums: 'K...H...S...H...K...H...S...H.H.K...H...S...H...K...H...S...H.H.',
    },
  },
];
