// 연구 기록 > 핵심 개념 세 장면 > 기침 예절 영상: 「기침이 나와요」 카드의 짝을 맞추기 전에는 잠겨 있고, 맞춘 뒤에는 실제로 재생되는지 확인한다(헤드리스 Chrome은 webm 재생).
// 사용: dev 또는 preview 서버를 띄운 뒤 URL=http://127.0.0.1:5130/ OUT=<폴더> node scripts/check-concept-film.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const url = process.env.URL || 'http://127.0.0.1:5130/';
const out = path.resolve(process.env.OUT || '../.tmp/concept-film'); fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio'] });
const results = [];
for (const [w, h, reduced] of [[1280, 800, false], [1024, 768, false], [915, 412, false], [1920, 1080, true]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); await page.addLocatorHandler(page.locator('#modal-root .mission-brief [data-modal="close"]'), b => b.click()); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url);
  await page.locator('[data-action="start"]').click();
  // 새 기록은 인트로 영상 뒤 지도로 간다. 연구 기록 버튼은 활동 화면 머리글에 있으므로 첫 미션에 들어간다.
  await page.locator('.story-film-skip').click();
  await page.locator('.map-next-cue').click();
  await page.locator('.activity-layout').waitFor();
  await page.locator('[data-action="records"]:visible').first().click();
  await page.locator('.science-recall summary').click();
  // 기침 카드의 짝을 맞추기 전에는 영상 대신 잠긴 안내만 보인다(결과를 미리 보지 않게).
  const locked = await page.evaluate(() => ({ video: !!document.querySelector('.science-recall-film video'), lock: !!document.querySelector('.science-recall-locked') }));
  if (locked.video || !locked.lock) errors.push(`짝 맞추기 전 잠김 아님 ${JSON.stringify(locked)}`);
  // 기침 카드의 짝을 맞춘 기록으로 바꿔 다시 연다(2026-12-18 카드 놀이: cards.matched 에 'cough').
  await page.evaluate(() => { const k = 'invisible-traces-science-save-v1'; const s = JSON.parse(localStorage.getItem(k)); s.cards.matched = [...new Set([...s.cards.matched, 'cough'])]; localStorage.setItem(k, JSON.stringify(s)); });
  await page.reload();
  // 새로고침하면 시작 화면(이어하기)이나 지도로 돌아온다. 첫 미션 화면까지 다시 들어간다.
  await page.locator('[data-action="continue"]:visible, .map-next-cue:visible, .activity-layout').first().waitFor();
  if (await page.locator('[data-action="continue"]:visible').count()) await page.locator('[data-action="continue"]:visible').first().click();
  if (!await page.locator('.activity-layout').count()) await page.locator('.map-next-cue').click();
  await page.locator('.activity-layout').waitFor();
  await page.locator('[data-action="records"]:visible').first().click();
  await page.locator('.science-recall summary').click();
  const video = page.locator('.science-recall-film video');
  await video.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const poster = await page.evaluate(async () => { const v = document.querySelector('.science-recall-film video'); const r = await fetch(v.poster); return { status: r.status, autoplay: v.autoplay, paused: v.paused }; });
  await page.screenshot({ path: path.join(out, `${w}x${h}-poster.png`) });
  const played = await page.evaluate(async () => {
    const v = document.querySelector('.science-recall-film video');
    await v.play();
    await new Promise(r => setTimeout(r, 1500));
    return { currentSrc: v.currentSrc.split('/').pop(), readyState: v.readyState, duration: +v.duration.toFixed(2), currentTime: +v.currentTime.toFixed(2), w: v.videoWidth, h: v.videoHeight, box: Math.round(v.getBoundingClientRect().width) };
  });
  const fig = await page.evaluate(() => { const f = document.querySelector('.science-recall-film figcaption'); return { font: parseFloat(getComputedStyle(f).fontSize), hOverflow: document.documentElement.scrollWidth > innerWidth + 2 }; });
  results.push({ w, h, reduced, poster, played, fig, errors });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(out, 'concept-film.json'), JSON.stringify(results, null, 1));
console.log(JSON.stringify(results));
const bad = results.filter(r => r.played.readyState < 3 || Math.abs(r.played.duration - 13.5) > 0.2 || r.poster.status !== 200 || r.errors.length || r.fig.hOverflow);
if (bad.length) { console.error('FAIL', bad.length); process.exitCode = 1; }
