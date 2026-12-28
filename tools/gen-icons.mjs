// Пиксель-иконки для иллюстраций событий: 16×10 сетки → PNG 80×50 (×5, nearest).
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';

// Палитра пиксель-иконок по символам: k — контур, g — золото, w — белый, b — синий,
// r — красный, e — зелёный, d — тёмно-серый, y — жёлтый.
const PAL = { k: '#1a212c', g: '#D6A64D', w: '#E8E1D2', b: '#7194B8', r: '#C66B63', e: '#6C9B79', d: '#3A4655', y: '#f0c877' };

// 14 иконок иллюстраций событий: ключ = значение поля ev.art (см. ART_KEYS в validate-events.mjs).
export const ICONS = {
  palace: [
    '.......gg.......',
    '......g..g......',
    '.....gggggg.....',
    '....gggggggg....',
    '...gggggggggg...',
    '...wkwwkwwkwk...',
    '...wkwwkwwkwk...',
    '...wkwwkwwkwk...',
    '..kkkkkkkkkkkk..',
    '................',
  ],
  crowd: [
    '...w....w....w..',
    '..rrr..bb..ee...',
    '..rrr..bb..ee...',
    '..w.w..w.w.w.w..',
    '.wgww.wgww.wgww.',
    '.wgww.wgww.wgww.',
    '.wgww.wgww.wgww.',
    '.wgww.wgww.wgww.',
    '.wwww.wwww.wwww.',
    '................',
  ],
  army: [
    '................',
    '................',
    '.....gggggg.....',
    '....gggggggg....',
    '...gggggggggg...',
    '...kkkkkkkkkk...',
    '.kkkkkkkkkkkkkk.',
    '..kk.kk...kk.kk.',
    '..kk.kk...kk.kk.',
    '................',
  ],
  summit: [
    '.ww..........ww.',
    '.wg.w......w.gw.',
    '.wwww......wwww.',
    '..ww........ww..',
    '.kkkkkkkkkkkkkk.',
    '.k............k.',
    '.k..wwwwwwww..k.',
    '.k.wwwwwwwwww.k.',
    '.k.wwwwwwwwww.k.',
    '.kkkkkkkkkkkkkk.',
  ],
  press: [
    '................',
    '..wwwwwwwwwwww..',
    '..wkkkkkkkkkkw..',
    '..wwwwwwwwwwww..',
    '..wkwwkkkkkkkw..',
    '..wkwwkwwwwkkw..',
    '..wkwwkkkkkkkw..',
    '..wkwwkwwkkkkw..',
    '..wwwwwwwwwwww..',
    '................',
  ],
  treasury: [
    '.....gggg.......',
    '....gggggg......',
    '...ggwwwwgg.....',
    '...gwwggwwg.....',
    '..gggggggggg....',
    '..gwwggggwwg....',
    '..gwwggggwwg....',
    '...gwwggwwg.....',
    '....gggggg......',
    '................',
  ],
  food: [
    '................',
    '....gggggggg....',
    '..gggggggggggg..',
    '..ggwwggggwwgg..',
    '.ggwwggggggwwgg.',
    '.gggggggggggggg.',
    '.ggwwggggggwwgg.',
    '..ggwwggggwwgg..',
    '..gggggggggggg..',
    '....gggggggg....',
  ],
  lab: [
    '.......ww.......',
    '.......ww.......',
    '......gwwg......',
    '......g..g......',
    '.....g....g.....',
    '....g......g....',
    '...g..ee....g...',
    '..g..eeee....g..',
    '..g..eeee....g..',
    '..gggggggggggg..',
  ],
  parliament: [
    '.....gggggg.....',
    '...gggggggggg...',
    '..gggggggggggg..',
    '..wwwwwwwwwwww..',
    '..wkwwkwwkwwkw..',
    '..wkwwkwwkwwkw..',
    '..wkwwkwwkwwkw..',
    '..wkwwkwwkwwkw..',
    '.kkkkkkkkkkkkkk.',
    '................',
  ],
  newyear: [
    '.......y........',
    '.......w........',
    '......eee.......',
    '.....eeeee......',
    '....eeeeeee.....',
    '......eee.......',
    '.....eeeee......',
    '....eeeeeee.....',
    '...eeeeeeeee....',
    '.......k........',
  ],
  prison: [
    '................',
    '.kkkkkkkkkkkkkk.',
    '.kwkkwkkwkkwkk..',
    '.kwkkwkkwkkwkk..',
    '.kwkkwkkwkkwkk..',
    '.kwkkwkkwkkwkk..',
    '.kwkkwkkwkkwkk..',
    '.kwkkwkkwkkwkk..',
    '.kkkkkkkkkkkkkk.',
    '................',
  ],
  market: [
    '................',
    '.kk.............',
    '.kkk.......r....',
    '.kkkk.....rr....',
    '.kk.kk...rr..r..',
    '.kk..kk.rr..rr..',
    '.kk...krk..rr...',
    '.kk....k..rr....',
    '.kkkkkkkkkkkkkk.',
    '................',
  ],
  globe: [
    '....bbbbbb......',
    '..bbwwwwwwbb....',
    '.bbwwwbbwwwbb...',
    '.bwwwbbbbwwwb...',
    '.bwwwbbbbwwwb...',
    '.bwwwbbbbwwwb...',
    '.bbwwwbbwwwbb...',
    '..bbwwwwwwbb....',
    '....bbbbbb......',
    '................',
  ],
  tv: [
    '................',
    '.kkkkkkkkkkkkkk.',
    '.kwwwwwwwwwwwwk.',
    '.kwbbbbbbbbbbwk.',
    '.kwbwwbbbbbbwwk.',
    '.kwbwwbbbbbbwwk.',
    '.kwbbbbbbbbbbwk.',
    '.kwwwwwwwwwwwwk.',
    '.kkkkkkkkkkkkkk.',
    '.....kk..kk.....',
  ],
  // Картофелина — ресурс и иконка событий супер-секретного Батьки (T-082)
  potato: [
    '................',
    '.......ee.......',
    '......e.e.......',
    '....gggggg......',
    '..gggggggggg....',
    '.ggyggggggggg...',
    '.gyggggggggggg..',
    '.gggggggggggg...',
    '..gggggggggg....',
    '................',
  ],
};

/** Сетка символов 16×10 → SVG 80×50: символ → <rect> размера cell=5, фон #141c27.
 *  '.' и неизвестные символы — прозрачные (пропускаются). */
export function iconToSvg(rows) {
  const cell = 5, cols = 16, rowsN = 10;
  const rects = [];
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === '.' || !PAL[ch]) return;
      rects.push(`<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="${PAL[ch]}"/>`);
    });
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cell}" height="${rowsN * cell}" viewBox="0 0 ${cols * cell} ${rowsN * cell}"><rect width="100%" height="100%" fill="#141c27"/>${rects.join('')}</svg>`;
}

// CLI: для каждой иконки пишет src/assets/art/<key>.png (PNG-8, палитра ≤ 16 цветов).
if (process.argv[1] && process.argv[1].endsWith('gen-icons.mjs')) {
  mkdirSync('src/assets/art', { recursive: true });
  for (const [key, rows] of Object.entries(ICONS)) {
    const svg = Buffer.from(iconToSvg(rows));
    const png = await sharp(svg).png({ palette: true, colors: 16 }).toBuffer();
    writeFileSync(`src/assets/art/${key}.png`, png);
  }
  console.log('icons:', Object.keys(ICONS).length);
}
