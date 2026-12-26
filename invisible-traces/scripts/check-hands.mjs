// 서툰 손: 손바닥이 닿아 있거나 조금 밀려도 누르기·끌기·문지르기·지도 공격과 걷기가 한 번에 한 번만 되는지, 손바닥이 대신 눌리지 않는지, 엄지를 미끄러뜨리면 달리는 방향이 바뀌는지 본다.
// 사용: 서버를 띄운 뒤 URL=<주소> node scripts/check-hands.mjs [너비] [높이]
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
const [width, height] = [Number(process.argv[2] || 1280), Number(process.argv[3] || 800)], KEY = 'invisible-traces-science-save-v1';
const { saves, round, clue } = JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', '-e', `Promise.all([import('./src/simulation/model.ts'),import('./src/data/game.ts')]).then(([{fixtureFor,derive},{DATA}])=>{
 const at=(n,route,change=()=>{})=>{const s=fixtureFor(n,{music:false,sfx:false,voice:false});s.route=s.lastRoute=route;s.achievement.log[route]={tries:0,hints:0};change(s);derive(s);return s;};
 console.log(JSON.stringify({round:DATA.p06.rounds[0],clue:DATA.p03.acceptedBranches[0].requiresAll[0],saves:{P01:at(1,'P01'),P02:at(2,'P02',s=>{s.clues=[];}),P03:at(2,'P03'),P04:at(2,'P04',s=>{for(const b of DATA.p03.acceptedBranches)for(const [a,c] of b.requiresAll)s.relations[a]=c;s.predictions.P04='all';}),
  P06:at(3,'P06',s=>{s.cards.matched=DATA.p05.pairs.map(p=>p.id);}),map:at(2,'C01',s=>{s.mapHits={};})}}));})`], { encoding: 'utf8' }));
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--disable-breakpad'] }), errors = [], bad = [];
const check = (ok, text) => { console.log(ok ? '○' : '✗', text); if (!ok) bad.push(text); }, id = (a, x) => `[data-action="${a}"][data-id="${x}"]`;

async function open(name, ready) {
  const page = await (await browser.newContext({ viewport: { width, height }, hasTouch: true })).newPage(), cdp = await page.context().newCDPSession(page), on = new Map(), wait = ms => page.waitForTimeout(ms);
  page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(12000);
  await page.goto(process.env.URL); await page.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [KEY, saves[name]]); await page.reload(); await page.waitForSelector(ready); await wait(500);
  for (const x of await page.locator('#modal-root [data-modal="close"]').all()) await x.click().catch(() => {});
  await wait(name === 'map' ? 2500 : 700); await page.evaluate(() => { window.clicks = 0; addEventListener('click', () => { window.clicks++; }, true); }); // 앱이 버린 신호는 여기까지 안 온다
  // 손가락마다 번호를 붙인다(손바닥은 0). touchEnd에 적은 손가락만 떨어지고, 빈 목록이면 모두 떨어진다.
  const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), put = (n, p, type) => { on.set(n, { id: n, x: p.x, y: p.y }); return send(type, [...on.values()]); };
  const g = {
    page, cdp, wait, close: () => page.context().close(), down: (n, p) => put(n, p, 'touchStart'), cancel: () => { on.clear(); return send('touchCancel', []); }, up: async n => { const p = on.get(n); on.delete(n); await send('touchEnd', on.size ? [p] : []); await wait(30); },
    slide: async (n, b, steps = 16, mid = async () => {}) => { const a = on.get(n); for (let i = 1; i <= steps; i++) { await put(n, { x: a.x + (b.x - a.x) * i / steps, y: a.y + (b.y - a.y) * i / steps }, 'touchMove'); await wait(16); await mid(i); } },
    // 진짜 손바닥은 가만히 있지 않는다. 대자마자 40px쯤 밀린다. 화면이 밀리는 곳이면 브라우저가 밀기로 받아 다른 손가락까지 끊는다.
    palm: async p => { await g.down(0, p); await g.slide(0, { x: p.x + 28, y: p.y - 28 }, 8); await wait(100); },
    press: async (p, after = 500) => { await g.down(1, p); await wait(70); await g.up(1); await wait(after); }, at: async s => { const r = await page.locator(s).first().boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; },
    save: () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY), clicks: () => page.evaluate(() => { const n = window.clicks; window.clicks = 0; return n; }),
    blank: () => page.evaluate(() => { for (let y = innerHeight - 24; y > 60; y -= 24) for (let x = 24; x < innerWidth; x += 24) if (!document.elementFromPoint(x, y)?.closest('button,a,summary,[data-action],canvas')) return { x, y }; }),
  };
  return g;
}

const jobs = [
  // 카드 내기: 손바닥이 다른 카드나 빈 자리에 얹혀 있어도 누르고 끌 수 있고, 손바닥 카드가 대신 나가지 않는다
  async () => {
    const good = id('card-play', round.habits[0]), other = `.habit-card:not([data-id="${round.habits[0]}"])`, deck = '[data-action="deck-flip"]';
    let g = await open('P06', deck); const played = async () => (await g.save()).cards.played.length, drag = async () => { await g.down(1, await g.at(good)); await g.slide(1, await g.at('.table-card')); await g.up(1); await g.wait(700); await g.up(0); await g.wait(300); return await played() === 1 && !await g.page.locator('.drag-ghost').count(); };
    await g.press(await g.at(deck)); check(await g.clicks() === 1, '한 손가락 누름은 한 번');
    const b = await g.at(other); await g.down(1, await g.at(good)); await g.wait(30); await g.down(0, b); await g.wait(70); await g.up(0); await g.wait(60); await g.up(1); await g.wait(500);
    check(!await played() && !(await g.save()).achievement.log.P06.tries && !await g.page.locator('.look-btn').count(), '옆 카드를 스친 손바닥은 틀린 답으로 세지 않음'); await g.palm(b); check(await drag(), '손바닥이 다른 카드 위에 있어도 끌어 놓기'); await g.close();
    g = await open('P06', deck); await g.press(await g.at(deck)); await g.palm(await g.blank()); check(await drag(), '빈 자리에 얹은 손바닥이 밀려도 끌어 놓기'); await g.close();
    g = await open('P06', deck); await g.press(await g.at(deck)); await g.clicks(); await g.palm(await g.at(other)); const held = await g.page.locator('.drag-ghost').count(); await g.press(await g.at('[data-action="settings"]')); check(held === 1 && await g.clicks() === 1, '손바닥이 카드를 끌고 있어도 위쪽 단추가 눌림'); await g.close();
    g = await open('P06', deck); await g.press(await g.at(deck)); await g.clicks(); await g.down(0, await g.at(other)); await g.wait(800); await g.press(await g.at(good)); check(await played() === 1 && await g.clicks() === 1, '손바닥을 다른 카드에 얹은 채 카드 내기'); return g;
  },
  // 길 잇기: 손가락이 먼저, 손바닥이 바로 뒤에 닿아도 누른 것으로 친다. 바로 뒤에 마우스로 누른 것도 버리지 않는다(전자칠판, 터치 노트북)
  async () => {
    const pick = id('select-clue', clue[0]), g = await open('P03', pick), p = await g.at(pick), rest = await g.blank();
    await g.down(1, p); await g.wait(100); await g.down(0, rest); await g.wait(40); await g.up(1); await g.wait(500); await g.up(0); await g.wait(300); check(await g.page.locator(`${pick}.selected`).count() === 1, '누르는 사이에 손바닥이 닿아도 고르기');
    await g.clicks(); await g.palm(rest); await g.down(1, p); await g.up(1); await g.page.mouse.click(rest.x, rest.y); await g.up(0); await g.wait(300); check(await g.clicks() === 2, '손가락으로 누른 바로 뒤에 마우스로 눌러도 안 버려짐'); return g;
  },
  // 소식 카드: 두 손가락으로 벌리는 것은 누름이 아니다. 틀린 그림의 안개를 문지르는 중에 손바닥이 닿았다 떨어져도 끝까지 걷힌다
  async () => {
    const g = await open('P04', '.who-card'), p = await g.at('.who-card'), two = async (spread, first = 1) => { await g.down(1, { x: p.x - 30, y: p.y }); await g.down(2, { x: p.x + 30, y: p.y }); if (spread) await g.slide(2, { x: p.x + 30 + spread, y: p.y }, 6); await g.up(first); await g.up(3 - first); await g.wait(500); return g.clicks(); };
    const spread = [await two(60), await two(25), await two(25, 2)]; check(!spread.some(Boolean), `한 손가락을 대고 다른 손가락을 벌리면(확대) 안 눌림: ${spread}`);
    await g.palm(p); await g.press({ x: p.x + 10, y: p.y + 20 }); await g.up(0); check(!await g.clicks(), '얹자마자 밀린 손바닥의 다른 자리가 같은 카드에 닿아도 안 눌림'); check(await two(0) === 1 && (await g.save()).achievement.log.P04.tries === 1, '한 카드를 두 손가락으로 눌러도 한 번');
    await g.press(await g.at('.look-btn')); await g.page.waitForSelector('.gate-fog'); const rest = await g.blank(), f = await g.at('.gate-fog'); await g.palm(rest);
    await g.down(1, { x: f.x - f.w / 2 + 6, y: f.y }); await g.slide(1, { x: f.x + f.w / 2 - 6, y: f.y + 8 }, 16, async i => { if (i === 4) await g.up(0); if (i === 7) await g.down(0, rest); }); await g.up(1); await g.up(0); await g.wait(300);
    check(!await g.page.locator('.gate-fog').count(), '얹은 손바닥이 밀리고, 문지르는 중에 떨어졌다 다시 닿아도 안개가 다 걷힘'); return g;
  },
  // 안드로이드 크롬은 손가락이 8px만 밀려도 탭으로 안 치고 pointer 신호를 끊는다. 개발 도구의 「모바일 터치 흉내」(마우스 → 손가락)가 같은 기준이다. 답이 안 돌아오는 때가 있어 기다리지 않는다
  async () => {
    const g = await open('P04', '.who-card'), p = await g.at('.who-card'); await g.cdp.send('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' });
    const mouse = (type, d, buttons) => { g.cdp.send('Input.dispatchMouseEvent', { type, x: p.x + d, y: p.y + d, button: 'left', buttons, clickCount: 1 }).catch(() => {}); return g.wait(40); };
    const slip = async hold => { await mouse('mousePressed', 0, 1); await g.wait(hold); for (const d of [3, 6, 9]) await mouse('mouseMoved', d, 1); await mouse('mouseReleased', 9, 0); await g.wait(600); return g.clicks(); };
    check(await slip(1000) === 0, '1초 동안 대고 망설이다 밀려서 떼면 안 눌림'); check(await slip(0) === 1 && await g.page.locator('.look-btn').count() === 1, '안드로이드처럼 작은 밀림에 엄격해도 13px 밀린 누름이 한 번'); return g;
  },
  // 병균 찾기: 빈 곳을 눌러 뜬 안내는 병균 자리를 처음 짚으면 내려가고, 한 번 더 누르거나 짚은 채 살짝 움직이면 찾는다
  async () => {
    let g = await open('P01', '.obs-site-visual'); const found = async () => (await g.save()).found.length, says = () => g.page.locator('#toast.visible').count();
    const spot = () => g.page.evaluate(() => { const [v, o] = document.querySelectorAll('.site-scene:not(.discovered) .obs-site-visual'), r = v.getBoundingClientRect(), q = o.getBoundingClientRect(), s = getComputedStyle(v), n = k => parseFloat(s.getPropertyValue(k)) / 100; return { x: r.x + r.width * n('--hx'), y: r.y + r.height * n('--hy'), far: { x: r.x + 30, y: r.bottom - 30 }, next: { x: q.x + 40, y: q.bottom - 40 } }; });
    await g.press((await spot()).far); const miss = await says(); await g.wait(300); await g.press(await spot()); check(miss === 1 && !await says() && !await found(), '병균 자리를 처음 짚으면 「없어요」 안내가 내려감'); await g.wait(300); await g.press(await spot()); check(await found() === 1, '한 번 더 누르면 찾음'); await g.close();
    g = await open('P01', '.obs-site-visual'); let p = await spot(); await g.down(1, p); await g.slide(1, { x: p.x + 5, y: p.y }, 3); await g.up(1); await g.wait(400); check(await found() === 1, '한 손가락은 짚은 채 5px만 움직여도 찾음'); await g.close();
    g = await open('P01', '.obs-site-visual'); p = await spot(); await g.down(0, p.next); await g.wait(750); await g.slide(0, { x: p.next.x + 9, y: p.next.y }, 9); for (let i = 0; i < 2; i++) { await g.press(p, 200); await g.slide(0, { x: p.next.x + 9 + i % 2, y: p.next.y + 1 }, 2); }
    check(await found() === 1, '다른 그림에 얹힌 손바닥이 떨려도 두 번 누르면 찾음'); await g.close();
    g = await open('P01', '.obs-site-visual'); p = await spot(); await g.down(1, p.far); await g.slide(1, { x: p.far.x + 90, y: p.far.y }, 24); await g.wait(400); await g.down(0, p.next); await g.slide(1, { x: p.far.x + 40, y: p.far.y }, 6); await g.up(0); await g.wait(400); const grazed = [await g.clicks()];
    await g.down(0, p.next); await g.wait(200); await g.up(0); await g.wait(400); grazed.push(await g.clicks()); check(!await says() && !grazed.some(Boolean), `돋보기를 끄는 사이에, 끌다가 멈춘 사이에 다른 그림을 스친 손바닥은 누름이 아님: ${grazed}`); await g.up(1); return g;
  },
  // 달리기: 엄지를 떼지 않고 ▶ → ◀ → ▶로 미끄러뜨리면 그쪽으로 간다. 두 엄지가 섞여도 다 떼면 멈춘다
  async () => {
    const g = await open('P02', '.runner-canvas[data-x]'), x = () => g.page.evaluate(() => Number(document.querySelector('.runner-canvas').dataset.x)), way = async () => { const a = await x(); await g.wait(350); return Math.sign(Math.round((await x() - a) / 4)); };
    const R = await g.at('[data-run="right"]'), L = await g.at('[data-run="left"]'), seen = [], say = a => a.map(n => ['왼쪽', '멈춤', '오른쪽'][n + 1]).join(', ');
    await g.down(1, R); await g.wait(500); seen.push(await way()); await g.slide(1, L); seen.push(await way()); await g.slide(1, R); seen.push(await way()); await g.up(1); await g.wait(300); seen.push(await way()); check(seen.join() === '1,-1,1,0', `▶ → ◀로 미끄러뜨림 → 다시 ▶ → 뗌: ${say(seen)}`);
    await g.down(1, R); await g.wait(400); await g.slide(1, L, 8); await g.down(2, R); await g.wait(100); await g.up(1); await g.up(2); await g.wait(300); const after = [await way()];
    await g.down(1, R); await g.wait(300); await g.slide(1, L, 8); await g.cancel(); await g.wait(300); after.push(await way());
    await g.page.keyboard.down('ArrowLeft'); await g.page.mouse.move(R.x, R.y); await g.page.mouse.move(R.x + 3, R.y); await g.page.keyboard.up('ArrowLeft'); await g.wait(300); after.push(await way()); await g.down(1, R); await g.wait(200); after.push(await way()); await g.up(1);
    check(after.join() === '0,0,0,1', `두 엄지를 섞었다 뗌, 기기가 끊음, ← 글쇠를 누른 채 마우스가 ▶ 위를 지남, 그 뒤 다시 ▶: ${say(after)}`); return g;
  },
  // 붙어 있는 두 건물의 경계에서 14px 밀려도 처음 누른 건물이다(잠긴 건물은 아래 안내에 이름이 나온다)
  async () => {
    const g = await open('map', '.map-place'), main = await g.at('.map-place[data-id="3"]'), cafe = await g.at('.map-place[data-id="4"]'), p = { x: main.x + (cafe.x - main.x) * 70 / 138 + 4, y: main.y }; if (p.x >= width) { console.log('- 건물 경계는 이 크기에서 화면 밖이라 건너뜀'); return g; }
    await g.down(1, p); await g.slide(1, { x: p.x - 14, y: p.y }, 4); await g.up(1); await g.wait(300); const name = (await g.page.textContent('.map-status')).split('은 ')[0]; check(name === '급식실', `건물 경계에서 14px 밀려도 처음 누른 건물: ${name || '없음'}`); return g;
  },
  // 지도: 누른 손가락만 누름이다. 손바닥은 떼도 걸어가지 않고, 「손」은 끌거나 벌릴 때만 켜진다. 길(road)은 왼쪽이라 걸으면 이름표가 오른쪽으로 간다. [이름, 뒤에 그대로 있나·걷나·손이 켜지나, 맞는 횟수, 하는 일]
  ...[
    ['손바닥을 댄 채 공격 두 번, 손바닥 떼기', '그대로', 2, async (g, { hit, road }) => { await g.down(0, road); await g.wait(120); for (let i = 0; i < 2; i++) await g.press(hit, 900); await g.up(0); }],
    ['공격을 누르는 사이에 손바닥이 닿았다 떨어짐', '그대로', 1, async (g, { hit, road }) => { await g.down(1, hit); await g.wait(30); await g.down(0, road); await g.wait(60); await g.up(1); await g.wait(100); await g.up(0); }],
    ['손바닥이 두 곳에 닿은 채 공격', '그대로', 1, async (g, { hit, road }) => { await g.down(0, road); await g.down(2, { x: road.x + 40, y: road.y + 10 }); await g.wait(60); await g.press(hit, 80); await g.up(0); await g.up(2); }],
    ['기기가 손가락을 끊음', '그대로', 0, async (g, { road }) => { await g.down(1, road); await g.wait(100); await g.cancel(); }],
    ['길을 똑바로 누름', '걸음', 0, (g, { road }) => g.press(road)],
    ['길을 누르다 14px 밀림', '걸음', 0, async (g, { road }) => { await g.down(1, road); await g.slide(1, { x: road.x + 14, y: road.y }, 4); await g.up(1); }],
    ['손바닥을 댄 채 길을 누르다 손바닥 쪽으로 14px 밀림', '걸음', 0, async (g, { road, side }) => { await g.down(0, side); await g.wait(120); await g.down(1, road); await g.slide(1, { x: road.x + 14, y: road.y }, 4); await g.up(1); await g.wait(200); await g.up(0); }],
    ['손바닥 두 곳 가운데 하나가 먼저 떨어진 뒤 길에서 손가락을 뗌', '걸음', 0, async (g, { road, side }) => { await g.down(0, side); await g.down(2, { x: side.x - 70, y: side.y + 20 }); await g.wait(200); await g.down(1, road); await g.up(0); await g.up(1); await g.wait(200); await g.up(2); }],
    ['길을 누르는 사이에 손바닥이 조금 아래의 지도를 스침', '걸음', 0, async (g, { road, side }) => { await g.down(1, road); await g.wait(30); await g.down(0, { x: side.x, y: side.y + 20 }); await g.wait(60); await g.up(0); await g.wait(40); await g.up(1); }],
    ...['.map-next-cue', '[data-action="map-hand"]'].map((low, i) => [`길을 누르는 사이에 손바닥이 아래 단추(${i ? '손' : '가기'})를 스침`, '걸음', 0, async (g, { road }) => { const p = await g.at(low); await g.down(1, road); await g.wait(30); await g.down(0, p); await g.wait(60); await g.up(1); await g.wait(80); await g.up(0); }]),
    ['얹은 손바닥이 밀린 채 길을 누름', '걸음', 0, async (g, { road, side }) => { await g.palm(side); await g.press(road); await g.up(0); }],
    ['얹은 손바닥이 밀린 채 공격한 뒤, 손바닥을 떼고 길을 누름', '걸음', 1, async (g, { hit, road, side }) => { await g.palm(side); await g.press(hit, 900); await g.up(0); await g.wait(200); await g.press(road); }],
    ['손바닥만 밀렸다가 떨어짐', '그대로', 0, async (g, { road }) => { await g.palm(road); await g.up(0); }],
    ['손바닥 두 곳이 함께 밀렸다가 떨어짐', '그대로', 0, async (g, { road }) => { await g.down(0, road); await g.down(2, { x: road.x - 70, y: road.y + 20 }); await g.slide(0, { x: road.x + 28, y: road.y - 28 }, 8, i => g.slide(2, { x: road.x - 70 + 3.5 * i, y: road.y + 20 - 3.5 * i }, 1)); await g.up(0); await g.up(2); }],
    ['얹자마자 밀린 손바닥의 다른 자리가 길을 스침', '그대로', 0, async (g, { road }) => { await g.down(0, road); await g.slide(0, { x: road.x + 28, y: road.y - 28 }, 3); await g.press({ x: road.x + 60, y: road.y + 20 }, 50); await g.up(0); }],
    ['지도를 끌다가 멈춘 사이에 손바닥이 「가기」를 스침', '손', 0, async (g, { road }) => { const p = await g.at('.map-next-cue'); await g.down(1, road); await g.slide(1, { x: road.x + 100, y: road.y }); await g.wait(400); await g.down(0, p); await g.wait(200); await g.up(0); await g.up(1); }],
    ['두 손가락을 벌림', '손', 0, async (g, { road }) => { await g.down(1, road); await g.down(2, { x: road.x + 100, y: road.y }); await g.slide(1, { x: road.x - 60, y: road.y }); await g.up(1); await g.up(2); }],
    ['마우스로 10px 끎', '손', 0, async (g, { road }) => { const m = g.page.mouse; await m.move(road.x, road.y); await m.down(); for (let i = 1; i < 6; i++) await m.move(road.x + i * 2, road.y); await m.up(); }],
  ].map(([name, want, hits, act]) => async () => {
    const road = { x: width / 2 - 250, y: height / 2 + 150 }, g = await open('map', '.map-encounter-attack:not([hidden])'), place = async () => (await g.at('.map-place')).x, from = await place(); await act(g, { hit: await g.at('.map-encounter-attack'), road, side: { x: width - 90, y: road.y } }); await g.wait(1500);
    const s = await g.save(), n = Object.values(s.mapHits).reduce((a, b) => a + b, 0), moved = s.route === 'C01' ? Math.round(await place() - from) : 0, got = s.route !== 'C01' ? `${s.route}로 들어감` : await g.page.getAttribute('[data-action="map-hand"]', 'aria-pressed') === 'true' ? '손' : moved > 100 ? '걸음' : Math.abs(moved) < 30 ? '그대로' : '다른 데로 걸음';
    check(got === want && n === hits, `지도 · ${name} → ${got}(${moved}px)${n || hits ? `, 공격 ${n}번` : ''}`); return g;
  }),
];
let next = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (next < jobs.length) { const n = next++; await jobs[n]().then(g => g.close(), e => check(false, `${n + 1}번째 묶음이 멈춤: ${String(e.message).split('\n')[0]}`)); } }));
await browser.close(); console.log(errors.length ? errors : '화면 오류 없음'); if (bad.length || errors.length) { console.log(`실패 ${bad.length}`); process.exit(1); } console.log(`통과 ${width}x${height}`);
