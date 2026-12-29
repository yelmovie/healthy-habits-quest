// 인증서 디자인(2026-11-22) 확인: 화면 크기마다 종이 크기·한 화면 안·인쇄(용지에서 시작하는 자리, 손으로 쓸 빈칸 실제 크기)·PNG.
// 종이 밖 단추(2026-12-24 「닫기」 추가): 잘림·가림·44px, 닫기 → 새로 고침 → 다시 열기, 두 번 누르기. 어긋나면 종료 코드 1.
// 사용: 미리보기(또는 운영)를 띄운 뒤 BASE=<주소> OUT=<결과 폴더> node --import tsx scripts/check-cert.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fixtureFor, derive, placementKey } from '../src/simulation/model.ts';

const out = path.resolve(process.env.OUT || '../.tmp/cert-design-20261122/after'); fs.mkdirSync(out, { recursive: true });
const base = process.env.BASE || 'http://127.0.0.1:5433/';
const KEY = 'invisible-traces-science-save-v1';
const s = fixtureFor(5, { music: false, sfx: false, voice: false, reduced: true, large: false });
s.strategy = { asked: [], placements: [{ site: 'classroom', actionId: 'ventilation' }, { site: 'cafeteria', actionId: 'portionFood' }, { site: 'gym', actionId: 'washHands' }], simulated: true }; s.checks = { book: 1, air: 1, cough: 1, bottle: 1, berry: 1, stew: 1 };
s.final.applied = s.strategy.placements.map(placementKey); s.final.hands = ['palm', 'back', 'fingers']; derive(s); s.final.phase = 'certificate'; s.route = 'P10'; s.lastRoute = 'P10';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--mute-audio', '--disable-breakpad'] });
const report = [];
for (const [w, h] of [[1280, 800], [1024, 768], [1892, 823], [1920, 1080], [800, 1280], [844, 390]]) {
  const tag = `${w}x${h}`; console.error('size', tag);
  const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', acceptDownloads: true });
  const page = await context.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
  await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, s]);
  await page.goto(base, { waitUntil: 'load', timeout: 30000 }); await page.waitForSelector('[data-cert-paper]', { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(600);
  const geom = () => page.evaluate(() => {
    const p = document.querySelector('[data-cert-paper]').getBoundingClientRect(); const c = document.querySelector('.cert-content').getBoundingClientRect();
    const over = [...document.querySelectorAll('.cert-content *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < c.left - 1 || r.right > c.right + 1 || r.top < c.top - 1 || r.bottom > c.bottom + 1 || e.scrollWidth > e.clientWidth + 1); }).map(e => e.className || e.tagName);
    const contrast = (() => { const lum = rgb => { const [r, g, b] = rgb.match(/\d+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
      const paperL = lum('rgb(255, 249, 232)'); return Object.fromEntries(['.cert-award', '.cert-kicker', '.cert-slot small', '.cert-foot small', '.cert-credit'].map(sel => { const e = document.querySelector(sel); const cs = getComputedStyle(e); const bg = cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? paperL : lum(cs.backgroundColor); const L = lum(cs.color); return [sel, +((Math.max(L, bg) + .05) / (Math.min(L, bg) + .05)).toFixed(2)]; })); })();
    return { paperW: Math.round(p.width), paperH: Math.round(p.height), widthShare: +(p.width / innerWidth).toFixed(2), inView: p.top >= 0 && p.left >= 0 && p.bottom <= innerHeight && p.right <= innerWidth, overflow: over, contrast, scrollY: document.scrollingElement.scrollHeight > innerHeight };
  });
  // 약속과 인증서에서 학교 그림이 머리글 뒤까지 이어져야 한다.
  const coversScreen = () => page.locator('.ending-background').evaluate(img => {
    const r = img.getBoundingClientRect();
    return img.naturalWidth > 0 && r.left <= 0 && r.top <= 0 && r.right >= innerWidth && r.bottom >= innerHeight;
  });
  const r = { tag, empty: await geom(), certificateBackground: await coversScreen() };
  // 제작 표기 자리의 테두리 그림에서 종이색과 뚜렷이 다른 점 수. 0보다 크면 비눗방울과 겹친 것이다.
  r.creditOnArt = await page.evaluate(() => { const f = document.querySelector('.cert-frame'), F = f.getBoundingClientRect(), C = document.querySelector('.cert-credit').getBoundingClientRect(), k = f.naturalWidth / F.width;
    const g = Object.assign(document.createElement('canvas'), { width: f.naturalWidth, height: f.naturalHeight }).getContext('2d'); g.drawImage(f, 0, 0);
    const d = g.getImageData((C.left - F.left) * k, (C.top - F.top) * k, C.width * k, C.height * k).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 42) n++; return n; });
  await page.screenshot({ path: `${out}/cert-${tag}.png` });
  await page.emulateMedia({ media: 'print' }); await page.screenshot({ path: `${out}/cert-print-${tag}.png`, fullPage: true });
  r.printPanelHidden = await page.evaluate(() => getComputedStyle(document.querySelector('.cert-panel')).display === 'none');
  // 인쇄 매체에서 종이는 297mm. 빈칸 밑줄 길이와 밑줄 위 높이를 cm로 잰다.
  r.blanksCm = await page.evaluate(() => { const p = document.querySelector('[data-cert-paper]').getBoundingClientRect(); const mm = p.width / 297;
    return Object.fromEntries([...document.querySelectorAll('.cert-slot')].map(s => { const b = s.querySelector('b').getBoundingClientRect(); return [s.className.split('cert-slot-')[1], { w: +(b.width / mm / 10).toFixed(2), h: +(b.height / mm / 10).toFixed(2) }]; })); });
  // 종이가 용지 왼쪽 위 모서리에 붙는지(mm). 밀리면 오른쪽·아래 테두리가 잘린다.
  r.printOffsetMm = await page.evaluate(() => { const p = document.querySelector('[data-cert-paper]').getBoundingClientRect(); return [p.left, p.top].map(v => +(v / 96 * 25.4).toFixed(1)); });
  if (tag === '1280x800') { await page.pdf({ path: `${out}/cert-print.pdf`, preferCSSPageSize: true, printBackground: true }); }
  await page.emulateMedia({ media: 'screen' });
  if (tag === '1280x800') {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('[data-action="cert-png"]')]);
    const file = `${out}/cert-saved.png`; await dl.saveAs(file); r.png = { name: dl.suggestedFilename(), bytes: fs.statSync(file).size };
  }
  r.buttons = await page.evaluate(() => [...document.querySelectorAll('.cert-panel .btn')].map(b => { const q = b.getBoundingClientRect(), hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
    return { text: b.textContent.trim(), w: Math.round(q.width), h: Math.round(q.height), ok: q.height >= 44 && q.top >= 0 && q.left >= 0 && q.bottom <= innerHeight && q.right <= innerWidth && b.contains(hit) }; }));
  const card = '.ending-card [data-action="certificate"]', saved = () => page.evaluate(k => { const v = JSON.parse(localStorage.getItem(k)); return `${v.final.phase} ${v.completed.includes('P10') ? 'P10' : '-'}`; }, KEY);
  await page.click('[data-action="cert-close"]'); await page.waitForSelector(card); r.closed = await saved(); r.endingBackground = await coversScreen(); await page.screenshot({ path: `${out}/cert-closed-${tag}.png` });
  await page.reload({ waitUntil: 'load' }); await page.waitForSelector(card); r.reloaded = await saved();
  await page.click(card); await page.waitForSelector('[data-cert-paper]'); r.reopened = await saved();
  const at = await page.locator('[data-action="cert-close"]').boundingBox(); await page.mouse.dblclick(at.x + at.width / 2, at.y + at.height / 2); await page.waitForTimeout(300); r.twice = await saved();
  r.ok = !errors.length && r.certificateBackground && r.endingBackground && r.creditOnArt === 0 && r.printPanelHidden && r.printOffsetMm.every(v => v === 0) && r.buttons.length === 4 && r.buttons.every(b => b.ok) && r.closed === 'ending P10' && r.reloaded === 'ending P10' && r.reopened === 'certificate P10' && r.twice === 'ending P10';
  r.errors = errors; report.push(r); await context.close();
}
await browser.close();
fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1)); console.log(JSON.stringify(report, null, 1)); process.exitCode = report.every(r => r.ok) ? 0 : 1;
