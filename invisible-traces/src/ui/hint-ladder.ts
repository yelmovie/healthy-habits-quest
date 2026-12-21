import { DATA, SITES, TARGETS, CLUE_NAMES } from '../data/game';
import { CLUE_RECHECK } from './learning-guidance';
import { closeGate, liftGate } from './tap-gate';

// 틀린 횟수에 따라 안내를 좁힌다: 1번째 다시 볼 곳 → 2번째 비교할 단서 → 3번째 틀린 후보 하나를 흐리게 지운다. 정답은 말하거나 빛내지 않는다.
// 단계는 저장하지 않는다(활동을 나갔다 오면 1번째부터). 교사용 횟수·최고 단계는 성취 기록(model noteMiss)에 따로 남긴다.
const misses = new Map<string, number>();
/** 그 문제에서 틀린 횟수를 하나 올리고 지금 단계(1~3)를 돌려준다. */
let onMiss: ((page: string, step: number) => void) | null = null;
/** 성취 기록이 틀린 횟수·도움 단계를 받는다(키 앞 세 글자가 활동 번호). */
export const setMissListener = (fn: (page: string, step: number) => void) => { onMiss = fn; };
// 틀리면 보기를 닫는다(tap-gate): 직접 다시 살펴봐야 열린다.
export function miss(key: string): number { const n = Math.min((misses.get(key) ?? 0) + 1, 3); misses.set(key, n); onMiss?.(key.slice(0, 3), n); closeGate(key); return n; }
/** 지금 단계(0 = 아직 틀린 적 없음). 화면이 3단계에서 보기를 줄일 때 쓴다. */
export const missStep = (key: string) => misses.get(key) ?? 0;
/** 맞혔거나 활동을 옮기면 지운다. */
export function clearMisses(prefix = '') { for (const key of [...misses.keys()]) if (key.startsWith(prefix)) misses.delete(key); if (prefix) liftGate(); }

const siteName = (id: string) => SITES.find(x => x.id === id)?.name ?? id;
const pick = (step: number, lines: string[]) => lines[Math.min(step, lines.length) - 1];
// 1번째 안내: 음성이 붙은 공통 문장 뒤에 학생이 고른 보기에 맞는 한 문장을 붙인다(보기마다 다른 안내, 정답 이름은 말하지 않음).
const withPicked = (step: number, base: string[], picked?: string) => step <= 1 && picked ? `${base[0]} ${picked}` : pick(step, base);
export const RELATION_PICKED: Record<string, string> = {
  contact: '「손·물건의 접촉」은 손으로 물건을 만지고 건네는 장면이에요.',
  'shared-environment': '「함께 있는 환경」은 여럿이 닫힌 방에 오래 함께 있는 장면이에요.',
  respiratory: '「기침과 주변 공간」은 기침할 때 입에서 나온 것이 둘레로 가는 장면이에요.',
  meal: '「음식·식기의 사용」은 숟가락과 함께 먹는 음식 장면이에요.',
};
export const IMPACT_PICKED: Record<string, string> = {
  self: '「나」 그림은 아픈 사람이 집에서 쉬는 장면이에요.',
  others: '「친구·주변 사람」 그림은 함께하던 친구가 빠진 모둠이에요.',
  school: '「학급·학교생활」 그림은 반 전체의 일정이 바뀌는 장면이에요.',
};
export const ZONE_PICKED: Record<string, string> = { left: '「왼쪽」 칸에는 B에서 바꾼 행동이 없어요.', center: '「가운데」 칸에는 B에서 바꾼 행동이 없어요.', right: '「오른쪽」 칸에는 B에서 바꾼 행동이 없어요.' };
export const EXPLAIN_PICKED: Record<string, string> = {
  'hand-object-contact': '손에서 물건으로 가는 흔적은 손을 씻을 때 달라져요.', 'uncovered-cough-range': '기침할 때 퍼지는 흔적은 옷소매로 가릴 때 달라져요.',
  'air-flow-warning': '방 안 공기에 떠 있는 흔적은 창문을 열 때 달라져요.', 'shared-cup-contact': '같은 컵으로 이어지는 흔적은 컵을 따로 쓸 때 달라져요.',
  'shared-food-utensil-contact': '숟가락에서 음식으로 가는 흔적은 음식을 덜어 먹을 때 달라져요.',
};

export const HINT_KEYS = {
  scan: (site: string) => `P01:${site}`, clues: 'P02', relation: (clue: string) => `P03:${clue}`, impact: (effect: string) => `P04:${effect}`,
  pair: (habit: string) => `P05:${habit}`, play: (round: string) => `P06:${round}`, zone: 'P08:zone', explain: 'P08:explain', site: (action: string) => `P09:${action}`, plan: 'P09:plan',
};

