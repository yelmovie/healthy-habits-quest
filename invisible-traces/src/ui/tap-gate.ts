// 막 눌러 통과 막기(2026-12-12). 실패·벌점·기다림 없이, 채점하는 보기를 "직접 살펴본 뒤"에만 연다.
// (1) 짧은 간격 연타: 1.6초 안 네 번째 누름부터 채점 보기는 무시한다.
// (2) 틀리면 보기가 닫히고, 돋보기(또는 그 화면의 시간 막대)를 손으로 끝까지 움직여야 다시 열린다. 자동재생·한 번 누르기로는 열리지 않는다.
// (3) 고르기만 하면 넘어가는 화면(P04·P07·P08·P10)은 처음부터 닫혀 있다.
// (4) 2026-12-16: 돋보기 막대 대신 그림을 손으로 직접 문질러 안개 다섯 칸을 걷는다(막대는 키보드용으로 남긴다). 시간 막대 화면은 손 그림이 미는 법을 보여 준다.
// (5) 2026-12-18: 미션 3은 길 막기(card-match)와 카드 내기(card-play)만 채점한다. 습관 그림 고르기와 카드 뒤집기는 막지 않는다.
// (6) 2026-12-22(150점 2차): 활동 전체를 덮던 안개를 방금 틀린 그 카드 한 장에만 낀다. 다른 카드는 그대로 해 볼 수 있고, 그 카드는 문질러 다시 살펴봐야 다시 고를 수 있다. P04도 처음부터 닫지 않는다.
// (8) 2026-12-26: 틀리면 근거 그림(PROOF)을 한 번 다시 눌러 볼 때까지 어떤 보기도 받지 않는다. 틀린 뒤 다음 보기를 차례로 눌러 끝내는 것을 막는다. 안개는 그대로 틀린 카드 한 장에만 낀다.
// 상태는 저장하지 않는다(활동을 나갔다 오면 처음부터). 누름은 캡처 단계에서 먼저 받는다. main.ts는 끌어 놓기(gateDrop)와 달리기 멈춤(mustLook)만 묻고, 잠기고 열렸다는 알림(gate-again)과 다시 봤다는 알림(look-again)을 듣는다.
import { SAVE_KEY } from '../state/storage';
const GATED = new Set(['link-target', 'impact-domain', 'card-match', 'card-play', 'predict', 'difference', 'spot-habit', 'begin-apply', 'apply']);
/** 닫혀 있을 때만 막는다(손 씻기는 같은 곳을 이어서 눌러야 해서 연타 무시에서 뺀다). */
const SHUT_ONLY = new Set(['hand-zone']);
// 미션 4·5는 달리기 놀이라(2026-12-19) 막 눌러서는 지나갈 수 없다. 문을 닫아 두지 않는다.
const START_SHUT = new Set<string>();
/** 시간 막대가 보이는 화면은 돋보기 대신 그 막대를 직접 움직인다. */
const TIME_BAR = new Set<string>();
const TEXT = { look: '그림을 쓱쓱 문질러 살펴봐요', time: '시간 막대를 양 끝까지 밀어 봐요' };

const stamps: number[] = [];
/** 채점 보기를 누를 때마다 부른다. 1.6초 안 네 번째부터 true(무시). 무시한 누름도 센다(계속 두드리면 계속 무시). */
export function tooFast(now: number): boolean {
  while (stamps.length && now - stamps[0] >= 1600) stamps.shift();
  stamps.push(now);
  return stamps.length > 3;
}

/** 틀린 뒤 다시 볼 근거 그림. 활동마다 하나다(P09 벽 앞 그림의 자리는 runner.ts가 맞춘다). */
const PROOF: Record<string, string> = { P03: '.path-photo.selected', P04: '.news-card', P05: '.road-kid.friend', P06: '.table-card', P09: '.spot.open, .wall-proof' };

