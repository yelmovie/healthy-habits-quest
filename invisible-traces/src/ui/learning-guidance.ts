import { icon } from './icons';
import { DATA, PAGES, HABIT_ART, asset, clueArt } from '../data/game';
import { GEL_NOTE } from '../data/feedback-lines';
import { SPOTS, placeDone } from '../data/new-places';
import { TRACE_NOTICE } from '../game/school-map';
import { cardRound, playKey, wallsDone, type State } from '../simulation/model';
import { germs, image, sprite } from './render-parts';
import { checking } from './stages-strategy';
import { mustLook } from './tap-gate';
import type { View } from './render';

/** 활동을 여는 물음. 설명 창과 힌트 창 맨 위에 크게 보인다. 답이나 결과는 넣지 않는다. */
export const BRIEFS: Record<string, string> = {
  P01: '학교 어디에 병균이 숨었을까요?',
  P02: '병균은 왜 퍼졌을까요?',
  P03: '병균은 어떤 길로 옮을까요?',
  P04: '감염병에 걸리면 누가 힘들까요?',
  P05: '어떤 습관이 병균을 막아 줄까요?',
  P06: '처음 보는 일도 막을 수 있을까요?',
  P07: '습관 하나로 병균을 막을 수 있을까요?',
  P08: '습관을 지키면 무엇이 달라질까요?',
  P09: '학교와 새로운 곳을 모두 지켜 볼까요?',
  P10: '내가 고른 습관을 직접 해 볼까요?',
};
const win = `<span class="brief-win">${sprite('run-props-20261225', 0, 12)}</span>`, cardBack = (kind: string, name: string) => `<span class="brief-card ${kind}">${icon(name, 44)}</span>`, bubble = (inner: string) => `<span class="brief-bubble">${inner}</span>`;
/** 하는 법 세 걸음 [그림, 말](2026-12-24): 무엇을 하는지 → 어떻게 하는지 → 무엇을 하면 성공인지. 한 줄에 한 가지만 말하고, 줄마다 목소리가 있다. */
export const STEPS: Record<string, readonly (readonly [art: string, text: string])[]> = {
  P01: [[`${image('site-gym-20261201')}<span class="brief-lens">${icon('search', 40)}</span>`, '돋보기를 움직여요.'], [`${image('site-cafeteria-20261201')}${germs([[38, 70], [50, 80], [60, 66]])}`, '보라색 병균을 찾아요.'], [win, '세 곳에서 모두 찾으면 성공!']],
  P02: [[bubble(image(clueArt('CL02'))), '점프해서 단서 방울을 모두 모아요.'], [image(clueArt('CL05')), '병균과 상관있는 사진 5장을 골라요.'], [win, '단서 상자에 모두 넣으면 성공!']],
  P03: [[image(clueArt('CL02')), '사진 한 장을 골라요.'], [image('rel-contact-20261116'), '알맞은 길 그림에 놓아요.'], [win, '사진 5장을 다 놓으면 성공!']],
  P04: [[cardBack('note', 'file'), '카드에 적힌 일을 읽어요.'], [image('impact-others-20261116'), '누구에게 생긴 일인지 그림을 눌러요.'], [win, '카드 3장을 다 맞히면 성공!']],
  P05: [[image(HABIT_ART.washHands), '습관 그림 하나를 골라요.'], [`<span class="brief-road"><i class="stone hot" style="--n:0"></i><i class="stone hot" style="--n:2"></i><i class="stone"></i><span class="road-stop">${image(HABIT_ART.coughEtiquette)}</span></span>`, '병균을 막을 수 있는 길에 놓아요.'], [win, '길 5개를 다 막으면 성공!']],
  P06: [[cardBack('orange', 'window'), '주황 카드를 눌러 뒤집어요.'], [image(HABIT_ART.portionFood), '병균을 막을 습관 카드를 내요.'], [win, '카드 4장을 다 막으면 성공!']],
  P07: [[bubble(sprite('run-props-20261225', 1, 12)), '점프해서 습관 방울 하나를 잡아요.'], [sprite('run-props-20261225', 7, 12), '깃발까지 달려가요.'], [win, '내 예상을 고르면 성공!']],
  P08: [[`${sprite('run-hero', 2, 8)}<b class="brief-times">×2</b>`, '같은 길을 두 번 달려요.'], [sprite('run-wash-20261225', 1, 8), '세면대에서 몸의 병균을 씻어요.'], [win, '달라진 그림을 찾으면 성공!']],
  P09: [[sprite('run-props-20261225', 10, 12), '알맞은 습관으로 병균 벽을 없애요.'], [image('place-library-20261224'), '새로운 곳에서 위험한 곳을 찾아요.'], [win, '여섯 곳을 다 막으면 성공!']],
  P10: [[`<span class="brief-pad"></span>`, '빛나는 단추까지 달려가요.'], [sprite('run-hero', 5, 8), '차례로 밟아 습관을 실천해요.'], [win, '모두 밟으면 성공!']],
};
const stepList = (route: string) => `<h2 class="brief-goal">${BRIEFS[route]}</h2><ol class="brief-steps">${STEPS[route].map(([art, text]) => `<li><span class="brief-art">${art}</span><b>${text}</b></li>`).join('')}</ol>`;
/** 활동을 처음 열 때 뜨는 카드. 기록 파트너가 수첩을 들고 그림 세 장으로 알려 준다. */
export function missionBrief(s: State): string {
  const page = PAGES.find(p => p.id === s.route);
  if (!page || !STEPS[s.route]) return '';
  return `<div class="mission-brief"><span class="mission-brief-face" style="background-image:url(${asset('dialogue/recorder')})" aria-hidden="true"></span>
  <header class="guide-head"><div class="eyebrow">미션 ${Number(page.stage.slice(1))} · ${page.name}</div></header>
  ${stepList(s.route)}
  <div class="modal-actions"><button class="btn primary" data-modal="close">시작하기</button></div></div>`;
}
const roundsDone = (s: State) => { const r = cardRound(s); return r ? DATA.p06.rounds.indexOf(r) : DATA.p06.rounds.length; };
/** 아래 막대의 진행 표시. 최소 목표와 지금까지 한 개수를 한 분수로 섞지 않는다(「관계 3/2」 방지). */
export function progressLabel(s: State): string {
  switch (s.route) {
    case 'P01': return `찾은 곳 ${s.found.length} / ${DATA.p01.requiredSites.length}`;
    case 'P02': return `단서 사진 ${s.clues.length} / 5`;
    case 'P03': return `놓은 사진 ${Object.keys(s.relations).length} / ${s.clues.length}`;
    case 'P04': return `맞힌 카드 ${Object.keys(s.impacts).length} / 3`;
    case 'P05': return `막은 길 ${s.cards.matched.length} / ${DATA.p05.pairs.length}`;
    case 'P06': return `막은 카드 ${roundsDone(s)} / ${DATA.p06.rounds.length}`;
    case 'P09': return `지킨 새 장소 ${Object.keys(s.checks).length} / ${SPOTS.length}`;
    case 'P10': return `실천 ${s.final.applied.length} / ${s.strategy.placements.length}`;
    default: return '';
  }
}

