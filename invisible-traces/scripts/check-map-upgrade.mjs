// 지도 고도화(2026-11-30) 확인: 방향패드 없음, 이름표 탭·키보드 이동, 안개·형광 손전등, 악당 3번 → 카드,
// 수사 수첩·기념탑을 새 기록·중간 기록·완료 기록 세 가지로 연다. 콘솔 오류와 400 이상 응답도 모은다.
// 사용: 서버를 띄운 뒤 URL=<주소> OUT=<폴더> node --import tsx scripts/check-map-upgrade.mjs [너비] [높이]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fixtureFor, derive, placementKey } from '../src/simulation/model.ts';

const out = path.resolve(process.env.OUT || '.tmp/map-upgrade-20261130');
fs.mkdirSync(out, { recursive: true });
const [width, height] = [Number(process.argv[2] || 1280), Number(process.argv[3] || 800)];
const KEY = 'invisible-traces-science-save-v1';
const quiet = s => { s.settings = { ...s.settings, music: false, sfx: false, voice: process.env.VOICE === '1', reduced: process.env.REDUCED === '1' }; s.route = 'C01'; s.lastRoute = 'C01'; return s; };
// 중간: 미션 1·2 완료. 완료: 다섯 미션과 학교 대응안까지, 카드 넷(운동장 악당만 남음).
const mid = quiet(fixtureFor(3, {}));
const done = fixtureFor(5, {});
done.strategy = { asked: [], placements: [{ site: 'classroom', actionId: 'ventilation' }, { site: 'cafeteria', actionId: 'portionFood' }, { site: 'gym', actionId: 'washHands' }], simulated: true };
derive(done);
done.final = { phase: 'certificate', applied: done.strategy.placements.map(placementKey), hands: ['palm', 'back', 'fingers'], coreClaimed: false };
derive(done); quiet(done); done.mapHits = { 0: 3, 1: 3, 2: 3, 3: 3 };
if (!done.completed.includes('P10')) throw new Error('complete seed is not complete');

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: [`--disk-cache-dir=${out}/chrome-cache`, '--disable-breakpad', '--disable-crash-reporter', '--mute-audio'],
});
const touch = process.env.TOUCH === '1';
const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch });
const errors = [], checks = [], voices = new Set();
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); else if (/\/(voices|dialogue)\//.test(r.url())) voices.add(r.url().split('/').slice(-2).join('/')); });
page.setDefaultTimeout(15000);
const base = process.env.URL || 'http://127.0.0.1:5182/';
const save = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
const shot = name => page.screenshot({ path: path.join(out, `${width}x${height}-${name}.png`) });
const ok = (cond, note) => { checks.push(`${cond ? 'ok' : 'FAIL'} ${note}`); if (!cond) throw new Error(note); };
const press = async sel => { const t = page.locator(sel).first(); const force = sel.includes('rc-take'); if (touch) await t.tap({ force }); else await t.click({ force }); };
async function open(state) {
  await page.goto(base);
  await page.evaluate(({ k, s }) => { localStorage.clear(); if (s) localStorage.setItem(k, JSON.stringify(s)); }, { k: KEY, s: state });
  await page.reload();
}
async function fight(index) {
  const attack = page.locator('.map-encounter-attack:not([hidden])');
  await attack.waitFor({ timeout: 12000 });
  for (let i = 0; i < 3; i++) { await press('.map-encounter-attack'); await page.waitForTimeout(900); }
  await page.waitForFunction(([k, i]) => JSON.parse(localStorage.getItem(k)).mapHits[i] === 3, [KEY, String(index)]);
  await page.locator('.rc-take.is-ready').waitFor({ timeout: 15000 });
  await shot(`card-${index}`);
  await press('.rc-take.is-ready');
}

let failed = '';
try {
  // 1) 새 기록: 인트로 → 지도. 방향패드 없음, 손전등 없음. 방향키로 걸어 신호 광장에 들어간다.
  await open(null);
  await press('[data-action="settings"]');
  for (const key of ['music', 'sfx', 'voice']) await page.locator(`[data-setting="${key}"]`).uncheck();
  await press('[data-modal="close"]');
  await press('[data-action="start"]');
  await page.locator('.story-film-skip').click();
  await page.locator('.map-page.ready').waitFor();
  ok(await page.locator('.map-dir,.map-pad,[data-map-direction]').count() === 0, 'new: no on-screen direction pad');
  ok(await page.locator('[data-action="map-light"]').count() === 0, 'new: flashlight locked before the first mission');
  await page.waitForTimeout(1600);
  await shot('new-map');
  await page.locator('#pixel-map canvas').click({ position: { x: 5, y: 5 } }).catch(() => {});
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(4500); await page.keyboard.up('ArrowRight');
  await page.locator('.activity-layout[data-page="P01"]').waitFor({ timeout: 8000 });
  ok(true, 'new: keyboard walk reaches the signal plaza and enters P01');
  // 이름표 탭: 지도로 돌아와 다음 장소 이름표를 누르면 걸어가서 들어간다.
  await press('[data-action="map"]');
  await page.locator('.map-page.ready').waitFor();
  await page.waitForTimeout(800);
  // 낮은 화면은 위쪽 도구 줄에 걸린 이름표를 숨긴다. 그때는 같은 탭 이동을 하는 「…으로 가기」를 누른다.
  await press(await page.locator('.map-place.next').isVisible() ? '.map-place.next' : '.map-next-cue');
  await page.locator('.activity-layout[data-page="P01"]').waitFor({ timeout: 8000 });
  ok(true, 'new: tapping the next place label walks there and enters');

  // 2) 중간 기록: 손전등 두 자리, 체육관 악당 3번 → 카드 → 수첩 1/5.
  await open(mid);
  await page.locator('.map-page.ready').waitFor();
  const light = page.locator('[data-action="map-light"]');
  ok(await light.count() === 1 && await light.getAttribute('data-fresh') !== null, 'mid: flashlight unlocked with unlit spots');
  await page.waitForTimeout(1200);
  await shot('mid-map');
  await fight(1);
  await page.waitForFunction(() => document.querySelectorAll('.rc-slot.is-filled').length === 1);
  ok(true, 'mid: gym villain beaten in three hits and its card filed');
  await press('[data-action="map-light"]');
  await page.waitForFunction(() => /형광/.test(document.querySelector('.map-status')?.textContent || ''), null, { timeout: 8000 });
  await page.waitForTimeout(700); await shot('mid-light-1');
  await press('[data-action="map-light"]');
  await page.waitForFunction(() => !document.querySelector('[data-action="map-light"]')?.hasAttribute('data-fresh'), null, { timeout: 12000 });
  await page.waitForTimeout(600); await shot('mid-light-2');
  ok(true, 'mid: flashlight walks to both spots and reveals the prints');
  await press('[data-reward-album]');
  ok(await page.locator('.rc-album .rc-album-head strong').innerText() === '수사 수첩', 'mid: card slots open the investigation notebook');
  ok(await page.locator('.rc-album.is-full').count() === 0, 'mid: notebook not stamped yet');
  await page.waitForTimeout(700);
  await shot('mid-notebook');
  await press('.rc-album-close');
  const midSave = await save();
  ok(JSON.stringify(Object.keys(midSave).sort()) === JSON.stringify(Object.keys(mid).sort()), 'mid: save keeps the same fields');

  // 3) 완료 기록: 마지막 악당 → 다섯 번째 카드 → 완성 축하 → 기념탑, 수첩에 「해결」 도장. 다시 열어도 기념탑.
  await open(done);
  await page.locator('.map-page.ready').waitFor();
  await page.waitForTimeout(1000);
  await fight(4);
  await page.locator('.rc-complete').waitFor({ timeout: 15000 });
  await page.waitForTimeout(1200);
  await shot('done-complete');
  await press('.rc-take.is-ready');
  await page.waitForFunction(() => !document.querySelector('.rc-layer'));
  await press('[data-action="map-view"]');
  await page.waitForTimeout(1200);
  await shot('done-monument');
  await press('[data-reward-album]');
  ok(await page.locator('.rc-album.is-full').count() === 1, 'done: notebook stamped as solved');
  await page.waitForTimeout(900);
  await shot('done-notebook');
  await press('.rc-album-close');
  const after = await save();
  ok(Object.values(after.mapHits).filter(v => v === 3).length === 5 && after.completed.includes('P10'), 'done: five cards and complete record kept');
  await page.reload();
  await page.locator('.map-page.ready').waitFor();
  ok(await page.locator('.map-encounter-foe').count() === 0, 'done: no villains left after reload');
} catch (e) {
  failed = e.message.split('\n')[0];
  await page.screenshot({ path: path.join(out, `${width}x${height}-failure.png`) }).catch(() => {});
}
const result = { width, height, ok: !failed && !errors.length, failed, errors, checks };
fs.writeFileSync(path.join(out, `map-upgrade-${width}x${height}${touch ? '-touch' : ''}.json`), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ width, height, touch, ok: result.ok, failed, errors: errors.slice(0, 5), passed: checks.filter(c => c.startsWith('ok')).length, voices: [...voices].slice(0, 12) }));
await browser.close();
if (!result.ok) process.exitCode = 1;