/** P01: 3번째에는 신호가 없는 쪽 절반이 어두워진다(scanHalf). */
export const scanHint = (step: number) => pick(step, ['이 자리에서는 신호가 없어요.', '친구들이 모여 있거나 함께 쓰는 물건 가까이를 살펴봐요.', '어두워진 쪽에는 신호가 없어요. 밝은 쪽을 살펴봐요.']);
/** P01 3번째: 신호 자리가 그림 왼쪽 절반이면 'left'(오른쪽을 어둡게), 아니면 'right'. */
export const scanHalf = (spotX: number) => spotX < 50 ? 'left' : 'right';

/** P02: 어느 단서인지는 끝까지 말하지 않는다. 3번째에는 몇 개가 어느 장소에 있는지만 알려 준다. */
export function cluesHint(step: number, chosen: string[]): string {
  const far = DATA.clues.filter(c => chosen.includes(c.id) && !c.core);
  if (step <= 1 || !far.length) return CLUE_RECHECK;
  if (step === 2) return '단서함의 단서를 하나씩 눌러 다시 읽어요. 손, 입, 함께 쓰는 물건, 방 안 공기와 상관없는 일이 섞여 있어요.';
  return `흔적과 관계가 먼 단서가 ${far.length}개 있어요. ${[...new Set(far.map(c => siteName(c.site)))].join(', ')}에서 고른 단서를 다시 봐요.`;
}

const RELATION_ASK: Record<string, string> = {
  CL01: '창문이 닫혀 있으면 방 안에 무엇이 그대로 머물까요?', CL02: '공은 무엇으로 잡았나요?', CL03: '간식은 무엇으로 집어 먹나요?',
  CL04: '입에 넣었던 숟가락이 어디에 닿았나요?', CL05: '기침할 때 입에서 무엇이 나와 어디로 갈까요?',
};
/** P03에서 그 단서가 이어지는 생활 상황. */
export const relationTarget = (clue: string) => DATA.p03.acceptedBranches.flatMap(b => b.requiresAll).find(([from]) => from === clue)?.[1] ?? '';
/** P03 3번째에 흐리게 지우는 틀린 보기 하나(맨 끝의 다른 보기). */
export function relationRuledOut(clue: string): string { const right = relationTarget(clue); return TARGETS.filter(t => t.id !== right).at(-1)!.id; }
export const relationHint = (step: number, clue: string, target?: string) => withPicked(step, ['이 단서와 더 직접 이어지는 생활 상황을 다시 골라 봐요.', RELATION_ASK[clue] ?? `「${CLUE_NAMES[clue]}」에서 무엇이 무엇에 닿았는지 떠올려요.`, '흐려진 그림은 답이 아니에요. 단서와 같은 일이 그려진 쪽을 골라요.'], target && RELATION_PICKED[target]);

const IMPACT_ASK: Record<string, string> = { IM01: '몸이 아픈 사람은 누구인가요?', IM02: '함께할 친구가 빠지면 누가 아쉬울까요?', IM03: '일정은 한 사람의 일일까요, 여럿이 함께하는 일일까요?' };
export const impactHint = (step: number, effect: string, domain?: string) => withPicked(step, ['이 영향은 누구의 생활과 더 직접 이어질까요?', IMPACT_ASK[effect] ?? '카드의 일이 누구에게 일어나는지 다시 읽어요.', '밝게 남은 두 그림 가운데 하나예요.'], domain && IMPACT_PICKED[domain]);