/** 아래 막대의 진행 점: [한 개수, 전체]. 글(progressLabel)은 낭독기용 이름으로 함께 쓴다. P02는 단서함 칸이 곧 진행 표시라 점을 두지 않는다. */
export function progressPips(s: State): [number, number] | null {
  switch (s.route) {
    case 'P01': return [s.found.length, DATA.p01.requiredSites.length];
    case 'P03': return [Object.keys(s.relations).length, s.clues.length];
    case 'P04': return [Object.keys(s.impacts).length, 3];
    case 'P05': return [s.cards.matched.length, DATA.p05.pairs.length];
    case 'P06': return [roundsDone(s), DATA.p06.rounds.length];
    // 새 장소 점검이 생기기 전에 P10까지 마친 저장에는 점검 기록이 없다. 빈 점을 보여 주지 않는다.
    case 'P09': return wallsDone(s) && (Object.keys(s.checks).length || !s.completed.includes('P10')) ? [Object.keys(s.checks).length, SPOTS.length] : null;
    case 'P10': return [s.final.applied.length, s.strategy.placements.length];
    default: return null;
  }
}

const LOOK = '반짝이는 곳을 눌러 봐요.', BUBBLE = '그림을 보고 알맞은 습관 방울을 잡아요.';
/** 지금 할 일. 틀려서 잠긴 동안에는 어느 활동이든 빛나는 근거 그림을 다시 누르는 것 하나뿐이다. */
export const nextInstruction = (s: State, v: View): string => mustLook() ? LOOK : openInstruction(s, v);
/** 할 일 칸이 차지할 글. 잠기고 열릴 때(벽은 방울을 잡을 때도) 글 길이가 바뀌어도 화면이 밀리지 않게, 그동안 나오는 가장 긴 글이다. */
export function instructionRoom(s: State, v: View): string {
  const open = openInstruction(s, v);
  return open === '한 장 더 내요.' ? LOOK : open === '병균 벽으로 달려가 부딪혀요.' ? BUBBLE : open;
}

