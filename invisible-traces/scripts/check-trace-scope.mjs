// 2026-12-22: 모형 안내 한 줄·「같은 길」 비교·기록 범위 확인창을 안드로이드 태블릿(터치) 크기에서 본다.
// 잘림(아래 막대·확인창), 연타(두 번 톡톡), 뒤로 가기, 끌기 대신 누르기를 실제 손가락 입력으로 확인한다.
// 사용: dev 서버를 띄운 뒤 URL=<주소> OUT=<결과 폴더> node scripts/check-trace-scope.mjs [너비] [높이]
//       BASELINE=1 은 고치기 전 빌드(운영 등)에서 아래 막대 높이만 잰다.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { touchCheck } from './runner-helper.mjs';

const OUT = path.resolve(process.env.OUT || '../.tmp/trace-scope'), [W, H] = [Number(process.argv[2] || 1280), Number(process.argv[3] || 800)];
const baseline = process.env.BASELINE === '1';
fs.mkdirSync(OUT, { recursive: true });
const KEY = 'invisible-traces-science-save-v1';
// 화면마다 심을 기록을 소스에서 만든다(check-one-screen.mjs 와 같은 방식).
const seedSrc = `
import('./src/simulation/model.ts').then(async m => { const g = await import('./src/game/school-map.ts');
  const seed = (n, large) => { const s = m.fixtureFor(Math.min(5, Math.ceil(n / 2) + (n % 2 === 0 ? 1 : 0)), { sound: false, reduced: true, large });
    if (n === 8) s.experiment = { ...s.experiment, action: 'washHands', prediction: 'fewer', tick: 5, pinned: '', explanation: '', reflection: '' };
    if (n === 10) { s.strategy = { asked: [], placements: [{ site: 'classroom', actionId: 'ventilation' }, { site: 'cafeteria', actionId: 'portionFood' }, { site: 'gym', actionId: 'washHands' }], simulated: true }; s.checks = { book: 1, air: 1, cough: 1, bottle: 1, berry: 1, stew: 1 }; }
    m.derive(s); s.route = s.lastRoute = 'P' + String(n).padStart(2, '0'); return s; };
  const mid = m.fixtureFor(5, { sound: false, reduced: true }); mid.experiment = { ...mid.experiment, action: 'washHands', prediction: 'fewer', tick: 5, pinned: '', explanation: '', reflection: '' }; m.derive(mid); mid.route = mid.lastRoute = 'P08';
  const [done4, done4L] = [false, true].map(large => { const s = m.fixtureFor(5, { sound: false, reduced: true, large }); s.route = s.lastRoute = 'P08'; return s; });
  const map = m.fixtureFor(5, { sound: false, reduced: true }); map.route = 'C01';
  const p02 = m.fixtureFor(2, { sound: false, reduced: true }); p02.clues = ['CL01']; m.derive(p02); p02.route = p02.lastRoute = 'P02';
  const p07 = m.fixtureFor(4, { sound: false, reduced: true }); p07.route = p07.lastRoute = 'P07';
  const { DATA } = await import('./src/data/game.ts'), map3 = m.fixtureFor(4, { sound: false, reduced: true }); map3.route = map3.lastRoute = 'C01';
  console.log(JSON.stringify({ map3, pairs: DATA.p05.pairs.map(x => [x.habit, x.id]), rounds: DATA.p06.rounds.map(x => x.habits), notice: g.TRACE_NOTICE, pages: [false, true].map(large => Array.from({ length: 10 }, (_, i) => seed(i + 1, large))), mid, done4, done4L, map, p02, p07 })); });`;
// npx tsx 는 임시 폴더에 소켓을 만들어 exFAT(외장 SSD) 임시 폴더에서는 실패한다. node --import tsx 로 부른다.
const F = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', '-e', seedSrc], { encoding: 'utf8', maxBuffer: 64e6 }));
if (F.mid.evidence.includes('E4') || !F.done4.evidence.includes('E4')) throw new Error('심은 기록이 기대와 다름(미션 4 도중·마친 뒤)');

const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', `--disk-cache-dir=${OUT}/cache`, '--disable-breakpad', '--disable-crash-reporter'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, reducedMotion: 'reduce',
  userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' });
