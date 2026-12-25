import test from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../src/data/game';
import { derive, fixtureFor, planResult, sanitize } from '../src/simulation/model';
import { BRIEFS, nextInstruction, progressPips } from '../src/ui/learning-guidance';
import { pageStep } from '../src/ui/mission-card';
import { strategyPages } from '../src/ui/stages-strategy';
import type { View } from '../src/ui/render';
import { RELATION_PICKED, IMPACT_PICKED, miss, missStep, clearMisses, cluesHint, relationHint, relationRuledOut, relationTarget, impactHint, pairHint, pairRuledOut, playHint, playRuledOut, scanHint, spotHabitHint, spotHint, wallHint } from '../src/ui/hint-ladder';
import { NEW_PLACES, SPOTS, nextPlace, placeDone } from '../src/data/new-places';
import { TARGETS } from '../src/data/game';

const plan = (classroom: string) => [{ actionId: classroom, site: 'classroom' }, { actionId: 'portionFood', site: 'cafeteria' }, { actionId: 'washHands', site: 'gym' }];

test('P09 교실은 환기나 기침 예절 가운데 하나를 놓으면 인정하고, 예전 완료 기록은 그대로 통과한다', () => {
  assert.equal(planResult(plan('ventilation')).success, true);
  assert.equal(planResult(plan('coughEtiquette')).success, true, '기침 단서가 있는 교실에 기침 예절을 놓은 계획');
  assert.equal(planResult(plan('coughEtiquette').slice(1)).success, false, '교실에 아무것도 없으면 남는다');
  assert.equal(planResult([...plan('coughEtiquette').slice(0, 2), { actionId: 'personalItems', site: 'gym' }]).success, false, '체육 공간 손 씻기는 대신할 수 없다');
  const old = fixtureFor(5, {}); old.strategy = { asked: [], placements: plan('ventilation'), simulated: true }; old.completed.push('P09');
  assert.ok(sanitize(JSON.parse(JSON.stringify(old))).completed.includes('P09'));
});

test('틀린 횟수는 3단계에서 멈추고, 맞히거나 활동을 옮기면 지워진다', () => {
  clearMisses();
  assert.deepEqual([miss('k'), miss('k'), miss('k'), miss('k')], [1, 2, 3, 3]);
  assert.equal(missStep('k'), 3); assert.equal(missStep('other'), 0);
  clearMisses('k'); assert.equal(missStep('k'), 0);
});

test('오답 안내는 단계마다 달라지고 어느 단계도 정답을 말하지 않는다', () => {
  const texts = (lines: string[]) => { assert.equal(new Set(lines).size, 3, lines.join(' / ')); return lines.join(' '); };
  // P02: 단서 이름을 말하지 않는다. 1단계는 상관없는 사진 수, 3단계는 상자에서 흔들리는 사진으로 보여 준다.
  const chosen = ['CL01', 'CL02', 'CL04', 'CL05', 'CL06'];
  const clues = texts([1, 2, 3].map(step => cluesHint(step, chosen)));
  assert.doesNotMatch(clues, /시계|운동화|급식표/); assert.match(cluesHint(1, chosen), /1장/);
  // P03: 맞는 생활 상황의 이름을 말하지 않고, 3단계에서 흐리게 지우는 보기는 틀린 것 하나다.
  for (const clue of DATA.p03.sourceNodes) {
    const hint = texts([1, 2, 3].map(step => relationHint(step, clue)));
    for (const t of TARGETS) assert.ok(!hint.includes(t.name), `${clue}: ${t.name}`);
    assert.notEqual(relationRuledOut(clue), relationTarget(clue));
  }
  for (const link of DATA.p04.links) assert.doesNotMatch(texts([1, 2, 3].map(step => impactHint(step, link.id))), /「나」|「친구」|「학교」|학교/);
  // 미션 3 카드: 어느 단계의 안내도 짝꿍 교실 카드의 이름이나 맞는 습관의 이름을 말하지 않는다.
  for (const pair of DATA.p05.pairs) for (const other of DATA.p05.pairs.filter(x => x.id !== pair.id))
    assert.ok(!texts([1, 2, 3].map(step => pairHint(step, pair.habit, other.id, []))).includes(pair.name), `${pair.habit} ← ${other.id}`);
  const habitName = (id: string) => DATA.p07.actionPool.find(a => a.id === id)!.name;
  for (const round of DATA.p06.rounds) for (const a of DATA.p07.actionPool.filter(a => !round.habits.includes(a.id)))
    for (const right of round.habits) assert.ok(!texts([1, 2, 3].map(step => playHint(step, round.id, a.id))).includes(habitName(right)), `${round.id} ← ${a.id}`);
  texts([1, 2, 3].map(scanHint));
  // 정답 칸을 빛낸다고 말하는 힌트는 없다(틀린 후보를 흐리게 지울 뿐).
  assert.doesNotMatch([scanHint(3), pairHint(3, 'washHands', 'cough', []), playHint(3, 'recorder', 'washHands')].join(' '), /빛나|빛이|보랏빛이 옅게/);
  // 카드 세 번째 도움은 틀린 카드 하나만 지운다(짝꿍도, 이미 맞힌 카드도 아님). 틀린 카드가 하나 남으면 지우지 않는다.
  for (const pair of DATA.p05.pairs) {
    const matched = DATA.p05.pairs.filter(x => x.id !== pair.id).slice(0, 2).map(x => x.id), out = pairRuledOut(pair.habit, matched);
    assert.ok(out && out !== pair.id && !matched.includes(out), pair.id);
    assert.equal(pairRuledOut(pair.habit, DATA.p05.pairs.filter(x => x.id !== pair.id).slice(0, 3).map(x => x.id)), '', '둘만 남으면 지우지 않는다');
  }
  for (const round of DATA.p06.rounds) assert.ok(!round.habits.includes(playRuledOut(round.habits)), round.id);
  // P09 벽·새 장소 점검: 어느 단계도 습관 이름을 말하지 않고 그림에서 볼 것만 묻는다.
  const habitNames = DATA.p07.actionPool.map(a => a.name);
  for (const site of ['classroom', 'cafeteria', 'gym']) { const [first, second] = [1, 2].map(step => wallHint(step, site)); assert.notEqual(first, second); for (const name of habitNames) assert.ok(!`${first} ${second}`.includes(name), `${site}: ${name}`); }
  for (const x of SPOTS) for (const step of [1, 2, 3]) for (const name of habitNames) assert.ok(!spotHabitHint(step, x.ask).includes(name), `${x.id}: ${name}`);
  assert.notEqual(spotHint(1), spotHint(2));
});

