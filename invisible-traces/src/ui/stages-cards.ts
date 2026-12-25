import { DATA, PAGES, HABIT_ART } from '../data/game';
import { cardRound, playKey, type State } from '../simulation/model';
import { icon } from './icons';
import { actionName, germs, image, scene } from './render-parts';
import { missStep, HINT_KEYS, pairRuledOut, playRuledOut } from './hint-ladder';
import type { View } from './render';

// 미션 3 「본관 교실」 카드 놀이(2026-12-18). 설계: docs/CLASSROOM-CARDS-20261218.md
// P06 습관 카드 내기: 처음 보는 상황 카드를 한 장씩 뒤집고, 습관 카드를 낸다(마지막 장은 두 장).
// 막을 습관은 아이가 고른다. 덮인 카드의 이름은 화면에도 낭독기 이름에도 쓰지 않는다.
const HABITS = DATA.p07.actionPool.map(a => a.id);
const face = (id: string) => `<span class="card-art">${image(HABIT_ART[id])}</span><b class="card-name">${actionName(id)}</b>`;
const back = (name: string, label: string) => `<span class="card-back" aria-hidden="true">${icon(name, 30)}<small>${label}</small></span>`;
const mate = (id: string) => `<span class="card-mate">${image(HABIT_ART[id])}<b>${actionName(id)}</b>${icon('check', 16)}</span>`;
const row = (cls: string, name: string, cards: string) => `<section class="card-row ${cls}" aria-label="${name}"><h3 class="card-row-name">${name}</h3><div class="card-strip">${cards}</div></section>`;
/** 다 마친 뒤 아래 줄 자리에 두는 한 줄: 이 활동에서 알아본 개념. */
export const learned = (route: string) => { const c = PAGES.find(p => p.id === route)!.concept; return `<p class="cards-learned">${icon('check', 22)}<span><b>${c.term}</b> ${c.description}</span></p>`; };