const page = await ctx.newPage();
page.setDefaultTimeout(12000);
const errors = [], issues = [], notes = {};
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
const bad = (where, what) => issues.push(`${where}: ${what}`);
const save = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
const shot = name => page.screenshot({ path: path.join(OUT, `${W}x${H}-${name}.png`) });
const closeBrief = async () => { const b = page.locator('#modal-root .mission-brief [data-modal="close"]'); if (await b.isVisible().catch(() => false)) { await b.tap(); await page.waitForTimeout(250); } };
async function seed(state, wait = '.page-content') {
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify(state)]);
  await page.goto(process.env.URL); // 새로 열어 history 칸을 하나로 되돌린다
  await page.locator(wait).first().waitFor();
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.waitForTimeout(350); await closeBrief();
}
const tapAt = async (sel, times = 1, gap = 70) => { const b = await page.locator(sel).first().boundingBox(); if (!b) throw new Error(`화면에 없음: ${sel}`); for (let i = 0; i < times; i++) { await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); if (i < times - 1) await page.waitForTimeout(gap); } };
const modalOpen = () => page.evaluate(() => ({ count: document.querySelectorAll('#modal-root .modal').length, inert: !!document.querySelector('#app')?.inert, scope: !!document.querySelector('#modal-root .record-scope') }));
const pageNow = () => page.evaluate(() => document.querySelector('.activity-layout')?.dataset.page ?? (document.querySelector('.map-place') ? 'C01' : 'C00'));

// 아래 막대: 안내 한 줄이 막대 안에 온전히 있고, 단추가 화면 밖으로 나가거나 겹치지 않는다.
function barAudit(notice) {
  const out = [], bar = document.querySelector('.activity-layout .actionbar'), status = bar?.querySelector('.activity-status'), line = bar?.querySelector('.trace-model-line');
  if (!bar || !bar.getClientRects().length) return { skip: true, out };
  const r = el => el.getBoundingClientRect(), inside = (a, b, pad = 2) => a.left >= b.left - pad && a.right <= b.right + pad && a.top >= b.top - pad && a.bottom <= b.bottom + pad;
  const overlap = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
  const br = r(bar), view = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  if (!inside(br, view)) out.push(`아래 막대가 화면 밖 ${Math.round(br.left)},${Math.round(br.top)},${Math.round(br.right)},${Math.round(br.bottom)}`);
  if (document.documentElement.scrollWidth > innerWidth + 2) out.push(`가로 넘침 ${document.documentElement.scrollWidth}`);
  for (const b of bar.querySelectorAll('button')) { const x = r(b); if (!x.width) continue; if (!inside(x, view)) out.push(`단추 잘림: ${b.textContent.trim() || b.getAttribute('aria-label')}`); if (x.width < 44 || x.height < 44) out.push(`작은 단추 ${Math.round(x.width)}x${Math.round(x.height)}: ${b.getAttribute('aria-label') || b.textContent.trim()}`); }
  // 2026-12-22: 한 줄은 형광 흔적이 나오는 P01·P08에만 붙는다. 다른 활동에는 없어야 한다.
  const want = notice !== null && ['P01', 'P08'].includes(document.querySelector('.activity-layout')?.dataset.page);
  if (notice !== null && !want && line) out.push('흔적이 없는 활동에 안내 한 줄이 붙음');
  if (want) {
    if (!line) out.push('모형 안내 한 줄이 없음');
    else {
      const lr = r(line), cs = getComputedStyle(line);
      if (line.textContent !== notice) out.push(`안내 문구가 다름: ${line.textContent}`);
      if (cs.display === 'none' || cs.visibility === 'hidden' || !lr.width) out.push('안내 한 줄이 안 보임');
      if (!inside(lr, r(status))) out.push('안내 한 줄이 안내 칸 밖으로 나감');
      if (!inside(lr, view)) out.push('안내 한 줄이 화면 밖으로 나감');
      if (line.scrollWidth > line.clientWidth + 1 || line.scrollHeight > line.clientHeight + 1) out.push('안내 한 줄 글자가 잘림');
      if (parseFloat(cs.fontSize) < 14) out.push(`안내 글자가 작음 ${cs.fontSize}`);
      for (const other of [...status.children].filter(x => x !== line && r(x).width)) if (overlap(lr, r(other))) out.push(`안내 한 줄이 ${other.className} 와 겹침`);
      for (const b of bar.querySelectorAll(':scope > button')) if (r(b).width && overlap(r(status), r(b))) out.push('안내 칸이 단추와 겹침');
    }
  }
  return { out, height: Math.round(br.height), content: Math.round(document.querySelector('#page-content')?.getBoundingClientRect().height ?? 0) };
}
// 확인창: 화면 안에 있고, 단추가 잘리지 않으며, 글이 창 밖으로 넘치지 않는다.
function modalAudit() {
  const out = [], modal = document.querySelector('#modal-root .modal');
  if (!modal) return ['확인창이 없음'];
  const m = modal.getBoundingClientRect();
  if (m.left < -1 || m.top < -1 || m.right > innerWidth + 1 || m.bottom > innerHeight + 1) out.push(`확인창이 화면 밖 ${Math.round(m.top)}~${Math.round(m.bottom)} / ${innerHeight}`);
  if (modal.scrollHeight > modal.clientHeight + 2 && !/auto|scroll/.test(getComputedStyle(modal).overflowY)) out.push('확인창 글이 넘치는데 밀어 볼 수 없음');
  for (const b of modal.querySelectorAll('button')) { const x = b.getBoundingClientRect(); if (!x.width) continue;
    if (x.left < m.left - 1 || x.right > m.right + 1 || x.top < 0 || x.bottom > innerHeight) out.push(`확인창 단추 잘림: ${b.textContent.trim()}`);
    if (x.height < 44 || x.width < 44) out.push(`확인창 단추가 작음: ${b.textContent.trim()} ${Math.round(x.width)}x${Math.round(x.height)}`);
    if (b.scrollWidth > b.clientWidth + 1) out.push(`확인창 단추 글자 잘림: ${b.textContent.trim()}`); }
  for (const el of modal.querySelectorAll('.record-scope dt, .record-scope dd')) { const x = el.getBoundingClientRect(); if (x.left < m.left - 1 || x.right > m.right + 1) out.push(`기록 범위 글이 창 밖: ${el.textContent.slice(0, 20)}`); if (el.scrollWidth > el.clientWidth + 1) out.push(`기록 범위 글자 잘림: ${el.textContent.slice(0, 20)}`); }
  return out;
}
const scopeText = () => page.evaluate(() => [...document.querySelectorAll('#modal-root .record-scope > div')].map(d => d.textContent));