test('활동마다 상황 한 줄이 있고 결과를 미리 말하지 않는다', () => {
  for (const page of DATA.pages) assert.ok(BRIEFS[page.id]?.length > 10, page.id);
  for (const id of ['P05', 'P06']) assert.doesNotMatch(BRIEFS[id], /손 씻기|기침 예절|환기|개인 물품|덜어 먹기/, '짝은 학생이 찾는다');
  assert.doesNotMatch(Object.values(BRIEFS).join(' '), /줄어들어요|줄었어요/);
});

test('P01 신호 자리는 칸이 세로로 길어도 가로로 납작해도 칸 안에 있다', async () => {
  const { signalInBox } = await import('../src/ui/stages-observation');
  for (const site of DATA.p01.requiredSites) for (const [w, h] of [[406, 600], [720, 130], [1200, 675], [300, 300]]) {
    const [x, y] = signalInBox(site, w, h);
    assert.ok(x >= 8 && x <= 92 && y >= 8 && y <= 92, `${site} ${w}x${h}: ${x},${y}`);
  }
});

test('1번째 오답 안내는 고른 보기마다 다르고, 맞는 보기의 이름은 말하지 않는다', () => {
  const names: Record<string, string> = Object.fromEntries(TARGETS.map(t => [t.id, t.name]));
  for (const clue of DATA.p03.sourceNodes) {
    const right = relationTarget(clue), wrongs = Object.keys(RELATION_PICKED).filter(t => t !== right);
    const lines = wrongs.map(t => relationHint(1, clue, t));
    assert.equal(new Set(lines).size, wrongs.length, clue);
    for (const line of lines) assert.ok(!line.includes(names[right]), `${clue}: ${line}`);
  }
  const domainNames: Record<string, string> = { self: '「나」', others: '「친구」', school: '「학교」' };
  for (const link of DATA.p04.links) for (const d of Object.keys(IMPACT_PICKED).filter(d => d !== link.domain)) assert.ok(!impactHint(1, link.id, d).includes(domainNames[link.domain]));
  for (const pair of DATA.p05.pairs) { const lines = DATA.p05.pairs.filter(x => x.id !== pair.id).map(x => pairHint(1, pair.habit, x.id, [])); assert.equal(new Set(lines).size, lines.length, pair.id); }
});

