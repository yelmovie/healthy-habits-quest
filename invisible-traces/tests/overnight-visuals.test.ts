import test from 'node:test';
import assert from 'node:assert/strict';
import { cardPages } from '../src/ui/stages-cards';
import { fixtureFor } from '../src/simulation/model';
import { DATA, HABIT_ART, sceneArt } from '../src/data/game';
import type { View } from '../src/ui/render';

const view = (card = ''): View => ({ card } as View);
test('옮는 길 끊기: 습관 그림은 처음부터 다 보이고, 막은 길만 습관을 지킨 그림으로 바뀐다', () => {
  const s = fixtureFor(3, {}); s.route = 'P05';
  const start = cardPages(s, view());
  for (const art of Object.values(HABIT_ART)) assert.ok(start.includes(`${art}.webp`), art);
  for (const pair of DATA.p05.pairs) assert.ok(start.includes(`${sceneArt(pair.habit)}.webp`) && !start.includes(`${sceneArt(pair.habit, true)}.webp`), pair.id);
  s.cards.matched = ['closed'];
  const one = cardPages(s, view());
  assert.ok(one.includes(`${sceneArt('ventilation', true)}.webp`) && !one.includes(`${sceneArt('ventilation')}.webp`));
  assert.equal((one.match(/road-lane paired/g) || []).length, 1);
});
test('습관 카드 내기: 카드를 뒤집기 전에는 상황이 보이지 않고, 마지막 장은 빈 칸이 둘이다', () => {
  const s = fixtureFor(3, {}); s.route = 'P06'; s.cards.matched = DATA.p05.pairs.map(p => p.id);
  const first = DATA.p06.rounds[0], last = DATA.p06.rounds.at(-1)!;
  assert.ok(!cardPages(s, view()).includes(first.text));
  assert.ok(cardPages(s, view(first.id)).includes(first.text));
  s.cards.played = DATA.p06.rounds.slice(0, -1).flatMap(r => r.habits.map(h => `${r.id}:${h}`));
  assert.equal((cardPages(s, view(last.id)).match(/class="card-slot"/g) || []).length, 2);
});