await page.goto(process.env.URL);
let m; // 확인창 상태
// 단계 하나가 멈춰도 다음 단계는 이어서 본다.
const step = async (name, run) => { try { await run(); } catch (e) { bad(name, `멈춤: ${e.message.split('\n')[0]}`); notes[`${name} 멈춘 화면`] = await page.evaluate(() => ({ page: document.querySelector('.activity-layout')?.dataset.page ?? '', modal: document.querySelector('#modal-root')?.textContent.slice(0, 80) ?? '' })).catch(() => ''); await shot(`failure-${name.replace(/[^0-9a-z]/gi, '') || 'x'}`).catch(() => {}); } };
// 1) P01~P10 아래 막대(보통 글자·큰 글자). 한 줄은 P01·P08에만.
const step1 = () => step('step1', async () => {
  notes.bars = {};
  for (const [li, large] of [false, true].entries()) for (const s of F.pages[li]) {
    await seed(s);
    const a = await page.evaluate(barAudit, baseline ? null : F.notice), tag = `${s.route}${large ? ' 큰 글자' : ''}`;
    if (a.skip) { notes.bars[tag] = 'no bar'; continue; }
    notes.bars[tag] = [a.height, a.content];
    a.out.forEach(x => bad(tag, x));
    if (!large && ['P01', 'P03', 'P06', 'P08'].includes(s.route)) await shot(`bar-${s.route}`);
  }
});
// 2) 알림이 뜨면 안내 한 줄은 그 자리에서 비켜 준다
const step2 = () => step('step2', async () => {
    await seed(F.pages[0][0]);
    await page.evaluate(() => { const t = document.querySelector('#toast'); t.textContent = '알림 시험'; t.className = 'visible'; });
    // 진행 점·흰 칸까지 칸째 접혀야 알림 옆으로 삐져나오지 않는다.
    if (await page.evaluate(() => getComputedStyle(document.querySelector('.activity-status')).visibility) !== 'hidden') bad('알림', '알림이 떠도 안내 칸이 겹쳐 보임');
    await page.evaluate(() => document.querySelector('#toast').removeAttribute('class'));
});
// 3) 미션 4 비교: 같은 길, 습관 하나만
const step3 = () => step('step3', async () => {
    await seed(F.mid);
    const labels = await page.evaluate(() => [...document.querySelectorAll('.activity-layout span')].filter(x => x.textContent.startsWith('같은 길')).map(x => ({ t: x.textContent, clip: x.scrollWidth > x.clientWidth + 1, r: x.getBoundingClientRect().right, w: innerWidth })));
    if (labels.length !== 2) bad('비교', `「같은 길」 줄이 ${labels.length}개`);
    labels.forEach(l => { if (l.clip || l.r > l.w) bad('비교', `줄 잘림: ${l.t}`); });
    if (labels[1] && !labels[1].t.includes('손 씻기만')) bad('비교', `바꾼 습관 표시가 다름: ${labels[1].t}`);
    await shot('p08-compare');
});
// 4) 미션 4를 마친 뒤의 「다른 습관으로 해 보기」(2026-12-24부터 마치기 전에는 없다): 두 번 톡톡 눌러도 창은 하나, 두 번째 누름이 「다시 실험」을 대신 누르지 않는다
const step4 = () => step('step4', async () => {
    await seed(F.done4);
    const before = JSON.stringify(await save());
    await tapAt('[data-action="re-experiment"]', 2); await page.waitForTimeout(450);
    m = await modalOpen();
    if (m.count !== 1 || !m.scope) bad('행동 바꾸기 연타', `확인창 ${m.count}개, 범위 표시 ${m.scope}`);
    if (await pageNow() !== 'P08') bad('행동 바꾸기 연타', `두 번째 누름이 확인까지 눌러 ${await pageNow()} 로 넘어감`);
    (await page.evaluate(modalAudit)).forEach(x => bad('행동 바꾸기 확인창', x));
    notes.midScope = await scopeText();
    if (!/바꿀 습관, 내 예상, 1번·2번 달리기/.test(notes.midScope[0] ?? '') || !/지금까지 한 연구 기록/.test(notes.midScope[1] ?? '')) bad('행동 바꾸기 확인창', `범위 글이 다름: ${notes.midScope}`);
    await shot('modal-re-experiment');
    await tapAt('#modal-root [data-modal="close"]'); await page.waitForTimeout(250);
    m = await modalOpen();
    if (m.count || m.inert) bad('취소', '확인창이 안 닫히거나 화면이 잠김');
    if (JSON.stringify(await save()) !== before || await pageNow() !== 'P08') bad('취소', '취소했는데 기록이나 화면이 바뀜');
});
// 5) 뒤로 가기: 확인창이 떠 있을 때 누르면 창이 닫히고 기록은 그대로
const step5 = () => step('step5', async () => {
    await tapAt('[data-action="re-experiment"]'); await page.waitForTimeout(300);
    await page.goBack().catch(() => {}); await page.waitForTimeout(500);
    m = await modalOpen(); notes.backFromModal = await pageNow();
    if (m.count || m.inert) bad('뒤로', '뒤로 가기 뒤에 확인창이 남거나 화면이 잠김');
    if (!['P08', 'C01'].includes(notes.backFromModal)) bad('뒤로', `엉뚱한 화면 ${notes.backFromModal}`);
    const afterBack = await save();
    if (afterBack.experiment?.action !== 'washHands' || afterBack.experiment?.tick !== 5) bad('뒤로', '뒤로 가기로 실험 기록이 바뀜');
});
// 6) 「다시 실험」 두 번 톡톡: 한 번만 넘어간다
const step6 = () => step('step6', async () => {
    await seed(F.done4);
    await tapAt('[data-action="re-experiment"]'); await page.waitForTimeout(450);
    await tapAt('#modal-root [data-modal="confirm-re-experiment"]', 2); await page.waitForTimeout(600); await closeBrief();
    m = await modalOpen();
    if (await pageNow() !== 'P07' || m.count || m.inert) bad('다시 실험 연타', `화면 ${await pageNow()}, 창 ${m.count}, 잠김 ${m.inert}`);
});
// 7) 미션 4를 마친 뒤: 되돌아보기까지 한 화면에 들어오고 「행동 바꾸기」가 가려지지 않는다(큰 글자는 밀어 볼 수 있으면 된다)
const step7 = () => step('step7', async () => {
    const resultFit = () => page.evaluate(() => { const rr = document.querySelector('.run-result'), x = document.querySelector('[data-action="re-experiment"]'), r = x.getBoundingClientRect();
      return { hit: x.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)), topCut: Math.round(rr.getBoundingClientRect().top - rr.firstElementChild.getBoundingClientRect().top), over: rr.scrollHeight - rr.clientHeight }; });
    await seed(F.done4L); notes.p08DoneLarge = await resultFit();
    if (!notes.p08DoneLarge.hit || notes.p08DoneLarge.topCut > 1) bad('미션 4 마친 화면(큰 글자)', `「행동 바꾸기」 가림 또는 위쪽 잘림 ${JSON.stringify(notes.p08DoneLarge)}`);
    // 본편은 그대로 두고 연습으로 넘어간다
    await seed(F.done4); notes.p08Done = await resultFit();
    if (!notes.p08Done.hit) bad('미션 4 마친 화면', '「행동 바꾸기」가 가려져 바로 누를 수 없음');
    if (notes.p08Done.topCut > 1) bad('미션 4 마친 화면', `위쪽 줄이 ${notes.p08Done.topCut}px 잘림`);
    if (notes.p08Done.over > 1) bad('미션 4 마친 화면', `한 화면에 안 들어옴(${notes.p08Done.over}px 넘침)`);
    await shot('p08-done');
    const main = JSON.stringify(await save());
    await tapAt('[data-action="re-experiment"]'); await page.waitForTimeout(450);
    (await page.evaluate(modalAudit)).forEach(x => bad('마친 뒤 확인창', x));
    notes.doneScope = await scopeText();
    if (!/연습 기록/.test(notes.doneScope[0] ?? '') || !/지금까지 한 연구 기록.*달리기 기록 포함/.test(notes.doneScope[1] ?? '')) bad('마친 뒤 확인창', `범위 글이 다름: ${notes.doneScope}`);
    await shot('modal-re-experiment-practice');
    await tapAt('#modal-root [data-modal="confirm-re-experiment"]'); await page.waitForTimeout(500);
    notes.practiceToast = await page.evaluate(() => document.querySelector('#toast.visible')?.textContent ?? '');
    await closeBrief();
    if (await pageNow() !== 'P07') bad('연습', `화면 ${await pageNow()}`);
    if (!await page.getByText('연습 끝내기').count()) bad('연습', '연습 표시(연습 끝내기)가 없음');
    if (!/원래 기록은 그대로/.test(notes.practiceToast)) bad('연습', `범위 알림이 없음: ${notes.practiceToast}`);
    if (JSON.stringify(await save()) !== main) bad('연습', '연습으로 넘어갔는데 본편 저장이 바뀜');
    await shot('practice-p07');
});
// 8) 지도에서 끝낸 미션 다시 하기 · 새 연구 시작 확인창
const step8 = () => step('step8', async () => {
    await seed(F.map, '#pixel-map');
    // 지도의 장소 단추는 화면 낭독용(보이는 메달은 캔버스가 그린다). 같은 단추를 눌러 끝낸 미션 1을 연다.
    await page.evaluate(() => document.querySelector('.map-place[data-id="1"]').click()); await page.waitForTimeout(450);
    m = await modalOpen();
    if (m.count !== 1 || !m.scope) bad('미션 다시 하기', `확인창 ${m.count}개, 범위 표시 ${m.scope}`);
    else { (await page.evaluate(modalAudit)).forEach(x => bad('미션 다시 하기 확인창', x)); notes.replayScope = await scopeText(); await shot('modal-replay'); await tapAt('#modal-root [data-modal="close"]'); await page.waitForTimeout(250); }
    await page.locator('#modal-root .modal').waitFor({ state: 'detached' });
    await page.locator('[data-action="settings"]').first().tap(); await page.locator('#modal-root [data-modal="reset"]').waitFor();
    await tapAt('#modal-root [data-modal="reset"]', 2); await page.waitForTimeout(450);
    m = await modalOpen();
    if (m.count !== 1 || !m.scope) bad('새 연구', `확인창 ${m.count}개, 범위 표시 ${m.scope}`);
    if ((await save()).evidence?.length !== 4) bad('새 연구 연타', '두 번째 누름이 기록 지우기까지 눌러 버림');
    (await page.evaluate(modalAudit)).forEach(x => bad('새 연구 확인창', x));
    notes.resetScope = await scopeText(); await shot('modal-reset');
    await tapAt('#modal-root [data-modal="close"]'); await page.waitForTimeout(250);
    if ((await save()).evidence?.length !== 4) bad('새 연구 취소', '취소했는데 기록이 지워짐');
});
// 9) 뒤로 가기: 활동 → 지도 → 첫 화면
const step9 = () => step('step9', async () => {
    await seed(F.pages[0][2]);
    await page.touchscreen.tap(W / 2, 40); // 머리글 빈 곳. 첫 손길에 아래 history 칸이 깔린다
    await page.goBack().catch(() => {}); await page.waitForTimeout(500); const back1 = await pageNow();
    await page.goBack().catch(() => {}); await page.waitForTimeout(500); const back2 = await pageNow();
    notes.back = [back1, back2];
    if (back1 !== 'C01' || back2 !== 'C00') bad('뒤로', `활동→${back1}→${back2} (지도→첫 화면이어야 함)`);
});
// 10) 끌기 대신 누르기: 단서 카드를 눌러 단서함에 넣는다
const step10 = () => step('step10', async () => {
    await seed(F.p02);
    for (const id of ['CL05', 'CL04', 'CL02', 'CL03']) for (let i = 0; i < 2 && !(await save()).clues.includes(id); i++) { await page.locator(`.photo-card[data-id="${id}"]`).tap(); await page.waitForTimeout(300); }
    const tapped = await save(); notes.tapClues = tapped.clues;
    if (tapped.clues?.length !== 5 || !tapped.completed?.includes('P02')) bad('누르기 대체', `끌지 않고 누르기만으로 단서 5개를 못 넣음: ${tapped.clues}`);
});
// 11) 달리기 놀이: 화면 단추(◀ ▶ 점프)로 움직인다
const step11 = () => step('step11', async () => {
    await seed(F.p07, '[data-runner] canvas[data-x]');
    notes.runnerTouch = await touchCheck(page);
    if (!(notes.runnerTouch.moved > 0) || !notes.runnerTouch.btnJump) bad('누르기 대체', `달리기 단추가 안 먹음: ${JSON.stringify(notes.runnerTouch)}`);
    if (notes.runnerTouch.sizes.some(x => x < 44)) bad('달리기 단추', `작음 ${notes.runnerTouch.sizes}`);
});
// 12) 연습을 하다가 아직 안 끝낸 다음 미션으로 넘어가면, 거기서 한 일은 원래 기록에 저장된다(2026-12-24)
const step12 = () => step('step12', async () => {
    await seed(F.map3, '#pixel-map');
    const place = async (n, route) => { await page.evaluate(n => document.querySelector(`.map-place[data-id="${n}"]`).click(), n); const ok = page.locator('#modal-root [data-modal="replay"]'); if (route === 'P05') await ok.tap(); await page.locator(`.activity-layout[data-page="${route}"]`).waitFor(); await page.waitForTimeout(400); await closeBrief(); };
    const press = async sel => { await page.locator(sel).first().tap(); await page.waitForTimeout(560); };
    await place(3, 'P05'); const kept = JSON.stringify(await save());
    for (const [habit, id] of F.pairs) { await press(`[data-action="card-flip"][data-id="${habit}"]`); await press(`[data-action="card-match"][data-id="${id}"]`); }
    await press('.actionbar [data-action="next"]'); await page.locator('.activity-layout[data-page="P06"]').waitFor(); await closeBrief();
    for (const habits of F.rounds) { await press('[data-action="deck-flip"]'); for (const h of habits) await press(`[data-action="card-play"][data-id="${h}"]`); }
    if (JSON.stringify(await save()) === kept) bad('연습', '미션 3을 다시 해냈는데 「다시 해냄」이 안 더해짐');
    await press('.actionbar [data-action="next"]'); await page.locator('#pixel-map').waitFor(); await page.waitForTimeout(500);
    await place(4, 'P07'); const now = await save();
    if (now.lastRoute !== 'P07' || await page.getByText('연습 끝내기').count()) bad('연습 뒤 다음 미션', `원래 기록으로 돌아오지 않아 저장되지 않음(마지막 화면 ${now.lastRoute})`);
    if (now.completed?.length !== 6) bad('연습 뒤 다음 미션', `원래 기록이 바뀜 ${now.completed}`);
});
await step1();
if (!baseline) for (const run of [step2, step3, step4, step5, step6, step7, step8, step9, step10, step11, step12]) await run();
const result = { size: `${W}x${H}`, baseline, ok: !issues.length && !errors.length, issues, errors: errors.slice(0, 8), notes };
fs.writeFileSync(path.join(OUT, `trace-scope-${W}x${H}${baseline ? '-baseline' : ''}.json`), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ size: result.size, ok: result.ok, issues, errors: result.errors }, null, 1));
await browser.close();
if (!result.ok) process.exitCode = 1;