// P05 「옮는 길 끊기」(2026-12-25): 아픈 친구에게서 나온 형광 흔적이 길 다섯 개를 지나 친구에게 간다. 습관 그림을 길에 놓으면 그 자리에서 멈춘다.
// 길의 모습은 저장된 기록(cards.matched)만 보고 그린다. 엉뚱한 길에 놓은 습관(view.focus)은 저장하지 않고, 흔적이 끝까지 간 자리를 그대로 보여 준다.
/** 디딤돌 하나. n: 아픈 친구에게서 몇 번째인지(흐르는 순서), hot: 흔적이 지나가는 돌, run: 방금 놓은 습관이 못 막아 흔적이 지나간 돌(up은 세로 화면에서 지나간 돌: 아픈 친구가 아래에 있어 거꾸로 올라간다). 돌 수는 늘 같다(main.ts가 막기 전후를 견준다). */
const stone = (n: number, hot: boolean, run = false, up = false) => `<i class="stone${hot ? ' hot' : ''}${run ? ' run' : ''}${up ? ' up' : ''}" style="--n:${n}"></i>`;
const stones = (count: number, make: (i: number) => string) => Array.from({ length: count }, (_, i) => make(i)).join('');
const kid = (cls: string, art: string, alt: string, name: string, marks = '') => `<figure class="road-kid ${cls}">${image(art, '', alt)}${marks}<figcaption>${name}</figcaption></figure>`;
/** 길로 병균이 닿은 자리(친구 그림 기준 %). 열린 길 수만큼 묻어 있다. */
const FRIEND_GERMS: [number, number][] = [[15, 65], [57, 73], [36, 74], [73, 60], [9, 82]];
function roadPage(s: State, v: View): string {
  const { pairs, habitOrder } = DATA.p05, open = pairs.map(p => !s.cards.matched.includes(p.id)), left = open.filter(Boolean).length;
  const out = v.card && missStep(HINT_KEYS.pair(v.card)) >= 3 ? pairRuledOut(v.card, s.cards.matched) : '';
  const at = v.card ? pairs.findIndex((p, i) => open[i] && p.id === v.focus) : -1, run = at >= 0;
  const lanes = pairs.map((p, i) => {
    const on = !open[i], dim = out === p.id, missed = at === i, stop = on ? p.habit : missed ? v.card : '';
    return `<button type="button" class="scene-card road-lane${on ? ' paired' : ''}${missed ? ' missed' : ''}${dim ? ' obs-ruled-out' : ''}${v.card && !on && !dim && !missed ? ' cue' : ''}" data-action="card-match" data-id="${p.id}"${on || dim ? ' disabled' : ' data-drop="pair"'} aria-label="${p.name} 길, ${on ? `${actionName(p.habit)}로 막았어요` : '열려 있어요'}"><span class="road-in">${stones(2, () => stone(7 + i * 3, true, missed))}${stop ? `<span class="road-stop">${image(HABIT_ART[stop])}</span>` : ''}</span><span class="card-art">${scene(p.habit, on)}</span><b class="card-name">${on ? `${icon('check', 18)}${actionName(p.habit)}` : p.name}</b><span class="road-out">${stones(2, () => stone(9 + i * 3, !on, missed))}</span></button>`;
  }).join('');
  const tray = habitOrder.map(id => {
    if (!open[pairs.findIndex(p => p.habit === id)]) return '<span class="play-card card-gone" aria-hidden="true"></span>';
    const held = v.card === id;
    return `<button type="button" class="play-card habit-card${held ? ' flipped' : v.card ? '' : ' cue'}" data-action="card-flip" data-id="${id}" data-drag="pair" draggable="true" aria-pressed="${held}" aria-label="${actionName(id)} 그림">${face(id)}</button>`;
  }).join('');
  // 길 하나에 돌 세 칸. 위 길은 다섯째 길 앞에서 끝나고, 아래 길은 첫째 길에서 시작해 친구에게 간다. 아래 길의 돌은 그 앞에 열린 길이 하나라도 있으면 보랏빛이다.
  return `<div class="cards-activity card-match road-board${left ? '' : ' is-done'}"><span class="road road-left" aria-hidden="true">${stones(5, i => stone(i, true, run))}</span><span class="road road-top" aria-hidden="true">${stones(14, i => stone(5 + i, true, run && i <= at * 3 + 1, run && i <= 13 - at * 3))}</span><section class="road-lanes" aria-label="병균이 옮는 길">${lanes}</section><span class="road road-bottom" aria-hidden="true">${stones(14, i => stone(11 + i, open.some((o, lane) => o && lane * 3 <= i), run && i >= at * 3))}</span>${kid('sick', `road-sick${left ? '' : '-good'}-20261225`, left ? '감기에 걸려 휴지를 든 친구' : '마음이 놓여 웃는 아픈 친구', '아픈 친구')}${left ? `<section class="road-tray" aria-label="습관 그림">${tray}</section>` : learned('P05')}${kid('friend', `road-friend${left ? '' : '-good'}-20261225`, left ? '병균이 올까 봐 걱정하는 친구' : '병균이 닿지 않아 기뻐하는 친구', '지켜 줄 친구', germs(FRIEND_GERMS).replace(/class="germ"/g, (() => { let i = 0; return () => `class="germ${i++ < left ? ' hot' : ''}"`; })()))}</div>`;
}

// 새 상황 그림(2026-12-24): 낼 습관마다 그 습관이 막는 병균의 자리(그림 기준 %). 물건이 안 보이게 덮지 않는다. 카드를 내면 그 병균이 사라지고, 다 막으면 습관을 지킨 그림(-good)으로 바뀐다.
const ROUND_GERMS: Record<string, [number, number][][]> = { recorder: [[[47, 53], [44, 77], [56, 83]]], party: [[[39, 82], [52, 79], [60, 86]]], tablet: [[[44, 69], [52, 68], [54, 77]]], 'closed-cough': [[[49, 57], [54, 64]], [[34, 22], [50, 12], [66, 24]]] };
const roundPic = (r: typeof DATA.p06.rounds[number], played: string[]) => {
  const clean = played.length === r.habits.length;
  return `<span class="card-art"><span class="scene-pic ${clean ? 'clean' : ''}">${image(clean ? r.image.replace('-2026', '-good-2026') : r.image, '', clean ? r.seen : r.alt)}${germs(r.habits.flatMap((h, i) => played.includes(h) ? [] : ROUND_GERMS[r.id][i]))}</span></span>`;
};

