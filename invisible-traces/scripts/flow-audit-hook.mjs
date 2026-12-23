// 완주 점검(check-flow.mjs)에 붙이는 계측. 재기만 하고 페이지를 고치지 않는다.
// 사용: HOOK=./flow-audit-hook.mjs PORT=<포트> OUT=<폴더> node scripts/check-flow.mjs [너비] [높이]   (TOUCH=1 가능)
//  - 소리: 설정의 소리를 켠 채(출력만 음소거) 페이지가 트는 소리를 audio-probe.js 로 기록한다.
//          → audio-log-<크기>.json, 겹침 요약 audio-overlaps-<크기>.json
//  - 글: 0.75초마다 공통 도구(_shared/intuitive-flow-20261211/text-audit.mjs)로 보이는 글자 수·중복을 잰다.
//          → text-<크기>.json(화면별 가장 글이 많았던 모습), 캡처 text-shots-<크기>/
import fs from 'node:fs';
import path from 'node:path';
import { textAudit } from '/Volumes/T7 Shield/iscreammedia_sc34/_shared/intuitive-flow-20261211/text-audit.mjs';

export const soundOn = true;
export const args = ['--mute-audio', '--autoplay-policy=no-user-gesture-required'];
let ctx, timer, busy = false, marked = 0, tick = 0;
const screens = new Map(); // 화면 이름 → Map(글 모습 → 기록)

// 지금 어느 화면인지와, 공통 도구가 주지 않는 것(보이는 글 덩어리, 닫힌 펼침 상자 속 글자 수, 누를 수 있는 단추 수).
const look = () => {
  const q = s => document.querySelector(s), body = document.body.classList;
  const modal = q('#modal-root .modal');
  const title = modal ? (modal.querySelector('h2,h3')?.textContent || modal.className).trim().slice(0, 20) : '';
  const route = q('.activity-layout')?.dataset.page || (body.contains('on-map') ? '지도' : q('[data-action="start"]') ? '처음' : '기타');
  const tags = [q('.story-film') && '영상', q('.strategy-ending.certificate') ? '인증서' : q('.ending-card') && '마무리', body.contains('gate-shut') && '틀린 직후'].filter(Boolean);
  const skip = 'button,a,[role=button],input,select,textarea,nav,script,style,noscript,svg,[aria-hidden="true"]';
  const visible = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false; }
    const r = el.getBoundingClientRect(); return r.width >= 2 && r.height >= 2 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
  const blocks = new Map(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.nodeValue.replace(/\s+/g, ' ').trim(), p = n.parentElement; if (!t || !p || p.closest(skip) || !visible(p)) continue; blocks.set(p, ((blocks.get(p) || '') + ' ' + t).trim()); }
  const count = s => s.replace(/[\s\p{P}\p{S}]/gu, '').length;
  let closedChars = 0; // 공통 도구는 닫힌 <details> 속 글도 센다(화면에는 안 보임). 따로 세어 뺀다.
  for (const [el, t] of blocks) if (el.closest('details:not([open])') && !el.closest('summary')) closedChars += count(t);
  const buttons = [...document.querySelectorAll('button:not([disabled]), [role=button]:not([aria-disabled="true"])')].filter(b => visible(b) && !b.closest('.activity-layout > header, .map-hud, .science-hud'));
  return { key: [route, ...tags, title && '창: ' + title].filter(Boolean).join(' · '), texts: [...blocks.values()], closedChars, buttons: buttons.length, toast: q('#toast.visible')?.textContent.trim() || '' };
};

async function sample() {
  if (busy) return; busy = true;
  try {
    const { page, steps, out, width, height } = ctx;
    if (steps.length > marked) { const names = steps.slice(marked); marked = steps.length;
      await page.evaluate(ns => { for (const n of ns) window.__audioLog?.push({ t: Date.now(), ev: 'mark', kind: 'step', name: n }); }, names); }
    if (++tick % 5) return;
    const a = await textAudit(page), v = await page.evaluate(look);
    const chars = a.chars - v.closedChars, sig = v.texts.join('|');
    const seen = screens.get(v.key) || new Map(); screens.set(v.key, seen);
    const top = Math.max(0, ...[...seen.values()].map(r => r.chars));
    if (!seen.has(sig)) seen.set(sig, { chars, blocks: a.blocks, buttons: v.buttons, longest: a.longestSentence, duplicates: a.duplicates, canvas: a.canvas, toast: v.toast, step: steps.at(-1) || '', texts: v.texts });
    // 새로 고침 순간에 걸린 찍기가 완주 봇의 찍기까지 15초 붙들지 않게 짧게 끊는다(2026-12-24).
    if (chars > top) await page.screenshot({ path: path.join(out, `text-shots-${width}x${height}`, v.key.replace(/[^\p{L}\p{N}]+/gu, '_') + '.png'), timeout: 2000 });
  } catch { /* 화면이 바뀌는 순간의 실패는 다음 차례에 다시 잰다 */ } finally { busy = false; }
}

export async function attach(c) {
  ctx = c; fs.mkdirSync(path.join(c.out, `text-shots-${c.width}x${c.height}`), { recursive: true });
  await c.page.addInitScript({ path: new URL('./audio-probe.js', import.meta.url).pathname.replace(/%20/g, ' ') });
  timer = setInterval(sample, 150);
}

