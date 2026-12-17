import type { State } from '../simulation/model';
import type { View } from './render';
import { icon } from './icons';
import { nextInstruction } from './learning-guidance';
import { PREDICTS, CONCLUDE_Q, predictBar, tracePhase, canPredict } from './predict';
import { VISIBLE_LABS, synthesisReady } from './stages-tracing';
import { btn } from './render-parts';
import { DATA } from '../data/game';
import { nextPlacement } from '../simulation/model';

// 미션 3(P05·P06) 화면 맨 위 카드: 어디까지 왔는지 → 문제 → 지금 할 일. 답과 결과는 넣지 않는다.
// 녹음된 문장(p05-find-q·rewind·pick, predict-p05-q, p06-air·water·saliva·synthesis)은 글자 그대로 넣어 목소리가 읽게 한다.
export const TRACE_PROBLEM = '흔적은 맨 처음 어디에 묻어 있었을까요?';
export const LAB_PROBLEMS: Record<string, string> = {
  contact: '흔적이 손에서 물건으로, 다시 다른 손으로 옮겨 갔어요.',
  droplet: '기침 침방울이 친구에게 날아가요. 줄여 볼까요?',
  air: '닫힌 방에 흔적이 떠 있어요. 창문을 열면 무엇이 달라질까요?',
  water: '물 두 컵이 똑같이 맑아요. 맑아 보이면 모두 괜찮을까요?',
  saliva: '공용 음식은 어떻게 덜어 먹을까요?',
  synthesis: '닫힌 교실에서 기침한다면? 흔적을 줄일 행동 두 가지를 찾아요.',
};
const P05_STEPS = ['시작한 곳 찾기', '손 씻는 때 비교', '결론 고르기'];
const tag = (name: string, label: string) => `<span class="mission-tag">${icon(name, 18)}${label}</span>`;

