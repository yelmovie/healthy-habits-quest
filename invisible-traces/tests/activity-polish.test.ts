import test from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../src/data/game';
import { derive, fixtureFor, planResult, sanitize } from '../src/simulation/model';
import { BRIEFS } from '../src/ui/learning-guidance';
import { miss, missStep, clearMisses, cluesHint, relationHint, relationPair, relationTarget, impactHint, sourceHint, washHint, zoneHint, explainHint, planHint, scanHint } from '../src/ui/hint-ladder';

const plan = (classroom: string) => [{ actionId: classroom, site: 'classroom' }, { actionId: 'portionFood', site: 'cafeteria' }, { actionId: 'washHands', site: 'gym' }];

test('P09 교실은 환기나 기침 예절 가운데 하나를 놓으면 인정하고, 예전 완료 기록은 그대로 통과한다', () => {
  assert.equal(planResult(plan('ventilation')).success, true);
  assert.equal(planResult(plan('coughEtiquette')).success, true, '기침 단서가 있는 교실에 기침 예절을 놓은 계획');
  assert.equal(planResult(plan('coughEtiquette').slice(1)).success, false, '교실에 아무것도 없으면 남는다');
  assert.equal(planResult([...plan('coughEtiquette').slice(0, 2), { actionId: 'personalItems', site: 'gym' }]).success, false, '체육 공간 손 씻기는 대신할 수 없다');
  const old = fixtureFor(5, {}); old.strategy = { asked: [], placements: plan('ventilation'), simulated: true }; derive(old);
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
  // P02: 단서 이름이나 문장을 말하지 않는다. 3단계는 개수와 장소만.
  const chosen = ['CL01', 'CL02', 'CL04', 'CL05', 'CL06'];
  const clues = texts([1, 2, 3].map(step => cluesHint(step, chosen)));
  assert.doesNotMatch(clues, /시계|운동화|급식표/); assert.match(cluesHint(3, chosen), /1개.*교실/);
  // P03: 맞는 생활 상황의 이름을 말하지 않고, 3단계에서 남기는 두 보기에는 맞는 것이 들어 있다.
  for (const clue of DATA.p03.sourceNodes) {
    const hint = texts([1, 2, 3].map(step => relationHint(step, clue)));
    assert.doesNotMatch(hint, /손·물건의 접촉|함께 있는 환경|기침과 주변 공간|음식·식기의 사용/);
    assert.equal(relationPair(clue).length, 2); assert.ok(relationPair(clue).includes(relationTarget(clue)));
  }
  for (const link of DATA.p04.links) assert.doesNotMatch(texts([1, 2, 3].map(step => impactHint(step, link.id))), /친구·주변 사람|학급·학교생활/);
  assert.doesNotMatch(texts([1, 2, 3].map(sourceHint)), /책/);
  assert.doesNotMatch(texts([1, 2, 3].map(washHint)), /공을 만지기 전/);
  assert.doesNotMatch(texts([1, 2, 3].map(step => zoneHint(step, '손 씻기'))), /왼쪽|가운데|오른쪽/);
  texts([1, 2, 3].map(explainHint)); texts([1, 2, 3].map(scanHint));
  // P09: 1·2단계는 행동 이름을 말하지 않고, 3단계에서만 절반을 함께 푼다.
  for (const site of ['classroom', 'cafeteria', 'gym']) {
    const [first, second] = [1, 2].map(step => planHint(step, [site]));
    for (const action of DATA.p09.actions) assert.ok(!first.includes(action.label) && !second.includes(action.label), `${site}: ${action.label}`);
    assert.notEqual(planHint(3, [site]), second);
  }
});

test('활동마다 상황 한 줄이 있고 결과를 미리 말하지 않는다', () => {
  for (const page of DATA.pages) assert.ok(BRIEFS[page.id]?.length > 10, page.id);
  assert.doesNotMatch(BRIEFS.P05, /책/, '시작한 곳은 학생이 찾는다');
  assert.doesNotMatch(Object.values(BRIEFS).join(' '), /줄어들어요|줄었어요/);
});

test('P01 신호 자리는 칸이 세로로 길어도 가로로 납작해도 칸 안에 있다', async () => {
  const { signalInBox } = await import('../src/ui/stages-observation');
  for (const site of DATA.p01.requiredSites) for (const [w, h] of [[406, 600], [720, 130], [1200, 675], [300, 300]]) {
    const [x, y] = signalInBox(site, w, h);
    assert.ok(x >= 8 && x <= 92 && y >= 8 && y <= 92, `${site} ${w}x${h}: ${x},${y}`);
  }
});
