// 미션 4·5 달리기 놀이를 키보드로 끝까지 해 보는 봇. check-runner.mjs(세부 점검)와 check-flow.mjs(전체 완주)가 함께 쓴다.
// 위치는 캔버스의 data-x(주인공 x), data-held(들고 있는 방울), data-air(공중)로 읽는다.
import { openGate, todoCard } from './gate-helper.mjs';
const METRIC = { washHands: 'hand-object-contact', coughEtiquette: 'uncovered-cough-range', ventilation: 'air-flow-warning', personalItems: 'shared-cup-contact', portionFood: 'shared-food-utensil-contact' };

export function runnerBot(page, save) {
const x = () => page.evaluate(() => Number(document.querySelector('.runner-canvas')?.dataset.x ?? -1));
const held = () => page.evaluate(() => document.querySelector('.runner-canvas')?.dataset.held || '');
const stage = route => page.waitForSelector(`[data-runner="${route}"] canvas[data-x]`);
/** 오른쪽·왼쪽을 오가며 달리고 주기적으로 뛴다. done()이 참이면 멈춘다. */
async function roam(done, seconds = 90) {
  let dir = 'ArrowRight', lastX = -1, still = 0; const end = Date.now() + seconds * 1000;
  await page.keyboard.down(dir);
  while (Date.now() < end) {
    if (await done()) { await page.keyboard.up(dir); return; }
    await page.keyboard.down(' '); await page.waitForTimeout(260); await page.keyboard.up(' '); await page.waitForTimeout(330);
    const now = await x(); still = Math.abs(now - lastX) < 4 ? still + 1 : 0; lastX = now;
    if (still > 2) { await page.keyboard.up(dir); dir = dir === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight'; await page.keyboard.down(dir); still = 0; }
  }
  await page.keyboard.up(dir); throw new Error(`시간 안에 끝내지 못함: ${await x()}`);
}
/** 정해 둔 자리에서만 뛰며 target까지 달린다(화면 안에서 매 장면 위치를 읽어 정확히 누른다). back이 있으면 먼저 그 자리까지 돌아간다. */
const runTo = (target, jumps, back = 0) => page.evaluate(({ target, jumps, back }) => new Promise(done => {
  const key = (type, k) => dispatchEvent(new KeyboardEvent(type, { key: k, code: k === ' ' ? 'Space' : k, bubbles: true })), left = [...jumps], end = performance.now() + 25000;
  let going = back ? 'ArrowLeft' : 'ArrowRight', up = 0, lastX = -1, stuck = 0; key('keydown', going);
  const tick = () => {
    const x = Number(document.querySelector('.runner-canvas')?.dataset.x ?? 1e9), now = performance.now();
    if (going === 'ArrowLeft' && x <= back) { key('keyup', going); going = 'ArrowRight'; key('keydown', going); }
    if (up && now >= up) { key('keyup', ' '); up = 0; }
    if (going === 'ArrowRight' && left.length && x >= left[0] && !up) { left.shift(); key('keydown', ' '); up = now + 300; }
    stuck = going === 'ArrowRight' && x === lastX ? stuck + 1 : 0; lastX = x; // 벽에 막혀 더 못 가면 도착으로 본다
    if (going === 'ArrowRight' && (x >= target || stuck > 30) || now > end) { key('keyup', going); key('keyup', ' '); done(x); } else requestAnimationFrame(tick);
  };
  tick();
}), { target, jumps, back });
/** 구역 하나: 벽이 사라질 때까지(계획 수가 늘 때까지) 돌아가서 다시 해 본다. */
async function section(base, jumps, want) {
  for (let n = 0; n < 5; n++) { await runTo(base + 975, jumps.map(j => base + j), base + 235); await page.waitForTimeout(1600); await openGate(page); if ((await save()).strategy.placements.length >= want) return; }
  throw new Error(`P09: ${want}번째 벽이 안 사라짐 (들고 있던 것: ${await held()})`);
}
/** 손소독제 공격: 악당 앞까지 걸어가 J를 눌러 악당 하나를 없앤다. */
const count = name => page.evaluate(n => Number(document.querySelector('.runner-canvas')?.dataset[n] ?? 0), name);
async function spray(at) {
  await runTo(at, []); const before = await count('foes');
  for (let n = 0; n < 14 && await count('foes') === before; n++) { await page.keyboard.press('j'); await page.waitForTimeout(600); }
  if (await count('foes') !== before - 1) throw new Error(`공격: 악당이 안 사라짐 (${before} → ${await count('foes')})`);
}
/** 급식실 길 한 번: 달리다 깃발 문(몸이 깨끗해야 열림)에 막히면, 세면대에 서서 몸의 병균을 다 씻고 지나간다. 문 앞에서 몸에 있던 병균 수를 돌려준다. */
async function lap(passed) {
  await roam(async () => await passed() || await x() > 3280);
  if (await passed()) return 0;
  const dirty = await count('stuck'); await runTo(3360, []);
  if (dirty > 4 && await x() >= 3360) throw new Error('P08: 몸에 병균이 있는데 깃발 문을 지나감');
  await page.waitForFunction(() => document.querySelector('[data-runner-germs]')?.textContent === '0', null, { timeout: 15000 });
  if (await x() < 3355) await runTo(3360, []);
  await page.waitForTimeout(1300); return dirty;
}
return { x, held, count, stage, roam, runTo, section, spray, lap };
}

/** 터치 조작: 방향 단추를 누르고 있으면 달리고, 놀이 화면을 톡 치거나 점프 단추를 누르면 뛴다. 단추 크기도 함께 돌려준다. */
export async function touchCheck(page) {
  const touch = await page.evaluate(async () => {
  const canvas = document.querySelector('.runner-canvas'), right = document.querySelector('[data-run="right"]'), jump = document.querySelector('[data-run="jump"]');
  if (!document.querySelector('[data-run="fire"]')) throw new Error('공격 단추가 없음');
  const fire = (el, type) => el.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', bubbles: true, cancelable: true, clientX: 600, clientY: 400 }));
  const wait = ms => new Promise(r => setTimeout(r, ms)), x0 = Number(canvas.dataset.x);
  fire(right, 'pointerdown'); await wait(400); fire(right, 'pointerup'); const moved = Number(canvas.dataset.x) - x0; await wait(100); const stopped = Number(canvas.dataset.x);
  await wait(200); const still = Number(canvas.dataset.x) === stopped;
  fire(canvas, 'pointerdown'); await wait(120); const tapJump = canvas.dataset.air === '1'; fire(canvas, 'pointerup'); await wait(900);
  fire(jump, 'pointerdown'); await wait(120); const btnJump = canvas.dataset.air === '1'; fire(jump, 'pointerup'); await wait(900);
  return { moved, still, tapJump, btnJump, sizes: [...document.querySelectorAll('.runner-btn')].map(b => Math.round(Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height))) };
});
  return touch;
}

