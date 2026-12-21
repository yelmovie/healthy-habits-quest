import { DATA, PAGES, HABIT_ART } from '../data/game';
import { cardRound, playKey, type State } from '../simulation/model';
import { icon } from './icons';
import { actionName, image } from './render-parts';
import { missStep, HINT_KEYS, pairRuledOut, playRuledOut } from './hint-ladder';
import type { View } from './render';

// 미션 3 「본관 교실」 카드 놀이(2026-12-18). 설계: docs/CLASSROOM-CARDS-20261218.md
// P05 교실 카드 짝 맞추기: 습관 카드를 뒤집고(한 번에 한 장만 앞면), 짝꿍인 교실 카드를 누른다.
// P06 습관 카드 내기: 더미에서 처음 보는 상황 카드를 뒤집고, 내 습관 카드를 낸다(마지막 장은 두 장).
// 짝은 아이가 고른다. 덮인 카드의 이름은 화면에도 낭독기 이름에도 쓰지 않는다.
const HABITS = DATA.p07.actionPool.map(a => a.id);
const face = (id: string) => `<span class="card-art">${image(HABIT_ART[id])}</span><b class="card-name">${actionName(id)}</b>`;
const back = (name: string, label: string) => `<span class="card-back" aria-hidden="true">${icon(name, 30)}<small>${label}</small></span>`;
const mate = (id: string) => `<span class="card-mate">${image(HABIT_ART[id])}<b>${actionName(id)}</b>${icon('check', 16)}</span>`;
const row = (cls: string, name: string, cards: string) => `<section class="card-row ${cls}" aria-label="${name}"><h3 class="card-row-name">${name}</h3><div class="card-strip">${cards}</div></section>`;
/** 다 마친 뒤 아래 줄 자리에 두는 한 줄: 이 활동에서 알아본 개념. */
const learned = (route: string) => { const c = PAGES.find(p => p.id === route)!.concept; return `<p class="cards-learned">${icon('check', 22)}<span><b>${c.term}</b> ${c.description}</span></p>`; };

function matchPage(s: State, v: View): string {
  const { pairs, habitOrder } = DATA.p05, got = (id: string) => s.cards.matched.includes(id);
  const out = v.card && missStep(HINT_KEYS.pair(v.card)) >= 3 ? pairRuledOut(v.card, s.cards.matched) : '';
  const scenes = pairs.map(p => {
    const on = got(p.id), dim = out === p.id;
    return `<button type="button" class="play-card scene-card${on ? ' paired' : ''}${dim ? ' obs-ruled-out' : ''}${v.card && !on && !dim ? ' cue' : ''}" data-action="card-match" data-id="${p.id}"${on || dim ? ' disabled' : ' data-drop="pair"'} aria-label="${p.name}${on ? `, 짝꿍 ${actionName(p.habit)}` : ''}"><span class="card-art">${image(p.image, '', p.alt)}</span><b class="card-name">${p.name}</b>${on ? mate(p.habit) : ''}</button>`;
  }).join('');
  if (pairs.every(p => got(p.id))) return `<div class="cards-activity card-match is-done">${row('scenes', '교실 카드', scenes)}${learned('P05')}</div>`;
  const habits = habitOrder.map((id, i) => {
    if (got(pairs.find(p => p.habit === id)!.id)) return '<span class="play-card card-gone" aria-hidden="true"></span>';
    const open = v.card === id;
    return `<button type="button" class="play-card habit-card${open ? ' flipped' : v.card ? '' : ' cue'}" data-action="card-flip" data-id="${id}"${open ? ' data-drag="pair" draggable="true"' : ''} aria-pressed="${open}" aria-label="${open ? `${actionName(id)} 카드, 뒤집었어요` : `덮인 습관 카드 ${i + 1}`}">${open ? face(id) : back('hand', '습관 카드')}</button>`;
  }).join('');
  return `<div class="cards-activity card-match">${row('scenes', '교실 카드', scenes)}${row('habits', '습관 카드', habits)}</div>`;
}

function playPage(s: State, v: View): string {
  const rounds = DATA.p06.rounds, round = cardRound(s), shown = rounds.find(r => r.id === v.card), live = !!round && shown === round;
  // 다 낸 뒤: 네 상황과 낸 카드를 한 줄로 모아 보여 준다(짝 맞추기를 마친 화면과 같은 모양). 상황 문장은 이미 들었으니 목소리로 다시 읽지 않는다(narration-wait).
  if (!round) return `<div class="cards-activity card-play is-done">${row('scenes four', '교실 카드', rounds.map(r => `<article class="play-card scene-card paired"><span class="card-art">${image(r.image, '', r.alt)}</span><b class="card-name narration-wait">${r.text}</b><span class="card-mates">${r.habits.map(mate).join('')}</span></article>`).join(''))}${learned('P06')}</div>`;
  const played = (r: typeof rounds[number]) => r.habits.filter(h => s.cards.played.includes(playKey(r.id, h)));
  const left = rounds.length - rounds.indexOf(round) - (live ? 1 : 0);
  const deck = `<button type="button" class="card-deck${left ? '' : ' is-empty'}${live ? '' : ' cue'}" data-action="deck-flip"${live ? ' disabled' : ''} aria-label="교실 카드 더미, 남은 카드 ${left}장">${back('window', '교실 카드')}<span class="deck-count" aria-hidden="true">${'<i></i>'.repeat(left)}</span></button>`;
  // 놓인 카드: 지금 장이거나 방금 다 낸 장(다음 장을 뒤집을 때까지 그대로 둔다). 빈 칸 수가 낼 카드 수다.
  const table = shown
    ? `<article class="play-card scene-card table-card${live ? '' : ' paired'}"${live ? ' data-drop="play" data-action="card-table" data-id="' + shown.id + '"' : ''} aria-label="교실 카드"><span class="card-art">${image(shown.image, '', shown.alt)}</span><p class="card-text">${shown.text}</p><span class="card-slots">${shown.habits.map((_, i) => { const h = played(shown)[i]; return h ? mate(h) : '<span class="card-slot" aria-hidden="true">?</span>'; }).join('')}</span></article>`
    : `<div class="play-card table-card card-empty" aria-hidden="true">${icon('search', 34)}</div>`;
  const won = rounds.filter(r => r !== round && r !== shown && played(r).length === r.habits.length);
  const tray = won.length ? `<ol class="card-won" aria-label="맞게 낸 카드">${won.map(r => `<li>${image(r.image, '', r.alt)}<span>${r.habits.map(actionName).join(' + ')}</span></li>`).join('')}</ol>` : '';
  const out = live && missStep(HINT_KEYS.play(round.id)) >= 3 ? playRuledOut(round.habits) : '';
  const hand = HABITS.map(id => {
    const used = !!shown && played(shown).includes(id) && live, dim = out === id;
    return `<button type="button" class="play-card habit-card flipped${used ? ' played' : ''}${dim ? ' obs-ruled-out' : ''}${live && !used && !dim ? ' cue' : ''}" data-action="card-play" data-id="${id}"${used || dim ? ' disabled' : live ? ' data-drag="play" draggable="true"' : ''} aria-label="${actionName(id)} 카드${used ? ', 냈어요' : ''}">${face(id)}</button>`;
  }).join('');
  return `<div class="cards-activity card-play"><section class="card-table" aria-label="교실 카드">${deck}${table}${tray}</section>${row('habits hand', '내 습관 카드', hand)}</div>`;
}

export const cardPages = (s: State, v: View): string => s.route === 'P05' ? matchPage(s, v) : playPage(s, v);
