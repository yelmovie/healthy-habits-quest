import { icon } from './icons';

// 배운 것을 처음 보는 장면에 써 보는 연습(연구 기록 창에서 연다). 흐름을 보고 어디서·어떤 행동으로 전파 가능성을 줄일지 고르고 이유 하나를 말한다.
// shortcut: 고른 답은 저장하지 않는다(기록·보상·저장 형식을 건드리지 않으려고). 교사가 결과를 모아 봐야 하면 저장 항목을 추가한다.
export interface TransferPick { where: string; action: string; reason: string }
export const TRANSFER_EMPTY: TransferPick = { where: '', action: '', reason: '' };

const FLOW: [string, string][] = [
  ['hand', '놀이터에서 그네 줄을 여러 친구가 번갈아 잡아요.'],
  ['walk', '수돗가 앞을 지나 벤치로 걸어가요.'],
  ['plate', '벤치에서 귤을 손으로 까서 나눠 먹어요.'],
];
const CHOICES: Record<keyof TransferPick, { title: string; options: [string, string][] }> = {
  where: { title: '① 어디서 할까요?', options: [['before-play', '그네를 타기 전'], ['before-eat', '그네를 탄 뒤, 귤을 먹기 전'], ['after-eat', '귤을 다 먹은 뒤']] },
  action: { title: '② 어떤 행동을 할까요?', options: [['washHands', '손 씻기'], ['ventilation', '창문 열기'], ['coughEtiquette', '옷소매로 입과 코 가리기']] },
  reason: { title: '③ 이유 한 가지를 골라 말해요.', options: [['hand', '그네 줄을 잡은 손이 귤에 닿기 때문에'], ['air', '닫힌 곳에 공기가 머물기 때문에'], ['cough', '기침할 때 침방울이 튀기 때문에']] },
};
const ANSWER: TransferPick = { where: 'before-eat', action: 'washHands', reason: 'hand' };

/** 확인 결과. 틀렸을 때는 답을 알려 주지 않고 흐름의 앞뒤 장면을 다시 보게 한다. */
export function transferCheck(pick: TransferPick): { ok: boolean; text: string } {
  if (!pick.where || !pick.action || !pick.reason) return { ok: false, text: '어디서, 어떤 행동, 이유를 하나씩 골라요.' };
  if (pick.where !== ANSWER.where) return { ok: false, text: '같은 흔적이 앞 장면과 뒤 장면 중 어디로 이어지는지 차례로 따라가 봐요.' };
  if (pick.action !== ANSWER.action) return { ok: false, text: '이 장면에서 흔적이 무엇에 묻어 옮겨 가는지 흐름을 다시 살펴봐요.' };
  if (pick.reason !== ANSWER.reason) return { ok: false, text: '고른 행동이 흐름의 어느 순간을 바꾸는지 생각하고 이유를 다시 골라요.' };
  return { ok: true, text: '먹기 전에 손을 씻으면 손에서 음식으로 흔적이 옮겨 갈 가능성을 줄일 수 있어요. 고른 이유를 친구에게 말해 봐요.' };
}

export function transferScene(pick: TransferPick, checked: boolean): string {
  const result = checked ? transferCheck(pick) : null;
  const group = (kind: keyof TransferPick) => `<fieldset class="transfer-pick"><legend>${CHOICES[kind].title}</legend>${CHOICES[kind].options.map(([id, label]) =>
    `<button type="button" class="btn small ${pick[kind] === id ? 'selected' : ''}" data-modal="transfer" data-kind="${kind}" data-id="${id}" aria-pressed="${pick[kind] === id}">${label}</button>`).join('')}</fieldset>`;
  return `<h2>새 장면에 써 보기</h2>
  <p>처음 보는 장면이에요. 흔적이 옮겨 갈 가능성을 어디서, 어떤 행동으로 줄일 수 있을까요?</p>
  <ol class="transfer-flow">${FLOW.map(([name, text], i) => `<li>${icon(name, 26)}<span>${i + 1}. ${text}</span></li>`).join('')}</ol>
  ${group('where')}${group('action')}${group('reason')}
  <p class="transfer-feedback ${result?.ok ? 'ok' : ''}" role="status">${result?.text ?? ''}</p>
  <small>모형으로 생각해 보는 연습이에요. 실제 감염 여부를 뜻하지 않아요.</small>
  <div class="modal-actions"><button class="btn secondary" data-modal="records">연구 기록으로</button><button class="btn primary" data-modal="transfer-check">확인하기</button></div>`;
}