test('새 장면 문제는 구역마다 하나씩, 답은 보기 안에 있고 틀렸을 때 안내는 답을 말하지 않는다', async () => {
  const { SCENARIOS, openScenarios, transferCheck, transferScene, TRANSFER_EMPTY } = await import('../src/ui/transfer-scene');
  assert.deepEqual(SCENARIOS.map(x => x.evidence), ['E1', 'E2', 'E3', 'E4', 'E5']);
  for (const sc of SCENARIOS) {
    for (const kind of ['where', 'action', 'reason'] as const) {
      const g = sc.groups[kind], answer = g.options.find(([id]) => id === sc.answer[kind]);
      assert.ok(answer, `${sc.id} ${kind}`); assert.equal(g.options.length, 3);
      assert.ok(!g.wrong.includes(answer![1]), `${sc.id} ${kind} 안내가 답을 말함`);
      const wrongPick = { ...sc.answer, [kind]: g.options.find(([id]) => id !== sc.answer[kind])![0] };
      assert.equal(transferCheck(wrongPick, sc.id).ok, false);
    }
    assert.equal(transferCheck(sc.answer, sc.id).ok, true);
    assert.ok(!transferScene(TRANSFER_EMPTY, false, sc.id).includes(sc.ok), '확인 전에는 풀이가 없다');
  }
  assert.deepEqual(openScenarios(['E1', 'E2']).map(x => x.id), ['library', 'group']);
});

test('예상 보기는 저장 검사와 화면이 같은 값을 쓰고, 시작한 뒤에는 고를 수 없다', async () => {
  const { PREDICTS, canPredict } = await import('../src/ui/predict');
  const s = fixtureFor(3, {}); s.route = 'P05';
  assert.ok(!canPredict(s) && !PREDICTS.P05, '카드 놀이는 예상을 묻지 않는다');
  for (const [route, p] of Object.entries(PREDICTS)) {
    const saved = sanitize({ ...JSON.parse(JSON.stringify(s)), predictions: Object.fromEntries(p.options.map(([id]) => [route, id]).slice(-1)) });
    assert.equal(saved.predictions[route], p.options.at(-1)![0], route);
  }
  assert.deepEqual(sanitize({ ...JSON.parse(JSON.stringify(s)), predictions: { P04: 'nonsense', P05: 'early', P99: 'x' } }).predictions, {});
});

test('새 장소 점검(P09): 여섯 곳은 다섯 습관을 모두 쓰고, 누를 자리는 그림 안에 있으며, 장소가 차례로 넘어간다', () => {
  assert.equal(SPOTS.length, 6); assert.deepEqual([...new Set(SPOTS.map(x => x.habit))].sort(), DATA.p07.actionPool.map(a => a.id).sort());
  for (const x of SPOTS) { const [left, top, w, h] = x.box; assert.ok(left >= 0 && top >= 0 && left + w <= 100 && top + h <= 100 && w >= 15 && h >= 15, x.id); for (const [gx, gy] of x.germs) assert.ok(gx > left - 3 && gx < left + w + 5 && gy > top - 3 && gy < top + h + 3, `${x.id} 병균 자리 ${gx},${gy}`); }
  const got: Record<string, number> = {}; assert.equal(nextPlace(got), NEW_PLACES[0]);
  for (const p of NEW_PLACES) { assert.equal(nextPlace(got), p); for (const x of p.spots) { assert.ok(!placeDone(p, got)); got[x.id] = 1; } }
  assert.ok(NEW_PLACES.every(p => placeDone(p, got))); assert.equal(nextPlace(got), undefined);
});

test('새 장소 점검(P09): 세 벽을 다 열면 점검부터 이어지고, 여섯 곳을 다 막은 뒤에야 마친 화면이 나온다', () => {
  const s = fixtureFor(5, {}), v = { card: '', focus: '', action: '' } as View; s.strategy = { asked: [], placements: plan('ventilation'), simulated: true }; derive(s);
  assert.match(strategyPages(s, v), /place-check/); assert.deepEqual(progressPips(s), [0, SPOTS.length]); assert.equal(pageStep(s, v)![1], 2, '「새 장소 점검」 단계');
  for (const x of SPOTS) s.checks[x.id] = 1; derive(s);
  v.card = NEW_PLACES.at(-1)!.id; assert.match(strategyPages(s, v), /점검 결과 보기/, '방금 막은 마지막 장소는 단추를 누를 때까지 남는다');
  v.card = ''; assert.match(strategyPages(s, v), /check-done/); assert.equal(nextInstruction(s, v), '아래 단추를 눌러요.');
});

test('새 장소 점검 기록은 있는 자리의 1·2만 저장하고, 옛 저장은 빈 기록으로 읽는다', () => {
  const s = JSON.parse(JSON.stringify(fixtureFor(5, {})));
  s.checks = { book: 1, air: 2, cough: 3, nope: 1, bottle: '1' };
  assert.deepEqual(sanitize(s).checks, { book: 1, air: 2 });
  delete s.checks; assert.deepEqual(sanitize(s).checks, {});
});
