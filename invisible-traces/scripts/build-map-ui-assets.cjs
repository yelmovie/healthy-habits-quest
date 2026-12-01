// 지도 고도화(2026-11-30) 그림 시트를 낱장 webp로 자른다. 원본 시트와 sharp는 저장소에 없으므로 필요할 때만 수동으로 돌린다.
//   SHARP_PATH=/path/to/node_modules/sharp SRC=<시트 폴더> node scripts/build-map-ui-assets.cjs [시트 이름…]
// 투명 배경 시트는 알파로, 검은 배경 시트(빛·안개)는 밝기를 알파로 바꿔서 자른다. 칸은 빈 띠를 찾아 나눈다.
const sharp = require(process.env.SHARP_PATH || 'sharp');
const { join } = require('node:path');
const fs = require('node:fs');

const src = process.env.SRC || join(__dirname, '../.tmp/map-upgrade-20261130/gen');
const out = join(__dirname, '../public/assets/map-ui');
fs.mkdirSync(out, { recursive: true });

// [파일 이름, 긴 변 px]. 화면에 쓰는 크기의 약 2배로 둔다.
const SHEETS = {
  medals: { rows: 3, cols: 3, items: [['medal-0', 176], ['medal-1', 176], ['medal-2', 176], ['medal-3', 176], ['medal-4', 176], ['plate', 280], ['lens', 176], ['sparkles', 112], ['poof', 176]] },
  buttons: { rows: 3, cols: 3, items: [['btn-light', 160], ['btn-lens', 160], ['btn-restore', 160], ['notebook-icon', 96], ['badge-lock', 72], ['badge-check', 72], ['stamp', 220], ['arrow', 96], ['gem', 40]] },
  fx: { rows: 3, cols: 3, black: true, items: [['fx-beam', 420], ['fx-burst', 720], ['fx-hands', 168], ['fx-feet', 120], ['fx-sparkle', 96], ['fx-ring', 200], ['fx-star', 72], ['fx-orb', 72], ['fx-bubbles', 104]] },
  fog: { rows: 2, cols: 2, black: true, items: [['fog-0', 420], ['fog-1', 420], ['fog-2', 420], ['fog-3', 420]] },
  notebook: { rows: 1, cols: 1, items: [['notebook', 1500]] },
  props: { rows: 2, cols: 3, items: [['prop-0', 136], ['prop-1', 136], ['prop-2', 136], ['prop-3', 136], ['prop-4', 136], ['prop-party', 200]] },
  'badge-monument': { rows: 1, cols: 1, items: [['monument', 150]] },
  // 세부 활동 고도화(2026-12-01): 활동 화면의 흔적·침방울·방 안 공기·바람과 소품. 원본은 .tmp/activity-polish-20261201/gen, 결과는 public/assets 바로 아래.
  'activity-fx': { rows: 2, cols: 2, black: true, dir: '..', items: [['fx-spray-20261201', 900], ['fx-haze-20261201', 420], ['fx-wind-20261201', 520], ['fx-trace-20261201', 120]] },
  'activity-props': { rows: 1, cols: 3, dir: '..', items: [['prop-plate-20261201', 640], ['prop-tongs-20261201', 360], ['prop-bottle-20261201', 360]] },
  // 장소 그림 세 장은 자르지 않고 1440×810으로 줄이기만 한다.
  'site-classroom': { whole: 'site-classroom-20261201' }, 'site-gym': { whole: 'site-gym-20261201' }, 'site-cafeteria': { whole: 'site-cafeteria-20261201' },
};

// 값이 threshold를 넘는 줄(또는 칸)의 띠를 찾아 want개로 맞춘다. 못 맞추면 똑같이 나눈다.
function bands(counts, want, minFill) {
  const found = [];
  let start = -1;
  counts.forEach((c, i) => { if (c > minFill) { if (start < 0) start = i; } else if (start >= 0) { found.push([start, i]); start = -1; } });
  if (start >= 0) found.push([start, counts.length]);
  let list = found.filter(([a, b]) => b - a > 6);
  while (list.length > want) { // 가장 좁은 틈을 사이에 둔 두 띠를 합친다(한 그림 안의 빈틈).
    let k = 0;
    for (let i = 1; i < list.length - 1; i++) if (list[i + 1][0] - list[i][1] < list[k + 1][0] - list[k][1]) k = i;
    list.splice(k, 2, [list[k][0], list[k + 1][1]]);
  }
  if (list.length === want) return list;
  const size = counts.length / want;
  return Array.from({ length: want }, (_, i) => [Math.round(i * size), Math.round((i + 1) * size)]);
}

async function build(name) {
  const sheet = SHEETS[name], file = join(src, `${name}.png`);
  if (!sheet || !fs.existsSync(file)) { console.log(`skip ${name}`); return; }
  if (sheet.whole) { const r = await sharp(file).resize(1440, 810, { fit: 'cover' }).webp({ quality: 84, effort: 6 }).toFile(join(out, '..', `${sheet.whole}.webp`)); console.log(`${sheet.whole}.webp ${r.width}x${r.height} ${r.size}B`); return; }
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  if (sheet.black) for (let i = 0; i < data.length; i += 4) { // 밝기를 알파로, 색은 다시 밝혀 둔다.
    const a = Math.max(data[i], data[i + 1], data[i + 2]);
    if (a > 0) for (let c = 0; c < 3; c++) data[i + c] = Math.min(255, Math.round(data[i + c] * 255 / a));
    data[i + 3] = a < 10 ? 0 : a;
  }
  const solid = (x, y) => data[(y * width + x) * 4 + 3] > (sheet.black ? 40 : 24);
  const rowCount = Array.from({ length: height }, (_, y) => { let n = 0; for (let x = 0; x < width; x++) if (solid(x, y)) n++; return n; });
  const rows = bands(rowCount, sheet.rows, 3);
  let index = 0;
  for (const [top, bottom] of rows) {
    const colCount = Array.from({ length: width }, (_, x) => { let n = 0; for (let y = top; y < bottom; y++) if (solid(x, y)) n++; return n; });
    for (const [left, right] of bands(colCount, sheet.cols, 2)) {
      const [id, size] = sheet.items[index++];
      // 칸 안에서 실제 그림 범위를 다시 잰다(희미한 번짐까지 넣으려고 낮은 문턱으로).
      let x0 = right, x1 = left, y0 = bottom, y1 = top;
      const pad = sheet.black ? 26 : 6, L = Math.max(0, left - pad), R = Math.min(width, right + pad), T = Math.max(0, top - pad), B = Math.min(height, bottom + pad);
      for (let y = T; y < B; y++) for (let x = L; x < R; x++) if (data[(y * width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const box = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
      const result = await sharp(data, { raw: { width, height, channels: 4 } }).extract(box)
        .resize({ width: box.width >= box.height ? size : undefined, height: box.height > box.width ? size : undefined, kernel: 'lanczos3', withoutEnlargement: true })
        .webp({ quality: 88, alphaQuality: 100, effort: 6 }).toFile(join(out, sheet.dir ?? '', `${id}.webp`));
      console.log(`${id}.webp ${result.width}x${result.height} ${result.size}B`);
    }
  }
}

(async () => { for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SHEETS)) await build(name); })();
