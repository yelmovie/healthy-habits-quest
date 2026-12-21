import test from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../src/data/game';
import { fixtureFor, derive, addPlacement, placementKey } from '../src/simulation/model';
import { createWorld, step, levelFor, GROUND, HERO, type World, type Ev, type Input } from '../src/game/runner-core';

const idle: Input = { left: false, right: false, jump: false };
/** 오른쪽으로 달리며, 앞이 막히거나 악당이 가까우면 뛴다. */
function run(w: World, seconds: number, until: (ev: Ev) => boolean, jumpy = true): Ev[] {
  const all: Ev[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    const h = w.hero, ahead = [...w.level.solids, ...w.foes.filter(f => !f.out)].some(b => b.x > h.x && b.x - h.x < 70);
    const ev = step(w, { left: false, right: true, jump: jumpy && ahead && (h.ground ? Math.floor(t * 60) % 2 === 0 : true) }, 1 / 60);
    all.push(...ev);
    if (ev.some(until)) break;
  }
  return all;
}

test('달리기: 점프는 다시 땅에 내려오고, 발판 끝을 막 벗어나도·조금 일찍 눌러도 뛴다', () => {
  const s = fixtureFor(4, {}); const w = createWorld(levelFor(s)!);
  assert.equal(w.hero.y, GROUND - HERO.h);
  let ev = step(w, { ...idle, jump: true }, 1 / 60); assert.ok(ev.some(e => e.type === 'jump'));
  let top = w.hero.y; for (let i = 0; i < 90; i++) { step(w, { ...idle, jump: true }, 1 / 60); top = Math.min(top, w.hero.y); }
  assert.ok(GROUND - HERO.h - top > 90, '어린이 키 두 배쯤 뛴다'); assert.equal(w.hero.y, GROUND - HERO.h); assert.ok(w.hero.ground);
  step(w, idle, 1 / 60); step(w, { ...idle, jump: true }, 1 / 60);
  for (let i = 0; i < 80; i++) step(w, { ...idle, jump: true }, 1 / 60); // 누른 채로 있어도 저절로 또 뛰지 않는다
  assert.ok(w.hero.ground);
});

test('미션 4: 방울을 잡아야 깃발이 열리고, A는 다섯 구간 모두 흔적이 묻고 B는 바꾼 습관의 구간 하나만 막힌다', () => {
  const s = fixtureFor(4, {});
  const prep = createWorld(levelFor(s)!);
  prep.hero.x = prep.level.goal - 40; assert.ok(run(prep, 2, e => e.type === 'wall', false).some(e => e.type === 'wall' && e.id === 'goal'));
  assert.ok(!prep.done, '방울 없이는 도착하지 못한다');
  for (const action of DATA.p07.actionPool) {
    s.route = 'P08'; s.experiment = { ...s.experiment, action: action.id, prediction: 'fewer', tick: 0 };
    const a = createWorld(levelFor(s)!), evA = run(a, 60, e => e.type === 'goal');
    assert.ok(evA.some(e => e.type === 'goal'), '끝까지 달릴 수 있다'); assert.equal(a.traces, 5);
    s.experiment.tick = 2.5;
    // 2026-12-22: B는 처음엔 막힌 구간이 없고, 탁자 위 습관 단추를 밟아야 그 구간 하나가 막힌다(개념이 곧 조작 규칙).
    const levelB = levelFor(s)!; assert.equal(levelB.zones.filter(z => z.safe).length, 0);
    assert.ok(levelB.pads.some(p => p.group === `habit:${action.differenceEvent}` && p.icon === action.id), '바꾼 습관 단추가 있다');
    const skip = createWorld({ ...levelFor(s)!, pads: [] }); run(skip, 60, e => e.type === 'goal'); assert.equal(skip.traces, 5, '단추를 안 밟으면 A와 같다');
    const b = createWorld(levelB), evB = run(b, 60, e => e.type === 'goal');
    assert.equal(b.traces, 4); assert.deepEqual(levelB.zones.filter(z => z.safe).map(z => z.id), [action.differenceEvent]);
    assert.ok(evB.some(e => e.type === 'zone' && e.id === action.differenceEvent && e.safe), '막힌 구간을 지날 때 safe로 알린다');
    assert.deepEqual(levelB.zones.map(z => z.x), a.level.zones.map(z => z.x), '두 달리기의 길은 같다');
    s.experiment.tick = 5; assert.equal(levelFor(s), null, '두 번 다 달리면 비교 화면');
  }
});

