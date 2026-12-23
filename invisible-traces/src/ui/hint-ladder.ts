import { DATA, TARGETS } from '../data/game';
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

const pick = (step: number, lines: string[]) => lines[Math.min(step, lines.length) - 1];
// 1번째 안내: 음성이 붙은 공통 문장 뒤에 학생이 고른 보기에 맞는 한 문장을 붙인다(보기마다 다른 안내, 정답 이름은 말하지 않음).
const withPicked = (step: number, base: string[], picked?: string) => step <= 1 && picked ? `${base[0]} ${picked}` : pick(step, base);
export const RELATION_PICKED: Record<string, string> = {
  contact: '「손으로 옮아요」는 손으로 만질 때예요.',
  'shared-environment': '「공기로 옮아요」는 같은 방 공기를 마실 때예요.',
  respiratory: '「기침으로 옮아요」는 침방울이 튈 때예요.',
  meal: '「음식으로 옮아요」는 음식을 먹을 때예요.',
};
export const IMPACT_PICKED: Record<string, string> = {
  self: '「나」 그림은 아파서 집에서 쉬는 모습이에요.',
  others: '「친구」 그림은 모둠에 빈자리가 생긴 모습이에요.',
  school: '「학교」 그림은 반 전체의 일정이 바뀐 모습이에요.',
};

export const HINT_KEYS = {
  scan: (site: string) => `P01:${site}`, clues: 'P02', relation: (clue: string) => `P03:${clue}`, impact: (effect: string) => `P04:${effect}`,
  pair: (habit: string) => `P05:${habit}`, play: (round: string) => `P06:${round}`, zone: 'P08:zone', site: (action: string) => `P09:${action}`,
  spot: (place: string) => `P09:spot:${place}`, spotHabit: (spot: string) => `P09:habit:${spot}`,
};

/** P01: 3번째에는 신호가 없는 쪽 절반이 어두워진다(scanHalf). */
export const scanHint = (step: number) => pick(step, ['여기에는 병균이 없어요.', '친구들이 모인 곳이나 같이 쓰는 물건을 살펴봐요.', '어두운 쪽에는 없어요. 밝은 쪽을 살펴봐요.']);
/** P01 3번째: 신호 자리가 그림 왼쪽 절반이면 'left'(오른쪽을 어둡게), 아니면 'right'. */
export const scanHalf = (spotX: number) => spotX < 50 ? 'left' : 'right';

/** P02: 병균과 상관없는 사진이 몇 장인지 바로 알려 준다. 3번째에는 그 사진들이 상자에서 흔들린다(stages-observation의 shaky). */
export function cluesHint(step: number, chosen: string[]): string {
  const far = DATA.clues.filter(c => chosen.includes(c.id) && !c.core).length;
  return pick(step, [`병균과 상관없는 사진이 ${far}장 있어요. 다시 골라 봐요.`, '손, 입, 공기, 같이 쓰는 물건이 나오는 사진인지 봐요.', '흔들리는 사진을 빼고 다른 사진을 골라요.']);
}

const RELATION_ASK: Record<string, string> = {
  CL01: '창문을 닫으면 방 안에 무엇이 갇힐까요?', CL02: '공은 몸의 어디로 만졌을까요?', CL03: '간식은 몸의 어디로 집었을까요?',
  CL04: '입에 넣은 숟가락이 어디로 들어갔을까요?', CL05: '안 가리고 기침하면 무엇이 튀어나올까요?',
};
/** P03에서 그 단서가 이어지는 생활 상황. */
export const relationTarget = (clue: string) => DATA.p03.acceptedBranches.flatMap(b => b.requiresAll).find(([from]) => from === clue)?.[1] ?? '';
/** P03 3번째에 흐리게 지우는 틀린 보기 하나(맨 끝의 다른 보기). */
export function relationRuledOut(clue: string): string { const right = relationTarget(clue); return TARGETS.filter(t => t.id !== right).at(-1)!.id; }
export const relationHint = (step: number, clue: string, target?: string) => withPicked(step, ['다른 길이에요.', RELATION_ASK[clue], '흐려진 그림은 아니에요. 다른 그림을 골라요.'], target && RELATION_PICKED[target]);