// ── 미션 3 카드 놀이. 1번째 고른 카드 이야기 → 2번째 그 카드에 맞춘 질문 → 3번째 틀린 카드 한 장을 흐리게. 짝은 말하지 않는다.
const HABIT_IDS = DATA.p07.actionPool.map(a => a.id);
type Habit = keyof typeof DATA.p05.habitAsk;
/** P05 3번째에 흐리게 지우는 틀린 교실 카드 하나(맨 뒤). 틀린 카드가 하나만 남았으면 지우지 않는다(지우면 답이 드러난다). */
export function pairRuledOut(habit: string, matched: string[]): string { const wrong = DATA.p05.pairs.filter(p => p.habit !== habit && !matched.includes(p.id)); return wrong.length > 1 ? wrong.at(-1)!.id : ''; }
export const pairHint = (step: number, habit: string, picked: string, matched: string[]) => withPicked(pairRuledOut(habit, matched) ? step : Math.min(step, 2), ['이 습관이 끊는 길을 생각하며 다시 골라 봐요.', DATA.p05.habitAsk[habit as Habit] ?? '', '흐려진 카드는 짝꿍이 아니에요. 남은 카드에서 골라요.'], DATA.p05.pairs.find(p => p.id === picked)?.path);
/** P06 3번째에 흐리게 지우는 틀린 습관 카드 하나(손에는 틀린 카드가 늘 셋 이상 있다). */
export const playRuledOut = (answers: string[]) => HABIT_IDS.filter(h => !answers.includes(h)).at(-1)!;
export const playHint = (step: number, round: string, habit: string) => withPicked(step, ['이 상황에서 흔적은 어디에서 어디로 갈까요?', DATA.p06.rounds.find(r => r.id === round)?.ask ?? '', '흐려진 카드는 낼 카드가 아니에요. 남은 카드에서 골라요.'], DATA.p06.habitDoes[habit as Habit]);

export const zoneHint = (step: number, action: string, zone?: string) => withPicked(step, ['A와 B의 같은 부분을 다시 비교해 보세요.', `B에서 바꾼 행동은 「${action}」예요. 그 행동을 하는 그림이 있는 칸을 찾아요.`, '남은 두 칸 중에서 A와 그림이 다른 칸이에요.'], zone && ZONE_PICKED[zone]);
export const explainHint = (step: number, metric?: string) => withPicked(step, ['이 행동과 직접 관련된 변화인지 두 장면을 다시 살펴봐요.', 'A에는 있고 B에는 없는 보랏빛을 찾아봐요. 그 보랏빛은 어디에서 어디로 가고 있었나요?', '남은 두 보기 가운데 하나예요. 그림에 나온 물건의 이름이 들어 있어요.'], metric && EXPLAIN_PICKED[metric]);

/** P09 맞지 않는 장소: 1번째는 그 장소 그림에서 볼 곳(stages-strategy의 장면 힌트), 3번째에는 놓을 수 없는 장소 하나가 흐려진다. */
export const siteHint = (step: number, scene: string) => pick(step, [scene, '이 행동은 어떤 흔적을 줄일까요? 그 흔적이 보이는 장소 그림을 찾아요.', '흐려진 장소에는 놓을 수 없어요.']);
const PLAN_ASK: Record<string, string> = { classroom: '교실: 기침이 퍼지거나 공기가 머무는 것을 바꿀 행동이 아직 없어요.', cafeteria: '급식 공간: 자기 숟가락이 함께 먹는 음식에 닿고 있어요.', gym: '체육 활동 공간: 공을 만진 손이 곧 간식에 닿아요.' };
// 3번째: 맞는 행동 이름을 말하지 않고 그 장소에 안 맞는 카드 하나만 지운다.
const PLAN_OUT: Record<string, string> = { classroom: '교실 칸이 비어 있어요. 교실에 놓을 수 있는 카드를 찾아봐요.', cafeteria: '「개인 물품 사용」으로는 음식에 닿는 숟가락이 바뀌지 않아요.', gym: '「개인 물품 사용」으로는 공을 만진 손이 바뀌지 않아요.' };
/** P09 달리기: 벽과 안 맞는 습관 방울을 들고 부딪혔을 때. 그 장소에서 생기는 일만 말하고 습관 이름은 말하지 않는다. */
const WALL_ASK: Record<string, string> = { classroom: '교실에서는 기침이 퍼지고 공기가 머물러요.', cafeteria: '급식 공간에서는 자기 숟가락이 함께 먹는 음식에 닿아요.', gym: '체육 활동 공간에서는 공을 만진 손이 곧 간식에 닿아요.' };
export const wallHint = (step: number, site: string) => pick(step, ['이 벽에는 다른 습관이 필요해요. 벽에 적힌 장소 이름을 봐요.', `${WALL_ASK[site] ?? ''} 그 일을 바꿀 습관 방울을 찾아봐요.`.trim()]);
/** P09 작전 실행 뒤 흔적이 남은 장소가 있을 때. */
export function planHint(step: number, remaining: string[]): string {
  const site = remaining[0];
  return pick(step, ['아직 흔적이 이어지는 장소가 있어요. 돋보기 표시가 붙은 장소 그림을 다시 봐요.', PLAN_ASK[site] ?? '남은 장소의 그림을 다시 봐요.', `${PLAN_OUT[site] ?? ''} 에너지가 모자라면 다른 카드를 빼고 바꿔요.`.trim()]);
}
