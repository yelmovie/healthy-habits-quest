// 막 눌러 통과 막기(2026-12-12). 실패·벌점·기다림 없이, 채점하는 보기를 "직접 살펴본 뒤"에만 연다.
// (1) 짧은 간격 연타: 1.6초 안 네 번째 누름부터 채점 보기는 무시한다.
// (2) 틀리면 보기가 닫히고, 돋보기(또는 그 화면의 시간 막대)를 손으로 끝까지 움직여야 다시 열린다. 자동재생·한 번 누르기로는 열리지 않는다.
// (3) 고르기만 하면 넘어가는 화면(P04·P07·P08·P10·P05 결론)은 처음부터 닫혀 있다.
// (4) 2026-12-16: 돋보기 막대 대신 그림을 손으로 직접 문질러 안개 다섯 칸을 걷는다(막대는 키보드용으로 남긴다). 시간 막대 화면은 손 그림이 미는 법을 보여 준다.
// (5) 2026-12-17: P05 시작한 곳 찾기는 시간을 「처음」까지 되감은 동안에만 고른다. 틀리면 시간이 「지금」으로 돌아와 같은 동작을 다시 한다(main.ts).
// 상태는 저장하지 않는다(활동을 나갔다 오면 처음부터). main.ts는 이 파일을 모른다: 누름은 캡처 단계에서 먼저 받는다.
import { SAVE_KEY } from '../state/storage';
const GATED = new Set(['link-target', 'impact-domain', 'source', 'conclude', 'water', 'synthesis', 'lab-set', 'experiment-action', 'predict', 'difference', 'explain', 'begin-apply', 'apply']);
/** 닫혀 있을 때만 막는다(손 씻기는 같은 곳을 이어서 눌러야 해서 연타 무시에서 뺀다). */
const SHUT_ONLY = new Set(['hand-zone']);
const START_SHUT = new Set(['P04', 'P07', 'P08', 'P10', 'P05:c']);
/** 시간 막대가 보이는 화면은 돋보기 대신 그 막대를 직접 움직인다. */
const TIME_BAR = new Set(['P08']);
const TEXT = { look: '그림을 쓱쓱 문질러 살펴봐요', time: '시간 막대를 양 끝까지 밀어 봐요' };

const stamps: number[] = [];
/** 채점 보기를 누를 때마다 부른다. 1.6초 안 네 번째부터 true(무시). 무시한 누름도 센다(계속 두드리면 계속 무시). */
export function tooFast(now: number): boolean {
  while (stamps.length && now - stamps[0] >= 1600) stamps.shift();
  stamps.push(now);
  return stamps.length > 3;
}

let key = '', shut = false, last = NaN, touched = false;
const marks = new Set<number>();
export const gateShut = () => shut;
/** 화면(활동·단계)이 바뀌면 부른다. 같은 화면이면 그대로 둔다. */
export function enterGate(next: string) {
  if (next === key) return;
  key = next; shut = START_SHUT.has(next); marks.clear(); last = NaN; touched = false;
}
/** 틀렸을 때(힌트 사다리의 키). 예측처럼 채점하지 않는 것과 이미 막힌 활동(P01·P02·P09)은 닫지 않는다. */
export function closeGate(missKey: string) {
  if (!/^P0[3468]|^P05:c$/.test(missKey)) return;
  shut = true; marks.clear(); last = NaN; touched = false; paint();
}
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

