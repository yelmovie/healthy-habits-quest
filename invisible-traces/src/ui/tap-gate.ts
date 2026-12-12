// 막 눌러 통과 막기(2026-12-12). 실패·벌점·기다림 없이, 채점하는 보기를 "직접 살펴본 뒤"에만 연다.
// (1) 짧은 간격 연타: 1.6초 안 네 번째 누름부터 채점 보기는 무시한다.
// (2) 틀리면 보기가 닫히고, 돋보기(또는 그 화면의 시간 막대)를 손으로 끝까지 움직여야 다시 열린다. 자동재생·한 번 누르기로는 열리지 않는다.
// (3) 고르기만 하면 넘어가는 화면(P04·P07·P08·P10·P05 결론)은 처음부터 닫혀 있다.
// 상태는 저장하지 않는다(활동을 나갔다 오면 처음부터). main.ts는 이 파일을 모른다: 누름은 캡처 단계에서 먼저 받는다.
const GATED = new Set(['link-target', 'impact-domain', 'source', 'conclude', 'water', 'synthesis', 'lab-set', 'experiment-action', 'predict', 'difference', 'explain', 'begin-apply', 'apply']);
/** 닫혀 있을 때만 막는다(손 씻기는 같은 곳을 이어서 눌러야 해서 연타 무시에서 뺀다). */
const SHUT_ONLY = new Set(['hand-zone']);
const START_SHUT = new Set(['P04', 'P07', 'P08', 'P10', 'P05:c']);
/** 시간 막대가 보이는 화면은 돋보기 대신 그 막대를 직접 움직인다(P05 결론 화면은 막대를 접어 두어 돋보기). */
const TIME_BAR = new Set(['P05', 'P08']);
const TEXT = { look: '돋보기를 끝까지 밀어 살펴봐요', time: '시간 막대를 양 끝까지 밀어 봐요' };

const stamps: number[] = [];
/** 채점 보기를 누를 때마다 부른다. 1.6초 안 네 번째부터 true(무시). 무시한 누름도 센다(계속 두드리면 계속 무시). */
export function tooFast(now: number): boolean {
  while (stamps.length && now - stamps[0] >= 1600) stamps.shift();
  stamps.push(now);
  return stamps.length > 3;
}

let key = '', shut = false, last = NaN;
const marks = new Set<number>();
export const gateShut = () => shut;
/** 화면(활동·단계)이 바뀌면 부른다. 같은 화면이면 그대로 둔다. */
export function enterGate(next: string) {
  if (next === key) return;
  key = next; shut = START_SHUT.has(next); marks.clear(); last = NaN;
}
/** 틀렸을 때(힌트 사다리의 키). 예측처럼 채점하지 않는 것과 이미 막힌 활동(P01·P02·P09)은 닫지 않는다. */
export function closeGate(missKey: string) {
  if (!/^P0[3468]|^P05:(source|c)$/.test(missKey)) return;
  shut = true; marks.clear(); last = NaN; paint();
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
let bar: HTMLElement | null = null;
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
  if (!on) { bar?.remove(); return; }
  bar ??= Object.assign(document.createElement('div'), { className: 'gate-bar', innerHTML: '<b aria-live="polite"></b><input type="range" min="0" max="100" value="0" aria-label="돋보기 밀기"><span class="gate-pips" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' });
  bar.setAttribute('role', 'group');
  bar.classList.toggle('time', time);
  const label = bar.querySelector('b')!, text = time ? TEXT.time : TEXT.look;
  if (label.textContent !== text) label.textContent = text;
  const slider = bar.querySelector('input')!;
  // 돋보기는 왼쪽 끝에서 시작한다(문이 막 닫혔을 때만 되돌린다. 건너뛰어 다시 세는 중에는 손 밑의 막대를 옮기지 않는다).
  if (!marks.size && Number.isNaN(last)) { slider.value = '0'; body.style.setProperty('--look', '0'); if (!time) { marks.add(0); last = 0; } }
  bar.querySelectorAll('i').forEach((pip, i) => pip.classList.toggle('on', marks.has(i)));
  const content = layout?.querySelector('#page-content')?.getBoundingClientRect();
  if (bar.previousElementSibling !== status) status!.after(bar);
  // 돋보기 빛은 활동 그림 위에만 드리운다(머리글·아래 줄은 그대로).
  if (content) { body.style.setProperty('--gate-top', `${content.top}px`); body.style.setProperty('--gate-bottom', `${innerHeight - content.bottom}px`); }
}
const timeBar = () => document.querySelector<HTMLElement>('#app :is([data-range="timeline"], [data-range="comparison"])');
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
    if (!shut || el.type !== 'range') return;
    const look = !!bar?.contains(el);
    if (!look && !(TIME_BAR.has(key) && /^(timeline|comparison)$/.test(el.dataset.range ?? ''))) return;
    const v = (Number(el.value) - Number(el.min)) / (Number(el.max) - Number(el.min) || 1);
    if (look) document.body.style.setProperty('--look', String(v));
    sweep(v);
    paint();
  }, true);
  // 틀렸을 때의 안내는 아래 줄(막대 자리)에 뜬다. 무언가를 누르면 내려 막대가 보이게 한다(main.ts의 「다음에 누르면 내려간다」와 같은 규칙).
  document.addEventListener('pointerdown', () => { if (shut) document.querySelector('#toast.miss')?.removeAttribute('class'); }, true);
  addEventListener('resize', paint);
  paint();
}
if (typeof document !== 'undefined') install();
