import test from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../src/data/game';
import { TRACE_NOTICE, TRACE_LINE_PAGES } from '../src/game/school-map';
import { fixtureFor } from '../src/simulation/model';
import { comparisonBoard, comparisonTasks } from '../src/ui/stages-strategy';
import { STEPS, learningGuide } from '../src/ui/learning-guidance';
import { SCENARIOS } from '../src/ui/transfer-scene';
import { confirmResetHtml, replayConfirmHtml, reExperimentHtml } from '../src/ui/modal-content';

// 보라색(형광) 흔적은 병균이 옮는 길을 보여 주는 모형이고 감염 확인이 아니다(흔적이 나오는 활동의 아래 막대와 지도가 같은 한 줄을 쓴다). 2026-12-24 아이 말로 고침.
test('모형 안내 한 줄은 옮는 길을 보여 주는 모형이며 병에 걸렸다는 뜻이 아니라고 말한다', () => {
  assert.match(TRACE_NOTICE, /^보라색 흔적은 병균이 옮아가는 길을 보여 주는 모형이에요\./);
  assert.match(TRACE_NOTICE, /병에 걸렸다는 뜻이 아니에요\.$/);
});

test('모형 안내 한 줄은 흔적이 나오는 P01(관찰)·P08(같은 길 비교)에만 붙고, 견준 뒤에는 병균 그림 수가 5장에서 4장으로 보인다', () => {
  assert.deepEqual([...TRACE_LINE_PAGES].sort(), ['P01', 'P08']);
  const s = fixtureFor(5, {});
  s.experiment.action = DATA.p07.actionPool[0].id; s.experiment.pinned = DATA.p07.actionPool[0].differenceEvent;
  assert.match(comparisonTasks(s), /5장[\s\S]*4장/);
});

test('두 번 달리기는 같은 길에서 습관 하나만 바꾼다: 설명 창이 같은 길이라 말하고, 두 줄의 다섯 그림은 바꾼 습관 한 장만 다르다', () => {
  assert.match(STEPS.P08[0][1], /같은 길을 두 번/);
  for (const action of DATA.p07.actionPool) {
    const s = fixtureFor(5, {});
    s.experiment.action = action.id; s.experiment.pinned = '';
    const board = comparisonBoard(s), rows = board.split('run-row').slice(1).map(row => [...row.matchAll(/assets\/((?:now|good)-\w+)-/g)].map(m => m[1]));
    assert.equal(rows.length, 2); assert.equal(rows[0].length, 5, action.id); assert.equal(rows[1].length, 5, action.id);
    const words = board.replace(/<[^>]+>/g, ''); assert.ok(words.includes('같은 길, 그냥 달리기') && words.includes(`같은 길, ${action.name}만 지키기`), action.id);
    const changed = rows[0].filter((name, i) => name !== rows[1][i]);
    assert.equal(changed.length, 1, action.id); assert.deepEqual(rows[1].filter(name => name.startsWith('good-')), [changed[0].replace('now-', 'good-')]);
  }
});

test('사람을 가리켜 묻지 않는다: 현장 질문과 힌트는 물건·행동을 묻는다', () => {
  for (const q of DATA.p09.questions) assert.doesNotMatch(q.text, /누가|누구/, q.id);
  for (const x of SCENARIOS) for (const g of Object.values(x.groups)) assert.doesNotMatch(g.wrong, /누가/, x.id);
  const s = fixtureFor(1, {});
  assert.match(learningGuide(s), /누구 탓인지 찾는 것이 아니라/);
});

test('다시 실험·초기화 확인창은 새로 쓰는 기록과 그대로인 기록을 나눠 보여 준다', () => {
  const scope = (html: string) => [...html.matchAll(/<dt>(.*?)<\/dt><dd>(.*?)<\/dd>/g)].map(m => [m[1], m[2]]);
  // 끝낸 미션 다시 하기: 그 미션의 두 활동만 연습으로 새로 쓰고 본편은 그대로.
  const replay = scope(replayConfirmHtml(4));
  assert.deepEqual(replay.map(r => r[0]), ['새로 쓰는 기록', '그대로인 기록']);
  assert.ok(DATA.stages[3].pages.every(id => replay[0][1].includes(DATA.pages.find(p => p.id === id)!.name)));
  assert.match(replay[1][1], /지금까지 한 연구 기록/);
  // 미션 4를 마친 뒤: 본편의 실험 기록은 그대로 두고 연습으로 한다.
  const done = scope(reExperimentHtml('손 씻기'));
  assert.match(done[0][1], /연습.*바꿀 습관.*내 예상.*달리기/);
  assert.match(done[1][1], /손 씻기/);
  // 새 연구 시작: 모든 본편 기록이 범위이고 설정은 그대로.
  const reset = scope(confirmResetHtml(false));
  assert.match(reset[0][1], /미션 1~5/);
  assert.match(reset[1][1], /설정/);
});