/** 태블릿처럼 엄지로 ▶를 누른 채 다른 손가락으로 천천히(0.9초), 단추 안에서 20px 밀리며 누르고 그 손가락만 뗀다(손가락 둘이 닿아 있으면 브라우저가 click을 내지 않는다). 눌리면 엄지를 떼기 전에 그 단추가 화면에서 없어진다. touchEnd에 적은 손가락만 떨어지고, 빈 목록이면 모두 떨어진다. */
async function tapHolding(page, sel) {
  const cdp = await page.context().newCDPSession(page), send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const at = async (s, id) => { const b = await page.locator(s).first().boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, id }; };
  const thumb = await at('[data-run="right"]', 0), finger = await at(sel, 1);
  await send('touchStart', [thumb]); await send('touchStart', [thumb, finger]); for (let i = 1; i <= 5; i++) { finger.x += 4; await send('touchMove', [thumb, finger]); await page.waitForTimeout(180); } await send('touchEnd', [finger]);
  const ok = await page.waitForSelector(sel, { state: 'detached', timeout: 3000 }).then(() => true, () => false); await send('touchEnd', []); await cdp.detach();
  if (!ok) throw new Error(`▶를 누른 채 다른 손가락으로 누르면 안 눌림: ${sel}`);
}
const hasTouch = page => page.evaluate(() => navigator.maxTouchPoints > 0);

