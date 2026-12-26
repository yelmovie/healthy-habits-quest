// 미션 4·5 달리기 놀이를 키보드로 실제로 끝까지 해 본다(급식실 준비·공격 → 씻으며 두 번 달리기 → 비교 → 운동장 병균 벽 → 새 장소 점검 → 실천 → 마무리).
// 사용: dev 서버를 띄운 뒤 PORT=<포트> OUT=<결과 폴더> node scripts/check-runner.mjs [너비] [높이]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { playCafeteria, playFieldPlan, playFieldApply, touchCheck } from './runner-helper.mjs';

const out = path.resolve(process.env.OUT || '.tmp/runner-check');
fs.mkdirSync(out, { recursive: true });
const [width, height] = [Number(process.argv[2] || 1280), Number(process.argv[3] || 800)];
const url = process.env.URL || `http://127.0.0.1:${process.env.PORT || 5173}/`;
const KEY = 'invisible-traces-science-save-v1';
const fixture = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', '-e', "import('./src/simulation/model.ts').then(m=>console.log(JSON.stringify(m.fixtureFor(4,{}))))"], { encoding: 'utf8' }));
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: [`--disk-cache-dir=${out}/chrome-cache`, '--disable-breakpad', '--disable-crash-reporter'] });
const page = await browser.newPage({ viewport: { width, height } });
await page.addLocatorHandler(page.locator('#modal-root .mission-brief [data-modal="close"]'), b => b.click());
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
page.setDefaultTimeout(15000);
const save = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
const shot = name => page.screenshot({ path: path.join(out, `${width}x${height}-${name}.png`) });
const fits = async name => { const bad = await page.evaluate(() => [...document.querySelectorAll('.runner-stage, .runner-btn, .runner-hud > *, .run-slot, .actionbar .btn')].filter(el => { const r = el.getBoundingClientRect(); return r.width && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1); }).map(el => el.className)); if (bad.length) throw new Error(`${name}: 화면 밖 ${bad.join(', ')}`); };
// 달리기 다섯을 새로 연다. 화면을 여는 데 오래 걸려 시계가 그리는 시각보다 앞서 있어도, 주인공은 땅에 서서 시작하고 악당은 하나도 저절로 사라지지 않는다.
const runs = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', '-e', `Promise.all(['simulation/model','game/runner-core','data/new-places'].map(f=>import('./src/'+f+'.ts'))).then(([{fixtureFor,derive},{levelFor},{SPOTS}])=>{
 const at=(n,route,change=()=>{})=>{const s=fixtureFor(n,{});s.route=s.lastRoute=route;change(s);derive(s);return [route,s,levelFor(s).foes.length];};
 console.log(JSON.stringify([at(2,'P02',s=>{s.clues=[];}),at(4,'P07'),at(4,'P08',s=>Object.assign(s.experiment,{action:'washHands',prediction:'fewer',baselineSeen:true})),at(5,'P09'),
  at(5,'P10',s=>{s.strategy={placements:[['ventilation','classroom'],['portionFood','cafeteria'],['washHands','gym']].map(([actionId,site])=>({actionId,site})),simulated:true};s.final.phase='apply';s.checks=Object.fromEntries(SPOTS.map(x=>[x.id,1]));})]));})`], { encoding: 'utf8' }));
const late = await (await browser.newContext({ viewport: { width, height } })).newPage();
await late.addInitScript(() => { const now = performance.now.bind(performance); performance.now = () => now() + 200; window.seen = []; new MutationObserver(() => { const c = document.querySelector('.runner-canvas[data-foes]'); if (c) window.seen.push([Number(c.dataset.foes), c.dataset.air]); }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-foes'] }); });
await late.goto(url);
for (const [route, s, foes] of runs) {
  await late.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, s]); await late.reload(); await late.waitForSelector(`[data-runner="${route}"] canvas[data-foes]`); await late.waitForTimeout(400);
  const bad = await late.evaluate(n => window.seen.find(([left, air]) => left !== n || air), foes); if (bad) throw new Error(`${route}: 달리기를 열자마자 주인공이 저절로 뛰거나 악당이 사라짐(악당 ${foes} 가운데 ${bad[0]}, 공중 ${bad[1] || '아님'})`);
}
await late.context().close();
await page.goto(url); await page.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [KEY, fixture]); await page.reload();
// 화면마다 찍고, 놀이 화면·조작 단추·기록 칸·다음 단추가 화면 안에 있는지 본다
const note = async name => { await shot(name); await fits(name); };
await page.waitForSelector('[data-runner="P07"] canvas[data-x]');
const touch = await touchCheck(page);
if (!(touch.moved > 40 && touch.still && touch.tapJump && touch.btnJump && touch.sizes.every(s => s >= 44))) throw new Error(`터치 조작 실패 ${JSON.stringify(touch)}`);
const { action, hint, dirty } = await playCafeteria(page, save, note);
// 미션을 마치면 지도로 돌아간다(악당이 미션마다 하나씩 나오는 곳). 여기서는 기록만 운동장으로 옮겨 이어 간다(지도 흐름은 check-flow가 본다).
await page.click('.actionbar [data-action="next"]'); await page.waitForSelector('#pixel-map canvas'); await page.waitForTimeout(1500); await shot('map-after-4');
await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); s.route = 'P09'; s.lastRoute = 'P09'; s.predictions.P09 = 'each'; localStorage.setItem(k, JSON.stringify(s)); }, KEY); await page.reload();
const { emptyHint, wrongHint, pushed, check, placements } = await playFieldPlan(page, save, note);
await page.click('.actionbar [data-action="next"]');
await playFieldApply(page, save, note);
await page.waitForSelector('.ending-card, .story-film, dialog[open]', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(1500); await shot('p10-done');
console.log(JSON.stringify({ size: `${width}x${height}`, touch, action, hint, dirty, emptyHint, wrongHint, pushed, check, placements, completed: (await save()).completed.length, errors }, null, 1));
await browser.close();
if (errors.length) process.exit(1);
