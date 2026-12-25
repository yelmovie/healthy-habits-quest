import test from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../src/data/game';
import { fixtureFor, derive, addPlacement, placementKey } from '../src/simulation/model';
import { createWorld, step, levelFor, GROUND, HERO, REACH, STICK, COOL, LEAVE, type World, type Ev, type Input } from '../src/game/runner-core';

const idle: Input = { left: false, right: false, jump: false };
/** 오른쪽으로 달리며, 앞이 막히거나 악당이 가까우면 뛴다. 몸에 병균이 붙어 문이 닫혀 있으면 문 앞 세면대에서 씻기를 기다린다. */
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

test('미션 4: 방울을 잡아야 깃발이 열리고, 1번은 다섯 구간 모두 병균이 붙고 2번은 바꾼 습관의 구간 하나만 막힌다', () => {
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

test('미션 4: 습관 단추를 지나쳤다가 돌아와 밟으면, 그 자리를 다시 지날 때 지킨 것으로 센다', () => {
  const s = fixtureFor(4, {}); s.route = 'P08';
  for (const action of DATA.p07.actionPool) {
    s.experiment = { ...s.experiment, action: action.id, prediction: 'fewer', tick: 2.5 };
    const w = createWorld(levelFor(s)!), pad = w.level.pads[0], zone = w.level.zones.find(z => z.id === action.differenceEvent)!; w.foes.forEach(f => { f.out = true; });
    const cross = () => { Object.assign(w.hero, { x: zone.x - HERO.w / 2 - 4, y: GROUND - HERO.h }); return Array.from({ length: 12 }, () => step(w, { ...idle, right: true }, 1 / 60)).flat().filter(e => e.type === 'zone').map(e => e.safe); };
    assert.deepEqual(cross(), [false]); assert.deepEqual(cross(), [], '같은 자리는 한 번만 센다'); assert.equal(w.traces, 1);
    Object.assign(w.hero, { x: pad.x - HERO.w / 2, y: pad.y - HERO.h / 2 }); assert.ok(step(w, idle, 1 / 60).some(e => e.type === 'station'));
    assert.deepEqual(cross(), [true], action.id); assert.equal(w.traces, 0);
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

// 2026-12-26: 벽 앞 그림을 보며 생각하는 동안 악당에게 밀려 벽에 닿으면 또 틀린 것으로 잠겼다.
test('미션 5: 벽 앞에 가만히 서 있으면 악당이 밀어도 부딪힌 것으로 세지 않고, 밀린 뒤 스스로 달려가면 바로 센다', () => {
  const w = createWorld(levelFor(fixtureFor(5, {}))!, 'washHands'); w.hero.x = w.level.walls[0].x - HERO.w;
  const rest: Ev[] = []; for (let i = 0; i < 600; i++) rest.push(...step(w, idle, 1 / 60));
  assert.ok(rest.filter(e => e.type === 'bump').length > 2, '악당은 그대로 와서 부딪힌다'); assert.equal(rest.filter(e => e.type === 'wall').length, 0, '밀려서 닿은 것은 세지 않는다');
  while (!step(w, idle, 1 / 60).some(e => e.type === 'bump')); // 막 부딪힌 순간부터 벽 쪽으로 달린다
  let t = 0; while (t < 2 && !step(w, { ...idle, right: true }, 1 / 60).some(e => e.type === 'wall')) t += 1 / 60;
  assert.ok(t > .3 && t < .5, `다시 움직일 수 있게 되자마자 센다(${t.toFixed(2)}초)`);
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

test('손소독제 공격: 앞으로 닿는 거리 안의 악당만 사라지고, 누르고 있어도 한 번만 나가며, 바로 뒤에 있으면 돌아서 뿌린다', () => {
  const s = fixtureFor(4, {}), at = (gap: number) => { const w = createWorld(levelFor(s)!), f = w.foes[0]; w.foes.length = 1; f.min = f.max = f.x = 600; f.speed = 0; w.hero.x = 600 + f.w / 2 - gap - HERO.w / 2; return w; };
  const hits = (w: World, n: number, held = false) => { const all: Ev[] = []; for (let i = 0; i < n; i++) all.push(...step(w, { ...idle, fire: held || i === 0 }, 1 / 60)); return all; };
  const near = at(REACH - 20), ev = hits(near, 3);
  assert.ok(ev.some(e => e.type === 'spray') && ev.some(e => e.type === 'hit')); assert.ok(near.foes[0].out && near.foes[0].hitAt > 0 && LEAVE > 0, '맞은 악당은 놀란 뒤 사라진다');
  assert.ok(!hits(at(REACH + 60), 40).some(e => e.type === 'hit'), '멀면 닿지 않는다');
  const hold = hits(at(REACH + 60), Math.ceil(COOL * 60 * 3), true); assert.equal(hold.filter(e => e.type === 'spray').length, 1, '꾹 눌러도 한 번');
  const back = at(-60); back.hero.face = 1; assert.ok(hits(back, 3).some(e => e.type === 'hit')); assert.equal(back.hero.face, -1);
  // 모든 달리기 길에 악당이 있다: 공격 단추가 쓸모없는 길은 없다.
  for (const [n, route] of [[2, 'P02'], [4, 'P07'], [5, 'P09']] as const) { const x = fixtureFor(n, {}); x.route = route; if (route === 'P02') { x.clues = []; derive(x); } assert.ok(levelFor(x)!.foes.length > 0, route); }
});

test('급식실: 병균이 몸에 붙으면 깃발 문이 닫히고, 세면대나 손소독제로 다 떨어뜨려야 열린다', () => {
  const s = fixtureFor(4, {}); s.route = 'P08'; s.experiment = { ...s.experiment, action: 'washHands', prediction: 'fewer', tick: 0 };
  const L = levelFor(s)!; assert.ok(L.needClean && L.sinks.length >= 3 && L.gels.length >= 2, '길 중간에도 씻을 곳이 있다');
  const w = createWorld(L), z = L.zones[0]; w.foes.length = 0; w.hero.x = z.x - 20;
  for (let i = 0; i < 12; i++) step(w, { ...idle, right: true }, 1 / 60); assert.equal(w.stuck, STICK); assert.equal(w.traces, 1);
  // 손소독제: 잡는 순간 모두 떨어진다. 견주는 기록(traces)은 그대로다.
  const gel = L.gels[0]; w.hero.x = gel.x - HERO.w / 2; w.hero.y = gel.y - HERO.h / 2; w.hero.vy = 0; const got = step(w, idle, 1 / 600);
  assert.ok(got.some(e => e.type === 'gel') && got.some(e => e.type === 'clean')); assert.equal(w.stuck, 0); assert.equal(w.traces, 1);
  // 문: 병균이 있으면 벽처럼 막고, 문 앞 세면대에 서 있으면 하나씩 떨어진 뒤 열린다.
  w.stuck = STICK; w.hero.x = L.goal - 70; w.hero.y = GROUND - HERO.h; w.hero.vy = 0; w.hero.ground = true; const all: Ev[] = [];
  for (let i = 0; i < 20; i++) all.push(...step(w, { ...idle, right: true }, 1 / 60)); assert.ok(!w.done && all.some(e => e.type === 'wall' && e.id === 'goal'), '더러우면 막힌다');
  for (let i = 0; i < 240 && !w.done; i++) all.push(...step(w, { ...idle, right: true }, 1 / 60));
  assert.equal(all.filter(e => e.type === 'wash').length, STICK); assert.ok(w.done, '다 씻으면 지나간다'); assert.equal(w.stuck, 0);
});