const IMPACT_ASK: Record<string, string> = { IM01: '누가 열이 난다고 했나요?', IM02: '누가 못 와서 모둠 놀이를 못 했나요?', IM03: '체험 학습은 누구와 함께 가나요?' };
export const impactHint = (step: number, effect: string, domain?: string) => withPicked(step, ['다른 그림이에요.', IMPACT_ASK[effect], '흐려진 그림은 아니에요. 다른 그림을 골라요.'], domain && IMPACT_PICKED[domain]);

// ── 미션 3 카드 놀이. 1번째 고른 카드 이야기 → 2번째 그 카드에 맞춘 질문 → 3번째 틀린 카드 한 장을 흐리게. 짝은 말하지 않는다.
const HABIT_IDS = DATA.p07.actionPool.map(a => a.id);
type Habit = keyof typeof DATA.p05.habitAsk;
/** P05 3번째에 흐리게 지우는 틀린 교실 카드 하나(맨 뒤). 틀린 카드가 하나만 남았으면 지우지 않는다(지우면 답이 드러난다). */
export function pairRuledOut(habit: string, matched: string[]): string { const wrong = DATA.p05.pairs.filter(p => p.habit !== habit && !matched.includes(p.id)); return wrong.length > 1 ? wrong.at(-1)!.id : ''; }
export const pairHint = (step: number, habit: string, picked: string, matched: string[]) => withPicked(pairRuledOut(habit, matched) ? step : Math.min(step, 2), ['이 습관으로는 못 막아요.', DATA.p05.habitAsk[habit as Habit] ?? '', '흐려진 그림은 아니에요. 다른 그림을 골라요.'], DATA.p05.pairs.find(p => p.id === picked)?.path);
/** P06 3번째에 흐리게 지우는 틀린 습관 카드 하나(손에는 틀린 카드가 늘 셋 이상 있다). */
export const playRuledOut = (answers: string[]) => HABIT_IDS.filter(h => !answers.includes(h)).at(-1)!;
export const playHint = (step: number, round: string, habit: string) => withPicked(step, ['여기에는 다른 습관이 필요해요.', DATA.p06.rounds.find(r => r.id === round)?.ask ?? '', '흐려진 카드는 아니에요. 다른 카드를 골라요.'], DATA.p06.habitDoes[habit as Habit]);

/** P09 달리기: 벽과 안 맞는 습관 방울을 들고 부딪혔을 때. 벽 앞 그림에서 볼 것만 말하고 습관 이름은 말하지 않는다. */
const WALL_ASK: Record<string, string> = { classroom: '창문이 닫힌 교실이에요. 무엇을 바꿔야 할까요?', cafeteria: '숟가락이 같이 먹는 음식에 들어가요. 어떻게 먹어야 할까요?', gym: '손이 더러운데 간식을 먹으려고 해요. 먼저 무엇을 할까요?' };
export const wallHint = (step: number, site: string) => pick(step, ['이 벽에는 다른 습관이 필요해요. 벽 앞 그림을 봐요.', WALL_ASK[site] ?? '']);
/** P09 새 장소 점검: 병균이 없는 곳을 눌렀을 때. 2번째부터는 찾을 곳이 반짝인다(stages-strategy의 glow). */
export const spotHint = (step: number) => pick(step, ['여기는 괜찮아요. 손, 입, 창문, 음식을 살펴봐요.', '반짝이는 곳을 눌러 봐요.']);
/** P09 새 장소 점검: 안 맞는 습관을 골랐을 때. 그림에서 볼 것을 묻고, 2번째부터는 틀린 습관이 흐려진다. */
export const spotHabitHint = (step: number, ask: string) => pick(step, [ask, '흐려진 카드는 아니에요. 다른 카드를 골라요.']);