// 기록에서 「같은 때 나는 소리」를 찾는다. 목소리 위 목소리, 영상 위 배경음·목소리, 같은 효과음 쌓임, 목소리 때 배경음 크기.
export function overlaps(log) {
  const last = log.at(-1)?.t ?? 0, spans = [], open = new Map(), byId = new Map(), marks = log.filter(e => e.ev === 'mark');
  const at = t => { let m = ''; for (const k of marks) { if (k.t > t) break; m = k.name; } return m; };
  for (const e of log) {
    // 새로 불러오면 앞 문서의 소리는 멈춤 기록 없이 사라진다.
    if (e.ev === 'mark' && e.name === 'page-load') { for (const s of open.values()) s.t1 = e.t; open.clear(); for (const s of spans) if (s.kind === 'sfx' && s.t1 > e.t) s.t1 = e.t; continue; }
    if (e.kind === 'sfx') { if (e.ev === 'start') { const s = { kind: 'sfx', name: e.name, t0: e.t, t1: e.t + (e.dur || 150) }; spans.push(s); if (e.id !== 'o') byId.set(e.id, s); } else if (e.ev === 'end' && byId.has(e.id)) byId.get(e.id).t1 = e.t; continue; }
    if (e.kind === 'step') continue;
    const k = e.kind + ':' + e.name;
    if (e.ev === 'playing' && !open.has(k)) { const s = { kind: e.kind, name: e.name, t0: e.t, t1: last, vol: e.vol }; open.set(k, s); spans.push(s); }
    else if ((e.ev === 'pause' || e.ev === 'end') && open.has(k)) { open.get(k).t1 = e.t; open.delete(k); }
  }
  const vols = log.filter(e => e.kind === 'bgm' && (e.ev === 'vol' || e.ev === 'playing' || e.ev === 'muted'));
  const bgmAt = t => { let v = null; for (const e of vols) { if (e.t > t) break; v = e.vol; } return v; };
  const both = (a, b) => Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0);
  const of = kind => spans.filter(s => s.kind === kind), row = (a, b, ms) => ({ a: a.name, b: b.name, ms: Math.round(ms), at: at(Math.max(a.t0, b.t0)), t: Math.max(a.t0, b.t0) - (log[0]?.t ?? 0) });
  const voice = of('voice'), sfx = of('sfx'), video = of('video'), bgm = of('bgm'), out = { voiceOnVoice: [], videoWithVoice: [], videoWithBgm: [], sameSfxStack: [], manySfx: [], voiceOverSfx: [] };
  voice.forEach((a, i) => voice.slice(i + 1).forEach(b => { const ms = both(a, b); if (ms >= 150) out.voiceOnVoice.push(row(a, b, ms)); }));
  for (const v of video) { for (const b of voice) { const ms = both(v, b); if (ms >= 300) out.videoWithVoice.push(row(v, b, ms)); }
    for (const b of bgm) { const ms = both(v, b), mid = (Math.max(v.t0, b.t0) + Math.min(v.t1, b.t1)) / 2; if (ms >= 600 && (bgmAt(mid) ?? b.vol) > .03) out.videoWithBgm.push({ ...row(v, b, ms), bgmVol: bgmAt(mid) ?? b.vol }); } }
  for (const s of sfx) { const live = sfx.filter(o => o !== s && o.t0 <= s.t0 && o.t1 > s.t0 + 20), same = live.filter(o => o.name === s.name);
    if (same.length >= 2) out.sameSfxStack.push({ name: s.name, atOnce: same.length + 1, at: at(s.t0) });
    if (live.length >= 4) out.manySfx.push({ name: s.name, atOnce: live.length + 1, names: live.map(o => o.name), at: at(s.t0) }); }
  for (const v of voice) for (const s of sfx) { const ms = both(v, s); if (ms >= 250 && s.t0 <= v.t0) out.voiceOverSfx.push(row(s, v, ms)); }
  const levels = { duringVoice: {}, noVoice: {} }; // 0.25초마다 배경음 크기를 본다
  for (let t = log[0]?.t ?? 0; t < last; t += 250) { if (!bgm.some(b => b.t0 <= t && b.t1 > t)) continue; const v = bgmAt(t); if (v == null) continue;
    const bucket = voice.some(s => s.t0 + 400 <= t && s.t1 > t) ? levels.duringVoice : voice.some(s => s.t0 - 400 < t && s.t1 + 600 > t) ? null : levels.noVoice; if (bucket) bucket[v] = (bucket[v] || 0) + 1; }
  return { counts: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])), bgmLevels: levels, played: { voice: voice.length, sfx: sfx.length, video: video.length, bgm: [...new Set(bgm.map(b => b.name))] }, ...out };
}

export async function done() {
  clearInterval(timer); while (busy) await new Promise(r => setTimeout(r, 50));
  const { page, out, width, height } = ctx, tag = `${width}x${height}`;
  const log = await page.evaluate(() => window.__audioLog || []).catch(() => []);
  fs.writeFileSync(path.join(out, `audio-log-${tag}.json`), JSON.stringify(log));
  const found = overlaps(log); fs.writeFileSync(path.join(out, `audio-overlaps-${tag}.json`), JSON.stringify(found, null, 1));
  const rows = [...screens].map(([key, seen]) => { const states = [...seen.values()].sort((a, b) => b.chars - a.chars); return { key, max: states[0].chars, states: states.slice(0, 4) }; }).sort((a, b) => b.max - a.max);
  fs.writeFileSync(path.join(out, `text-${tag}.json`), JSON.stringify(rows, null, 1));
  console.log(JSON.stringify({ audio: found.counts, played: found.played, textTop: rows.slice(0, 8).map(r => [r.key, r.max]) }));
}
