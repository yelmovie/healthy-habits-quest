// 실제 버튼만 눌러 새 기록에서 메인→지도→P01~P10→인증서까지 완주한다. 안 눌리는 버튼·막힌 흐름을 찾는다.
// 사용: dev 서버를 띄운 뒤 PORT=<포트> OUT=<결과 폴더> node scripts/check-flow.mjs [너비] [높이]
//       운영 주소는 URL=<주소> 로 같은 완주를 돌린다.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { openGate, PACE } from './gate-helper.mjs';
import { playCafeteria, playFieldPlan, playFieldApply, playClueRun } from './runner-helper.mjs';

const out = path.resolve(process.env.OUT || '../.tmp/flow-check');
fs.mkdirSync(out, { recursive: true });
const [width, height] = [Number(process.argv[2] || 1280), Number(process.argv[3] || 800)];
// 계측(소리 재생 기록·화면별 글자 수)을 붙일 때만: HOOK=./flow-audit-hook.mjs. 없으면 아무것도 달라지지 않는다.
const hook = process.env.HOOK ? await import(process.env.HOOK) : null;
const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: [`--disk-cache-dir=${out}/chrome-cache`, '--disable-breakpad', '--disable-crash-reporter', ...(hook?.args ?? [])],
});
const touch = process.env.TOUCH === '1';
const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch });
// 조사 수첩 카드(활동에 처음 들어갈 때 뜸)는 나오면 「조사 시작」을 눌러 닫는다.
await page.addLocatorHandler(page.locator('#modal-root .mission-brief [data-modal="close"]'), b => b.click());
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
page.setDefaultTimeout(15000);
const steps = [];
await hook?.attach({ page, steps, out, width, height });
const KEY = 'invisible-traces-science-save-v1';
const save = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
// 닫힌 보기는 먼저 직접 살펴봐서 열고(막 눌러 통과 막기), 사람처럼 한 박자 쉬고 누른다.
const click = async (selector, note = selector) => {
  if (await openGate(page, touch)) steps.push('살펴보고 열기');
  const target = page.locator(selector).first();
  if (touch) await target.tap(); else await target.click();
  steps.push(note); await page.waitForTimeout(PACE);
};
const point = (x, y) => touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
// 작은 화면은 장소·단서를 하나씩 보여 준다. 대상이 안 보이면 화면에 있는 탭을 먼저 눌러 꺼낸다.
const visible = sel => page.locator(sel).first().isVisible();
async function reveal(target, ...tabs) { if (await visible(target)) return; for (const tab of tabs) { if (await visible(tab)) { await click(tab, `tab ${tab}`); if (await visible(target)) return; } } }
const shot = name => page.screenshot({ path: path.join(out, `${width}x${height}-${name}.png`) });
async function next(route) {
  await page.locator('.actionbar [data-action="next"]:not([disabled])').click();
  // 미션의 마지막 화면이면 지도로 돌아간다(악당이 미션마다 하나씩 나오는 곳). 지도의 다음 미션 단추로 이어 간다.
  const target = page.locator(`.activity-layout[data-page="${route}"]`), cue = page.locator('.map-next-cue');
  await target.or(cue).first().waitFor();
  if (await cue.isVisible()) { await page.waitForTimeout(1500); await click('.map-next-cue', 'map next mission'); }
  await target.waitFor({ timeout: 20000 });
  steps.push(`→ ${route}`);
}
let failed = '';
try {
  await page.goto(process.env.URL || `http://127.0.0.1:${process.env.PORT || 5175}/`);
  await page.evaluate(k => { localStorage.clear(); localStorage.setItem('flow-check', '1'); }, KEY);
  await page.reload();
  await click('[data-action="settings"]', 'settings');
  if (!hook?.soundOn) for (const key of ['music', 'sfx', 'voice']) await page.locator(`[data-setting="${key}"]`).uncheck();
  await click('[data-modal="close"]', 'close settings');
  await click('[data-action="start"]', 'start');
  await page.locator('.story-film-skip').click();
  await page.locator('.map-next-cue').waitFor();
  await page.waitForTimeout(1500);
  await click('.map-next-cue', 'map next mission');
  await page.locator('.activity-layout[data-page="P01"]').waitFor({ timeout: 20000 });

  for (const site of ['classroom', 'cafeteria', 'gym']) { await reveal(`[data-action="discover"][data-id="${site}"]`, `[data-action="site-preview"][data-id="${site}"]`); const spot = await page.locator(`.obs-site-visual[data-scan="${site}"]`).evaluate(el => [parseFloat(el.style.getPropertyValue('--hx')), parseFloat(el.style.getPropertyValue('--hy'))]);
    const box = await page.locator(`.obs-site-visual[data-scan="${site}"]`).boundingBox();
    // 돋보기 탐색: 흔적 자리 밖을 누르면 찾지 못하고, 흔적 자리를 누르면 찾는다.
    await point(box.x + box.width * .9, box.y + box.height * .12); steps.push(`P01 miss ${site}`); await page.waitForTimeout(120);
    if ((await save()).found?.includes(site)) throw new Error(`P01 found ${site} without reaching the hidden trace`);
    // 신호 위를 처음 짚으면 돋보기만 밝아지고(찾지 않음), 한 번 더 짚으면 찾는다.
    await point(box.x + box.width * spot[0] / 100, box.y + box.height * spot[1] / 100); await page.waitForTimeout(400);
    if ((await save()).found?.includes(site)) throw new Error(`P01 found ${site} on the first jump onto the trace`);
    await point(box.x + box.width * spot[0] / 100, box.y + box.height * spot[1] / 100); steps.push(`P01 ${site}`); await page.waitForTimeout(150); }
  await shot('P01'); await next('P02');

  // 2026-12-22: 세 장소를 달리며 단서 방울 여덟 개를 모은 뒤, 단서 카드를 단서함으로 끌어 넣는다(관계가 먼 시계 하나를 섞었다가 그 칸에 끌어 바꾼다).
  await playClueRun(page, save); steps.push('P02 clue run');
  const dragTo = async (from, to) => {
    if (!touch) { await page.locator(from).first().dragTo(page.locator(to).first()); await page.waitForTimeout(PACE); return; }
    const a = await page.locator(from).first().boundingBox(), b = await page.locator(to).first().boundingBox(), c = await page.context().newCDPSession(page);
    const [x1, y1, x2, y2] = [a.x + a.width / 2, a.y + a.height / 2, b.x + b.width / 2, b.y + b.height / 2];
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1 }] });
    for (let i = 1; i <= 12; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * i / 12, y: y1 + (y2 - y1) * i / 12 }] }); await page.waitForTimeout(16); }
    await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(PACE);
  };
  for (const c of ['CL01', 'CL05', 'CL06', 'CL04', 'CL02']) { await dragTo(`.photo-card[data-id="${c}"]`, '.case-box'); steps.push(`P02 drag ${c}`); }
  if ((await save()).clues.length !== 5) throw new Error(`P02 drag into tray failed: ${(await save()).clues}`);
  if ((await save()).completed.includes('P02')) throw new Error('P02 accepted the unrelated clock clue');
  await dragTo('.photo-card[data-id="CL03"]', '.case-photo[data-id="CL06"]'); steps.push('P02 drag CL03 onto clock');
  await shot('P02-evidence');
  await page.reload();
  await page.locator('.activity-layout[data-page="P02"]').waitFor();
  const evidence = (await save()).clues;
  if (!evidence.includes('CL03') || evidence.includes('CL06') || evidence.length !== 5) throw new Error('P02 clue replacement failed to persist');
  await shot('P02'); await next('P03');

  for (const [clue, target] of [['CL02', 'contact'], ['CL03', 'contact'], ['CL01', 'shared-environment'], ['CL05', 'respiratory'], ['CL04', 'meal']]) {
    await reveal(`[data-action="select-clue"][data-id="${clue}"]`, '[data-action="focus"][data-id="sources"]');
    await click(`[data-action="select-clue"][data-id="${clue}"]`, `P03 ${clue}`);
    await reveal(`[data-action="link-target"][data-id="${target}"]`, '[data-action="focus"][data-id="targets"]');
    await click(`[data-action="link-target"][data-id="${target}"]`, `P03 → ${target}`);
  }
  await shot('P03'); await next('P04');

  const cardData = JSON.parse(fs.readFileSync(new URL('../src/data/content.json', import.meta.url), 'utf8'));
  // 2026-12-22: 틀리면 그 카드 한 장에만 안개가 낀다. 2026-12-26: 근거 그림을 다시 보기 전에는 맞는 보기도 받지 않는다(held).
  const tapIt = sel => page.locator(sel).first()[touch ? 'tap' : 'click']();
  const held = async (sel, part) => { const before = JSON.stringify((await save())[part]); await tapIt(sel); await page.waitForTimeout(PACE); if (JSON.stringify((await save())[part]) !== before) throw new Error(`accepted before looking again: ${sel}`); steps.push(`held ${sel}`); };
  await tapIt('[data-action="impact-domain"][data-id="school"]'); await page.waitForTimeout(PACE);
  if (Object.keys((await save()).impacts).length) throw new Error('P04 accepted a wrong pick');
  const fog = await page.evaluate(() => { const f = document.querySelector('.gate-fog.one-card')?.getBoundingClientRect(), c = document.querySelector('[data-action="impact-domain"][data-id="school"]')?.getBoundingClientRect(); return f && c ? Math.abs(f.left - c.left) + Math.abs(f.width - c.width) : -1; });
  if (fog < 0 || fog > 4) throw new Error(`P04 fog is not on the wrong card only (${fog})`);
  await tapIt('[data-action="impact-domain"][data-id="school"]'); await page.waitForTimeout(PACE);
  if (Object.keys((await save()).impacts).length) throw new Error('P04 accepted the fogged card');
  steps.push('P04 fog on one card');
  await held('[data-action="impact-domain"][data-id="others"]', 'impacts');
  for (const { id: effect, domain } of cardData.p04.links) {
    await click(`[data-action="impact-domain"][data-id="${domain}"]`, `P04 → ${domain}`);
    if ((await save()).impacts[domain] !== effect) throw new Error(`P04 failed to connect ${effect} to ${domain}`);
  }
  await shot('P04'); await next('P05');

  // 미션 3. P05(2026-12-25 길 끊기): 습관 그림을 고르고 막을 길을 누른다. 짝은 content.json 에서 읽는다.
  await click('[data-action="card-match"][data-id="cough"]', 'P05 road before habit');
  if ((await save()).cards.matched.length) throw new Error('P05 closed a road before any habit was picked');
  let wrongDone = false;
  for (const pair of cardData.p05.pairs) {
    await click(`[data-action="card-flip"][data-id="${pair.habit}"]`, `P05 pick ${pair.habit}`);
    if (!wrongDone) {
      const other = cardData.p05.pairs.find(x => x.id !== pair.id).id;
      await click(`[data-action="card-match"][data-id="${other}"]`, `P05 wrong ${other}`);
      if ((await save()).cards.matched.length) throw new Error('P05 accepted a wrong pair');
      if (await page.locator('.road-lane.missed .road-stop').count() !== 1 || !await page.locator('.road-bottom .stone.run').count()) throw new Error('P05 does not show how far the trace went');
      await held(`[data-action="card-match"][data-id="${pair.id}"]`, 'cards');
      wrongDone = true;
    }
    await click(`[data-action="card-match"][data-id="${pair.id}"]`, `P05 match ${pair.id}`);
    if (!(await save()).cards.matched.includes(pair.id)) throw new Error(`P05 failed to match ${pair.id}`);
  }
  await shot('P05'); await next('P06');

  // P06: 더미를 뒤집고 내 습관 카드를 낸다. 더미를 뒤집기 전과 틀린 카드는 받지 않는다. 마지막 장은 두 장을 내야 끝난다.
  await click('[data-action="card-play"][data-id="washHands"]', 'P06 play before flip');
  if ((await save()).cards.played.length) throw new Error('P06 accepted a card before the deck was flipped');
  for (const [i, round] of cardData.p06.rounds.entries()) {
    await click('[data-action="deck-flip"]', `P06 flip ${round.id}`);
    if (i === 0) {
      const wrong = ['washHands', 'ventilation'].find(h => !round.habits.includes(h));
      await click(`[data-action="card-play"][data-id="${wrong}"]`, `P06 wrong ${wrong}`);
      if ((await save()).cards.played.length) throw new Error('P06 accepted a wrong habit card');
      await held(`[data-action="card-play"][data-id="${round.habits[0]}"]`, 'cards');
    }
    for (const [n, habit] of round.habits.entries()) {
      await click(`[data-action="card-play"][data-id="${habit}"]`, `P06 ${round.id} ${habit}`);
      if (n < round.habits.length - 1 && (await save()).completed.includes('P06')) throw new Error('P06 finished before the second card of the last round');
    }
  }
  if (!(await save()).completed.includes('P06')) throw new Error('P06 did not finish after every round');
  await shot('P06'); await next('P07');

  // 미션 4·5는 달리기 놀이(2026-12-19): 봇이 키보드로 실제로 달려서 끝낸다(runner-helper.mjs).
  await playCafeteria(page, save); steps.push('P07·P08 급식실 달리기');
  await shot('P08'); await next('P09');
  await playFieldPlan(page, save); steps.push('P09 운동장 병균 벽·새 장소 점검');
  await shot('P09'); await next('P10');
  await playFieldApply(page, save); steps.push('P10 운동장 실천 달리기');
  await page.locator('.ending-card').waitFor({ timeout: 8000 });
  await shot('P10-ending');
  await click('.story-film-certificate', 'certificate from finale');
  await page.locator('.strategy-ending.certificate').waitFor();
  const s = await save();
  if (!s.completed?.includes('P10') || s.evidence?.length !== 5) throw new Error(`incomplete record: ${JSON.stringify(s.completed)}`);
} catch (e) {
  failed = e.message.split('\n')[0];
  await page.screenshot({ path: path.join(out, `${width}x${height}-failure.png`) }).catch(() => {});
}
const result = { width, height, ok: !failed && !errors.length, failed, errors, clicks: steps.length, steps };
fs.writeFileSync(path.join(out, `flow-${width}x${height}.json`), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ width, height, ok: result.ok, failed, errors: errors.slice(0, 5), clicks: steps.length, last: steps.slice(-3) }));
await hook?.done();
await browser.close();
if (!result.ok) process.exitCode = 1;
