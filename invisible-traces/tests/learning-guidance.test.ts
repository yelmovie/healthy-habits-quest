import test from 'node:test';
import assert from 'node:assert/strict';
import { DATA, PAGES } from '../src/data/game';
import { fresh } from '../src/simulation/model';
import type { View } from '../src/ui/render';
import { BRIEFS, WHYS, learningGuide, missionBrief, nextInstruction } from '../src/ui/learning-guidance';
import { comparisonBoard, comparisonTasks, strategyPages } from '../src/ui/stages-strategy';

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
  assert.match(nextInstruction(s, v), /단서를 골라/);
  v.clue = 'CL01'; assert.match(nextInstruction(s, v), /생활 상황/);
  // P04는 빠른 분류: 카드를 따로 고르지 않고 반짝이는 카드의 일이 생길 그림을 바로 누른다.
  s.route = 'P04'; assert.match(nextInstruction(s, v), /먼저 내 예상/);
  s.predictions.P04 = 'all'; assert.match(nextInstruction(s, v), /카드 속 일/);
  assert.match(nextInstruction(s, v), /그림을 골라요/);
});

test('카드 놀이 안내는 지금 누를 것을 한 가지씩 말한다', () => {
  const s = fresh(), v = viewFresh(); s.route = 'P05';
  assert.match(nextInstruction(s, v), /습관 카드를 한 장 눌러 뒤집어요/);
  v.card = 'washHands'; assert.match(nextInstruction(s, v), /짝꿍인 교실 카드로 끌어 놓아요/);
  s.route = 'P06'; v.card = '';
  assert.match(nextInstruction(s, v), /카드 더미를 눌러/);
  v.card = DATA.p06.rounds[0].id; assert.match(nextInstruction(s, v), /알맞은 습관 카드를 교실 카드로 끌어 내요/);
  const last = DATA.p06.rounds.at(-1)!;
  s.cards.played = DATA.p06.rounds.slice(0, -1).flatMap(r => r.habits.map(h => `${r.id}:${h}`)); v.card = last.id;
  assert.match(nextInstruction(s, v), /두 장이 필요해요/);
  s.cards.played.push(`${last.id}:${last.habits[0]}`); assert.match(nextInstruction(s, v), /한 장 더 내요/);
});

test('손 씻기 결과는 접촉 횟수 감소로 설명하지 않는다', () => {
  const s = fresh(); s.route = 'P08'; s.experiment.action = 'washHands'; s.experiment.tick = 5;
  assert.doesNotMatch(comparisonTasks(s), /data-action="explain"/);
  s.experiment.pinned = DATA.p07.actionPool.find(a => a.id === s.experiment.action)!.differenceEvent;
  assert.doesNotMatch(comparisonTasks(s), /손 → 물건의 접촉 감소/);
  assert.match(comparisonTasks(s), /손에서 물건으로 가는 흔적이 줄었어요/);
});

test('미션 4는 달리기 놀이 틀을 쓰고, 비교는 A·B 두 줄을 같은 다섯 구간으로 놓는다', () => {
  const s = fresh(); s.route = 'P07';
  assert.match(strategyPages(s, viewFresh()), /data-runner="P07"[\s\S]*runner-predict[\s\S]*data-run="jump"/);
  for (const action of DATA.p07.actionPool) {
    s.experiment.action = action.id;
    assert.equal((comparisonBoard(s).match(/class="run-row/g) ?? []).length, 2);
    assert.equal((comparisonBoard(s).match(/class="run-slot /g) ?? []).length, 10);
  }
});

test('조사 수첩 카드는 왜 한 줄만, ⓘ 창은 왜·어떻게를 알려 주고 답은 말하지 않는다', () => {
  for (const page of PAGES) {
    const s = fresh(); s.route = page.id as typeof s.route;
    const card = missionBrief(s);
    assert.ok(WHYS[page.id], `${page.id} 조사 수첩 문구`);
    assert.ok(card.includes(BRIEFS[page.id]), `${page.id} 상황 줄은 음성이 있는 글 그대로`);
    assert.match(card, /왜 해요\?[\s\S]*data-modal="close"/);
    assert.doesNotMatch(card, /어떻게 해요\?/, `${page.id} 방법은 아래 안내 줄과 겹쳐 카드에 쓰지 않는다`);
    assert.ok(learningGuide(s).includes(WHYS[page.id][1]), `${page.id} 방법은 (i) 창에서 본다`);
    assert.ok(learningGuide(s).includes(WHYS[page.id][0]), `${page.id} (i) 창에서 다시 볼 수 있다`);
  }
  assert.doesNotMatch(WHYS.P05.join(' '), /책|일찍|공을 만지기 전/);
  assert.doesNotMatch(WHYS.P09.join(' '), /장소마다/);
  assert.match(WHYS.P02[0], /「단서」/); // 카드에 보이는 왜 줄에서 단서가 무엇인지 말한다
});