let key = '', shut = false, last = NaN, touched = false;
/** 근거 그림을 아직 다시 안 봤는가, 언제 잠겼는가, 키보드로 하고 있는가. */
let again = false, lockedAt = 0, byKey = false;
/** 안개를 낀 카드(방금 틀린 보기)의 data-action·data-id. 없으면 활동 그림 전체(예전 방식, 카드를 못 찾을 때만). */
let target = '', lastTap = '';
const cardEl = () => target ? document.querySelector<HTMLElement>(`#app [data-action="${target.split('|')[0]}"][data-id="${target.split('|')[1]}"]`) : null;
const marks = new Set<number>();
export const gateShut = () => shut;
const proofEl = () => again ? document.querySelector<HTMLElement>(PROOF[key]) : null;
/** 근거 그림을 다시 볼 때까지 보기를 받지 않는가. 볼 그림이 화면에 없으면 잠그지 않는다(갇히지 않게). */
export const mustLook = () => again && (typeof document === 'undefined' || !!proofEl());
/** 근거 그림을 다시 봤다. 잠겨 있었으면 true. */
export function lookAgain(): boolean { const was = again; again = false; return was; }
/** 화면(활동·단계)이 바뀌면 부른다. 같은 화면이면 그대로 둔다. */
export function enterGate(next: string) {
  if (next === key) return;
  parked = '';
  key = next; shut = START_SHUT.has(next); again = false; marks.clear(); last = NaN; touched = false; target = '';
}
/** 틀렸을 때(힌트 사다리의 키). 예측처럼 채점하지 않는 것과 이미 막힌 활동(P01·P02·P09)은 닫지 않는다. P05는 흔적이 어디까지 갔는지 보여 줘야 해서 덮지 않는다(2026-12-25). */
export function closeGate(missKey: string) {
  if (missKey.slice(0, 3) in PROOF && !missKey.startsWith('P09:spot:')) { again = true; lockedAt = Date.now(); if (/^P09:(?!habit:)/.test(missKey)) byKey = true; } // 달리기 벽은 누른 단추가 없어 늘 그림으로 초점을 옮긴다
  if (/^P0[346]/.test(missKey)) { shut = true; marks.clear(); last = NaN; touched = false; target = lastTap; }
  paint();
}
/** 끌어 놓기(2026-12-22): 놓은 자리가 안개 낀 카드면 막고(true), 아니면 그 카드를 「방금 고른 보기」로 적어 둔다. 끌기는 손을 일부러 움직인 것이라 연타 무시는 하지 않는다. */
export function gateDrop(action: string, id: string): boolean {
  const k = `${action}|${id}`; byKey = false;
  if (mustLook()) { if (look) nudge(look); return true; }
  if (shut && (!target || target === k)) { const el = cardEl(); if (el) nudge(el); if (bar) nudge(bar); return true; }
  lastTap = k; return false;
}
/** 맞히면(힌트 사다리를 지우면) 안개 낀 카드도 다시 연다(2026-12-22). */
export function liftGate() { if (!shut && !again) return; shut = again = false; target = ''; marks.clear(); paint(); }
/** 막대 위치(0~1)를 받아 다섯 구간(양 끝 8%와 가운데 세 구간)을 이어서 모두 지나면 연다. 눌러서 20% 넘게 건너뛰면 처음부터 다시 센다(끌어서 지나가야 한다. 여기저기 눌러서는 끝에서 끝까지 다섯 번을 잇달아 맞혀야 해 열리지 않는다). */
export function sweep(v: number): boolean {
  if (!shut) return true;
  const jumped = Math.abs(v - last) > .2;
  last = v;
  if (jumped) { marks.clear(); return false; }
  const zone = v <= .08 ? 0 : v >= .92 ? 4 : v >= .2 && v < .4 ? 1 : v >= .4 && v < .6 ? 2 : v >= .6 && v < .8 ? 3 : -1;
  if (zone >= 0) marks.add(zone);
  if (marks.size < 5) return false;
  shut = false; marks.clear();
  return true;
}

/** 그림을 직접 문지르기: 가로 위치(0~1)와 이번 한 획에서 손이 움직인 거리(px)를 받아, 그 자리의 안개 칸(다섯 칸)을 걷는다.
 *  누르기만 해서는(움직인 거리 24px 아래) 걷히지 않아 마구 눌러서는 열리지 않는다. 손을 떼었다가 이어 문질러도 걷힌 칸은 그대로다. 다섯 칸을 다 걷으면 연다. */
export function wipe(v: number, moved: number): boolean {
  if (!shut) return true;
  if (moved < 24) return false;
  marks.add(Math.max(0, Math.min(4, Math.floor(v * 5))));
  if (marks.size < 5) return false;
  shut = false; marks.clear();
  return true;
}

/** P01 돋보기(12-12 오후): 신호는 바로 앞 읽기에서 돋보기가 이미 그 그림의 가까운 자리(밝아진 곳)에 있었을 때만 잡힌다.
 *  손으로 다가가면(움직이거나 근처를 이어 짚으면) 그대로 찾고, 화면 아무 데나 마구 누르면 앞 누름이 다른 그림이거나 먼 자리라 잡히지 않는다.
 *  같은 자리를 0.3초 안에 두 번 읽는 것(마우스 이동 + 클릭)은 한 번으로 센다. x·y·d는 그림 기준 %. */
