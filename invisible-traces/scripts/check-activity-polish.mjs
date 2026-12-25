// 세부 활동 점검(2026-12-01): 새 기록으로 P01~인증서까지 가면서 활동마다 세 번씩 일부러 틀린다.
// 확인하는 것: 틀린 횟수마다 안내가 달라지는지, 세 번 틀려도 끝까지 가는지, 중간에 새로고침해도 이어지는지,
//   알림 창이 조작 대상을 가리지 않는지, 그림이 늘어나거나 화면 밖으로 나가지 않는지, 콘솔 오류·404가 없는지.
// 사용: dev 서버를 띄운 뒤 PORT=<포트> OUT=<결과 폴더> node scripts/check-activity-polish.mjs [너비] [높이]
//       REDUCED=1 은 동작 줄이기, URL=<주소> 는 운영 주소.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { openGate, PACE } from './gate-helper.mjs';
import { playCafeteria, playFieldPlan, playFieldApply, playClueRun } from './runner-helper.mjs';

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
  if (toast && shown(toast)) for (const el of document.querySelectorAll('#page-content button, #page-content .device-result, .actionbar .btn, .activity-status .progress-pips')) if (shown(el) && hit(box(toast), seen(el))) found.push(`알림이 가림: ${el.className.toString().slice(0, 40)} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 16)}"`);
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
async function next(route) {
  await page.locator('.actionbar [data-action="next"]:not([disabled])').click();
  // 미션의 마지막 화면이면 지도로 돌아간다. 지도의 다음 미션 단추로 이어 간다.
  const target = page.locator(`.activity-layout[data-page="${route}"]`), cue = page.locator('.map-next-cue');
  await target.or(cue).first().waitFor();
  if (await cue.isVisible()) { await page.waitForTimeout(1500); await click('.map-next-cue'); }
  await target.waitFor({ timeout: 20000 });
}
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
  // 2026-12-22: 먼저 현장 단서 달리기로 방울 여덟 개를 모으고, 단서 카드를 눌러(또는 끌어) 단서함에 넣는다.
  await playClueRun(page, save); await note('P02-sort', true);
  const clue = id => click(`.photo-card[data-id="${id}"]`);
  await page.locator('.photo-card[data-id="CL01"]').dblclick(); await page.waitForTimeout(200);
  { const picked = (await save()).clues; if (picked.length > 1 || picked.some(id => id !== 'CL01')) problems.push(`P02: 같은 단서를 연달아 두 번 누르면 단서함이 어긋남 → ${picked}`);
    for (const id of ['CL01', 'CL05', 'CL06']) if (!picked.includes(id)) await clue(id); }
  await clue('CL04'); await clue('CL07');
  const p02 = [await note('P02-wrong-1', true)];
  await clue('CL02'); await click('[data-action="remove-clue"][data-id="CL07"]'); p02.push(await note('P02-wrong-2'));
  await clue('CL08'); await click('[data-action="remove-clue"][data-id="CL04"]'); p02.push(await note('P02-wrong-3', true));
  ladder('P02', p02);
  await clue('CL04'); await click('[data-action="remove-clue"][data-id="CL08"]');
  await reloadOn('P02');
  await clue('CL03'); await click('[data-action="remove-clue"][data-id="CL06"]');
  if (!(await save()).completed.includes('P02')) throw new Error('P02 did not finish after replacing the unrelated clues');
  await note('P02-done', true); await next('P03');

  // P03: 한 단서를 세 번 잘못 잇는다. 세 번째에는 보기 두 개만 남는다.
  const link = async (c, t) => { await reveal(`[data-action="select-clue"][data-id="${c}"]`, '[data-action="focus"][data-id="sources"]'); await click(`[data-action="select-clue"][data-id="${c}"]`); await reveal(`[data-action="link-target"][data-id="${t}"]`, '[data-action="focus"][data-id="targets"]'); await click(`[data-action="link-target"][data-id="${t}"]`); };
  const p03 = [];
  for (const wrong of ['meal', 'respiratory', 'shared-environment']) { await link('CL02', wrong); p03.push(await note(`P03-wrong-${wrong}`, wrong !== 'respiratory')); }
  ladder('P03', p03);
  // 세 번째 도움은 틀린 보기 하나만 지운다(두 개를 지워 둘만 남기면 답을 좁혀 주는 셈).
  if (await page.locator('.path-card.obs-ruled-out').count() !== 1) problems.push('P03: 세 번 틀린 뒤 틀린 보기 하나만 지우지 않음');
  await click('[data-action="link-target"][data-id="contact"]');
  for (const [c, t] of [['CL03', 'contact'], ['CL01', 'shared-environment'], ['CL05', 'respiratory'], ['CL04', 'meal']]) await link(c, t);
  await note('P03-done', true); await next('P04');

  // P04: 첫 카드를 세 번 잘못 놓는다.
  const p04 = [];
  await predict('P04', 'me');
  for (const wrong of ['school', 'others', 'school']) { await click(`[data-action="impact-domain"][data-id="${wrong}"]`); p04.push(await note(`P04-wrong-${p04.length + 1}`, p04.length !== 1)); }
  ladder('P04', p04);
  if (await page.locator('.who-card.obs-ruled-out').count() !== 1) problems.push('P04: 세 번 틀린 뒤 그림 하나가 빠지지 않음');
  for (const d of ['self', 'others', 'school']) await click(`[data-action="impact-domain"][data-id="${d}"]`);
  await seen('P04'); await note('P04-done', true); await next('P05');

  // 미션 3. P05(2026-12-25 길 끊기): 습관 그림 하나를 틀린 길에 세 번 놓은 뒤 다섯 길을 막는다.
  // 옛 미션 3 점검(되감기·손 씻는 때 예상과 안내·결론 고르기)은 2026-12-18 활동이 카드 놀이로 바뀌어 뺐다.
  await note('P05-enter', true);
  await click('[data-action="card-match"][data-id="cough"]');
  if ((await save()).cards.matched.length) problems.push('P05: 습관 그림을 고르기 전에 길이 막힘');
  await click('[data-action="card-flip"][data-id="coughEtiquette"]');
  const p05 = [];
  // 그림이 먼저, 말은 그 뒤(2026-12-25): 놓은 직후에는 말이 없고, 흔적이 다 간 뒤에 나온다.
  const afterTrace = async () => { if (!process.env.REDUCED && await toast()) problems.push('P05: 흔적이 다 가기 전에 말이 먼저 나옴'); await page.waitForSelector('#toast.visible', { timeout: 5000 }).catch(() => problems.push('P05: 흔적이 다 간 뒤에도 말이 없음')); };
  for (const wrong of ['closed', 'ball', 'cup']) { await click(`[data-action="card-match"][data-id="${wrong}"]`); await afterTrace(); p05.push(await note(`P05-wrong-${wrong}`, wrong !== 'ball')); }
  ladder('P05 길 끊기', p05);
  if (await page.locator('.road-lane.missed[data-id="cup"] .road-stop').count() !== 1 || !await page.locator('.road-bottom .stone.run').count()) problems.push('P05: 못 막은 길로 흔적이 어디까지 갔는지 보이지 않음');
  // 세 번째 도움은 틀린 길 하나만 흐리게 지운다. 맞는 길을 지우거나 대신 막아 주지 않는다.
  if (await page.locator('.scene-card.obs-ruled-out').count() !== 1) problems.push('P05: 세 번 틀려도 틀린 길 하나를 지우지 않음');
  if (await page.locator('.scene-card.obs-ruled-out[data-id="cough"]').count() || (await save()).cards.matched.length) problems.push('P05: 세 번 틀리면 맞는 길을 지우거나 대신 막아 줌');
  await click('[data-action="card-match"][data-id="cough"]'); await afterTrace();
  if (!await note('P05-match-cough', true)) problems.push('P05: 길을 막은 뒤 왜 막히는지 되짚지 않음');
  await click('[data-action="card-flip"][data-id="ventilation"]'); await click('[data-action="card-match"][data-id="closed"]');
  await reloadOn('P05');
  if ((await save()).cards.matched.join() !== 'cough,closed' || await page.locator('.scene-card.paired').count() !== 2) problems.push('P05: 새로고침 뒤 막은 길이 그대로가 아님');
  if (await page.locator('.actionbar [data-action="next"]').count()) problems.push('P05: 다섯 길을 다 막기 전에 다음 버튼이 나옴');
  for (const [habit, scene] of [['washHands', 'ball'], ['personalItems', 'cup'], ['portionFood', 'food']]) { await click(`[data-action="card-flip"][data-id="${habit}"]`); await click(`[data-action="card-match"][data-id="${scene}"]`); }
  if (!await page.locator('.cards-activity.is-done .cards-learned').count()) problems.push('P05: 다 막은 뒤 알아본 개념 한 줄이 없음');
  await note('P05-done', true); saves.mid = await save();
  await next('P06');

  // P06: 더미를 뒤집기 전에는 카드를 받지 않는다. 첫 상황에 틀린 카드를 세 번 낸 뒤 네 상황을 모두 푼다.
  // 옛 미션 3 점검(실험 탭·맑은 물 고르기·덜기 도구 끌기·모아 보기)은 2026-12-18 활동이 카드 놀이로 바뀌어 뺐다.
  await note('P06-enter', true);
  await click('[data-action="card-play"][data-id="personalItems"]');
  if ((await save()).cards.played.length) problems.push('P06: 더미를 뒤집기 전에 낸 카드를 받음');
  await click('[data-action="deck-flip"]'); await note('P06-recorder', true);
  const p06 = [];
  for (const wrong of ['washHands', 'coughEtiquette', 'ventilation']) { await click(`[data-action="card-play"][data-id="${wrong}"]`); p06.push(await note(`P06-wrong-${wrong}`, wrong !== 'coughEtiquette')); }
  ladder('P06 카드 내기', p06);
  if (await page.locator('.habit-card.obs-ruled-out').count() !== 1) problems.push('P06: 세 번 틀려도 틀린 습관 카드 한 장을 지우지 않음');
  if (await page.locator('.habit-card.obs-ruled-out[data-id="personalItems"]').count() || (await save()).cards.played.length) problems.push('P06: 세 번 틀리면 낼 카드를 지우거나 대신 내 줌');
  await click('[data-action="card-play"][data-id="personalItems"]');
  if (!await note('P06-recorder-done', true)) problems.push('P06: 맞게 낸 뒤 왜 그 카드인지 되짚지 않음');
  await click('[data-action="deck-flip"]'); await page.waitForTimeout(PACE);
  await page.locator('[data-action="card-play"][data-id="portionFood"]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  if (!(await save()).cards.played.includes('party:portionFood')) problems.push('P06: 키보드로 습관 카드를 낼 수 없음');
  await click('[data-action="deck-flip"]'); await click('[data-action="card-play"][data-id="washHands"]');
  await click('[data-action="deck-flip"]'); await note('P06-closed-cough', true);
  await click('[data-action="card-play"][data-id="coughEtiquette"]');
  if ((await save()).completed.includes('P06')) problems.push('P06: 마지막 상황은 두 장을 내야 하는데 한 장으로 끝남');
  await click('[data-action="card-play"][data-id="ventilation"]');
  await note('P06-done', true); await next('P07');

  // P07~P10은 달리기 놀이(2026-12-19)라 봇이 달려서 끝낸다. 자세한 규칙은 check-runner.mjs가 보고, 여기서는 장면마다 겹침·잘림·예상 줄을 본다.
  const see = name => note(name, true);
  await playCafeteria(page, save, see); await next('P09'); await predict('P09', 'one');
  await playFieldPlan(page, save, see); await seen('P09'); await next('P10');
  await playFieldApply(page, save, see);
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
