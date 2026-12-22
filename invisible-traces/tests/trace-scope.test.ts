import test from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../src/data/game';
import { TRACE_NOTICE, TRACE_LINE_PAGES } from '../src/game/school-map';
import { fixtureFor } from '../src/simulation/model';
import { comparisonBoard } from '../src/ui/stages-strategy';
import { learningGuide } from '../src/ui/learning-guidance';
import { SCENARIOS } from '../src/ui/transfer-scene';
import { confirmResetHtml, replayConfirmHtml, reExperimentHtml } from '../src/ui/modal-content';

// 2026-12-22: 형광 흔적은 전달을 보여 주는 모형이고 감염 확인이 아니다(흔적이 나오는 활동의 아래 막대와 지도가 같은 한 줄을 쓴다).
test('모형 안내 한 줄은 전달을 보여 주는 모형이며 감염 확인이 아니라고 말한다', () => {
  assert.match(TRACE_NOTICE, /^형광 흔적은 전달을 보여 주는 모형이에요\./);
  assert.match(TRACE_NOTICE, /감염을 확인한 것이 아니에요\.$/);
});

test('모형 안내 한 줄은 형광 흔적이 나오는 P01(관찰)·P08(같은 길 비교)에만 붙는다', () => {
  assert.deepEqual([...TRACE_LINE_PAGES].sort(), ['P01', 'P08']);
  // 줄 이름에서 「모형」은 빼도(아래 한 줄이 말한다) 흔적 수는 남는다.
  const s = fixtureFor(5, {});
  s.experiment.action = DATA.p07.actionPool[0].id;
  assert.match(comparisonBoard(s), /흔적 5곳[\s\S]*흔적 4곳/);
});

test('A·B 비교는 같은 길에서 습관 하나만 바꾼 것임을 두 줄 모두에 적는다', () => {
  for (const action of DATA.p07.actionPool) {
    const s = fixtureFor(5, {});
    s.experiment.action = action.id;
    const board = comparisonBoard(s);
    assert.equal(board.match(/같은 길/g)?.length, 2, action.id);
    assert.ok(board.includes(`${action.name}만 바꿈`), action.id);
  }
});

test('사람을 가리켜 묻지 않는다: 현장 질문과 힌트는 물건·행동을 묻는다', () => {
  for (const q of DATA.p09.questions) assert.doesNotMatch(q.text, /누가|누구/, q.id);
  for (const x of SCENARIOS) for (const g of Object.values(x.groups)) assert.doesNotMatch(g.wrong, /누가/, x.id);
  const s = fixtureFor(1, {});
  assert.match(learningGuide(s), /누가 옮겼는지 찾는 것이 아니라/);
});

test('다시 실험·초기화 확인창은 새로 쓰는 기록과 그대로인 기록을 나눠 보여 준다', () => {
  const scope = (html: string) => [...html.matchAll(/<dt>(.*?)<\/dt><dd>(.*?)<\/dd>/g)].map(m => [m[1], m[2]]);
  // 끝낸 미션 다시 하기: 그 미션의 두 활동만 연습으로 새로 쓰고 본편은 그대로.
  const replay = scope(replayConfirmHtml(4));
  assert.deepEqual(replay.map(r => r[0]), ['새로 쓰는 기록', '그대로인 기록']);
  assert.ok(DATA.stages[3].pages.every(id => replay[0][1].includes(DATA.pages.find(p => p.id === id)!.name)));
  assert.match(replay[1][1], /본편 연구 기록/);
  // 미션 4 도중 행동 바꾸기: 미션 4의 실험 기록만 새로 쓴다.
  const mid = scope(reExperimentHtml(false, '손 씻기'));
  assert.match(mid[0][1], /바꿀 습관.*내 예상.*달리기/);
  assert.match(mid[1][1], /미션 1~3/);
  // 미션 4를 마친 뒤: 본편의 실험 기록은 그대로 두고 연습으로 한다.
  const done = scope(reExperimentHtml(true, '손 씻기'));
  assert.match(done[0][1], /연습/);
  assert.match(done[1][1], /손 씻기/);
  // 새 연구 시작: 모든 본편 기록이 범위이고 설정은 그대로.
  const reset = scope(confirmResetHtml(false));
  assert.match(reset[0][1], /미션 1~5/);
  assert.match(reset[1][1], /설정/);
});
