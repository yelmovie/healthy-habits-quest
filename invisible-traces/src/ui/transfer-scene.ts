import { icon } from './icons';
import { asset } from '../data/game';

// 배운 것을 처음 보는 장면에 써 보는 연습(연구 기록 창에서 연다). 구역마다 한 문제: 그 구역의 연구 기록을 얻으면 열린다.
// shortcut: 고른 답은 저장하지 않는다(기록·보상·저장 형식을 건드리지 않으려고). 교사가 결과를 모아 봐야 하면 저장 항목을 추가한다.
export interface TransferPick { where: string; action: string; reason: string }
export const TRANSFER_EMPTY: TransferPick = { where: '', action: '', reason: '' };
type Group = { title: string; options: [string, string][]; wrong: string };
interface Scenario { id: string; evidence: string; name: string; image: string; flow: [string, string][]; groups: Record<keyof TransferPick, Group>; answer: TransferPick; ok: string }

export const SCENARIOS: Scenario[] = [
  { id: 'library', evidence: 'E1', name: '도서관', image: 'transfer-library-20261202',
    flow: [['book', '친구 넷이 그림책 한 권을 돌려 봐요.'], ['file', '책장에는 책이 키 순서대로 꽂혀 있어요.'], ['drop', '창밖에 비가 와요.']],
    groups: {
      where: { title: '① 흔적과 이어지는 단서는?', options: [['book-pass', '그림책을 돌려 보는 것'], ['shelf', '키 순서로 꽂힌 책'], ['rain', '창밖의 비']], wrong: '그림 속 일 가운데 손, 입, 함께 쓰는 물건, 방 안 공기와 이어지는 것을 찾아요.' },
      action: { title: '② 흔적은 무엇을 타고 옮겨 갈까요?', options: [['hand', '손과 책'], ['order', '책의 순서'], ['weather', '날씨']], wrong: '고른 단서에서 누가 무엇을 만졌는지 다시 봐요.' },
      reason: { title: '③ 이유 한 가지를 골라 말해요.', options: [['shared', '여러 손이 같은 물건을 차례로 만져서'], ['tidy', '책장이 깔끔해서'], ['wet', '비가 와서 축축해서']], wrong: '흔적이 옮겨 가려면 무엇과 무엇이 닿아야 하는지 생각해요.' },
    },
    answer: { where: 'book-pass', action: 'hand', reason: 'shared' },
    ok: '여러 손이 같은 책을 차례로 만지면 손에서 책으로, 책에서 다른 손으로 흔적이 옮겨 갈 수 있어요. 고른 이유를 친구에게 말해 봐요.' },
  { id: 'group', evidence: 'E2', name: '모둠 친구가 아파요', image: 'transfer-group-20261202',
    flow: [['people', '짝꿍이 독감에 걸려 사흘 동안 학교에 못 와요.'], ['file', '우리 모둠은 내일 발표를 해요.'], ['flag', '짝꿍이 다시 오면 함께 공부해요.']],
    groups: {
      where: { title: '① 누구의 생활이 달라질까요?', options: [['all', '짝꿍과 모둠, 반 모두'], ['friend', '짝꿍만'], ['none', '아무도 안 달라져요']], wrong: '짝꿍이 빠지면 모둠 발표와 반의 일정은 어떻게 될지 떠올려요.' },
      action: { title: '② 우리 모둠은 무엇을 할까요?', options: [['share', '짝꿍 몫을 나눠 맡고 나중에 알려 줘요'], ['blame', '짝꿍 때문이라고 말해요'], ['skip', '발표를 그냥 안 해요']], wrong: '아픈 것은 누구의 잘못도 아니에요. 함께 생활을 이어 갈 방법을 골라요.' },
      reason: { title: '③ 이유 한 가지를 골라 말해요.', options: [['care', '아픈 친구를 탓하지 않고 함께 이어 가려고'], ['fast', '빨리 끝내고 놀려고'], ['rule', '선생님이 시켜서']], wrong: '고른 행동이 아픈 친구와 모둠에게 어떤 도움이 되는지 생각해요.' },
    },
    answer: { where: 'all', action: 'share', reason: 'care' },
    ok: '감염병은 아픈 사람만이 아니라 친구와 반의 생활도 바꿔요. 아픈 친구를 탓하지 않고 몫을 나누면 함께 이어 갈 수 있어요.' },
  { id: 'playground', evidence: 'E3', name: '놀이터', image: 'transfer-playground-20261202',
    flow: [['hand', '놀이터에서 그네 줄을 여러 친구가 번갈아 잡아요.'], ['walk', '수돗가 앞을 지나 벤치로 걸어가요.'], ['plate', '벤치에서 귤을 손으로 까서 나눠 먹어요.']],
    groups: {
      where: { title: '① 어디서 할까요?', options: [['before-play', '그네를 타기 전'], ['before-eat', '그네를 탄 뒤, 귤을 먹기 전'], ['after-eat', '귤을 다 먹은 뒤']], wrong: '같은 흔적이 앞 장면과 뒤 장면 중 어디로 이어지는지 차례로 따라가 봐요.' },
      action: { title: '② 어떤 행동을 할까요?', options: [['washHands', '손 씻기'], ['ventilation', '창문 열기'], ['coughEtiquette', '옷소매로 입과 코 가리기']], wrong: '이 장면에서 흔적이 무엇에 묻어 옮겨 가는지 흐름을 다시 살펴봐요.' },
      reason: { title: '③ 이유 한 가지를 골라 말해요.', options: [['hand', '그네 줄을 잡은 손이 귤에 닿기 때문에'], ['air', '닫힌 곳에 공기가 머물기 때문에'], ['cough', '기침할 때 침방울이 튀기 때문에']], wrong: '고른 행동이 흐름의 어느 순간을 바꾸는지 생각하고 이유를 다시 골라요.' },
    },
    answer: { where: 'before-eat', action: 'washHands', reason: 'hand' },
    ok: '먹기 전에 손을 씻으면 손에서 음식으로 흔적이 옮겨 갈 가능성을 줄일 수 있어요. 고른 이유를 친구에게 말해 봐요.' },
  { id: 'twoclass', evidence: 'E4', name: '두 반 비교', image: 'transfer-twoclass-20261202',
    flow: [['window', '1반은 쉬는 시간마다 창문을 열어요. 2반은 닫아 둬요.'], ['hand', '그런데 1반은 손 씻기도 함께 새로 시작했어요.'], ['search', '한 달 뒤, 1반의 흔적 모형이 더 적었어요.']],
    groups: {
      where: { title: '① 창문을 연 덕분이라고 말할 수 있을까요?', options: [['cannot', '아직 말할 수 없어요'], ['can', '네, 창문 덕분이에요'], ['hands', '손 씻기 덕분이에요']], wrong: '1반은 창문과 손 씻기, 두 가지가 2반과 달라요. 어느 쪽 덕분인지 가를 수 있을까요?' },
      action: { title: '② 창문의 효과를 알려면 어떻게 비교할까요?', options: [['one', '창문만 다르게, 나머지는 똑같이'], ['more', '두 반 모두 더 많이 바꿔요'], ['none', '아무것도 안 바꿔요']], wrong: '두 하루 실험에서 무엇은 같게 두고 무엇만 바꿨는지 떠올려요.' },
      reason: { title: '③ 이유 한 가지를 골라 말해요.', options: [['fair', '행동 하나만 달라야 무엇 때문인지 알 수 있어서'], ['big', '많이 바꿀수록 좋아서'], ['same', '두 반은 원래 같아서']], wrong: '고른 비교 방법이 왜 공정한지 생각해요.' },
    },
    answer: { where: 'cannot', action: 'one', reason: 'fair' },
    ok: '두 가지를 한꺼번에 바꾸면 무엇 때문인지 알 수 없어요. 창문만 다르게 하고 나머지를 같게 두면 창문의 효과를 비교할 수 있어요.' },
  { id: 'bus', evidence: 'E5', name: '체험학습 버스', image: 'transfer-bus-20261202',
    flow: [['people', '버스에서 30분 동안 친구와 붙어 앉아 가요.'], ['air', '옆 친구가 기침이 나오려고 해요.'], ['plate', '도착해서 도시락을 먹어요.']],
    groups: {
      where: { title: '① 버스 안에서 기침이 나오면?', options: [['sleeve', '옷소매로 입과 코를 가려요'], ['palm', '손바닥으로 막고 손잡이를 잡아요'], ['nothing', '그냥 기침해요']], wrong: '기침할 때 나온 침방울이 어디로 가는지 떠올려요. 손으로 막으면 그 손은 어디에 닿을까요?' },
      action: { title: '② 도시락을 먹기 전에는?', options: [['wash', '손을 씻어요'], ['share', '친구 숟가락으로 같이 먹어요'], ['nothing', '바로 먹어요']], wrong: '버스 손잡이와 창문을 만진 손으로 도시락을 먹으면 어떨지 생각해요.' },
      reason: { title: '③ 이유 한 가지를 골라 말해요.', options: [['both', '침방울은 소매가, 손에 묻은 것은 씻기가 막아 줘서'], ['one', '하나만 지키면 다 막을 수 있어서'], ['rule', '버스 규칙이라서']], wrong: '두 행동이 각각 무엇을 막는지 생각해요.' },
    },
    answer: { where: 'sleeve', action: 'wash', reason: 'both' },
    ok: '기침은 옷소매로 가리고, 먹기 전에는 손을 씻어요. 상황에 맞는 수칙을 함께 지키면 흔적이 옮겨 갈 가능성을 줄일 수 있어요.' },
];
const DEFAULT = 'playground';
const scenario = (id = DEFAULT) => SCENARIOS.find(x => x.id === id) ?? SCENARIOS.find(x => x.id === DEFAULT)!;
/** 연구 기록 창에 보일 문제(얻은 연구 기록의 구역만). */
export const openScenarios = (evidence: string[]) => SCENARIOS.filter(x => evidence.includes(x.evidence));