export function missionCard(s: State, v: View): string {
  if (s.route !== 'P05' && s.route !== 'P06') return pageCard(s, v);
  const todo = `<p class="mission-todo" role="status">${tag('hand', '할 일')}<b class="next-instruction">${nextInstruction(s, v)}</b></p>`;
  if (s.route === 'P05') {
    const phase = tracePhase(s, v.conclude), at = { find: 0, predict: 1, wash: 1, conclude: 2, done: 3 }[phase];
    const p = PREDICTS.P05, mine = p.options.find(([id]) => id === s.predictions.P05)?.[1];
    const steps = `<ol class="mission-steps" aria-label="조사 순서">${P05_STEPS.map((label, i) => i < at ? `<li class="done" aria-label="${label}, 끝냄">${icon('check', 16)}</li>` : i === at ? `<li class="now" aria-current="step"><i>${i + 1}</i><span>${label}</span></li>` : `<li aria-label="${label}"><i>${i + 1}</i></li>`).join('')}</ol>`;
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

// ── 미션 1·2·4·5(P01~P04, P07~P10)도 같은 카드: 순서 → 문제 → 할 일. 답과 결과는 넣지 않는다(2026-12-13).
// 녹음된 문장(p01-q, p03-q, p04-q, predict-p01·p04·p09-q, p10-start)은 글자 그대로 넣어 목소리가 읽게 한다.
// 실천 화면(P10)의 문제는 그 장소의 상황 한 줄이다(왜 이 행동을 하는지).
export const APPLY_WHY: Record<string, string> = { ventilation: '창문이 닫힌 교실에 친구들이 모여 있어요.', coughEtiquette: '교실에서 기침이 나오려고 해요.', portionFood: '자기 숟가락으로 함께 먹는 음식을 떠먹고 있어요.', washHands: '공을 만진 손으로 간식을 집으려고 해요.', personalItems: '운동한 뒤 목이 말라요. 컵 하나를 여럿이 돌려 쓰려고 해요.' };
// 작전 세우기(P09)는 행동 카드를 집으면 할 일이 「놓을 장소」로 넘어가므로 예상 보기를 접는다.
const asks = (s: State, v: View) => canPredict(s) && !(s.route === 'P09' && !!v.action);
/** 화면마다 [단계 이름들, 지금 단계(다 끝냈으면 단계 수), 문제]. 카드를 두지 않는 화면은 null. */
export function pageStep(s: State, v: View): [string[], number, string] | null {
  const done = s.completed.includes(s.route), ask = asks(s, v), q = PREDICTS[s.route]?.q ?? '';
  switch (s.route) {
    case 'P01': return [['예상', '찾기'], done ? 2 : ask ? 0 : 1, ask ? q : '어디에 신호가 있을까요?'];
    case 'P02': return [['모으기', '확인'], done ? 2 : s.clues.length === 5 ? 1 : 0, '흔적은 왜 생겼을까요?'];
    case 'P03': return [['고르기', '잇기'], done ? 2 : v.clue ? 1 : 0, '단서를 어떤 생활 상황에 연결할까요?'];
    case 'P04': return [['예상', '잇기'], done ? 2 : ask ? 0 : 1, ask ? q : '누구의 생활에 영향을 줄까요?'];
    case 'P07': return [['고르기', '예상'], done ? 2 : s.experiment.action ? 1 : 0, s.experiment.action ? '흔적이 어떻게 달라질까요?' : '행동 하나만 바꾸면 흔적이 달라질까요?'];
    case 'P08': {
      // 단계는 learning-guidance.ts의 nextInstruction과 같은 순서로 가른다.
      const a = DATA.p07.actionPool.find(x => x.id === s.experiment.action), time = DATA.p07.events.find(e => e.id === a?.differenceEvent)?.time ?? Infinity;
      const at = done ? 4 : s.experiment.tick < time ? 0 : !s.experiment.pinned ? 1 : s.experiment.explanation !== a?.metric ? 2 : 3;
      return [['보기', '찾기', '고르기', '비교'], at, at < 2 ? '두 하루는 어디가 다를까요?' : at === 2 ? '무엇이 달라졌나요?' : '예상과 같았나요?'];
    }
    case 'P09': return [['예상', '놓기', '실행'], done ? 3 : ask ? 0 : s.strategy.placements.length && !v.action && !s.strategy.simulated ? 2 : 1, ask ? q : '세 장소에 어떤 행동이 필요할까요?'];
    case 'P10': {
      if (s.final.phase === 'report') return [['확인', '실천'], 0, '내가 설계한 계획을 실천해요'];
      const p = nextPlacement(s);
      return s.final.phase === 'apply' && p ? [['확인', '실천'], 1, APPLY_WHY[p.actionId] ?? ''] : null;
    }
    default: return null;
  }
}
function pageCard(s: State, v: View): string {
  const step = pageStep(s, v);
  if (!step) return '';
  const [labels, at, text] = step, done = at >= labels.length, p = PREDICTS[s.route], mine = p?.options.find(([id]) => id === s.predictions[s.route])?.[1];
  const steps = `<ol class="mission-steps" aria-label="조사 순서">${labels.map((label, i) => i < at ? `<li class="done" aria-label="${label}, 끝냄">${icon('check', 16)}</li>` : i === at ? `<li class="now" aria-current="step"><i>${i + 1}</i><span>${label}</span></li>` : `<li aria-label="${label}"><i>${i + 1}</i></li>`).join('')}</ol>`;
  // 끝낸 뒤에는 문제를 접는다. 예상을 골랐던 화면만 「알아낸 것」을 내 예상과 나란히 본다. 실천 계획 확인은 문제가 아니라 머리말이다.
  const problem = done ? p && mine ? `<h2 class="mission-problem is-found">${tag('check', '알아낸 것')}<b>${p.seen}</b></h2>` : ''
    : `<h2 class="mission-problem">${s.route === 'P10' && at === 0 ? tag('flag', '미션') : tag('search', '문제')}<b>${text}</b></h2>`;
  const todo = `<p class="mission-todo" role="status">${tag('hand', '할 일')}<b class="next-instruction">${nextInstruction(s, v)}</b></p>`;
  const asking = asks(s, v);
  const chip = !asking && mine ? `<p class="predict-bar ${done ? 'seen' : 'chosen'} mission-mine">내 예상: <b>${mine}</b></p>` : '';
  return `<section class="mission-card mission-card-row" data-phase="${done ? 'done' : at}" aria-label="문제와 할 일">${steps}<div class="mission-lines">${problem}${todo}${chip}</div>${asking ? predictBar(s, false, true) : ''}</section>`;
}