/** P05 시간 되감기: 한 번에 한 사건까지만 따라간다(멀리 눌러도 그쪽으로 한 걸음이라, 흔적이 하나씩 사라지는 것을 지나치지 않고 끌기가 서툴러도 된다). 「처음」 가까이에서는 끝에 붙는다. */
export function rewindTo(from: number, want: number): number {
  const v = Math.max(from - 1, Math.min(from + 1, want));
  return v < .5 ? 0 : v;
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
  enterGate(route === 'P05' && layout!.querySelector('[data-action="conclude"]') ? 'P05:c' : route);
  // 활동을 마쳤으면(다음 단추가 나왔으면) 닫아 둘 보기가 없다.
  if (shut && layout?.querySelector('.actionbar [data-action="next"]')) shut = false;
  // 아래 줄이 없는 화면(P10 마무리·인증서)에는 닫아 둘 보기가 없어 표시하지 않는다.
  const status = layout?.querySelector<HTMLElement>('.actionbar .activity-status'), on = shut && !!status?.parentElement!.getClientRects().length;
  const time = TIME_BAR.has(key), body = document.body;
  body.classList.toggle('gate-shut', on);
  body.classList.toggle('gate-look', on && !time);
  if (!on) { bar?.remove(); fog?.remove(); hand?.remove(); return; }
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
  if (bar.previousElementSibling !== status) status!.after(bar);
  // 안개는 활동 그림 위에만 낀다(머리글·문제 카드·아래 줄은 그대로 읽힌다).
  fog ??= Object.assign(document.createElement('div'), { className: 'gate-fog', innerHTML: '<i></i><i></i><i></i><i></i><i></i><u></u>' });
  hand ??= Object.assign(document.createElement('div'), { className: 'gate-hand', innerHTML: '<span></span>' });
  fog.setAttribute('aria-hidden', 'true'); hand.setAttribute('aria-hidden', 'true');
  const card = layout?.querySelector('.mission-card')?.getBoundingClientRect();
  const top = content ? Math.max(content.top, card && card.bottom < content.bottom - 120 ? card.bottom : content.top) : 0;
  if (!time && content) {
    Object.assign(fog.style, { top: `${top}px`, left: `${content.left}px`, width: `${content.width}px`, height: `${content.bottom - top}px` });
    fog.querySelectorAll('i').forEach((strip, i) => strip.classList.toggle('clear', marks.has(i)));
    if (!fog.isConnected) body.append(fog);
  } else fog.remove();
  // 손 그림: 문지를 그림(또는 밀 시간 막대) 위를 오가며 하는 법을 보여 준다. 학생이 손을 대면 사라진다.
  const where = time ? timeBar()?.getBoundingClientRect() : content && { top, left: content.left, width: content.width, height: content.bottom - top };
  if (where && where.width && !touched) {
    Object.assign(hand.style, { top: `${where.top + where.height / 2}px`, left: `${where.left}px`, width: `${where.width}px` });
    if (!hand.isConnected) body.append(hand);
  } else hand.remove();
}
const timeBar = () => document.querySelector<HTMLElement>('#app [data-range="comparison"]');
function nudge(el: HTMLElement) { el.classList.remove('nudge-miss'); void el.offsetWidth; el.classList.add('nudge-miss'); }
function install() {
  const root = document.querySelector('#app');
  if (!root) return;
  new MutationObserver(paint).observe(root, { childList: true });
  document.addEventListener('click', e => {
    const el = (e.target as HTMLElement).closest?.<HTMLElement>('#app [data-action]');
    if (!el || el.hasAttribute('disabled')) return;
    const action = el.dataset.action!, id = el.dataset.id;
    const only = SHUT_ONLY.has(action);
    if (!only && !GATED.has(action)) return;
    const rail = action === 'source' ? document.querySelector<HTMLInputElement>('#app [data-range="timeline"]') : null;
    if (rail && Number(rail.value) > 0) { e.stopPropagation(); nudge(rail.parentElement!); rail.scrollIntoView({ block: 'nearest' }); return; }
    // 문지르던 손을 떼며 생긴 누름은 답으로 받지 않는다.
    if (Date.now() - openedAt < 400) { e.stopPropagation(); return; }
    if (shut || !only && tooFast(Date.now())) {
      e.stopPropagation(); nudge(el);
      if (shut && bar) { nudge(bar); if (TIME_BAR.has(key)) timeBar()?.scrollIntoView({ block: 'nearest' }); } // 낮은 화면: 움직일 시간 막대가 아래에 가려 있으면 보여 준다
      return;
    }
    // P06의 틀린 고르기는 힌트 사다리를 거치지 않아 여기서 닫는다(main.ts가 안내를 낸 뒤).
    if (key === 'P06' && (action === 'synthesis' && id === 'washHands' || action === 'water' && id === '2')) setTimeout(() => closeGate('P06'));
  }, true);
  document.addEventListener('input', e => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.range === 'timeline') { el.dataset.at = el.value = String(rewindTo(Number(el.dataset.at ?? el.defaultValue), Number(el.value))); document.querySelector('#toast.miss')?.removeAttribute('class'); return; }
    if (!shut || el.type !== 'range') return;
    const look = !!bar?.contains(el);
    if (!look && !(TIME_BAR.has(key) && el.dataset.range === 'comparison')) return;
    const v = (Number(el.value) - Number(el.min)) / (Number(el.max) - Number(el.min) || 1);
    touched = true;
    if (look) { const zone = Math.max(0, Math.min(4, Math.floor(v * 5))); if (!marks.has(zone)) { marks.add(zone); blip(marks.size > 4); } if (marks.size > 4) { shut = false; marks.clear(); } }
    else if (sweep(v)) blip(true);
    paint();
  }, true);
  // 그림을 직접 문지르기(손가락·마우스·펜). 한 획에서 움직인 거리를 재어 wipe에 넘긴다.
  let stroke: { x: number; y: number; moved: number } | null = null;
  const inFog = (e: PointerEvent) => { const r = fog?.isConnected ? fog.getBoundingClientRect() : null; return r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom ? r : null; };
  document.addEventListener('pointerdown', e => { stroke = shut && inFog(e) ? { x: e.clientX, y: e.clientY, moved: 0 } : null; }, true);
  document.addEventListener('pointermove', e => {
    const r = stroke && shut ? inFog(e) : null;
    if (!stroke || !r) return;
    stroke.moved += Math.hypot(e.clientX - stroke.x, e.clientY - stroke.y); stroke.x = e.clientX; stroke.y = e.clientY;
    fog!.style.setProperty('--lx', `${e.clientX - r.left}px`); fog!.style.setProperty('--ly', `${e.clientY - r.top}px`);
    fog!.classList.add('wiping');
    const before = marks.size, open = wipe((e.clientX - r.left) / r.width, stroke.moved);
    if (stroke.moved >= 24) touched = true;
    if (open) { openedAt = Date.now(); blip(true); paint(); } else if (marks.size !== before) { blip(false); paint(); } else if (touched && hand?.isConnected) paint();
  }, true);
  for (const type of ['pointerup', 'pointercancel'] as const) document.addEventListener(type, () => { stroke = null; fog?.classList.remove('wiping'); }, true);
  addEventListener('scroll', () => { if (shut) paint(); }, true);
  // 문지르는 동안 그림이 끌려 나오지 않게 한다.
  document.addEventListener('dragstart', e => { if (shut && fog?.isConnected) e.preventDefault(); }, true);
  // 틀렸을 때의 안내는 아래 줄(막대 자리)에 뜬다. 무언가를 누르면 내려 막대가 보이게 한다(main.ts의 「다음에 누르면 내려간다」와 같은 규칙).
  document.addEventListener('pointerdown', () => { if (shut) document.querySelector('#toast.miss')?.removeAttribute('class'); }, true);
  addEventListener('resize', paint);
  paint();
}
if (typeof document !== 'undefined') install();
