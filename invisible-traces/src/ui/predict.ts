import type { State } from '../simulation/model';
import { icon } from './icons';
import { missStep } from './hint-ladder';

// 구역마다 해 보기 전에 고르는 예상(구역 4는 P07에 이미 있다). 채점하지 않고, 해 본 뒤 본 것과 나란히 보여 준다.
// 활동을 시작하면(첫 조작 뒤) 더는 고를 수 없다: 결과를 보고 고르면 예상이 아니니까.
interface Predict { q: string; options: [string, string][]; seen: string }
export const PREDICTS: Record<string, Predict> = {
  P01: { q: '흔적은 어디에 많이 숨어 있을까요?', options: [['crowd', '친구들이 모이는 곳'], ['empty', '아무도 없는 곳'], ['unsure', '아직 모르겠어요']], seen: '세 곳 모두 친구들이 모이고 물건을 함께 쓰는 자리였어요.' },
  P04: { q: '감염병에 걸리면 누구의 생활이 달라질까요?', options: [['me', '아픈 사람만'], ['all', '친구와 학교까지'], ['unsure', '아직 모르겠어요']], seen: '아픈 나뿐 아니라 친구와 학교생활도 달라졌어요.' },
  P05: { q: '학생 A가 언제 손을 씻으면 흔적이 가장 적게 남을까요?', options: [['early', '일찍 씻을 때'], ['late', '나중에 씻을 때'], ['same', '언제나 같아요']], seen: '일찍 씻을수록 흔적이 적었어요.' },
  P09: { q: '행동 하나로 세 장소를 모두 지킬 수 있을까요?', options: [['one', '하나면 돼요'], ['each', '장소마다 달라요'], ['unsure', '아직 모르겠어요']], seen: '장소마다 흔적이 이어지는 길이 달라서 장소에 맞는 행동이 필요했어요.' },
};

/** 활동을 이미 시작했는가(그 뒤에는 예상을 받지 않는다). */
export function started(s: State, route: string): boolean {
  switch (route) {
    case 'P01': return s.found.length > 0;
    case 'P04': return Object.keys(s.impacts).length > 0;
    case 'P05': return s.timeline.tried.length > 0;
    case 'P09': return s.strategy.simulated || s.strategy.placements.length > 0;
    default: return true;
  }
}
// P05의 예상은 손 씻기에 대한 질문이라, 시작한 곳을 찾아 손 씻는 때를 고를 차례가 됐을 때 묻는다.
export const canPredict = (s: State) => !!PREDICTS[s.route] && !s.predictions[s.route] && !started(s, s.route) && !s.completed.includes(s.route) && (s.route !== 'P05' || s.timeline.source === 'book');

// P05는 손 씻는 때를 비교해 마친 뒤 결론도 학생이 고른다(보기는 예상과 같다). 맞히기 전에는 다음 버튼을 내지 않는다(render).
// 틀리면 보기마다 다른 안내 → 2번째 비교할 곳 → 3번째 「언제나 같아요」를 흐리게 지운다. 정답은 말하거나 빛내지 않는다.
const CONCLUDE_MISS: Record<string, string> = { late: '나중에 씻었을 때 흔적이 더 적게 남았나요? 다시 눌러 비교해 봐요.', same: '씻는 때를 바꿔도 남은 흔적 수가 같았나요? 다시 눌러 비교해 봐요.' };
export const concludeHint = (step: number, id: string) => step <= 1 ? CONCLUDE_MISS[id] ?? '' : step === 2 ? '손 씻는 때마다 「모형 흔적」 수를 비교해요.' : '흐려진 보기는 답이 아니에요.';
export const CONCLUDE_OUT = 'same';
export const CONCLUDE_Q = '해 보니 흔적이 가장 적게 남은 때는?';

/** 활동 위의 한 줄: 고르기 전에는 질문과 보기, 고른 뒤에는 내 예상, 끝낸 뒤에는 내 예상과 본 것. conclude면 P05 결론 고르기. */
export function predictBar(s: State, conclude = false, bare = false): string {
  const p = PREDICTS[s.route];
  if (!p) return '';
  if (conclude && s.route === 'P05') return `<section class="predict-bar asking" aria-label="해 본 뒤 결론 고르기">${bare ? '' : `<b>${icon('check', 20)}<span>${CONCLUDE_Q}</span></b>`}<span class="predict-choices">${p.options.map(([id, label]) => { const out = id === CONCLUDE_OUT && missStep('P05:c') >= 3; return `<button type="button" class="btn small${out ? ' obs-ruled-out' : ''}" data-action="conclude" data-id="${id}"${out ? ' disabled' : ''}>${label}</button>`; }).join('')}</span></section>`;
  const mine = p.options.find(([id]) => id === s.predictions[s.route])?.[1];
  if (canPredict(s)) return `<section class="predict-bar asking" aria-label="해 보기 전에 예상하기">${bare ? '' : `<b>${icon('search', 20)}<span><span class="predict-lead">먼저 예상해요: </span>${p.q}</span></b>`}<span class="predict-choices">${p.options.map(([id, label]) => `<button type="button" class="btn small" data-action="zone-predict" data-id="${id}">${label}</button>`).join('')}</span></section>`;
  if (s.completed.includes(s.route)) return mine ? `<p class="predict-bar seen"><span>내 예상: <b>${mine}</b></span><span>${icon('check', 18)} 해 보니: ${p.seen}</span></p>` : '';
  return mine ? `<p class="predict-bar chosen">내 예상: <b>${mine}</b></p>` : '';
}

/** P05의 지금 단계: 시작한 곳 찾기 → 예상 → 손 씻는 때 비교 → 결론 → 끝. 미션 카드와 누를 곳 표시가 함께 쓴다. */
export type TracePhase = 'find' | 'predict' | 'wash' | 'conclude' | 'done';
export function tracePhase(s: State, conclude: boolean): TracePhase {
  if (s.timeline.source !== 'book') return 'find';
  if (conclude) return 'conclude';
  if (s.completed.includes('P05')) return 'done';
  return canPredict(s) ? 'predict' : 'wash';
}
