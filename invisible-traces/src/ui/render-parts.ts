import { DATA, asset, sceneArt, SCENE_GERMS, SCENE_ALT } from '../data/game';
import { labAssets } from '../data/lab-assets';
import { icon } from './icons';
import type { View } from './render';

// 제작·저작권 표기: 시작 화면·설정 앱 정보·인증서에 같은 문구를 쓴다.
export const CREDIT='기획·제작: 옐샘 &amp; ⓒ 아이스크림미디어';

export const btn = (label: string, action: string, cls = 'secondary', extra = '') =>
  `<button class="btn ${cls}" data-action="${action}" ${extra}>${label}</button>`;
export const chip = (name: string, label: string, cls = '') =>
  `<span class="chip ${cls}">${icon(name, 17)}${label}</span>`;
export const image = (name: string, cls = '', alt = '') =>
  `<img class="${cls}" src="${asset(name)}" alt="${alt}" draggable="false">`;
export const note = (text: string) =>
  `<div class="note">${icon('info', 19)}<span>${text}</span></div>`;
/** 픽셀 그림 시트(달리기와 같은 그림)에서 한 칸을 화면에 놓는다. */
export const sprite = (sheet: string, cell: number, cells: number) =>
  `<i class="sprite" style="background-image:url(${asset(sheet)});background-size:${cells * 100}% 100%;background-position:${cell / (cells - 1) * 100}% 0" aria-hidden="true"></i>`;
/** 보라색 병균 모형을 그림 위 자리(%)마다 하나씩 얹는다. */
export const germs = (spots: [number, number][]) =>
  `<span class="germs" aria-hidden="true">${spots.map(([x, y], i) => `<i class="germ" style="left:${x}%;top:${y}%;--i:${i}"></i>`).join('')}</span>`;
/** 다섯 상황 그림 한 장. good이면 습관을 지킨 모습, 아니면 병균 모형을 얹은 모습(미션 3·4·5가 같은 그림을 쓴다). */
export const scene = (habit: string, good = false) =>
  `<span class="scene-pic ${good ? 'clean' : ''}">${image(sceneArt(habit, good), '', SCENE_ALT[habit][good ? 1 : 0])}${good ? '' : germs(SCENE_GERMS[habit])}</span>`;
export const actionName = (id: string) => DATA.p07.actionPool.find(a => a.id === id)?.name ?? id;

/** 낱장 소품 그림(빈 접시·덜기 도구·내 물병). */
export const prop = (name: 'plate' | 'tongs' | 'bottle', cls = '') => `<img class="${cls}" src="${labAssets[name].src}" alt="" draggable="false">`;
export function learnerFigure(covered = false, coughing = false): string {
  const art = covered ? labAssets.coughCovered : coughing ? labAssets.coughUncovered : labAssets.coughBefore;
  return `<img class="tracing-learner" src="${art.src}" width="${art.width}" height="${art.height}" alt="" aria-hidden="true" data-cough-state="${covered ? 'covered' : 'uncovered'}" decoding="async" draggable="false">`;
}

export function windowIllustration(open: boolean): string {
  const art = open ? labAssets.windowOpen : labAssets.windowClosed;
  return `<img class="window-illustration" src="${art.src}" width="${art.width}" height="${art.height}" alt="${open ? '왼쪽 창짝을 오른쪽으로 밀어 연 창문' : '닫힌 창문'}" draggable="false"><span class="air-streams" aria-hidden="true"><img src="${labAssets.wind.src}" alt="" draggable="false"></span>`;
}

export let observationButtons = false;
export function toggleObservations(){ observationButtons = !observationButtons; }
export function playbackControls(v: View, kind: string): string {
  if(!observationButtons)return '';
  const active = v.playing && v.autoMode === kind;
  // 관찰용 재생만 남긴다(과학34 공통 표기: 자동재생 ↔ 직접 해보기). 속도 선택은 버튼을 늘리기만 해서 뺐다.
  return `<div class="playback-controls" aria-label="과정 재생"><button class="btn ${active ? 'selected' : 'secondary'} playback-toggle" data-action="auto-play" data-kind="${kind}" aria-pressed="${active}">${icon(active ? 'pause' : 'play', 20)}<span>${active ? '직접 해보기' : '자동재생'}</span></button><span class="playback-state" role="status">${active ? '과정을 함께 관찰해요' : '직접 조작할 수도 있어요'}</span></div>`;
}
