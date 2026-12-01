import { DATA, SITES, TARGETS, CLUE_NAMES } from '../data/game';
import { CLUE_RECHECK } from './learning-guidance';

// 틀린 횟수에 따라 안내를 좁힌다: 1번째 다시 볼 곳 → 2번째 비교할 단서 → 3번째 절반을 함께 푼다. 정답은 말하지 않는다.
// 단계는 저장하지 않는다(활동을 나갔다 오면 1번째부터). 교사용 횟수·최고 단계는 성취 기록(model noteMiss)에 따로 남긴다.
const misses = new Map<string, number>();
/** 그 문제에서 틀린 횟수를 하나 올리고 지금 단계(1~3)를 돌려준다. */
let onMiss: ((page: string, step: number) => void) | null = null;
/** 성취 기록이 틀린 횟수·도움 단계를 받는다(키 앞 세 글자가 활동 번호). */
export const setMissListener = (fn: (page: string, step: number) => void) => { onMiss = fn; };
export function miss(key: string): number { const n = Math.min((misses.get(key) ?? 0) + 1, 3); misses.set(key, n); onMiss?.(key.slice(0, 3), n); return n; }
/** 지금 단계(0 = 아직 틀린 적 없음). 화면이 3단계에서 보기를 줄일 때 쓴다. */
export const missStep = (key: string) => misses.get(key) ?? 0;
/** 맞혔거나 활동을 옮기면 지운다. */
export function clearMisses(prefix = '') { for (const key of [...misses.keys()]) if (key.startsWith(prefix)) misses.delete(key); }

const siteName = (id: string) => SITES.find(x => x.id === id)?.name ?? id;
const pick = (step: number, lines: string[]) => lines[Math.min(step, lines.length) - 1];

export const HINT_KEYS = {
  scan: (site: string) => `P01:${site}`, clues: 'P02', relation: (clue: string) => `P03:${clue}`, impact: (effect: string) => `P04:${effect}`,
  source: 'P05:source', wash: 'P05:wash', zone: 'P08:zone', explain: 'P08:explain', site: (action: string) => `P09:${action}`, plan: 'P09:plan',
};

/** P01: 3번째에는 그림의 그 자리가 옅게 빛난다(scanGlow). */
export const scanHint = (step: number) => pick(step, ['이 자리에서는 신호가 없어요.', '친구들이 모여 있거나 함께 쓰는 물건 가까이를 살펴봐요.', '보랏빛이 옅게 비치는 곳을 눌러요.']);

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
/** P03 3번째에 남기는 보기 두 개(맞는 것 하나와 다른 것 하나). */
export function relationPair(clue: string): string[] { const right = relationTarget(clue); return [right, TARGETS.find(t => t.id !== right)!.id]; }
export const relationHint = (step: number, clue: string) => pick(step, ['이 단서와 더 직접 이어지는 생활 상황을 다시 골라 봐요.', RELATION_ASK[clue] ?? `「${CLUE_NAMES[clue]}」에서 무엇이 무엇에 닿았는지 떠올려요.`, '밝게 남은 두 그림 가운데 하나예요. 단서와 같은 일이 그려진 쪽을 골라요.']);

const IMPACT_ASK: Record<string, string> = { IM01: '몸이 아픈 사람은 누구인가요?', IM02: '함께할 친구가 빠지면 누가 아쉬울까요?', IM03: '일정은 한 사람의 일일까요, 여럿이 함께하는 일일까요?' };
export const impactHint = (step: number, effect: string) => pick(step, ['이 영향은 누구의 생활과 더 직접 이어질까요?', IMPACT_ASK[effect] ?? '카드의 일이 누구에게 일어나는지 다시 읽어요.', '밝게 남은 두 그림 가운데 하나예요.']);

export const sourceHint = (step: number) => pick(step, ['시간을 처음으로 되감아 가장 먼저 빛난 물체를 살펴보세요.', '시간 막대를 맨 왼쪽으로 옮기면 「흔적 있음」이 하나만 남아요.', '처음으로 되감았어요. 「흔적 있음」이 남은 그림을 눌러요.']);
/** P05: 늦은 때만 눌러 볼 때. 3번째에는 아직 안 눌러 본 가장 이른 때가 빛난다. */
export const washHint = (step: number) => pick(step, ['이미 옮겨진 흔적은 남아요.', '이미 옮겨진 흔적은 남아요. 흔적이 다른 물건으로 가기 전에 씻으면 어떻게 될까요?', '빛나는 물방울이 가장 이른 때예요. 눌러서 남은 흔적 수를 비교해요.']);

export const zoneHint = (step: number, action: string) => pick(step, ['A와 B의 같은 부분을 다시 비교해 보세요.', `B에서 바꾼 행동은 「${action}」예요. 그 행동을 하는 그림이 있는 칸을 찾아요.`, '남은 두 칸 중에서 A와 그림이 다른 칸이에요.']);
export const explainHint = (step: number) => pick(step, ['이 행동과 직접 관련된 변화인지 두 장면을 다시 살펴봐요.', 'A에는 있고 B에는 없는 보랏빛을 찾아봐요. 그 보랏빛은 어디에서 어디로 가고 있었나요?', '남은 두 보기 가운데 하나예요. 그림에 나온 물건의 이름이 들어 있어요.']);

/** P09 맞지 않는 장소: 1번째는 그 장소 그림에서 볼 곳(stages-strategy의 장면 힌트), 3번째에는 놓을 수 있는 장소가 빛난다. */
export const siteHint = (step: number, scene: string) => pick(step, [scene, '이 행동은 어떤 흔적을 줄일까요? 그 흔적이 보이는 장소 그림을 찾아요.', '빛나는 장소에 놓을 수 있어요.']);
const PLAN_ASK: Record<string, string> = { classroom: '교실: 기침이 퍼지거나 공기가 머무는 것을 바꿀 행동이 아직 없어요.', cafeteria: '급식 공간: 자기 숟가락이 함께 먹는 음식에 닿고 있어요.', gym: '체육 활동 공간: 공을 만진 손으로 간식을 집으려고 해요.' };
const PLAN_HALF: Record<string, string> = { classroom: '교실에는 「환기」나 「기침 예절」 같은 행동이 어울려요.', cafeteria: '급식 공간에는 음식을 따로 덜어 담는 행동이 어울려요.', gym: '체육 활동 공간에는 먹기 전에 손을 깨끗이 하는 행동이 어울려요.' };
/** P09 작전 실행 뒤 흔적이 남은 장소가 있을 때. */
export function planHint(step: number, remaining: string[]): string {
  const site = remaining[0];
  return pick(step, ['아직 흔적이 이어지는 장소가 있어요. 돋보기 표시가 붙은 장소 그림을 다시 봐요.', PLAN_ASK[site] ?? '남은 장소의 그림을 다시 봐요.', `${PLAN_HALF[site] ?? ''} 에너지가 모자라면 다른 카드를 빼고 바꿔요.`.trim()]);
}