/** 급식실(미션 4): 준비 달리기(손소독제로 악당 없애기) → 두 번 달리기(문 앞 세면대에서 씻기, 2번은 탁자 위 습관 단추를 밟아야 기록) → 비교(틀린 칸 한 번) → 견주기. E4까지 기록한다. note(이름)은 화면마다 불린다. */
export async function playCafeteria(page, save, note = async () => {}) {
  const bot = runnerBot(page, save);
  await bot.stage('P07'); await note('p07-start'); await bot.spray(1075); await note('p07-spray');
  await bot.roam(async () => !(await page.locator('.runner-predict').isHidden()));
  if (!(await save()).experiment.action) throw new Error('P07: 습관이 기록되지 않음');
  await note('p07-predict'); if (await hasTouch(page)) await tapHolding(page, '.runner-predict [data-id="fewer"]'); else await page.click('.runner-predict [data-id="fewer"]');
  await bot.stage('P08'); await note('p08-a');
  const dirty = await bot.lap(async () => (await save()).experiment.tick >= 2.5); await note('p08-a-end');
  await page.waitForFunction(() => document.querySelector('.runner-hud')?.textContent?.includes('2번'));
  for (let n = 0; n < 5 && (await save()).experiment.tick < 5; n++) { await bot.stage('P08'); await bot.lap(async () => (await save()).experiment.tick >= 5); } await page.waitForSelector('.run-result'); await note('p08-compare');
  const action = (await save()).experiment.action;
  // 일부러 틀린 칸을 먼저 누른다 → 기록되지 않아야 한다 → 맞는 칸
  await page.waitForTimeout(700); await page.click('.run-row button.run-slot.trace'); const hint = await page.textContent('#toast');
  if ((await save()).experiment.pinned) throw new Error('P08: 달라지지 않은 칸이 기록됨');
  await page.waitForTimeout(700); await page.click('.run-row button.run-slot.safe');
  await page.waitForSelector('[data-action="reflect"]'); // 2026-12-22: 「무엇이 달라졌나」 고르기는 없어졌다
  if ((await save()).experiment.explanation !== METRIC[action]) throw new Error('P08: 달라진 칸을 찾았는데 결과가 적히지 않음'); await page.waitForTimeout(700); await page.click('[data-action="reflect"][data-id="matched"]');
  if (!(await save()).evidence.includes('E4')) throw new Error('P08: E4가 기록되지 않음');
  await note('p08-done');
  return { action, hint, dirty };
}

/** 운동장 흔적 벽(P09): 빈손·안 맞는 방울로 한 번씩 부딪혀 본 뒤, 세 벽을 알맞은 방울로 없앤다. 새 장소 점검까지 해야 끝난다(E5). */
export async function playFieldPlan(page, save, note = async () => {}) {
  const bot = runnerBot(page, save);
  await bot.stage('P09'); await note('p09-start');
  await bot.runTo(975, []); await page.waitForTimeout(1300); // 걷기만 해서는 방울이 안 잡힌다 → 벽이 방울을 잡으라고 알려 준다
  const emptyHint = await page.textContent('#toast');
  if (await bot.held()) throw new Error('P09: 뛰지 않았는데 방울이 잡힘');
  await bot.runTo(975, [745], 700); await page.waitForTimeout(1500); // 이 장소와 안 맞는 방울을 들고 부딪힌다
  const wrongHint = await page.textContent('#toast'); await note('p09-wrong-wall');
  if ((await save()).strategy.placements.length) throw new Error('P09: 안 맞는 방울인데 벽이 사라짐');
  // 2026-12-26: 안 맞는 방울이면 벽 앞 그림을 다시 눌러 볼 때까지 달리기가 멈춘다.
  const stopped = await bot.x(); await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(500); await page.keyboard.up('ArrowLeft');
  if (await bot.x() !== stopped) throw new Error('P09: 벽 앞 그림을 다시 보지 않았는데 달림');
  // 할 일 글이 바뀌어도 위 카드 높이는 그대로다(달리기 화면이 안 밀린다).
  let height = 0;
  const todo = async want => { const [line, h] = await todoCard(page); height ||= h; if (line !== want || h !== height) throw new Error(`P09: 할 일이 「${want}」가 아니라 「${line}」이거나 카드 높이가 ${height}에서 ${h}로 바뀜`); };
  await todo('반짝이는 곳을 눌러 봐요.');
  // 터치 화면은 손가락으로, 그 밖에는 키보드로 연다. 초점은 이미 그 그림에 있고, 점프 글쇠(Space)로 눌러도 뛰지 않고 열린다.
  if (!await page.locator('.wall-proof .look-btn').evaluate(b => b === document.activeElement)) throw new Error('P09: 다시 볼 벽 앞 그림에 초점이 없음');
  if (await hasTouch(page)) await tapHolding(page, '.look-btn'); else { await page.keyboard.press('Space'); await page.waitForSelector('.look-btn', { state: 'detached', timeout: 3000 }); }
  // 그림을 보고 가만히 생각하는 동안 악당이 와서 밀어도 다시 잠기지 않는다. pushed: 정말 밀려 떠올랐는지(벽 앞 악당을 밟아 없앤 판이면 false).
  const pushed = await page.evaluate(() => new Promise(done => { const c = document.querySelector('.runner-canvas'), end = performance.now() + 4500; let up = false; const tick = () => { up ||= c.dataset.air === '1'; if (performance.now() < end) requestAnimationFrame(tick); else done(up); }; tick(); }));
  if (await page.locator('.look-btn').count()) throw new Error('P09: 벽 앞에 가만히 서 있었는데 다시 잠김');
  await todo('그림을 보고 알맞은 습관 방울을 잡아요.');
  await bot.section(0, [475], 1); await note('p09-wall-1');
  await bot.section(1050, [475], 2);
  await bot.section(2100, [250], 3); await page.waitForTimeout(1200);
  if ((await save()).evidence.includes('E5')) throw new Error('P09: 새 장소 점검을 하기 전에 끝난 것으로 기록됨');
  const check = await playPlaceCheck(page, save, note);
  const s = await save(); if (!s.evidence.includes('E5')) throw new Error(`P09: E5가 기록되지 않음 ${JSON.stringify([s.strategy, s.checks])}`);
  await page.waitForSelector('.actionbar [data-action="next"]'); await note('p09-done');
  return { emptyHint, wrongHint, pushed, check, placements: s.strategy.placements };
}