let seen = { id: '', x: NaN, y: NaN, t: -1e9, near: false, hit: false, held: false };
export function scanStep(id: string, x: number, y: number, d: number, t: number): boolean {
  if (id === seen.id && Math.abs(x - seen.x) < .5 && Math.abs(y - seen.y) < .5 && t - seen.t < 300) return seen.hit;
  const hit = d < 16 && id === seen.id && seen.near;
  seen = { id, x, y, t, near: d < 34, hit, held: d < 16 && !hit };
  return hit;
}
/** 방금 읽은 자리가 신호 위였지만 아직 잡지 않았는가(틀린 안내를 내지 않는다). */
export const scanHeld = () => seen.held;

// ── 아래는 화면(DOM) 쪽. 테스트(node)에서는 실행하지 않는다.
let bar: HTMLElement | null = null, fog: HTMLElement | null = null, hand: HTMLElement | null = null, openedAt = 0;
/** 근거 그림 위에 올리는 빛나는 테두리와 손 표시. 그림이 이미 단추면(사진, 소식 카드) 표시만 얹는다. */
let look: HTMLElement | null = null;
/** 안개가 걷힐 때의 짧은 소리(효과음을 켠 때만). 파일 없이 바로 만든다. */
let ac: AudioContext | null = null;
function blip(done: boolean) {
  try {
    const set = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}').settings;
    if (set && set.sfx === false) return;
    ac ??= new AudioContext();
    const t = ac.currentTime, g = ac.createGain(), level = .05 * ((set?.sfxVolume ?? 60) / 60);
    g.connect(ac.destination);
    (done ? [660, 880, 1320] : [520 + marks.size * 70]).forEach((f, i) => {
      const o = ac!.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(g); o.start(t + i * .07); o.stop(t + i * .07 + .14);
    });
    g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(.0001, t + (done ? .4 : .16));
  } catch { /* 소리를 못 내도 조작은 그대로 */ }
}
function paint() {
  if (typeof document === 'undefined') return;
  const layout = document.querySelector<HTMLElement>('#app .activity-layout'), route = layout?.dataset.page ?? '';
  enterGate(route);
  // 활동을 마쳤으면(다음 단추가 나왔으면) 닫아 둘 보기가 없다.
  if (layout?.querySelector('.actionbar [data-action="next"]')) shut = again = false;
  const body = document.body, proof = proofEl(), was = body.classList.contains('gate-again');
  if (body.classList.toggle('gate-again', !!proof) !== was) document.dispatchEvent(new Event('gate-again')); // 잠기고 열릴 때마다 할 일 글이 바뀐다
  if (!proof) look?.remove();
  else if (!proof.contains(look)) {
    const inside = proof.matches('button');
    look?.remove();
    look = Object.assign(document.createElement(inside ? 'span' : 'button'), { className: 'look-btn' });
    if (!inside) { look.setAttribute('type', 'button'); look.setAttribute('aria-label', '그림 다시 보기'); }
    proof.append(look); proof.scrollIntoView({ block: 'nearest' });
    if (byKey) (inside ? proof : look).focus();
  }
  // 아래 줄이 없는 화면(P10 마무리·인증서)에는 닫아 둘 보기가 없어 표시하지 않는다.
  const status = layout?.querySelector<HTMLElement>('.actionbar .activity-status'), fogged = shut && !!status?.parentElement!.getClientRects().length;
  // 근거 그림을 다시 보기 전에는 문지르라고 하지 않는다(할 일은 한 번에 하나). 안개만 틀린 카드에 남는다.
  const time = TIME_BAR.has(key), on = fogged && !proof;
  body.classList.toggle('gate-shut', on);
  body.classList.toggle('gate-look', on && !time);
  if (!on) { bar?.remove(); hand?.remove(); }
  if (!fogged) { fog?.remove(); return; }
  bar ??= Object.assign(document.createElement('div'), { className: 'gate-bar', innerHTML: '<b aria-live="polite"></b><input type="range" min="0" max="100" value="0" aria-label="살펴보기 막대"><span class="gate-pips" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' });
  bar.setAttribute('role', 'group');
  bar.classList.toggle('time', time);
  const label = bar.querySelector('b')!, text = time ? TEXT.time : TEXT.look;
  if (label.textContent !== text) label.textContent = text;
  const slider = bar.querySelector('input')!;
  // 돋보기는 왼쪽 끝에서 시작한다(문이 막 닫혔을 때만 되돌린다. 건너뛰어 다시 세는 중에는 손 밑의 막대를 옮기지 않는다).
  if (!marks.size && Number.isNaN(last)) slider.value = '0';
  bar.querySelectorAll('i').forEach((pip, i) => pip.classList.toggle('on', marks.has(i)));
  const content = layout?.querySelector('#page-content')?.getBoundingClientRect();
  if (on && bar.previousElementSibling !== status) status!.after(bar);
  // 안개는 활동 그림 위에만 낀다(머리글·문제 카드·아래 줄은 그대로 읽힌다).
  fog ??= Object.assign(document.createElement('div'), { className: 'gate-fog', innerHTML: '<i></i><i></i><i></i><i></i><i></i><u></u>' });
  hand ??= Object.assign(document.createElement('div'), { className: 'gate-hand', innerHTML: '<span></span>' });
  fog.setAttribute('aria-hidden', 'true'); hand.setAttribute('aria-hidden', 'true');
  const card = layout?.querySelector('.mission-card')?.getBoundingClientRect();
  const top = content ? Math.max(content.top, card && card.bottom < content.bottom - 120 ? card.bottom : content.top) : 0;
  const one = cardEl()?.getBoundingClientRect(), area = one && one.width ? one : content && { top, left: content.left, width: content.width, height: content.bottom - top };
  if (!time && area) {
    Object.assign(fog.style, { top: `${area.top}px`, left: `${area.left}px`, width: `${area.width}px`, height: `${area.height}px` });
    fog.classList.toggle('one-card', !!(one && one.width));
    fog.querySelectorAll('i').forEach((strip, i) => strip.classList.toggle('clear', marks.has(i)));
    if (!fog.isConnected) body.append(fog);
  } else fog.remove();
  // 손 그림: 문지를 그림(또는 밀 시간 막대) 위를 오가며 하는 법을 보여 준다. 학생이 손을 대면 사라진다.
  const where = time ? timeBar()?.getBoundingClientRect() : area;
  if (on && where && where.width && !touched) {
    Object.assign(hand.style, { top: `${where.top + where.height / 2}px`, left: `${where.left}px`, width: `${where.width}px` });
    if (!hand.isConnected) body.append(hand);
  } else hand.remove();
}
const timeBar = () => document.querySelector<HTMLElement>('#app [data-range="comparison"]');
// 틀렸을 때의 안내는 문지르기 시작하면 내려간다. 안개를 다 걷으면 그 안내를 다시 띄워, 무엇을 다시 볼지 잊지 않게 한다(2026-12-21).
let parked = '';
function reshowHint() {
  const t = document.querySelector<HTMLElement>('#toast');
  if (!parked || !t) return;
  const text = parked; parked = '';
  t.textContent = text; t.className = 'visible miss';
  setTimeout(() => { if (t.textContent === text) t.removeAttribute('class'); }, 5000);
}
function nudge(el: HTMLElement) { el.classList.remove('nudge-miss'); void el.offsetWidth; el.classList.add('nudge-miss'); }
function install() {
  const root = document.querySelector('#app');
  if (!root) return;
  new MutationObserver(paint).observe(root, { childList: true });
  document.addEventListener('click', e => {
    const proof = proofEl();
    // 근거 그림을 다시 눌렀다. 잠기자마자 들어온 누름(벽 앞에서 연달아 뛰던 손가락)은 본 것으로 치지 않는다.
    if (proof?.contains(e.target as Node)) {
      e.stopPropagation();
      if (Date.now() - lockedAt < 600) return;
      lookAgain(); paint();
      if (byKey) document.querySelector<HTMLElement>(`#app [data-action="${lastTap.split('|')[0]}"][data-id="${lastTap.split('|')[1]}"]`)?.focus();
      document.dispatchEvent(new Event('look-again'));
      return;
    }
    const el = (e.target as HTMLElement).closest?.<HTMLElement>('#app [data-action]');
    if (!el || el.hasAttribute('disabled')) return;
    const action = el.dataset.action!;
    if (proof && action === 'select-clue') { lookAgain(); return; } // P03에서 다른 사진을 고르는 것도 근거를 다시 보는 것이다
    if (proof && (GATED.has(action) || action === 'card-flip')) { e.stopPropagation(); nudge(el); nudge(look!); return; }
    const only = SHUT_ONLY.has(action);
    if (!only && !GATED.has(action)) return;
    // 문지르던 손을 떼며 생긴 누름은 답으로 받지 않는다.
    if (Date.now() - openedAt < 400) { e.stopPropagation(); return; }
    const fogged = shut && (!target || !cardEl() || cardEl()!.contains(el));
    if (!only && !fogged) { lastTap = `${action}|${el.dataset.id ?? ''}`; byKey = e.detail === 0; }
    if (fogged || !only && tooFast(Date.now())) {
      e.stopPropagation(); nudge(el);
      if (shut && bar) { nudge(bar); if (TIME_BAR.has(key)) timeBar()?.scrollIntoView({ block: 'nearest' }); } // 낮은 화면: 움직일 시간 막대가 아래에 가려 있으면 보여 준다
      return;
    }
  }, true);
  // 누르고 있던 키(Enter, 점프)가 되풀이되어 근거 그림을 저절로 누르지 않게 한다.
  document.addEventListener('keydown', e => { if (e.repeat && proofEl()?.contains(e.target as Node)) e.preventDefault(); }, true);
  document.addEventListener('input', e => {
    const el = e.target as HTMLInputElement;
    if (!shut || el.type !== 'range') return;
    const look = !!bar?.contains(el);
    if (!look && !(TIME_BAR.has(key) && el.dataset.range === 'comparison')) return;
    const v = (Number(el.value) - Number(el.min)) / (Number(el.max) - Number(el.min) || 1);
    touched = true;
    if (look) { const zone = Math.max(0, Math.min(4, Math.floor(v * 5))); if (!marks.has(zone)) { marks.add(zone); blip(marks.size > 4); } if (marks.size > 4) { shut = false; marks.clear(); reshowHint(); } }
    else if (sweep(v)) { blip(true); reshowHint(); }
    paint();
  }, true);
  // 그림을 직접 문지르기(손가락·마우스·펜). 한 획에서 움직인 거리를 재어 wipe에 넘긴다. 손바닥이 닿았다 떨어져도 끊기지 않게 손가락마다 따로 잰다.
  const strokes = new Map<number, { x: number; y: number; moved: number; early: number[] }>();
  const inFog = (e: PointerEvent) => { const r = fog?.isConnected ? fog.getBoundingClientRect() : null; return r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom ? r : null; };
  document.addEventListener('pointerdown', e => { if (shut && inFog(e)) strokes.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0, early: [] }); else strokes.delete(e.pointerId); }, true);
  document.addEventListener('pointermove', e => {
    const stroke = strokes.get(e.pointerId), r = stroke && shut ? inFog(e) : null;
    if (!stroke || !r) return;
    stroke.moved += Math.hypot(e.clientX - stroke.x, e.clientY - stroke.y); stroke.x = e.clientX; stroke.y = e.clientY;
    fog!.style.setProperty('--lx', `${e.clientX - r.left}px`); fog!.style.setProperty('--ly', `${e.clientY - r.top}px`);
    fog!.classList.add('wiping');
    // 좁은 카드(세로 태블릿)는 한 칸이 24px 남짓이라, 손을 댄 첫 칸을 「문지르기」로 세기 전에 지나가 버린다. 문지르기로 확인되면 지나온 자리도 걷는다.
    const v = (e.clientX - r.left) / r.width, moved = stroke.moved, past = moved < 24 ? (stroke.early.push(v), []) : stroke.early.splice(0);
    const before = marks.size, open = [...past, v].map(x => wipe(x, moved)).some(Boolean);
    if (stroke.moved >= 24) touched = true;
    if (open) { openedAt = Date.now(); blip(true); paint(); reshowHint(); } else if (marks.size !== before) { blip(false); paint(); } else if (touched && hand?.isConnected) paint();
  }, true);
  for (const type of ['pointerup', 'pointercancel'] as const) document.addEventListener(type, e => { strokes.delete(e.pointerId); if (!strokes.size) fog?.classList.remove('wiping'); }, true);
  addEventListener('scroll', () => { if (shut) paint(); }, true);
  // 문지르는 동안 그림이 끌려 나오지 않게 한다.
  document.addEventListener('dragstart', e => { if (shut && fog?.isConnected) e.preventDefault(); }, true);
  // 틀렸을 때의 안내는 아래 줄(막대 자리)에 뜬다. 무언가를 누르면 내려 막대가 보이게 한다(main.ts의 「다음에 누르면 내려간다」와 같은 규칙).
  document.addEventListener('pointerdown', () => { const t = shut && !again ? document.querySelector<HTMLElement>('#toast.miss') : null; if (t) { parked = t.textContent ?? ''; t.removeAttribute('class'); } }, true);
  addEventListener('resize', paint);
  paint();
}
if (typeof document !== 'undefined') install();
