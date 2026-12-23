import { DATA, PAGES, HABIT_ART } from '../data/game';
import { cardRound, playKey, type State } from '../simulation/model';
import { icon } from './icons';
import { actionName, germs, image, scene } from './render-parts';
import { missStep, HINT_KEYS, pairRuledOut, playRuledOut } from './hint-ladder';
import type { View } from './render';

// 미션 3 「본관 교실」 카드 놀이(2026-12-18). 설계: docs/CLASSROOM-CARDS-20261218.md
// P05 교실 카드 짝 맞추기: 습관 카드를 뒤집고(한 번에 한 장만 앞면), 짝꿍인 교실 카드를 누른다.
// P06 습관 카드 내기: 처음 보는 상황 카드를 한 장씩 뒤집고, 습관 카드를 낸다(마지막 장은 두 장).
// 짝은 아이가 고른다. 덮인 카드의 이름은 화면에도 낭독기 이름에도 쓰지 않는다.
const HABITS = DATA.p07.actionPool.map(a => a.id);
const face = (id: string) => `<span class="card-art">${image(HABIT_ART[id])}</span><b class="card-name">${actionName(id)}</b>`;
const back = (name: string, label: string) => `<span class="card-back" aria-hidden="true">${icon(name, 30)}<small>${label}</small></span>`;
const mate = (id: string) => `<span class="card-mate">${image(HABIT_ART[id])}<b>${actionName(id)}</b>${icon('check', 16)}</span>`;
const row = (cls: string, name: string, cards: string) => `<section class="card-row ${cls}" aria-label="${name}"><h3 class="card-row-name">${name}</h3><div class="card-strip">${cards}</div></section>`;
/** 다 마친 뒤 아래 줄 자리에 두는 한 줄: 이 활동에서 알아본 개념. */
export const learned = (route: string) => { const c = PAGES.find(p => p.id === route)!.concept; return `<p class="cards-learned">${icon('check', 22)}<span><b>${c.term}</b> ${c.description}</span></p>`; };

function matchPage(s: State, v: View): string {
  const { pairs, habitOrder } = DATA.p05, got = (id: string) => s.cards.matched.includes(id);
  const out = v.card && missStep(HINT_KEYS.pair(v.card)) >= 3 ? pairRuledOut(v.card, s.cards.matched) : '';
  const scenes = pairs.map(p => {
    const on = got(p.id), dim = out === p.id;
    return `<button type="button" class="play-card scene-card${on ? ' paired' : ''}${dim ? ' obs-ruled-out' : ''}${v.card && !on && !dim ? ' cue' : ''}" data-action="card-match" data-id="${p.id}"${on || dim ? ' disabled' : ' data-drop="pair"'} aria-label="${p.name}${on ? `, 짝꿍 ${actionName(p.habit)}` : ''}"><span class="card-art">${scene(p.habit, on)}</span><b class="card-name">${p.name}</b>${on ? mate(p.habit) : ''}</button>`;
  }).join('');
  if (pairs.every(p => got(p.id))) return `<div class="cards-activity card-match is-done">${row('scenes', '병균 그림', scenes)}${learned('P05')}</div>`;
  const habits = habitOrder.map((id, i) => {
    if (got(pairs.find(p => p.habit === id)!.id)) return '<span class="play-card card-gone" aria-hidden="true"></span>';
    const open = v.card === id;
    return `<button type="button" class="play-card habit-card${open ? ' flipped' : v.card ? '' : ' cue'}" data-action="card-flip" data-id="${id}"${open ? ' data-drag="pair" draggable="true"' : ''} aria-pressed="${open}" aria-label="${open ? `${actionName(id)} 카드, 뒤집었어요` : `덮인 습관 카드 ${i + 1}`}">${open ? face(id) : back('hand', '습관 카드')}</button>`;
  }).join('');
  return `<div class="cards-activity card-match">${row('scenes', '병균 그림', scenes)}${row('habits', '습관 카드', habits)}</div>`;
}

// 새 상황 그림(2026-12-24): 낼 습관마다 그 습관이 막는 병균의 자리(그림 기준 %). 카드를 내면 그 병균이 사라지고, 다 막으면 습관을 지킨 그림(-good)으로 바뀐다.
const ROUND_GERMS: Record<string, [number, number][][]> = { recorder: [[[39, 63], [50, 66], [61, 69]]], party: [[[39, 82], [52, 79], [60, 86]]], tablet: [[[44, 69], [52, 68], [54, 77]]], 'closed-cough': [[[49, 57], [54, 64]], [[34, 22], [50, 12], [66, 24]]] };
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

export const cardPages = (s: State, v: View): string => s.route === 'P05' ? matchPage(s, v) : playPage(s, v);
