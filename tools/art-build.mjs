// Сборка арта: фото-персонажи (Викисклад, PD/CC) → пикселизация; SVG-персонажи → растеризация
// и та же пикселизация. Результат: src/assets/portraits/<id>.png (48×48 PNG-8), контакт-лист,
// а также src/js/data/art.js с data-URI для встраивания в единый HTML.
import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const r = (...p) => join(root, ...p);
const SIZE = 48;
const COLORS = 16; // 16 цветов: палитра PNG-8 реально квантуется (20+ sharp игнорировал) и файлы в 3 раза легче

/** Фото-портреты персонажей: путь к исходнику (docs/art/raw), опциональный предкроп
 *  (доли от размеров кадра — чтобы face/атрибут были крупнее) и подложка фона (bg)
 *  для PNG с альфа-каналом. */
export const PHOTO_PORTRAITS = {
  obama: { src: 'docs/art/raw/obama_src.jpg', preCrop: { left: 0.24, top: 0.02, width: 0.52, height: 0.46 } },
  trump: { src: 'docs/art/raw/trump_src.jpg' },
  putin: { src: 'docs/art/raw/putin_src.jpg' },
  boris: { src: 'docs/art/raw/boris_src.jpg' },
  musk: { src: 'docs/art/raw/musk_src.jpg' },
  kim: { src: 'docs/art/raw/kim_src.jpg' },
  // Гомер, Шрек, Вейдер — заменены на узнаваемые эталонные изображения персонажей (см. docs/art/CREDITS.md)
  homer: { src: 'docs/art/raw/homer_src.png', preCrop: { left: 0, top: 0, width: 1, height: 0.487 } },   // голова + пончик + плечи
  mr_bean: { src: 'docs/art/raw/mr_bean_src.jpg' },
  shrek: { src: 'docs/art/raw/shrek_src.png', preCrop: { left: 0.06, top: 0, width: 0.7, height: 0.4565 } }, // крупный план улыбающегося Шрека
  vader: { src: 'docs/art/raw/vader_src.jpg', preCrop: { left: 0, top: 0, width: 1, height: 0.386 } },    // шлем + панель на груди
  napoleon: { src: 'docs/art/raw/napoleon_src.jpg' },
  // Босс-молокосос: узнаваемый эталон (DreamWorks Fandom, fair use, пародия) вместо процедурного SVG
  boss_baby: { src: 'docs/art/raw/boss_baby_src.webp', preCrop: { left: 0.02, top: 0, width: 0.96, height: 0.96 }, bg: '#3a2a22' },
  // Секретные президенты (T-076): исторические фото PD с Викисклада
  lenin: { src: 'docs/art/raw/lenin_src.jpg', preCrop: { left: 0.12, top: 0.05, width: 0.74, height: 0.555 } },  // квадрат: голова + воротник крупнее
  stalin: { src: 'docs/art/raw/stalin_src.jpg', preCrop: { left: 0.17, top: 0.03, width: 0.64, height: 0.48 } },  // квадрат: фуражка + лицо, без столба фона слева
  // Супер-секретный Батька (T-082): официальный портрет 2020 (Викисклад), кроп лица с усами
  batka: { src: 'docs/art/raw/batka_src.jpg', preCrop: { left: 0.17, top: 0.06, width: 0.68, height: 0.5144 }, bg: '#2c2a1e' },
  // Секретные вымышленные персонажи: узнаваемые эталонные изображения (см. docs/art/CREDITS.md), фон подложен под прозрачность
  bender: { src: 'docs/art/raw/bender_src.png', preCrop: { left: 0.1136, top: 0, width: 0.8333, height: 0.5729 }, bg: '#22303f' },     // голова робота с антенной
  borat: { src: 'docs/art/raw/borat_src.jpg', preCrop: { left: 0.3425, top: 0.0697, width: 0.5137, height: 0.5976 }, bg: '#3a2a22' },   // лицо с усами
  vito: { src: 'docs/art/raw/vito_src.png', preCrop: { left: 0.2611, top: 0.0833, width: 0.5222, height: 0.4667 }, bg: '#2a2119' },      // Дон Вито (Марлон Брандо)
  megamind: { src: 'docs/art/raw/megamind_src.webp', preCrop: { left: 0.636, top: 0.1406, width: 0.3534, height: 0.2344 }, bg: '#1f2f4a' }, // синяя голова крупным планом
  plankton: { src: 'docs/art/raw/plankton_src.webp', preCrop: { left: 0.36, top: 0.424, width: 0.4, height: 0.4 }, bg: '#1f3324' },       // одноглазая ухмылка
  cartman: { src: 'docs/art/raw/cartman_src.webp', preCrop: { left: 0.124, top: 0.0224, width: 0.7438, height: 0.8081 }, bg: '#22384a' },  // синяя шапка с помпоном + красная куртка
};

