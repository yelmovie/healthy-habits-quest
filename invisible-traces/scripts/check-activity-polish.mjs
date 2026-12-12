// 세부 활동 점검(2026-12-01): 새 기록으로 P01~인증서까지 가면서 활동마다 세 번씩 일부러 틀린다.
// 확인하는 것: 틀린 횟수마다 안내가 달라지는지, 세 번 틀려도 끝까지 가는지, 중간에 새로고침해도 이어지는지,
//   알림 창이 조작 대상을 가리지 않는지, 그림이 늘어나거나 화면 밖으로 나가지 않는지, 콘솔 오류·404가 없는지.
// 사용: dev 서버를 띄운 뒤 PORT=<포트> OUT=<결과 폴더> node scripts/check-activity-polish.mjs [너비] [높이]
//       REDUCED=1 은 동작 줄이기, URL=<주소> 는 운영 주소.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { openGate, PACE } from './gate-helper.mjs';

const out = path.resolve(process.env.OUT || '.tmp/activity-polish-20261201/after');
fs.mkdirSync(out, { recursive: true });
const [width, height] = [Number(process.argv[2] || 1280), Number(process.argv[3] || 800)];
const tag = `${width}x${height}${process.env.REDUCED ? '-reduced' : ''}`;
const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: [`--disk-cache-dir=${out}/chrome-cache`, '--disable-breakpad', '--disable-crash-reporter', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width, height }, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' });
// 조사 수첩 카드(활동에 처음 들어갈 때 뜸)는 나오면 「조사 시작」을 눌러 닫는다.
await page.addLocatorHandler(page.locator('#modal-root .mission-brief [data-modal="close"]'), b => b.click());
const errors = [], problems = [], log = [], requested = new Set();
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); if (/20261201|audio\/sfx/.test(r.url()) && r.status() < 400) requested.add(r.url().split('/').pop()); });
page.setDefaultTimeout(15000);
const KEY = 'invisible-traces-science-save-v1';
const save = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
const visible = sel => page.locator(sel).first().isVisible();
// 닫힌 보기는 먼저 직접 살펴봐서 연다(막 눌러 통과 막기). 틀린 직후의 안내는 누른 뒤 바로 확인하고, 다음 누름 전에 한 박자 쉰다.
let lastClick = 0;
const click = async sel => { await openGate(page); const wait = PACE - (Date.now() - lastClick); if (wait > 0) await page.waitForTimeout(wait); await page.locator(sel).first().click(); lastClick = Date.now(); await page.waitForTimeout(140); };
// 작은 화면은 탭으로 나뉜다. 대상이 안 보이면 탭을 눌러 꺼낸다.
async function reveal(target, ...tabs) { if (await visible(target)) return; for (const tab of tabs) if (await visible(tab)) { await click(tab); if (await visible(target)) return; } }
const toast = () => page.evaluate(() => { const t = document.querySelector('#toast'); return t?.classList.contains('visible') ? t.textContent : ''; });
// 화면 검사: 알림이 활동의 버튼·결과 글·다음 버튼과 겹치는지, 그림이 늘어났는지, 버튼이 화면 밖으로 나갔는지.
const inspect = () => page.evaluate(() => {
  const found = [], box = el => el.getBoundingClientRect(), shown = el => { const r = box(el), s = getComputedStyle(el); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && Number(s.opacity) > .05; };
  const hit = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2;
  // 활동 칸 밖으로 잘려 안 보이는 부분은 겹침으로 세지 않고, 스크롤해서 닿는 버튼은 화면 밖으로 세지 않는다.
  const frame = document.querySelector('#page-content')?.getBoundingClientRect();
  const seen = el => { const r = box(el); return frame && el.closest('#page-content') ? { left: Math.max(r.left, frame.left), right: Math.min(r.right, frame.right), top: Math.max(r.top, frame.top), bottom: Math.min(r.bottom, frame.bottom) } : r; };
  const scrolls = el => { for (let p = el.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll/.test(s.overflowY + s.overflowX) && (p.scrollHeight > p.clientHeight + 2 || p.scrollWidth > p.clientWidth + 2)) return true; } return false; };
  const toast = document.querySelector('#toast.visible');
  if (toast && shown(toast)) for (const el of document.querySelectorAll('#page-content button, #page-content .device-result, .actionbar .btn')) if (shown(el) && hit(box(toast), seen(el))) found.push(`알림이 가림: ${el.className.toString().slice(0, 40)} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 16)}"`);
  for (const el of document.querySelectorAll('#page-content button, .actionbar button')) { if (!shown(el) || scrolls(el)) continue; const r = box(el); if (r.right > innerWidth + 2 || r.left < -2 || r.bottom > innerHeight + 2 || r.top < -2) found.push(`화면 밖: ${el.className.toString().slice(0, 40)}`); }
  for (const img of document.querySelectorAll('#page-content img')) {
    if (!shown(img)) continue;
    if (!img.naturalWidth) { if (img.complete) found.push(`그림 없음: ${img.src.split('/').pop()}`); continue; }
    const r = box(img), fit = getComputedStyle(img).objectFit, shownRatio = r.width / r.height, natural = img.naturalWidth / img.naturalHeight;
    if (fit === 'fill' && Math.abs(shownRatio / natural - 1) > .04) found.push(`그림 늘어남: ${img.src.split('/').pop()} ${natural.toFixed(2)}→${shownRatio.toFixed(2)}`);
  }
  return found;
});
let n = 0;
async function note(name, shot = false) {
  await page.waitForTimeout(260);
  const step = `${String(++n).padStart(2, '0')}-${name}`, text = await toast();
  for (const p of await inspect()) problems.push(`${step}: ${p}`);
  if (shot) await page.screenshot({ path: path.join(out, `${tag}-${step}.png`) });
  log.push({ step, toast: text, instruction: await page.evaluate(() => document.querySelector('.next-instruction')?.textContent ?? '') });
  return text;
}
// 같은 문제를 세 번 틀리면 안내가 세 가지여야 한다.
function ladder(name, texts) { if (new Set(texts).size !== 3 || texts.some(t => !t)) problems.push(`${name}: 안내가 단계마다 달라지지 않음 → ${JSON.stringify(texts)}`); }
async function predict(route, id) {
  if (!await page.locator('.predict-bar.asking').count()) { problems.push(`${route}: 해 보기 전 예상 줄이 없음`); return; }
  await click(`[data-action="zone-predict"][data-id="${id}"]`);
  if (!await page.locator('.predict-bar.chosen').count() || (await save()).predictions?.[route] !== id) problems.push(`${route}: 예상을 골라도 기록되지 않음`);
}
async function seen(route) { if (!await page.locator('.predict-bar.seen').count()) problems.push(`${route}: 끝낸 뒤 「내 예상 · 해 보니」 줄이 없음`); }
async function next(route) { await page.locator('.actionbar [data-action="next"]:not([disabled])').click(); await page.locator(`.activity-layout[data-page="${route}"]`).waitFor(); }
async function reloadOn(route) { await page.reload(); await page.locator(`.activity-layout[data-page="${route}"]`).waitFor(); if ((await save()).route !== route) problems.push(`${route}: 새로고침 뒤 다른 화면`); }
const saves = {};
let failed = '';
try {
  await page.goto(process.env.URL || `http://127.0.0.1:${process.env.PORT || 5173}/`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await click('[data-action="settings"]');
  for (const key of ['music', 'sfx', 'voice']) await page.locator(`[data-setting="${key}"]`).uncheck();
  await click('[data-modal="close"]');
  await click('[data-action="start"]');
  await page.locator('.story-film-skip').click();
  await page.locator('.map-next-cue').waitFor();
  await page.waitForTimeout(1500);
  await click('.map-next-cue');
  await page.locator('.activity-layout[data-page="P01"]').waitFor({ timeout: 20000 });
  if (await page.locator('.activity-brief').count()) problems.push('P01: 머리글에 상황 줄이 다시 생김(조사 수첩 카드·ⓘ 창과 겹침)');
  await predict('P01', 'empty');

  // P01: 빈 자리를 세 번 누른 뒤 찾는다.
  for (const site of ['classroom', 'cafeteria', 'gym']) {
    await reveal(`[data-action="discover"][data-id="${site}"]`, `[data-action="site-preview"][data-id="${site}"]`);
    const visual = page.locator(`.obs-site-visual[data-scan="${site}"]`), box = await visual.boundingBox();
    const spot = await visual.evaluate(el => [parseFloat(el.style.getPropertyValue('--hx')), parseFloat(el.style.getPropertyValue('--hy'))]);
    if (site === 'classroom') {
      const texts = [];
      for (let i = 0; i < 3; i++) { await page.mouse.click(box.x + box.width * .92, box.y + box.height * .08); texts.push(await note(`P01-miss-${i + 1}`, i === 2)); }
      ladder('P01', texts);
      if (!await page.locator('.site-scene:is(.obs-half-left, .obs-half-right)').count()) problems.push('P01: 세 번 틀려도 신호 없는 쪽이 어두워지지 않음');
    }
    for (let i = 0; i < 2; i++) { await page.mouse.click(box.x + box.width * spot[0] / 100, box.y + box.height * spot[1] / 100); await page.waitForTimeout(400); } // 처음 짚으면 밝히기만, 두 번째에 찾는다
  }
  await seen('P01'); await note('P01-done', true); await next('P02');

  // P02: 관계없는 단서를 섞어 세 번 틀린다.
  const pickSite = async site => { if (await visible(`.obs-site-tabs [data-action="site"][data-id="${site}"]`)) await click(`.obs-site-tabs [data-action="site"][data-id="${site}"]`); else { await reveal('.obs-site-picker select', '[data-action="focus"][data-id="clues"]'); await page.locator('.obs-site-picker select').selectOption(site); await page.waitForTimeout(150); } };
  const clue = id => click(`.clue-scene [data-action="clue"][data-id="${id}"]`);
  await pickSite('classroom'); await note('P02-classroom', true);
  await page.locator('.clue-scene [data-action="clue"][data-id="CL01"]').dblclick(); await page.waitForTimeout(200);
  { const picked = (await save()).clues; if (picked.length > 1 || picked.some(id => id !== 'CL01')) problems.push(`P02: 같은 단서를 연달아 두 번 누르면 단서함이 어긋남 → ${picked}`);
    for (const id of ['CL01', 'CL05', 'CL06']) if (!picked.includes(id)) await clue(id); }
  await pickSite('cafeteria'); await note('P02-cafeteria', true); await clue('CL04');
  await pickSite('gym'); await note('P02-gym', true); await clue('CL07');
  const p02 = [await note('P02-wrong-1', true)];
  await clue('CL02'); await click('[data-action="remove-clue"][data-id="CL07"]'); p02.push(await note('P02-wrong-2'));
  await pickSite('cafeteria'); await clue('CL08'); await click('[data-action="remove-clue"][data-id="CL04"]'); p02.push(await note('P02-wrong-3', true));
  ladder('P02', p02);
  await clue('CL04'); await click('[data-action="remove-clue"][data-id="CL08"]');
  await reloadOn('P02');
  await pickSite('gym'); await clue('CL03'); await click('[data-action="remove-clue"][data-id="CL06"]');
  if (!(await save()).completed.includes('P02')) throw new Error('P02 did not finish after replacing the unrelated clues');
  await note('P02-done', true); await next('P03');

  // P03: 한 단서를 세 번 잘못 잇는다. 세 번째에는 보기 두 개만 남는다.
  const link = async (c, t) => { await reveal(`[data-action="select-clue"][data-id="${c}"]`, '[data-action="focus"][data-id="sources"]'); await click(`[data-action="select-clue"][data-id="${c}"]`); await reveal(`[data-action="link-target"][data-id="${t}"]`, '[data-action="focus"][data-id="targets"]'); await click(`[data-action="link-target"][data-id="${t}"]`); };
  const p03 = [];
  for (const wrong of ['meal', 'respiratory', 'shared-environment']) { await link('CL02', wrong); p03.push(await note(`P03-wrong-${wrong}`, wrong !== 'respiratory')); }
  ladder('P03', p03);
  // 세 번째 도움은 틀린 보기 하나만 지운다(두 개를 지워 둘만 남기면 답을 좁혀 주는 셈).
  if (await page.locator('.target-card.obs-ruled-out').count() !== 1) problems.push('P03: 세 번 틀린 뒤 틀린 보기 하나만 지우지 않음');
  await click('[data-action="link-target"][data-id="contact"]');
  for (const [c, t] of [['CL03', 'contact'], ['CL01', 'shared-environment'], ['CL05', 'respiratory'], ['CL04', 'meal']]) await link(c, t);
  await note('P03-done', true); await next('P04');

  // P04: 첫 카드를 세 번 잘못 놓는다.
  const p04 = [];
  await predict('P04', 'me');
  for (const wrong of ['school', 'others', 'school']) { await click(`[data-action="impact-domain"][data-id="${wrong}"]`); p04.push(await note(`P04-wrong-${p04.length + 1}`, p04.length !== 1)); }
  ladder('P04', p04);
  if (await page.locator('.impact-domain.obs-ruled-out').count() !== 1) problems.push('P04: 세 번 틀린 뒤 그림 하나가 빠지지 않음');
  for (const d of ['self', 'others', 'school']) await click(`[data-action="impact-domain"][data-id="${d}"]`);
  await seen('P04'); await note('P04-done', true); await next('P05');

  // P05: 시작한 곳을 세 번 틀리고, 늦은 때만 세 번 고른 뒤 이른 때를 고른다.
  // 손 씻는 때 예상은 시작한 곳을 찾은 뒤에 묻는다(찾기 전에는 무엇을 묻는지 알 수 없다).
  if (await page.locator('.predict-bar.asking').count()) problems.push('P05: 시작한 곳을 찾기 전에 손 씻기 예상을 물음');
  await note('P05-enter', true);
  const p05 = [];
  for (const wrong of ['ball', 'door', 'studentB']) { await click(`[data-action="source"][data-id="${wrong}"]`); p05.push(await note(`P05-source-${wrong}`)); }
  ladder('P05 시작한 곳', p05);
  // 세 번째 도움은 틀린 물건 하나만 흐리게 지운다. 처음(정답이 홀로 빛나는 때)으로 대신 되감지 않는다.
  if ((await save()).timeline.tick === 0) problems.push('P05: 세 번 틀리면 처음으로 되감아 정답을 보여 줌');
  if (await page.locator('[data-action="source"].obs-ruled-out').count() !== 1) problems.push('P05: 세 번 틀려도 틀린 물건 하나를 지우지 않음');
  await click('[data-action="source"][data-id="book"]');
  await predict('P05', 'late');
  const late = [];
  for (const tick of ['4.5', '3.5', '2.5']) { await click(`[data-action="intervene"][data-id="${tick}"]`); late.push(await note(`P05-late-${tick}`, tick !== '3.5')); }
  ladder('P05 손 씻는 때', late);
  // 정답(가장 이른 때)을 빛내지 않는다. 남은 때가 있다는 말만 한다.
  if (await page.locator('[data-action="intervene"].next-target').count()) problems.push('P05: 늦은 때만 세 번 고르면 이른 때를 빛내 정답을 알려 줌');
  if (!/아직 눌러 보지 않은 때/.test(late.at(-1) || '')) problems.push('P05: 세 번째 도움이 남은 때를 찾게 하지 않음');
  await reloadOn('P05');
  await click('[data-action="intervene"][data-id="1.5"]');
  if (!/책에만/.test(await note('P05-done', true))) problems.push('P05: 이른 손 씻기 뒤 본 것을 되짚지 않음');
  // 결론은 학생이 고른다: 맞히기 전에는 다음 버튼이 없고, 틀린 보기마다 안내가 달라지며 3번째는 틀린 보기 하나만 흐리게 지운다.
  if (await page.locator('.actionbar [data-action="next"]').count()) problems.push('P05: 결론을 고르기 전에 다음 버튼이 나옴');
  const conc = [];
  for (const id of ['late', 'same', 'late']) { await click(`[data-action="conclude"][data-id="${id}"]`); conc.push(await note(`P05-conclude-${id}`, id === 'same')); }
  ladder('P05 결론', conc);
  if (await page.locator('[data-action="conclude"].obs-ruled-out').count() !== 1) problems.push('P05: 결론을 세 번 틀려도 틀린 보기 하나를 지우지 않음');
  await click('[data-action="conclude"][data-id="early"]');
  if (!/씻는 때에 따라/.test(await note('P05-concluded', true))) problems.push('P05: 결론을 맞힌 뒤 개념 문장이 없음');
  await seen('P05'); saves.mid = await save();
  await next('P06');

  // P06: 네 실험과 모아 보기.
  await note('P06-droplet-before', true);
  await click('.tracing-device [data-action="lab-set"][data-id="droplet"][data-value="1"]'); await page.waitForTimeout(600); await note('P06-droplet-after', true);
  await click('.lab-tabs [data-action="lab"][data-id="air"]'); await note('P06-air-before', true);
  await click('.tracing-device [data-action="lab-set"][data-id="air"][data-value="1"]'); await page.waitForTimeout(1300); await note('P06-air-after', true);
  await click('.lab-tabs [data-action="lab"][data-id="water"]');
  await click('[data-action="water"][data-id="2"]'); await note('P06-water-wrong', true);
  await click('[data-action="water"][data-id="1"]'); await note('P06-water-right');
  await click('.lab-tabs [data-action="lab"][data-id="saliva"]'); await note('P06-saliva-before', true);
  { const tool = await page.locator('.serving-tool').boundingBox(); await page.mouse.move(tool.x + tool.width / 2, tool.y + tool.height / 2); await page.mouse.down(); await page.mouse.move(tool.x + tool.width / 2, 30, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(200);
    if ((await save()).labs.values.saliva) problems.push('P06: 덜기 도구를 끌다 밖에서 놓았는데 덜어짐'); }
  await page.locator('.tracing-device [data-action="lab-set"][data-id="saliva"][data-value="1"]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  if (!(await save()).labs.values.saliva) problems.push('P06: 키보드로 내 접시를 누를 수 없음'); await note('P06-saliva-after', true);
  await click('.lab-tabs [data-action="lab"][data-id="synthesis"]');
  await click('[data-action="synthesis"][data-id="washHands"]'); await note('P06-synthesis-wrong', true);
  await click('[data-action="synthesis"][data-id="coughEtiquette"]'); await click('[data-action="synthesis"][data-id="ventilation"]');
  await note('P06-done', true); await next('P07');

  // P07·P08: 기침 예절을 고르고, 다른 칸·다른 결과를 세 번씩 고른다.
  await note('P07-enter', true);
  await click('[data-action="experiment-action"][data-id="coughEtiquette"]'); await note('P07-picked', true);
  await click('[data-action="predict"][data-id="unsure"]');
  await page.locator('.activity-layout[data-page="P08"]').waitFor();
  const zone = id => `.experiment-picture [data-action="difference"][data-id="${id}"]`;
  await page.locator(zone('left')).waitFor({ timeout: 20000 });
  await click('[data-action="auto-play"]');
  const p08 = [];
  for (const wrong of ['right', 'center', 'right']) { if (await visible(zone(wrong))) await click(zone(wrong)); else await click(zone('center')); p08.push(await note(`P08-zone-${p08.length + 1}`, p08.length === 2)); }
  ladder('P08 달라진 곳', p08);
  if (await page.locator('.experiment-zone.ruled-out').count() !== 1) problems.push('P08: 세 번 틀린 뒤 칸 하나가 빠지지 않음');
  await reloadOn('P08');
  await page.locator('[data-range="comparison"]').fill('5'); await page.locator('[data-range="comparison"]').dispatchEvent('change');
  await click(zone('left'));
  const explain = [];
  for (let i = 0; i < 3; i++) { await click('[data-action="explain"]:not([data-id="uncovered-cough-range"])'); explain.push(await note(`P08-explain-${i + 1}`, i === 0)); }
  ladder('P08 무엇이 달라졌나요', explain);
  if (await page.locator('[data-action="explain"]').count() !== 2) problems.push('P08: 세 번 틀린 뒤 보기가 두 개로 줄지 않음');
  await click('[data-action="explain"][data-id="uncovered-cough-range"]'); await click('[data-action="reflect"][data-id="unsure"]');
  await note('P08-done', true); await next('P09');

  // P09: 맞지 않는 장소 세 번, 교실을 비운 계획으로 세 번 실행한 뒤 기침 예절로 완성한다(환기 대신 인정되는 길).
  await predict('P09', 'one'); await note('P09-enter', true);
  await click('[data-action="questions"]'); await click('[data-modal="question"][data-id="Q4"]'); await note('P09-question', true); await click('[data-modal="close"]');
  const place = async (action, site) => { if (!await page.locator(`[data-action="strategy-action"][data-id="${action}"][aria-pressed="true"]`).count()) await click(`[data-action="strategy-action"][data-id="${action}"]`); await reveal(`[data-action="place"][data-id="${site}"]`, `.strategy-place-tabs [data-action="focus"][data-id="${site}"]`); await click(`[data-action="place"][data-id="${site}"]`); };
  const sites = [];
  for (let i = 0; i < 3; i++) { await place('ventilation', 'gym'); sites.push(await note(`P09-site-${i + 1}`, i === 2)); }
  ladder('P09 장소', sites);
  if (await page.locator('.strategy-zone.obs-ruled-out').count() !== 1) problems.push('P09: 세 번 틀린 뒤 놓을 수 없는 장소 하나가 흐려지지 않음');
  await click('[data-action="strategy-action"][data-id="ventilation"]');
  const plans = [];
  for (const [action, site] of [['portionFood', 'cafeteria'], ['washHands', 'gym'], ['personalItems', 'gym']]) { await place(action, site); await click('[data-action="simulate"]'); plans.push(await note(`P09-plan-${plans.length + 1}`, true)); }
  ladder('P09 계획', plans);
  await reloadOn('P09');
  await place('ventilation', 'classroom');
  if (!/에너지가 부족/.test(await note('P09-budget'))) problems.push('P09: 에너지 초과 안내가 없음');
  await click('[data-action="strategy-action"][data-id="ventilation"]');
  await place('coughEtiquette', 'classroom'); await click('[data-action="simulate"]');
  if (!/대응안 완성/.test(await note('P09-done', true))) problems.push('P09: 완성했을 때 정리 말이 없음');
  if (!(await save()).completed.includes('P09')) throw new Error('P09 did not accept cough etiquette for the classroom');
  await seen('P09'); await next('P10');

  // P10: 놓은 계획 네 가지를 차례로 실천한다. 중간에 새로고침한다.
  for (let i = 0; i < 4; i++) {
    const s = await save(), p = s.strategy.placements.find(p => !s.final.applied.includes(`${p.site}:${p.actionId}`)); if (!p) break;
    await note(`P10-${p.actionId}`, true);
    if (i === 1) await reloadOn('P10');
    await openGate(page);
    if (p.actionId === 'washHands') { for (const z of ['palm', 'back', 'fingers']) for (let k = 0; k < 3; k++) await click(`[data-action="hand-zone"][data-id="${z}"]`); await note('P10-washHands-done'); }
    else { const before = s.final.applied.length; await page.locator('.apply-device [data-action="apply"]').first().click({ clickCount: 3, delay: 30 }).catch(() => {}); await page.waitForTimeout(140); await note(`P10-${p.actionId}-applied`, true); await page.waitForTimeout(1500); if (!await toast()) problems.push(`P10 ${p.actionId}: 실천 뒤 본 것을 되짚지 않음`); if ((await save()).final.applied.length !== before + 1) problems.push(`P10 ${p.actionId}: 연타하면 한 번에 여러 계획이 적용됨`); await note(`P10-${p.actionId}-seen`); }
  }
  await page.locator('.ending-card').waitFor({ timeout: 6000 }); await note('P10-ending', true);
  // 완료 1.6초 뒤 파이널 영상이 열린다. 영상이 떠 있으면 그 안의 「조사 인증서」로, 아니면 엔딩 카드의 버튼으로 간다.
  await page.waitForTimeout(2600);
  await click(await visible('.story-film-certificate') ? '.story-film-certificate' : '[data-action="certificate"]'); await page.locator('.strategy-ending.certificate').waitFor(); await note('certificate', true);
  const done = await save(); saves.done = done;
  const ANSWERS = { library: ['book-pass', 'hand', 'shared'], group: ['all', 'share', 'care'], playground: ['before-eat', 'washHands', 'hand'], twoclass: ['cannot', 'one', 'fair'], bus: ['sleeve', 'wash', 'both'] };
  await click('[data-action="records"]');
  const ids = await page.locator('[data-modal="transfer-open"]').evaluateAll(els => els.map(e => e.dataset.id));
  if (ids.join() !== Object.keys(ANSWERS).join()) problems.push(`새 장면 문제 목록이 다름: ${ids}`);
  for (const id of ids) {
    await click(`[data-modal="transfer-open"][data-id="${id}"]`);
    const [w, a, r] = ANSWERS[id];
    await click(`[data-modal="transfer"][data-kind="where"]:not([data-id="${w}"])`); await click(`[data-modal="transfer"][data-kind="action"][data-id="${a}"]`); await click(`[data-modal="transfer"][data-kind="reason"][data-id="${r}"]`);
    await click('[data-modal="transfer-check"]');
    const miss = await page.locator('.transfer-feedback').innerText();
    await click(`[data-modal="transfer"][data-kind="where"][data-id="${w}"]`); await click('[data-modal="transfer-check"]');
    const ok = await page.locator('.transfer-feedback.ok').count();
    await note(`transfer-${id}`, true);
    if (!miss || ok !== 1) problems.push(`새 장면 ${id}: 틀린 안내 「${miss}」 · 맞힘 ${ok}`);
    await click('[data-modal="records"]');
  }
  await click('#modal-root [data-modal="close"]');
  if (!done.completed?.includes('P10') || done.evidence?.length !== 5) throw new Error(`incomplete record: ${JSON.stringify(done.completed)}`);

  // 기존 저장 두 가지(중간·전부 완료)를 넣고 열어도 기록이 그대로인지.
  for (const [name, state] of Object.entries(saves)) {
    await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, state]); await page.reload(); await page.waitForTimeout(600);
    const after = await save();
    if (JSON.stringify(after.completed) !== JSON.stringify(state.completed) || JSON.stringify(after.evidence) !== JSON.stringify(state.evidence)) problems.push(`저장 ${name}: 다시 열면 기록이 달라짐`);
  }
} catch (e) { failed = e.message.split('\n')[0]; await page.screenshot({ path: path.join(out, `${tag}-failure.png`) }).catch(() => {}); }
const result = { size: tag, ok: !failed && !errors.length && !problems.length, failed, errors, problems, newFilesRequested: [...requested].sort(), log };
fs.writeFileSync(path.join(out, `polish-${tag}.json`), JSON.stringify(result, null, 1));
console.log(JSON.stringify({ size: tag, ok: result.ok, failed, errors: errors.slice(0, 6), problems: problems.slice(0, 14), steps: log.length, files: requested.size }));
await browser.close();
if (!result.ok) process.exitCode = 1;
