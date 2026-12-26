import type { State } from '../simulation/model';
import type { View } from './render';
import { icon } from './icons';
import { instructionRoom, nextInstruction } from './learning-guidance';
import { PREDICTS, predictBar, canPredict } from './predict';
import { nextPlacement, cardRound } from '../simulation/model';
import { checking } from './stages-strategy';

const tag = (name: string, label: string) => `<span class="mission-tag">${icon(name, 18)}${label}</span>`;

// 모든 활동 화면 맨 위 카드: 순서 → 문제 → 할 일. 답과 결과는 넣지 않는다(2026-12-13, 미션 3 카드 놀이는 2026-12-18).
// 녹음된 문장(p01-q, p03-q, p04-q, p05-q, p06-q, predict-p01·p04·p09-q, p10-start)은 글자 그대로 넣어 목소리가 읽게 한다.
// 실천 화면(P10)의 문제는 그 장소의 상황 한 줄이다(왜 이 행동을 하는지).
export const APPLY_WHY: Record<string, string> = { ventilation: '창문이 닫힌 교실에 친구들이 모여 있어요.', coughEtiquette: '교실에서 기침이 나오려고 해요.', portionFood: '자기 숟가락으로 함께 먹는 음식을 떠먹고 있어요.', washHands: '공을 만진 손으로 간식을 집으려고 해요.', personalItems: '운동한 뒤 목이 말라요. 컵 하나를 여럿이 돌려 쓰려고 해요.' };
/** 미션 3의 문제(화면 맨 위 카드). */
export const CARD_PROBLEMS = { P05: '어떤 습관이 병균을 막아 줄까요?', P06: '어떤 습관이 이 병균을 막을까요?' };
// 작전 세우기(P09)는 행동 카드를 집으면 할 일이 「놓을 장소」로 넘어가므로 예상 보기를 접는다.
const asks = (s: State, v: View) => canPredict(s) && !(s.route === 'P09' && !!v.action);
/** 화면마다 [단계 이름들, 지금 단계(다 끝냈으면 단계 수), 문제]. 카드를 두지 않는 화면은 null. */
export function pageStep(s: State, v: View): [string[], number, string] | null {
  const place = checking(s, v), done = s.completed.includes(s.route) && !place, ask = asks(s, v), q = PREDICTS[s.route]?.q ?? '';
  switch (s.route) {
    case 'P01': return [['예상', '찾기'], done ? 2 : ask ? 0 : 1, ask ? q : '병균은 어디에 숨었을까요?'];
    case 'P02': return [['달리기', '고르기', '확인'], done ? 3 : s.clues.length === 5 ? 2 : s.clues.length || v.clueRun ? 1 : 0, '병균은 왜 퍼졌을까요?'];
    case 'P03': return [['고르기', '놓기'], done ? 2 : v.clue ? 1 : 0, '병균은 어떤 길로 옮을까요?'];
    case 'P04': return [['예상', '맞히기'], done ? 2 : ask ? 0 : 1, ask ? q : '누구에게 생긴 일일까요?'];
    case 'P05': return [['고르기', '막기'], done ? 2 : v.card ? 1 : 0, CARD_PROBLEMS.P05];
    case 'P06': return [['뒤집기', '막기'], done ? 2 : v.card === cardRound(s)?.id ? 1 : 0, CARD_PROBLEMS.P06];
    case 'P07': return [['잡기', '예상'], done ? 2 : s.experiment.action ? 1 : 0, s.experiment.action ? '병균은 어떻게 될까요?' : '습관 하나로 병균을 막을 수 있을까요?'];
    case 'P08': {
      // 단계는 learning-guidance.ts의 nextInstruction과 같은 순서로 가른다.
      const x = s.experiment, at = done ? 4 : x.tick < 2.5 ? 0 : x.tick < 5 ? 1 : x.pinned ? 3 : 2;
      return [['1번 달리기', '2번 달리기', '찾기', '비교'], at, at < 2 ? '습관을 지키면 무엇이 달라질까요?' : at < 3 ? '어느 그림에서 병균이 사라졌을까요?' : '내 예상과 같나요?'];
    }
    case 'P09': return [['예상', '벽 없애기', '새 장소 점검'], done ? 3 : place ? 2 : ask ? 0 : 1, ask ? q : place ? '새로운 곳도 지킬 수 있을까요?' : '이곳의 병균은 무엇으로 막을까요?'];
    case 'P10': {
      if (s.final.phase === 'report') return [['확인', '실천'], 0, '내가 고른 습관을 실천해요'];
      const p = nextPlacement(s);
      return s.final.phase === 'apply' && p ? [['확인', '실천'], 1, APPLY_WHY[p.actionId] ?? ''] : null;
    }
    default: return null;
  }
}
export function missionCard(s: State, v: View): string {
  const step = pageStep(s, v);
  if (!step) return '';
  const [labels, at, text] = step, done = at >= labels.length, p = PREDICTS[s.route], mine = p?.options.find(([id]) => id === s.predictions[s.route])?.[1];
  const steps = `<ol class="mission-steps" aria-label="조사 순서">${labels.map((label, i) => i < at ? `<li class="done" aria-label="${label}, 끝냄">${icon('check', 16)}</li>` : i === at ? `<li class="now" aria-current="step"><i>${i + 1}</i><span>${label}</span></li>` : `<li aria-label="${label}"><i>${i + 1}</i></li>`).join('')}</ol>`;
  // 끝낸 뒤에는 문제를 접는다. 예상을 골랐던 화면만 「알아낸 것」을 내 예상과 나란히 본다. 실천 계획 확인은 문제가 아니라 머리말이다.
  const problem = done ? p && mine ? `<h2 class="mission-problem is-found">${tag('check', '알아낸 것')}<b>${p.seen}</b></h2>` : ''
    : `<h2 class="mission-problem">${s.route === 'P10' && at === 0 ? tag('flag', '미션') : tag('search', '문제')}<b>${text}</b></h2>`;
  const line = nextInstruction(s, v), room = instructionRoom(s, v);
  const todo = `<p class="mission-todo" role="status"${room === line ? '' : ` data-room="${room}"`}>${tag('hand', '할 일')}<b class="next-instruction">${line}</b></p>`;
  const asking = asks(s, v);
  const chip = !asking && mine && !checking(s, v) ? `<p class="predict-bar ${done ? 'seen' : 'chosen'} mission-mine">내 예상: <b>${mine}</b></p>` : '';
  return `<section class="mission-card mission-card-row" data-phase="${done ? 'done' : at}" aria-label="문제와 할 일">${steps}<div class="mission-lines">${problem}${todo}${chip}</div>${asking ? predictBar(s, true) : ''}</section>`;
}