// Оригинальные персонажи, нарисованные процедурно (SVG → пикселизация)
export const SVG_PORTRAITS = ['general_divan', 'king_pelmeni', 'professor_chaos'];

// Порядок персонажей — для обхода записи PNG и раскладки контакт-листа.
const PORTRAIT_ORDER = ['obama', 'trump', 'putin', 'boss_baby', 'boris', 'musk', 'kim', 'homer', 'mr_bean', 'shrek', 'vader', 'napoleon', 'general_divan', 'king_pelmeni', 'professor_chaos', 'lenin', 'stalin', 'bender', 'borat', 'vito', 'megamind', 'plankton', 'cartman', 'batka'];

/** Фото → 48×48 PNG-8: предкроп (если задан), подложка фона (bg), cover-ресайз
 *  (центр для предкропа, иначе attention-кроп), лёгкие насыщенность/контраст,
 *  палитра 20 цветов с дизерингом. Возвращает буфер PNG. */
async function processPhoto(id, cfg) {
  const src = r(cfg.src);
  let img;
  if (cfg.preCrop) {
    const meta = await sharp(src).metadata();
    const left = Math.max(0, Math.min(meta.width - 1, Math.floor(cfg.preCrop.left * meta.width)));
    const top = Math.max(0, Math.min(meta.height - 1, Math.floor(cfg.preCrop.top * meta.height)));
    const v = {
      left, top,
      width: Math.min(meta.width - left, Math.round(cfg.preCrop.width * meta.width)),
      height: Math.min(meta.height - top, Math.round(cfg.preCrop.height * meta.height)),
    };
    img = sharp(src).extract(v);
  } else {
    img = sharp(src);
  }
  if (cfg.bg) img = img.flatten({ background: cfg.bg });
  return img
    .resize(SIZE, SIZE, { fit: 'cover', position: cfg.preCrop ? 'centre' : sharp.strategy.attention })
    .modulate({ saturation: 1.2 })
    .linear(1.12, -10)
    .png({ palette: true, colours: COLORS, dither: 0.3, effort: 10, compressionLevel: 9 })
    .toBuffer();
}

/** SVG-персонаж (docs/art/procedural/<id>.svg) → тот же 48×48 PNG-8;
 *  рендер при плотности 384, чтобы пикселизация была чёткой. */
async function processSvg(id) {
  const svg = readFileSync(r(`docs/art/procedural/${id}.svg`));
  return sharp(svg, { density: 384 })
    .resize(SIZE, SIZE, { fit: 'cover' })
    .png({ palette: true, colours: COLORS, dither: 0.3, effort: 10, compressionLevel: 9 })
    .toBuffer();
}

/** Генерирует все портреты (фото + SVG) и пишет src/assets/portraits/<id>.png
 *  в порядке PORTRAIT_ORDER. Возвращает список готовых id. */
