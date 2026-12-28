// Флаг Республики Ритимбания — шуточный «банановый»: сине-бело-синие полосы и изогнутый банан в центре.
// 20×14 пикселей → PNG 80×56 (×4, nearest).
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';

// Палитра по символам: b — синий, w — кремовый, y — тело банана, d — тень, k — тёмные кончики.
const PAL = { b: '#2f5f8a', w: '#E8E1D2', y: '#F2CD4A', d: '#B8862B', k: '#5e3f16' };

// Банан 12×9: изогнутый полумесяц, тёмные кончики (k), тень по нижнему краю (d), тело (y).
export const BANANA = [
  '.........dk.',
  '........dyyk',
  '.......dyyyk',
  '......dyyyk.',
  '.....dyyyk..',
  '....dyyyk...',
  '...dyyyk....',
  '..dyyyk.....',
  '.kkdk.......',
];

// Полосы: 3 синих (0–2) + 9 кремовых (3–11) + 2 синих (12–13); банан наложен по центру (cols 4..15, rows 3..11).
export const FLAG = Array.from({ length: 14 }, (_, y) => {
  const base = y < 3 || y > 11 ? 'b' : 'w';
  const row = base.repeat(20).split('');
  if (y >= 3 && y <= 11) {
    const b = BANANA[y - 3];
    for (let x = 0; x < 12; x++) if (b[x] !== '.') row[4 + x] = b[x];
  }
  return row.join('');
});

/** Символьная сетка флага (14×20) → SVG: каждый символ-пиксель → <rect> размера cell.
 *  cell=4 → SVG 80×56. Символы вне палитры (точка) пропускаются. */
export function flagSvg(rows, cell = 4) {
  const cols = rows[0].length, n = rows.length;
  const rects = [];
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!PAL[ch]) return;
    rects.push(`<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="${PAL[ch]}"/>`);
  }));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cell}" height="${n * cell}" viewBox="0 0 ${cols * cell} ${n * cell}">${rects.join('')}</svg>`;
}

// CLI: генерирует src/assets/art/flag.png (PNG-8, палитра ≤ 8 цветов) через sharp.
if (process.argv[1] && process.argv[1].endsWith('gen-flag.mjs')) {
  mkdirSync('src/assets/art', { recursive: true });
  const png = await sharp(Buffer.from(flagSvg(FLAG))).png({ palette: true, colors: 8 }).toBuffer();
  writeFileSync('src/assets/art/flag.png', png);
  console.log('flag:', png.length, 'bytes → src/assets/art/flag.png');
}