// Keep the instruction tied to the learner's state without identifying an answer.
function openInstruction(s: State, v: View): string {
  const place = checking(s, v);
  if (place) return placeDone(place, s.checks) ? '단추를 눌러 다음으로 가요.' : v.focus ? '병균을 막을 습관을 골라요.' : '병균이 옮을 것 같은 곳을 눌러요.';
  if (s.completed.includes(s.route) && s.route !== 'P10') return '아래 단추를 눌러요.';
  switch (s.route) {
    // 예상이 있는 화면(P01·P04·P09)은 시작하기 전에 먼저 예상을 묻는다(predict.ts canPredict와 같은 조건).
    case 'P01': return !s.predictions.P01 && !s.found.length ? '내 생각을 골라요.' : '돋보기로 보라색 병균을 찾아봐요.';
    case 'P02': return v.replacement ? '상자에서 바꿀 사진을 눌러요.'
      : s.clues.length === 5 ? '병균과 상관없는 사진을 빼고 바꿔요.'
      : !s.clues.length && !v.clueRun ? '점프해서 단서 방울을 모두 모아요.' : '병균과 상관있는 사진 5장을 상자에 넣어요.';
    case 'P03': return v.clue ? '알맞은 길 그림에 놓아요.' : '사진 한 장을 골라요.';
    case 'P04': return !s.predictions.P04 && !Object.keys(s.impacts).length ? '내 생각을 골라요.' : '카드를 읽고 알맞은 그림을 눌러요.';
    case 'P05': return v.card ? '병균을 막을 수 있는 길에 놓아요.' : '습관 그림 하나를 골라요.';
    case 'P06': {
      const r = cardRound(s);
      if (!r || v.card !== r.id) return '주황 카드를 눌러 뒤집어요.';
      if (r.habits.length < 2) return '병균을 막을 습관 카드를 내요.';
      return r.habits.some(h => s.cards.played.includes(playKey(r.id, h))) ? '한 장 더 내요.' : '이번에는 습관 카드가 두 장 필요해요.';
    }
    case 'P07': return s.experiment.action ? '깃발까지 달려가요.' : '점프해서 습관 방울 하나를 잡아요.';
    case 'P08': {
      const action = DATA.p07.actionPool.find(a => a.id === s.experiment.action);
      if (!action) return '앞 달리기에서 습관 방울을 먼저 잡아요.';
      if (s.experiment.tick < 2.5) return '세면대에서 몸의 병균을 씻고 깃발까지 가요.';
      if (s.experiment.tick < 5) return '탁자 위 습관 단추를 밟고 깃발까지 가요.';
      return s.experiment.pinned ? '하나 골라요.' : '아래 줄에서 병균이 없는 그림을 눌러요.';
    }
    case 'P09': return !s.predictions.P09 && !s.strategy.placements.length && !v.action ? '내 생각을 골라요.'
      : v.action && v.action !== v.focus ? '병균 벽으로 달려가 부딪혀요.' : BUBBLE; // focus: 방금 이 벽에 안 맞은 방울
    case 'P10': return s.final.phase === 'report' ? '내가 고른 습관을 확인해요.' : '빛나는 단추를 차례로 밟아요.';
    default: return '';
  }
}