export async function buildPortraits() {
  mkdirSync(r('src/assets/portraits'), { recursive: true });
  const out = {};
  for (const [id, cfg] of Object.entries(PHOTO_PORTRAITS)) {
    out[id] = await processPhoto(id, cfg);
  }
  for (const id of SVG_PORTRAITS) {
    out[id] = await processSvg(id);
  }
  for (const id of PORTRAIT_ORDER) {
    if (!out[id]) continue;
    writeFileSync(r(`src/assets/portraits/${id}.png`), out[id]);
  }
  return Object.keys(out);
}

/** Контакт-лист (4 колонки, все персонажи + клетка ?) с подписями. */
export async function buildContactSheet() {
  const cell = 144, pad = 8, cols = 4;
  const total = PORTRAIT_ORDER.length + 1; // + клетка RANDOM
  const rows = Math.ceil(total / cols);
  const W = cols * (cell + pad) + pad, H = rows * (cell + 26 + pad) + pad;
  const tiles = [];
  for (let i = 0; i < total; i++) {
    const id = PORTRAIT_ORDER[i];
    const x = pad + (i % cols) * (cell + pad);
    const y = pad + Math.floor(i / cols) * (cell + 26 + pad);
    if (id) {
      const buf = readFileSync(r(`src/assets/portraits/${id}.png`));
      const up = await sharp(buf).resize(cell, cell, { kernel: 'nearest' }).png().toBuffer();
      tiles.push({ input: up, left: x, top: y });
      const label = Buffer.from(`<svg width="${cell}" height="22"><text x="2" y="16" font-family="Menlo,monospace" font-size="13" fill="#E8E1D2">${id}</text></svg>`);
      tiles.push({ input: label, left: x, top: y + cell + 2 });
    } else {
      const q = Buffer.from(`<svg width="${cell}" height="${cell}"><rect width="${cell}" height="${cell}" fill="#2E3A49"/><text x="50%" y="58%" text-anchor="middle" font-family="Menlo,monospace" font-size="88" fill="#D6A64D">?</text></svg>`);
      tiles.push({ input: q, left: x, top: y });
      const label = Buffer.from(`<svg width="${cell}" height="22"><text x="2" y="16" font-family="Menlo,monospace" font-size="13" fill="#E8E1D2">RANDOM</text></svg>`);
      tiles.push({ input: label, left: x, top: y + cell + 2 });
    }
  }
  mkdirSync(r('docs/art'), { recursive: true });
  await sharp({ create: { width: W, height: H, channels: 3, background: '#171D27' } })
    .composite(tiles)
    .png()
    .toFile(r('docs/art/contact-sheet.png'));
  return r('docs/art/contact-sheet.png');
}

/** Генерирует src/js/data/art.js из всех PNG в src/assets/portraits и src/assets/art. */
export function buildArtModule() {
  const parts = [];
  for (const [dir, prefix] of [['src/assets/portraits', 'portrait'], ['src/assets/art', 'art']]) {
    const abs = r(dir);
    if (!existsSync(abs)) continue;
    for (const f of readdirSync(abs).filter((x) => x.endsWith('.png')).sort()) {
      const id = f.replace(/\.png$/, '');
      const b64 = readFileSync(join(abs, f)).toString('base64');
      parts.push(`  '${prefix}:${id}': 'data:image/png;base64,${b64}',`);
    }
  }
  const js = `// АВТОГЕНЕРАЦИЯ (tools/art-build.mjs). Не редактировать вручную.\nexport const ART = {\n${parts.join('\n')}\n};\n`;
  writeFileSync(r('src/js/data/art.js'), js);
  return { count: parts.length, bytes: js.length };
}

// CLI: полный конвейер — портреты → контакт-лист → src/js/data/art.js (data-URI).
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const ids = await buildPortraits();
  const sheet = await buildContactSheet();
  const info = buildArtModule();
  console.log(`portraits: ${ids.length} → src/assets/portraits/*.png`);
  console.log(`contact sheet: ${sheet}`);
  console.log(`art module: ${info.count} assets, ${info.bytes} bytes → src/js/data/art.js`);
}
