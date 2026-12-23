import test from 'node:test';
import assert from 'node:assert/strict';
import { DATA, CLUE_NAMES } from '../src/data/game';
import { derive, fixtureFor, fresh, sanitize } from '../src/simulation/model';
import { PLACES, TRACE_NOTICE, traceReason } from '../src/game/school-map';
import type { View } from '../src/ui/render';
import { nextInstruction, progressLabel } from '../src/ui/learning-guidance';
import { cluesHint } from '../src/ui/hint-ladder';
import { observationPages } from '../src/ui/stages-observation';
import { TRANSFER_EMPTY, transferCheck, transferScene } from '../src/ui/transfer-scene';

const view = (): View => ({ site: 'classroom', card: '', clue: '', effect: '', replacement: '', action: '' } as View);
const text = (html: string) => html.replace(/<[^>]+>/g, '');

test('단서 사진: 상자에 넣은 수를 보여 주고, 다섯 장이 차도 상관없는 사진이 있으면 끝나지 않으며 안내는 답을 알려 주지 않는다', () => {
  const s = fixtureFor(1, {}); s.found = [...DATA.p01.requiredSites]; s.route = 'P02';
  s.clues = DATA.p02.requiredClues.slice(0, 3); derive(s);
  assert.equal(progressLabel(s), '단서 사진 3 / 5');
  assert.match(nextInstruction(s, view()), /사진 5장/);
  s.clues = [...DATA.p02.requiredClues.slice(0, 4), 'CL06']; derive(s);
  assert.ok(!s.completed.includes('P02'));
  assert.ok(text(observationPages(s, view())).includes('5 / 5'));
  assert.match(nextInstruction(s, view()), /상관없는 사진/);
  for (const step of [1, 2, 3]) for (const clue of DATA.clues) assert.ok(!cluesHint(step, s.clues).includes(clue.text) && !cluesHint(step, s.clues).includes(CLUE_NAMES[clue.id]), `${step}단계 안내에 사진 이름을 넣지 않는다: ${clue.id}`);
  // 하나만 바꾸면 그대로 이어서 완료된다.
  s.clues = s.clues.map(c => c === 'CL06' ? DATA.p02.requiredClues[4] : c); derive(s);
  assert.ok(s.completed.includes('P02'));
});

test('길 잇기 진행 표시는 놓은 사진 수와 모은 사진 수만 견준다(3 / 2가 나오지 않는다)', () => {
  const s = fixtureFor(3, {}); s.route = 'P03'; derive(s);
  assert.equal(progressLabel(s), '놓은 사진 5 / 5');
});

test('지도 손전등은 방마다 다른 이유를 대고, 감염 확정이 아니라는 모형 안내를 붙인다', () => {
  const reasons = PLACES.map((_, i) => traceReason('light', i));
  assert.equal(new Set(reasons).size, PLACES.length);
  for (const [i, reason] of reasons.entries()) {
    assert.ok(reason.includes(PLACES[i].name));
    assert.ok(reason.endsWith(TRACE_NOTICE));
  }
  assert.match(TRACE_NOTICE, /병균이 옮아가는 길을 보여 주는 모형/);
  assert.match(TRACE_NOTICE, /병에 걸렸다는 뜻이 아니에요/);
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
  assert.match(transferCheck({ ...right, where: 'before-play' }).text, /차례로 따라가/);
  assert.equal(transferCheck(right).ok, true);
  assert.match(transferScene(right, true), /aria-pressed="true"/);
  // 연습은 저장 형식에 들어가지 않는다.
  assert.ok(!('transfer' in fresh()));
});