export function recheckInstruction(s: State, v: View): string {
  switch(s.route) {
    case 'P02': return '손, 입, 공기, 같이 쓰는 물건이 나오는 사진을 찾아요.';
    case 'P03': return '사진 속 병균이 손, 공기, 기침, 음식 가운데 무엇으로 옮을지 생각해요.';
    case 'P04': return '카드에 누가 나오는지 다시 읽어요.';
    case 'P05': return '보라색 병균이 어디에 있는지 봐요. 손, 입, 공기, 컵, 숟가락!';
    case 'P06': return '손, 입, 공기 가운데 무엇으로 병균이 옮을지 생각해요.';
    case 'P08': return s.experiment.tick < 5 ? '몸에 병균이 붙으면 세면대 앞에 서거나 손소독제를 잡아요.' : '위 그림과 아래 그림을 하나씩 비교해 봐요.';
    case 'P07': return '방울 아래에서 점프하면 잡혀요. 악당은 손소독제로 없애요.';
    case 'P09': return checking(s, v) ? '손, 입, 창문, 음식을 잘 살펴봐요.' : '벽 앞 그림에서 보라색 병균이 어디 있는지 봐요.';
    default: return nextInstruction(s,v);
  }
}

export function learningGuide(s: State, v?: View): string {
  const page = PAGES.find(p => p.id === s.route);
  if (!page) return '';
  const modelNote = s.route === 'P06'
    ? '<p>병균이 옮는 길이 두 가지 넘게 있을 때도 있어요. 병마다 옮는 길도 달라요.</p>' : '';
  const gelNote = ['P02', 'P07', 'P08', 'P09', 'P10'].includes(s.route) ? `<p>${GEL_NOTE}</p>` : '';
  const reviewed = s.completed.includes(s.route);
  return `<header class="guide-head"><div class="eyebrow">이렇게 해요</div></header>
  ${stepList(s.route)}
  ${v ? `<p class="guide-goal">${icon('search', 20)} ${recheckInstruction(s, v)}</p>` : ''}
  <details class="learning-standards"><summary>보라색은 무슨 뜻일까요?</summary><p>${TRACE_NOTICE}</p><p>누구 탓인지 찾는 것이 아니라, 어떤 습관이 필요한지 알아봐요.</p>${modelNote}${gelNote}</details>
  <details class="learning-standards"><summary>${reviewed?'오늘 알게 된 것':'활동 목표'}</summary><p>${page.learningObjectives.join(' ')}</p>${reviewed?`<p><b>${page.concept.term}</b> · ${page.concept.description}</p><p>${page.reflection}</p><p>${page.evidence}</p>`:''}</details>
  <details class="learning-standards"><summary>성취기준</summary><p>${page.standards.map(id => `${id} · ${DATA.standards.find(s => s.id === id)?.focus}`).join('<br>')}</p></details>`;
}

export function curriculumGuide(): string {
  return `<details class="learning-standards"><summary>성취기준 원문</summary>${DATA.standards.map(x => `<p><b>[${x.id}]</b> ${x.text}</p>`).join('')}<p><small>교육부 고시 제2022-33호 [별책 9] 과학과 교육과정 17~18쪽</small></p></details>
  <details class="learning-standards"><summary>페이지별 성취기준·확인할 배움</summary><div class="curriculum-pages">${PAGES.map(page => `<section><b>${page.id} · ${page.name}</b><small>${page.standards.join(' · ')}</small><p>${page.learningObjectives.join(' ')}</p><p>함께 이야기하기 · ${page.reflection}</p></section>`).join('')}</div></details>`;
}