test('미션 5: 흔적 벽은 막고 서 있고, 풀린 벽 다음에서 이어 달린다. 악당은 위에서 밟으면 사라진다', () => {
  const s = fixtureFor(5, {});
  const L = levelFor(s)!; assert.equal(L.walls.length, 3); assert.ok(L.stomp && L.springs.length > 0);
  const w = createWorld(L); w.hero.x = L.walls[0].x - 60;
  const ev = run(w, 3, e => e.type === 'wall', false);
  assert.ok(ev.some(e => e.type === 'wall' && e.id === 'classroom')); assert.ok(w.hero.x + HERO.w <= L.walls[0].x + 1);
  const foe = w.foes[0]; w.hero.x = foe.x + 4; w.hero.y = foe.y - HERO.h - 20; w.hero.vy = 200; w.hero.ground = false; w.hero.hurt = 0;
  let stomped = false; for (let i = 0; i < 30 && !stomped; i++) stomped = step(w, idle, 1 / 60).some(e => e.type === 'stomp');
  assert.ok(stomped && foe.out);
  // 트램펄린: 걸어서 지나가면 그대로, 뛰어서 올라타면 단추를 떼고 있어도 높은 방울까지 튄다
  const sp = L.springs[0], walk = createWorld(L); walk.hero.x = sp.x - 30; walk.foes.forEach(f => { f.out = true; });
  let sprung = false; for (let i = 0; i < 40; i++) sprung ||= step(walk, { ...idle, right: true }, 1 / 60).some(e => e.type === 'spring');
  assert.ok(!sprung && !walk.held, '걷기만 해서는 튀지도, 방울이 잡히지도 않는다');
  const hop = createWorld(L); hop.hero.x = sp.x + 20; hop.hero.y = GROUND - HERO.h - 60; hop.hero.ground = false; hop.foes.forEach(f => { f.out = true; });
  let top = hop.hero.y; for (let i = 0; i < 60; i++) { step(hop, idle, 1 / 60); top = Math.min(top, hop.hero.y); }
  assert.ok(GROUND - HERO.h - top > 200, '단추를 누르고 있지 않아도 끝까지 튄다'); assert.equal(hop.held, L.items[1].id);
  addPlacement(s, { actionId: 'ventilation', site: 'classroom' }); derive(s);
  const next = levelFor(s)!; assert.ok(next.walls[0].open && next.start > next.walls[0].x);
  // 실천: 계획마다 단추를 다 밟으면 그 계획의 열쇠가 나온다
  addPlacement(s, { actionId: 'portionFood', site: 'cafeteria' }); addPlacement(s, { actionId: 'washHands', site: 'gym' }); s.strategy.simulated = true; derive(s);
  assert.equal(levelFor(s), null, '기록을 마친 작전 화면은 달리기가 아니다');
  s.route = 'P10'; s.final.phase = 'apply';
  const apply = levelFor(s)!, a = createWorld(apply), keys = s.strategy.placements.map(placementKey), got: string[] = [];
  for (const pad of apply.pads.slice()) { a.hero.x = pad.x - HERO.w / 2; a.hero.y = pad.y - HERO.h / 2; a.hero.vy = 0; got.push(...step(a, idle, 1 / 600).filter(e => e.type === 'station').map(e => e.id)); }
  assert.deepEqual(got, keys);
});

test('미션 1 현장 단서 달리기: 단서 방울 여덟 개를 점프로 모으면 길에서 사라지고, 다 모아야 깃발에 닿는다. 단서를 담은 옛 기록은 달리지 않는다', () => {
  const s = fixtureFor(2, {}); s.clues = []; s.route = 'P02'; derive(s);
  const L = levelFor(s)!; assert.equal(L.items.length, DATA.clues.length); assert.ok(L.collect && L.needAll);
  const w = createWorld(L); w.hero.x = L.goal - 40;
  assert.ok(!run(w, 2, e => e.type === 'goal', false).some(e => e.type === 'goal'), '덜 모으면 도착하지 못한다');
  const got: string[] = []; const first = L.items[0];
  w.hero.x = first.x - 13; w.hero.y = first.y; w.hero.vy = -300; got.push(...step(w, idle, 1 / 60).filter(e => e.type === 'item').map(e => e.id));
  assert.deepEqual(got, [first.id]); assert.equal(L.items.length, DATA.clues.length - 1); assert.equal(w.held, '', '들지 않고 모은다');
  L.items.length = 0; w.hero.x = L.goal - 40; w.hero.y = GROUND - HERO.h; w.hero.vy = 0;
  assert.ok(run(w, 2, e => e.type === 'goal', false).some(e => e.type === 'goal'));
  s.clues = ['CL01']; assert.equal(levelFor(s), null);
});
