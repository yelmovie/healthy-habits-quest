import test from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../src/data/game';
import { derive, fixtureFor, fresh, sanitize, tryIntervention } from '../src/simulation/model';
import { PLACES, TRACE_NOTICE, traceReason } from '../src/game/school-map';
import type { View } from '../src/ui/render';
import { CLUE_RECHECK, clueCheckLabel, nextInstruction, progressLabel } from '../src/ui/learning-guidance';
import { observationPages } from '../src/ui/stages-observation';
import { tracingPages, traceResult } from '../src/ui/stages-tracing';
import { TRANSFER_EMPTY, transferCheck, transferScene } from '../src/ui/transfer-scene';

const view = (): View => ({ site: 'classroom', lab: 'contact', clue: '', effect: '', replacement: '', action: '' } as View);
const text = (html: string) => html.replace(/<[^>]+>/g, '');

test('단서 5개와 사건 연결 확인을 따로 표시하고, 오답 안내는 답을 알려 주지 않는다', () => {
  const s = fixtureFor(1, {}); s.found = [...DATA.p01.requiredSites]; s.route = 'P02';
  s.clues = DATA.p02.requiredClues.slice(0, 3); derive(s);
  assert.equal(progressLabel(s), '단서 3 / 5 · 사건과 이어지는지 확인 전');
  assert.match(nextInstruction(s, view()), /단서 5개/);
  // 관련 없는 단서 하나가 섞인 다섯 개: 개수는 찼지만 확인은 끝나지 않는다.
  s.clues = [...DATA.p02.requiredClues.slice(0, 4), 'CL06']; derive(s);
  assert.ok(!s.completed.includes('P02'));
  assert.equal(progressLabel(s), '단서 5 / 5 · 사건과 이어지는지 다시 비교');
  const page = text(observationPages(s, view()));
  assert.ok(page.includes('단서함 5/5') && page.includes(clueCheckLabel(s)));
  assert.match(nextInstruction(s, view()), /앞뒤 장소/);
  assert.match(CLUE_RECHECK, /앞 장소와 다음 장소/);
  for (const clue of DATA.clues) assert.ok(!CLUE_RECHECK.includes(clue.text), '오답 안내에 단서 문장을 넣지 않는다');
  assert.doesNotMatch(CLUE_RECHECK, /시계|운동화|급식표|기침|숟가락|창문/);
  // 하나만 바꾸면 그대로 이어서 완료된다.
  s.clues = s.clues.map(c => c === 'CL06' ? DATA.p02.requiredClues[4] : c); derive(s);
  assert.ok(s.completed.includes('P02'));
  assert.equal(clueCheckLabel(s), '사건과 이어지는지 확인 완료');
});

test('관계 진행 표시는 최소 목표와 연결한 개수를 구별한다(3 / 2가 나오지 않는다)', () => {
  const s = fixtureFor(3, {}); s.route = 'P03'; derive(s);
  assert.equal(DATA.p03.acceptedBranches.length, 3);
  assert.equal(progressLabel(s), '이은 단서 5개 · 완성한 관계 3가지 · 목표 2가지 이상');
  assert.doesNotMatch(progressLabel(s), /3\s*\/\s*2/);
});

test('손 씻는 때 비교는 두 번 유지하고, 숫자 옆에 모형 속 흔적임을 쓴다', () => {
  const s = fixtureFor(3, {}); s.route = 'P05'; s.timeline.source = 'book';
  tryIntervention(s, 4.5); derive(s);
  assert.ok(!s.completed.includes('P05'), '한 번만 넣으면 완료되지 않는다');
  let page = text(tracingPages(s, view()));
  assert.ok(page.includes(traceResult(6, 5)));
  assert.match(page, /모형 속 흔적 6곳 → 5곳 \(실제 감염자 수가 아니에요\)/);
  assert.match(page, /모형 흔적 5곳/);
  tryIntervention(s, 1.5); derive(s);
  assert.ok(s.completed.includes('P05'));
  page = text(tracingPages(s, view()));
  assert.match(page, /모형 속 흔적 6곳 → 1곳/);
  // 중간 저장을 다시 읽어도 비교 기록이 그대로다.
  assert.deepEqual(sanitize(JSON.parse(JSON.stringify(s))).timeline.tried, [4.5, 1.5]);
});

test('지도 손전등은 방마다 다른 이유를 대고, 감염 확정이 아니라는 모형 안내를 붙인다', () => {
  const reasons = PLACES.map((_, i) => traceReason('light', i));
  assert.equal(new Set(reasons).size, PLACES.length);
  for (const [i, reason] of reasons.entries()) {
    assert.ok(reason.includes(PLACES[i].name));
    assert.ok(reason.endsWith(TRACE_NOTICE));
  }
  assert.match(TRACE_NOTICE, /전파 가능성/);
  assert.match(TRACE_NOTICE, /감염이 확정됐다는 뜻은 아니에요/);
  assert.ok(traceReason('lens', 1).includes('체육관') && traceReason('lens', 1).endsWith(TRACE_NOTICE));
});

test('새 장면 문제: 장소·행동·이유를 모두 골라야 하고, 틀리면 답 대신 앞뒤 장면을 보게 한다', () => {
  assert.equal(transferCheck(TRANSFER_EMPTY).ok, false);
  assert.match(transferScene(TRANSFER_EMPTY, false), /처음 보는 장면/);
  assert.equal(text(transferScene(TRANSFER_EMPTY, false)).includes('가능성을 줄일 수 있어요.'), false, '확인 전에는 풀이가 없다');
  const right = { where: 'before-eat', action: 'washHands', reason: 'hand' };
  for (const wrong of [{ ...right, where: 'after-eat' }, { ...right, action: 'ventilation' }, { ...right, reason: 'air' }]) {
    const result = transferCheck(wrong);
    assert.equal(result.ok, false);
    assert.doesNotMatch(result.text, /손 씻|먹기 전|귤/);
  }
  assert.match(transferCheck({ ...right, where: 'before-play' }).text, /앞 장면과 뒤 장면/);
  assert.equal(transferCheck(right).ok, true);
  assert.match(transferScene(right, true), /aria-pressed="true"/);
  // 연습은 저장 형식에 들어가지 않는다.
  assert.ok(!('transfer' in fresh()));
});