/** 새 장소 점검의 글 칸: 습관을 고를 때는 손 표시가 카드 이름을 덮지 않는지, 다 막은 뒤에는 제목·까닭 글·단추가 서로 가리지 않는지, 칸과 화면 안에 있는지, 여러 화면 크기와 큰 글씨에서 본다. 태블릿 가로에서는 습관 그림이 알아볼 만큼(56px) 큰지도 본다. */
async function placeTextFits(page) {
  const back = page.viewportSize(), bad = [];
  for (const [width, height] of [[1280, 800], [1280, 672], [1133, 670], [1180, 820], [1024, 768], [1024, 690], [1024, 640], [800, 1280], [768, 1024], [915, 412], [390, 664]]) for (const big of [false, true]) {
    await page.setViewportSize({ width, height });
    const over = await page.evaluate(async b => {
      const rest = ms => new Promise(r => setTimeout(r, ms)); for (let i = 0; i < 50 && Math.abs(parseFloat(document.documentElement.style.getPropertyValue('--app-height')) - innerHeight) > 1; i++) await rest(20); await rest(90); // 앱이 바뀐 화면 높이를 받아 자리를 잡을 때까지
      const on = document.body.classList, had = on.contains('large-text'), box = s => document.querySelector(s).getBoundingClientRect(); on.toggle('large-text', b);
      // 카드 이름을 손 표시(::after)가 덮은 만큼. 가로·세로가 다 겹쳐야 덮은 것이다.
      const hand = card => { const c = card.getBoundingClientRect(), a = getComputedStyle(card, '::after'), px = k => parseFloat(a[k]), name = document.createRange(); name.selectNodeContents(card.querySelector('.card-name')); const t = name.getBoundingClientRect();
        return Math.min(t.right - (c.right - card.clientLeft - px('right') - px('width')), c.top + card.clientTop + px('top') + px('height') - t.top); };
      const side = box('.place-side'), title = box('.place-ask b'), done = !!document.querySelector('.place-why'), [first, last, end] = (done ? ['.place-why li:first-child', '.place-why li:last-child', '[data-action="spot-next"]'] : ['.habit-pick:first-child', '.habit-pick:last-child', '.habit-pick:last-child']).map(box), fixed = getComputedStyle(document.querySelector('.page-content')).overflowY === 'hidden';
      const px = { 제목: title.bottom - first.top, 까닭: done ? last.bottom - end.top : 0, 손표시: Math.max(0, ...[...document.querySelectorAll('.habit-pick.cue')].map(hand)), 단추: end.bottom - side.bottom, 화면밖: fixed ? side.bottom - innerHeight : 0, 오른쪽: side.right - innerWidth, 작은그림: innerWidth > innerHeight && innerHeight > 660 ? 57 - Math.min(...[...document.querySelectorAll('.habit-pick img')].map(i => Math.min(i.clientWidth, i.clientHeight))) : 0 }; on.toggle('large-text', had);
      return Object.entries(px).filter(([, n]) => n > 1).map(([k, n]) => `${k} ${Math.round(n)}`);
    }, big);
    if (over.length) bad.push(`${width}x${height}${big ? ' 큰 글씨' : ''}(${over.join(', ')})`);
  }
  await page.setViewportSize(back); if (bad.length) throw new Error(`P09: 새 장소 점검의 글이 가려지거나 그림이 작음 ${bad.join(' ')}`);
}

