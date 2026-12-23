import test from 'node:test';
import assert from 'node:assert/strict';
import { DATA, PAGES } from '../src/data/game';
import { fresh } from '../src/simulation/model';
import type { View } from '../src/ui/render';
import { BRIEFS, STEPS, learningGuide, missionBrief, nextInstruction } from '../src/ui/learning-guidance';
import { comparisonBoard, comparisonTasks, strategyPages } from '../src/ui/stages-strategy';
import { existsSync } from 'node:fs';

const viewFresh = (): View => ({ card: '', clue: '', effect: '', replacement: '', action: '' } as View);

test('학습 10장에 성취기준, 목표, 관찰 증거와 설명 질문이 있다', () => {
  for (const page of DATA.pages) {
    assert.ok(page.standards.every(id => DATA.standards.some(s => s.id === id)));
    assert.ok(page.learningObjectives.length > 0);
    assert.ok(page.concept.term && page.concept.description && page.reflection && page.evidence);
    const s = fresh(); s.route = page.id as typeof s.route;
    assert.ok(learningGuide(s).includes(page.learningObjectives[0]));
    assert.ok(learningGuide(s).includes(page.standards[0]));
  }
});

test('단서와 영향 연결은 선택 전후에 맞는 다음 조작을 알려준다', () => {
  const s = fresh(), v = viewFresh(); s.route = 'P03';
  assert.match(nextInstruction(s, v), /사진 한 장을 골라요/);
  v.clue = 'CL01'; assert.match(nextInstruction(s, v), /알맞은 길 그림에 놓아요/);
  // P04는 빠른 분류: 카드를 따로 고르지 않고 크게 뜬 카드의 일이 생긴 그림을 바로 누른다.
  s.route = 'P04'; assert.match(nextInstruction(s, v), /내 생각을 골라요/);
  s.predictions.P04 = 'all'; assert.match(nextInstruction(s, v), /카드를 읽고 알맞은 그림을 눌러요/);
});

test('카드 놀이 안내는 지금 누를 것을 한 가지씩 말한다', () => {
  const s = fresh(), v = viewFresh(); s.route = 'P05';
  assert.match(nextInstruction(s, v), /초록 카드를 눌러 뒤집어요/);
  v.card = 'washHands'; assert.match(nextInstruction(s, v), /막을 수 있는 그림에 놓아요/);
  s.route = 'P06'; v.card = '';
  assert.match(nextInstruction(s, v), /주황 카드를 눌러 뒤집어요/);
  v.card = DATA.p06.rounds[0].id; assert.match(nextInstruction(s, v), /병균을 막을 습관 카드를 내요/);
  const last = DATA.p06.rounds.at(-1)!;
  s.cards.played = DATA.p06.rounds.slice(0, -1).flatMap(r => r.habits.map(h => `${r.id}:${h}`)); v.card = last.id;
  assert.match(nextInstruction(s, v), /두 장 필요해요/);
  s.cards.played.push(`${last.id}:${last.habits[0]}`); assert.match(nextInstruction(s, v), /한 장 더 내요/);
});

test('손 씻기 결과는 접촉 횟수 감소로 설명하지 않는다', () => {
  const s = fresh(); s.route = 'P08'; s.experiment.action = 'washHands'; s.experiment.tick = 5;
  assert.doesNotMatch(comparisonTasks(s), /data-action="explain"/);
  s.experiment.pinned = DATA.p07.actionPool.find(a => a.id === s.experiment.action)!.differenceEvent;
  assert.doesNotMatch(comparisonTasks(s), /손 → 물건의 접촉 감소/);
  assert.match(comparisonTasks(s), /병균 그림[\s\S]*5장[\s\S]*4장/);
});

test('미션 4는 달리기 놀이 틀을 쓰고, 비교는 1번·2번 두 줄을 같은 다섯 구간으로 놓는다', () => {
  const s = fresh(); s.route = 'P07';
  assert.match(strategyPages(s, viewFresh()), /data-runner="P07"[\s\S]*runner-predict[\s\S]*data-run="jump"/);
  for (const action of DATA.p07.actionPool) {
    s.experiment.action = action.id;
    assert.equal((comparisonBoard(s).match(/class="run-row/g) ?? []).length, 2);
    assert.equal((comparisonBoard(s).match(/class="run-slot /g) ?? []).length, 10);
  }
});

test('설명 창은 물음 한 줄과 그림 세 걸음(무엇을·어떻게·하면 성공)이고, ⓘ 창도 같은 걸음을 보여 주며 답은 말하지 않는다', () => {
  for (const page of PAGES) {
    const s = fresh(); s.route = page.id as typeof s.route;
    const card = missionBrief(s), guide = learningGuide(s), steps = STEPS[page.id];
    assert.equal(steps.length, 3, page.id); assert.match(steps[2][1], /성공!$/, `${page.id}: 마지막 걸음은 언제 성공인지 말한다`);
    assert.ok(card.includes(BRIEFS[page.id]) && guide.includes(BRIEFS[page.id]), page.id);
    for (const [art, line] of steps) {
      assert.ok(line.length <= 24, `${page.id} 한 걸음은 짧게: ${line}`); assert.ok(card.includes(line) && guide.includes(line), line);
      for (const m of art.matchAll(/assets\/([\w-]+\.webp)/g)) assert.ok(existsSync(new URL(`../public/assets/${m[1]}`, import.meta.url)), m[1]);
    }
    assert.match(card, /data-modal="close">시작하기/);
    const words = [BRIEFS[page.id], ...steps.map(x => x[1])].join(' ');
    assert.doesNotMatch(words, /신호|흔적|근거|관계|조건|대응|A 달리기|B 달리기|병원체/, `${page.id}: 어려운 말을 쓰지 않는다`);
    assert.doesNotMatch(words, /손 씻기|기침 예절|창문 열기|내 물건 쓰기|덜어 먹기/, `${page.id}: 답이 되는 습관 이름을 말하지 않는다`);
  }
});
