// Independent educational image; keep URLs compatible with subdirectory builds.
const base = import.meta.env?.BASE_URL ?? '/';
export const labAssets = Object.freeze({
  coughBefore: { src: base + 'assets/cough-before-20261108.webp', width: 427, height: 640 },
  coughUncovered: { src: base + 'assets/cough-uncovered-20261110.webp', width: 427, height: 640 },
  coughCovered: { src: base + 'assets/cough-covered-20261108.webp', width: 427, height: 640 },
  waterGlass: { src: base + 'assets/water-glass-20261108.webp', width: 600, height: 657 },
  windowClosed: { src: base + 'assets/window-closed-20261112.webp', width: 720, height: 480 },
  windowOpen: { src: base + 'assets/window-open-20261112.webp', width: 720, height: 480 },
  servingBowl: { src: base + 'assets/serving-bowl-20261112.webp', width: 720, height: 480 },
  personalPlate: { src: base + 'assets/personal-plate-20261112.webp', width: 720, height: 480 },
  handwashing: { src: base + 'assets/handwashing-20261112.webp', width: 720, height: 480 },
  handPalm: { src: base + 'assets/hand-palm-20261112.webp', width: 658, height: 720 },
  waterManaged: { src: base + 'assets/water-managed-20261116.webp', width: 389, height: 480 },
  book: { src: base + 'assets/node-book-20261116.webp', width: 423, height: 480 },
  ball: { src: base + 'assets/node-ball-20261116.webp', width: 460, height: 480 },
  door: { src: base + 'assets/node-door-20261116.webp', width: 480, height: 382 },
  // 2026-12-01 활동 고도화: 모형 흔적·침방울·방 안 공기·바람(검은 바탕 시트에서 잘라 냄)과 빈 접시·덜기 도구·내 물병.
  trace: { src: base + 'assets/fx-trace-20261201.webp' },
  spray: { src: base + 'assets/fx-spray-20261201.webp' },
  haze: { src: base + 'assets/fx-haze-20261201.webp' },
  wind: { src: base + 'assets/fx-wind-20261201.webp' },
  plate: { src: base + 'assets/prop-plate-20261201.webp' },
  tongs: { src: base + 'assets/prop-tongs-20261201.webp' },
  bottle: { src: base + 'assets/prop-bottle-20261201.webp' },
});