/** 확인 결과. 틀렸을 때는 답을 알려 주지 않고 흐름의 앞뒤 장면을 다시 보게 한다. */
export function transferCheck(pick: TransferPick, id = DEFAULT): { ok: boolean; text: string } {
  const sc = scenario(id);
  if (!pick.where || !pick.action || !pick.reason) return { ok: false, text: '세 물음에 하나씩 골라요.' };
  for (const kind of ['where', 'action', 'reason'] as const) if (pick[kind] !== sc.answer[kind]) return { ok: false, text: sc.groups[kind].wrong };
  return { ok: true, text: sc.ok };
}

export function transferScene(pick: TransferPick, checked: boolean, id = DEFAULT): string {
  const sc = scenario(id), result = checked ? transferCheck(pick, sc.id) : null;
  const group = (kind: keyof TransferPick) => `<fieldset class="transfer-pick"><legend>${sc.groups[kind].title}</legend>${sc.groups[kind].options.map(([o, label]) =>
    `<button type="button" class="btn small ${pick[kind] === o ? 'selected' : ''}" data-modal="transfer" data-kind="${kind}" data-id="${o}" aria-pressed="${pick[kind] === o}">${label}</button>`).join('')}</fieldset>`;
  return `<h2>새 장면에 써 보기 · ${sc.name}</h2>
  <p>처음 보는 장면이에요. 배운 것을 떠올려 골라요.</p>
  <img class="transfer-image" src="${asset(sc.image)}" alt="" draggable="false">
  <ol class="transfer-flow">${sc.flow.map(([name, text], i) => `<li>${icon(name, 26)}<span>${i + 1}. ${text}</span></li>`).join('')}</ol>
  ${group('where')}${group('action')}${group('reason')}
  <p class="transfer-feedback ${result?.ok ? 'ok' : ''}" role="status">${result?.text ?? ''}</p>
  <small>모형으로 생각해 보는 연습이에요. 실제 감염 여부를 뜻하지 않아요.</small>
  <div class="modal-actions"><button class="btn secondary" data-modal="records">연구 기록으로</button><button class="btn primary" data-modal="transfer-check">확인하기</button></div>`;
}
