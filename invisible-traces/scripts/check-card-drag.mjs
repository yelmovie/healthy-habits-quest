// P05 습관 그림과 P06 습관 카드를 손가락으로 끌어 놓아 길 끊기·카드 내기가 되는지, P06의 상황 글과 이름표가 여러 화면 크기에서 안 잘리는지 본다. 사용: dev 서버를 띄운 뒤 OUT=<결과 폴더> URL=<주소> node scripts/check-card-drag.mjs [너비] [높이]
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { openGate } from './gate-helper.mjs';
const OUT = process.env.OUT, [W, H] = [Number(process.argv[2] || 1024), Number(process.argv[3] || 768)];
const KEY = 'invisible-traces-science-save-v1';
const fixture = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', '-e', "import('./src/simulation/model.ts').then(m=>console.log(JSON.stringify(m.fixtureFor(3,{}))))"], { encoding: 'utf8' }));
const data = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', '-e', "import('./src/data/game.ts').then(m=>console.log(JSON.stringify({p05:m.DATA.p05,p06:m.DATA.p06})))"], { encoding: 'utf8' }));
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', `--disk-cache-dir=${OUT}/cache`] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load')) errors.push(m.text()); });
await page.addLocatorHandler(page.locator('#modal-root .mission-brief [data-modal="close"]'), b => b.tap());
await page.goto(process.env.URL); await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify(fixture)]); await page.reload();
const save = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const cdp = await ctx.newCDPSession(page);
async function drag(from, to) {
  const a = await page.locator(from).first().boundingBox(), b = await page.locator(to).first().boundingBox();
  const [x1, y1, x2, y2] = [a.x + a.width / 2, a.y + a.height / 2, b.x + b.width / 2, b.y + b.height / 2];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1 }] });
  for (let i = 1; i <= 14; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * i / 14, y: y1 + (y2 - y1) * i / 14 }] }); await page.waitForTimeout(20); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(900);
}
const log = [];
/** P06: 화면 크기와 글씨 크기를 바꿔 가며 상황 글이 카드에 잘리거나 칸에 덮이는지, 칸이 카드 밖으로 나가는지, 이름표의 낱말이 꺾이는지 모은다. */
async function cardFits(at) {
  const bad = [];
  for (const [width, height] of [[1280, 800], [1280, 720], [1280, 672], [1180, 820], [1100, 800], [1024, 768], [1024, 690], [800, 1280], [915, 412], [390, 844]]) {
    await page.setViewportSize({ width, height });
    for (const big of [false, true]) {
      await page.evaluate(on => document.body.classList.toggle('large-text', on), big); await page.waitForTimeout(200);
      const seen = await page.evaluate(() => {
        const box = e => e.getBoundingClientRect(), part = (n, a, b) => { const r = document.createRange(); r.setStart(n, a); r.setEnd(n, b); return r; }, out = [];
        const broken = n => { let from = 0; return n.data.split(' ').some(w => { const q = part(n, from, from + w.length); from += w.length + 1; return new Set([...q.getClientRects()].map(r => Math.round(r.top))).size > 1; }); };
        for (const card of document.querySelectorAll('.card-row.scenes .play-card')) {
          const c = box(card), pad = parseFloat(getComputedStyle(card).paddingRight), text = card.querySelector('.card-text')?.firstChild;
          if (text) { const t = box(part(text, 0, text.length)); if (t.top < c.top + 2) out.push('상황 글 위가 잘림'); if (t.bottom > box(card.querySelector('.card-slots')).top + 3) out.push('상황 글이 칸에 덮임'); }
          for (const e of card.querySelectorAll('.card-mate, .card-slot')) if (box(e).right > c.right - pad || box(e).bottom > c.bottom) out.push(`「${e.textContent.trim()}」 칸이 카드 밖`);
          for (const b of card.querySelectorAll('.card-mate b')) if (box(b).width > 2 && (broken(b.firstChild) || box(part(b.firstChild, 0, b.firstChild.length)).right > box(b.parentElement).right)) out.push(`이름표 「${b.textContent}」 꺾이거나 넘침`);
        }
        return out;
      });
      if (seen.length) bad.push(`${width}×${height}${big ? ' 큰 글씨' : ''}: ${[...new Set(seen)].join(', ')}`);
    }
  }
  await page.evaluate(() => document.body.classList.remove('large-text')); await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(300);
  if (bad.length) throw new Error(`P06 ${at}\n  ${bad.join('\n  ')}`);
  log.push(`P06 ${at}: 글·이름표 안 잘림`);
}
await page.waitForSelector('[data-action="card-flip"]'); await page.waitForTimeout(800);
// 먼저 틀린 길에 한 번 끌어 놓기(미리 누르지 않는다) → 저장되지 않고, 흔적이 지나간 길이 보인다
const p0 = data.p05.pairs[0], wrongScene = data.p05.pairs[1];
await drag(`[data-action="card-flip"][data-id="${p0.habit}"]`, `[data-action="card-match"][data-id="${wrongScene.id}"]`);
if ((await save()).cards.matched.length) throw new Error('wrong drop accepted');
if (await page.locator('.road-lane.missed .road-stop').count() !== 1 || !await page.locator('.road-bottom .stone.run').count()) throw new Error('P05: 못 막은 길이 그림으로 안 보임');
log.push('P05 wrong drop shown on road ' + wrongScene.id);
await page.screenshot({ path: `${OUT}/p05-wrong-${W}.png` });
// 2026-12-26: 친구 그림을 다시 보기 전에는 맞는 길에 끌어 놓아도 받지 않는다
await drag(`[data-action="card-flip"][data-id="${p0.habit}"]`, `[data-action="card-match"][data-id="${p0.id}"]`);
if ((await save()).cards.matched.length) throw new Error('P05: 근거를 다시 보기 전에 끌어 놓기를 받음');
if (!await openGate(page, true)) throw new Error('P05: 다시 볼 친구 그림이 표시되지 않음');
for (const p of data.p05.pairs) {
  await page.waitForTimeout(1600);
  await drag(`[data-action="card-flip"][data-id="${p.habit}"]`, `[data-action="card-match"][data-id="${p.id}"]`);
  if (!(await save()).cards.matched.includes(p.id)) { await page.screenshot({ path: `${OUT}/fail-${p.id}.png` }); throw new Error('P05 drag failed ' + p.id); }
  const combo = await page.locator('.combo-pop').count();
  if (p === data.p05.pairs[2]) { if (!combo) throw new Error('P05: 세 번 이어 맞혔는데 「연속」이 안 뜸'); await page.screenshot({ path: `${OUT}/p05-combo-${W}.png` }); }
  log.push('P05 drag ' + p.id + (combo ? ' combo' : ''));
}
await page.screenshot({ path: `${OUT}/p05-done-${W}.png` });
await page.locator('[data-action="next"], .next-button, [data-nav="next"]').first().tap().catch(() => {}); await page.waitForTimeout(1200);
const s5 = await save(); log.push('route ' + s5.route);
if (s5.route === 'P06') {
  for (const r of data.p06.rounds) {
    await page.waitForTimeout(1500);
    await page.locator('[data-action="deck-flip"]').tap(); await page.waitForTimeout(1000);
    if (r.habits.length > 1) await cardFits('두 장 필요');
    for (const h of r.habits) {
      await drag(`[data-action="card-play"][data-id="${h}"]`, '.table-card[data-drop="play"]');
      await page.waitForTimeout(1300);
      if (!(await save()).cards.played.includes(`${r.id}:${h}`)) { await page.screenshot({ path: `${OUT}/fail-${r.id}.png` }); throw new Error('P06 drag failed ' + r.id + h); }
      log.push(`P06 drag ${r.id}:${h}`);
      if (r.habits.length > 1 && h === r.habits[0]) await cardFits('한 장 더');
    }
  }
  await page.screenshot({ path: `${OUT}/p06-done-${W}.png` });
}
console.log(JSON.stringify({ W, H, log, errors }));
await browser.close();