/** 새 장소 점검(P09): 그림에서 위험한 곳을 찾고 막을 습관을 고른다. 첫 장소에서 괜찮은 곳과 안 맞는 습관을 한 번씩 일부러 고른다. */
const CHECKS = { book: 'washHands', air: 'ventilation', cough: 'coughEtiquette', bottle: 'personalItems', berry: 'washHands', stew: 'portionFood' };
export async function playPlaceCheck(page, save, note = async () => {}) {
  await page.waitForSelector('.place-check'); await note('p09-check'); const frame = await page.locator('.place-frame').boundingBox();
  await page.waitForTimeout(700); await page.mouse.click(frame.x + frame.width * .5, frame.y + frame.height * .95); const safeHint = await page.textContent('#toast');
  let habitHint = '';
  // 할 일 글과, 글이 바뀔 때 그림·습관 카드 묶음이 밀렸는지 볼 자리(카드 한 장은 마우스를 올리면 떠서 재지 않는다)
  const todo = () => page.evaluate(() => ({ text: document.querySelector('.next-instruction').textContent, at: ['.place-frame', '.habit-picks'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return `${Math.round(r.top)} ${Math.round(r.height)}`; }).join(' / ') }));
  for (let n = 0; n < 6; n++) {
    await page.waitForTimeout(700); const id = await page.locator('.spot[data-action="spot"]').first().getAttribute('data-id'); await page.click(`.spot[data-id="${id}"]`);
    if (!n) { await page.waitForTimeout(700); const before = await todo(); await page.click('.habit-pick[data-id="portionFood"]'); habitHint = await page.textContent('#toast'); const shut = await todo(); if ((await save()).checks?.[id]) throw new Error('P09: 안 맞는 습관이 기록됨');
      await page.waitForTimeout(700); await page.click(`.habit-pick[data-id="${CHECKS[id]}"]`); if ((await save()).checks?.[id]) throw new Error('P09: 찾은 곳을 다시 보기 전에 습관을 받음');
      if (!await openGate(page)) throw new Error('P09: 다시 볼 찾은 곳이 표시되지 않음'); const after = await todo();
      if (shut.text !== '반짝이는 곳을 눌러 봐요.' || after.text !== before.text || shut.at !== before.at || after.at !== before.at) throw new Error(`P09: 잠기고 열릴 때 할 일 글이 안 맞거나 화면이 밀림 ${JSON.stringify([before, shut, after])}`); }
    if (n % 2 || n === 4) await placeTextFits(page); // 4는 캠핑장의 딸기: 물음이 가장 길어 카드 자리가 가장 좁다
    await page.waitForTimeout(700); await page.click(`.habit-pick[data-id="${CHECKS[id]}"]`); if (n < 2) await note(`p09-check-${n + 1}`);
    if (n % 2) { await placeTextFits(page); await page.waitForTimeout(700); await page.click('[data-action="spot-next"]'); }
  }
  await page.waitForSelector('.check-done'); return { safeHint, habitHint, checks: (await save()).checks };
}

/** 운동장 실천 달리기(P10): 트램펄린 → 창문 손잡이, 발판 → 집게·접시, 손 씻기 세 단추. */
export async function playFieldApply(page, save, note = async () => {}) {
  const bot = runnerBot(page, save);
  await bot.stage('P10'); await note('p10-start');
  for (let n = 0; n < 5 && !(await save()).completed.includes('P10'); n++) { await bot.runTo(2300, [262, 1135], n ? 120 : 0); await page.waitForTimeout(800); }
  if (!(await save()).completed.includes('P10')) throw new Error(`P10: 실천을 끝내지 못함 ${JSON.stringify((await save()).final)}`);
}

/** 미션 1 현장 단서 달리기(2026-12-22): 단서 방울 여덟 개 앞에서 뛰며 끝까지 가고, 놓친 게 있으면 오가며 다 모은다. 고르기 화면(단서판 .case-board)이 나오면 끝. */
export async function playClueRun(page, save) {
  const bot = runnerBot(page, save); await bot.stage('P02');
  await bot.runTo(3100, [330, 560, 790, 1330, 1560, 2330, 2560, 2790].map(x => x - 62));
  await bot.roam(() => page.evaluate(() => !!document.querySelector('.case-board')), 150);
}
