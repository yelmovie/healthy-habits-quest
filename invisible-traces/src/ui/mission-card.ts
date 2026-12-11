import type { State } from '../simulation/model';
import type { View } from './render';
import { icon } from './icons';
import { nextInstruction } from './learning-guidance';
import { PREDICTS, CONCLUDE_Q, predictBar, tracePhase } from './predict';
import { VISIBLE_LABS, synthesisReady } from './stages-tracing';
import { btn } from './render-parts';

// 미션 3(P05·P06) 화면 맨 위 카드: 어디까지 왔는지 → 문제 → 지금 할 일. 답과 결과는 넣지 않는다.
// 녹음된 문장(predict-p05-q, p06-air·water·saliva·synthesis)은 글자 그대로 넣어 목소리가 읽게 한다.
export const TRACE_PROBLEM = '흔적이 여섯 곳에 남았어요. 맨 처음에는 어디에 있었을까요?';
export const LAB_PROBLEMS: Record<string, string> = {
  contact: '흔적이 손에서 물건으로, 다시 다른 손으로 옮겨 갔어요.',
  droplet: '기침할 때 침방울 흔적이 친구에게 날아가요. 줄일 수 있을까요?',
  air: '닫힌 방에 흔적이 떠 있어요. 창문을 열면 무엇이 달라질까요?',
  water: '물 두 컵이 똑같이 맑아요. 맑아 보이면 모두 괜찮을까요?',
  saliva: '여럿이 한 그릇 음식을 함께 먹어요. 공용 음식은 어떻게 덜어 먹을까요?',
  synthesis: '닫힌 교실에서 기침한다면? 흔적을 줄일 행동 두 가지를 찾아요.',
};
const P05_STEPS = ['시작한 곳 찾기', '손 씻는 때 비교', '결론 고르기'];
const tag = (name: string, label: string) => `<span class="mission-tag">${icon(name, 18)}${label}</span>`;

export function missionCard(s: State, v: View): string {
  if (s.route !== 'P05' && s.route !== 'P06') return '';
  const todo = `<p class="mission-todo" role="status">${tag('hand', '할 일')}<b class="next-instruction">${nextInstruction(s, v)}</b></p>`;
  if (s.route === 'P05') {
    const phase = tracePhase(s, v.conclude), at = { find: 0, predict: 1, wash: 1, conclude: 2, done: 3 }[phase];
    const p = PREDICTS.P05, mine = p.options.find(([id]) => id === s.predictions.P05)?.[1];
    const steps = `<ol class="mission-steps" aria-label="조사 순서">${P05_STEPS.map((label, i) => i < at ? `<li class="done" aria-label="${label}, 끝냄">${icon('check', 16)}</li>` : `<li${i === at ? ' class="now" aria-current="step"' : ''}><i>${i + 1}</i><span>${label}</span></li>`).join('')}</ol>`;
    const problem = phase === 'done' ? `<h2 class="mission-problem is-found">${tag('check', '알아낸 것')}<b>${p.seen}</b></h2>`
      : `<h2 class="mission-problem">${tag('search', '문제')}<b>${phase === 'find' ? TRACE_PROBLEM : phase === 'conclude' ? CONCLUDE_Q : p.q}</b></h2>`;
    const asking = phase === 'predict' || phase === 'conclude';
    // 고른 예상은 카드에 남겨 두고, 끝낸 뒤에는 알아낸 것과 나란히 본다.
    const chip = !asking && mine ? `<p class="predict-bar ${phase === 'done' ? 'seen' : 'chosen'} mission-mine">내 예상: <b>${mine}</b></p>` : '';
    return `<section class="mission-card" data-phase="${phase}" aria-label="문제와 할 일">${steps}<div class="mission-lines">${problem}${todo}${asking ? '' : chip}</div>${asking ? predictBar(s, v.conclude, true) : ''}</section>`;
  }
  // 실험 탭이 곧 순서 줄이다. 접촉 실험은 P05 기록과 같은 장면이라 탭을 두지 않는다(자동으로 기록됨).
  const tabs = [...VISIBLE_LABS, { id: 'synthesis', name: '모아 보기', icon: 'link' }];
  const done = (id: string) => s.labs.done.includes(id) || id === 'synthesis' && synthesisReady(s.labs.synthesis);
  // 「모아 보기」를 먼저 끝냈는데 실험이 남았으면, 남은 실험 탭을 누를 곳으로 알린다.
  const leftover = v.lab === 'synthesis' && done('synthesis') && !s.completed.includes('P06');
  const steps = `<div class="lab-tabs tracing-lab-tabs mission-steps" aria-label="실험 선택">${tabs.map((l, i) => btn(`<i>${i + 1}</i><span>${l.name.replace(/\((.+)\)/, '<span class="lab-term">($1)</span>')}</span>${done(l.id) ? icon('check', 16) : ''}`, 'lab', `lab-tab${v.lab === l.id ? ' selected' : ''}${done(l.id) ? ' done' : ''}${leftover && !done(l.id) ? ' cue' : ''}`, `data-id="${l.id}" aria-pressed="${v.lab === l.id}"`)).join('')}</div>`;
  return `<section class="mission-card" data-phase="${v.lab}" aria-label="문제와 할 일">${steps}<div class="mission-lines"><h2 class="mission-problem">${tag('search', '문제')}<b>${LAB_PROBLEMS[v.lab] ?? ''}</b></h2>${todo}</div></section>`;
}
