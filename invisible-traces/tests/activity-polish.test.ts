import test from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../src/data/game';
import { derive, fixtureFor, planResult, sanitize } from '../src/simulation/model';
import { BRIEFS } from '../src/ui/learning-guidance';
import { RELATION_PICKED, IMPACT_PICKED, SOURCE_PICKED, ZONE_PICKED, EXPLAIN_PICKED, miss, missStep, clearMisses, cluesHint, relationHint, relationRuledOut, relationTarget, impactHint, sourceHint, sourceRuledOut, washHint, zoneHint, explainHint, planHint, scanHint } from '../src/ui/hint-ladder';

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
  // P03: 맞는 생활 상황의 이름을 말하지 않고, 3단계에서 흐리게 지우는 보기는 틀린 것 하나다.
  for (const clue of DATA.p03.sourceNodes) {
    const hint = texts([1, 2, 3].map(step => relationHint(step, clue)));
    assert.doesNotMatch(hint, /손·물건의 접촉|함께 있는 환경|기침과 주변 공간|음식·식기의 사용/);
    assert.notEqual(relationRuledOut(clue), relationTarget(clue));
  }
  for (const link of DATA.p04.links) assert.doesNotMatch(texts([1, 2, 3].map(step => impactHint(step, link.id))), /친구·주변 사람|학급·학교생활/);
  assert.doesNotMatch(texts([1, 2, 3].map(step => sourceHint(step))), /책/);
  assert.doesNotMatch(texts([1, 2, 3].map(washHint)), /공을 만지기 전/);
  assert.doesNotMatch(texts([1, 2, 3].map(step => zoneHint(step, '손 씻기'))), /왼쪽|가운데|오른쪽/);
  texts([1, 2, 3].map(step => explainHint(step))); texts([1, 2, 3].map(scanHint));
  // 정답 칸을 빛낸다고 말하는 힌트는 없다(틀린 후보를 흐리게 지울 뿐).
  assert.doesNotMatch([scanHint(3), washHint(3), sourceHint(3)].join(' '), /빛나|빛이|보랏빛이 옅게/);
  // P05 세 번째 도움은 틀린 물건 하나만 지운다(책도, 방금 고른 것도 아님).
  for (const node of ['', 'studentA', 'studentC']) { const out = sourceRuledOut(node); assert.notEqual(out, 'book'); assert.notEqual(out, node); }
  // P09: 1·2단계는 행동 이름을 말하지 않고, 3단계는 맞는 행동 이름 대신 안 맞는 카드 하나를 지운다.
  for (const site of ['classroom', 'cafeteria', 'gym']) {
    const [first, second] = [1, 2].map(step => planHint(step, [site]));
    for (const action of DATA.p09.actions) assert.ok(!first.includes(action.label) && !second.includes(action.label), `${site}: ${action.label}`);
    assert.notEqual(planHint(3, [site]), second);
    const right = { classroom: ['환기', '기침 예절'], cafeteria: ['음식 덜어 먹기'], gym: ['손 씻기'] }[site]!;
    for (const label of right) assert.ok(!planHint(3, [site]).includes(label), `${site} 3단계: ${label}`);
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

test('1번째 오답 안내는 고른 보기마다 다르고, 맞는 보기의 이름은 말하지 않는다', async () => {
  const { differenceZone } = await import('../src/ui/stages-strategy');
  const names: Record<string, string> = { contact: '손·물건의 접촉', 'shared-environment': '함께 있는 환경', respiratory: '기침과 주변 공간', meal: '음식·식기의 사용' };
  for (const clue of DATA.p03.sourceNodes) {
    const right = relationTarget(clue), wrongs = Object.keys(RELATION_PICKED).filter(t => t !== right);
    const lines = wrongs.map(t => relationHint(1, clue, t));
    assert.equal(new Set(lines).size, wrongs.length, clue);
    for (const line of lines) assert.ok(!line.includes(names[right]), `${clue}: ${line}`);
  }
  const domainNames: Record<string, string> = { self: '「나」', others: '친구·주변 사람', school: '학급·학교생활' };
  for (const link of DATA.p04.links) for (const d of Object.keys(IMPACT_PICKED).filter(d => d !== link.domain)) assert.ok(!impactHint(1, link.id, d).includes(domainNames[link.domain]));
  for (const node of Object.keys(SOURCE_PICKED)) assert.doesNotMatch(sourceHint(1, node), /책/);
  for (const a of DATA.p07.actionPool) for (const z of Object.keys(ZONE_PICKED).filter(z => z !== differenceZone(a.id))) assert.ok(!zoneHint(1, a.name, z).includes({ left: '왼쪽', center: '가운데', right: '오른쪽' }[differenceZone(a.id)]!));
  for (const a of DATA.p07.actionPool) for (const m of Object.keys(EXPLAIN_PICKED).filter(m => m !== a.metric)) assert.ok(explainHint(1, m).length > explainHint(1).length);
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
  assert.ok(!canPredict(s), '시작한 곳을 찾기 전에는 손 씻기 예상을 묻지 않는다');
  s.timeline.source = 'book'; assert.ok(canPredict(s));
  for (const [route, p] of Object.entries(PREDICTS)) {
    const saved = sanitize({ ...JSON.parse(JSON.stringify(s)), predictions: Object.fromEntries(p.options.map(([id]) => [route, id]).slice(-1)) });
    assert.equal(saved.predictions[route], p.options.at(-1)![0], route);
  }
  assert.deepEqual(sanitize({ ...JSON.parse(JSON.stringify(s)), predictions: { P05: 'nonsense', P99: 'x' } }).predictions, {});
  s.timeline.source = 'book'; s.timeline.tried = [4.5]; assert.ok(!canPredict(s), '손 씻는 때를 넣어 본 뒤에는 예상을 받지 않는다');
});

test('P05 결론 고르기: 틀린 보기마다 다른 안내, 3번째는 틀린 보기 하나만 흐리게, 정답 이름은 말하지 않는다', async () => {
  const { PREDICTS, concludeHint, CONCLUDE_OUT } = await import('../src/ui/predict');
  const wrongIds = PREDICTS.P05.options.map(([id]) => id).filter(id => id !== 'early');
  const first = wrongIds.map(id => concludeHint(1, id));
  assert.equal(new Set(first).size, wrongIds.length, '보기마다 다른 1번째 안내');
  assert.ok(first.every(Boolean));
  assert.ok(wrongIds.includes(CONCLUDE_OUT), '지우는 보기는 틀린 보기');
  const early = PREDICTS.P05.options.find(([id]) => id === 'early')![1];
  for (const id of wrongIds) for (const step of [1, 2, 3]) assert.ok(!concludeHint(step, id).includes(early), `정답 「${early}」를 말함: ${step}`);
});