// 네 장이 한 줄에 놓인다(2026-12-24): 막은 카드는 작게, 지금 카드는 크게, 아직 안 뒤집은 카드는 주황 뒷면. 더미와 빈 자리를 따로 두지 않아 몇 장 남았는지 바로 보인다.
function playPage(s: State, v: View): string {
  const rounds = DATA.p06.rounds, round = cardRound(s), shown = rounds.find(r => r.id === v.card), live = !!round && shown === round;
  // 다 막은 뒤: 상황 문장은 이미 들었으니 목소리로 다시 읽지 않는다(narration-wait).
  // 네 장을 다 막은 화면에서는 카드가 커지니 병균이 있던 그림과 막은 그림을 위아래로 같이 보여 준다.
  const solved = (r: typeof rounds[number]) => `<article class="play-card scene-card paired">${round ? roundPic(r, r.habits) : `<span class="round-pair">${roundPic(r, [])}${icon('arrow', 20)}${roundPic(r, r.habits)}</span>`}<b class="card-name narration-wait">${r.text}</b><span class="card-mates">${r.habits.map(mate).join('')}</span></article>`;
  if (!round) return `<div class="cards-activity card-play is-done">${row('scenes four', '새 카드', rounds.map(solved).join(''))}${learned('P06')}</div>`;
  const played = (r: typeof rounds[number]) => r.habits.filter(h => s.cards.played.includes(playKey(r.id, h))), at = rounds.indexOf(round);
  const table = rounds.map((r, i) => {
    // 펼친 카드: 지금 장이거나 방금 다 막은 장(다음 장을 뒤집을 때까지 그대로 둔다). 빈 칸 수가 낼 카드 수다.
    if (r === shown) return `<article class="play-card scene-card table-card${live ? '' : ' paired'}"${live ? ` data-drop="play" data-action="card-table" data-id="${r.id}"` : ''} aria-label="새 카드">${roundPic(r, played(r))}<p class="card-text">${r.text}</p><span class="card-slots">${r.habits.map((_, n) => { const h = played(r)[n]; return h ? mate(h) : '<span class="card-slot" aria-hidden="true">?</span>'; }).join('')}</span></article>`;
    if (i < at) return solved(r);
    if (r === round) return `<button type="button" class="play-card card-deck cue" data-action="deck-flip" aria-label="덮인 새 카드, 남은 카드 ${rounds.length - at}장">${back('window', '새 카드')}</button>`;
    return `<span class="play-card card-deck" aria-hidden="true">${back('window', '새 카드')}</span>`;
  }).join('');
  const out = live && missStep(HINT_KEYS.play(round.id)) >= 3 ? playRuledOut(round.habits) : '';
  const hand = HABITS.map(id => {
    const used = !!shown && played(shown).includes(id) && live, dim = out === id;
    return `<button type="button" class="play-card habit-card flipped${used ? ' played' : ''}${dim ? ' obs-ruled-out' : ''}${live && !used && !dim ? ' cue' : ''}" data-action="card-play" data-id="${id}"${used || dim ? ' disabled' : live ? ' data-drag="play" draggable="true"' : ''} aria-label="${actionName(id)} 카드${used ? ', 냈어요' : ''}">${face(id)}</button>`;
  }).join('');
  return `<div class="cards-activity card-play">${row('scenes four', '새 카드', table)}${row('habits hand', '습관 카드', hand)}</div>`;
}

export const cardPages = (s: State, v: View): string => s.route === 'P05' ? roadPage(s, v) : playPage(s, v);
