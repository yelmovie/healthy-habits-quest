import test from 'node:test';
import assert from 'node:assert/strict';
import { cardPages } from '../src/ui/stages-cards';
import { fixtureFor } from '../src/simulation/model';
import { DATA, HABIT_ART, sceneArt } from '../src/data/game';
import type { View } from '../src/ui/render';

const view = (card = ''): View => ({ card } as View);
test('교실 카드 짝 맞추기: 덮인 습관 카드는 그림도 이름도 내보이지 않고, 뒤집은 한 장만 보인다', () => {
  const s = fixtureFor(3, {}); s.route = 'P05';
  const shut = cardPages(s, view());
  for (const art of Object.values(HABIT_ART)) assert.ok(!shut.includes(`${art}.webp`), art);
  assert.equal((shut.match(/덮인 습관 카드/g) || []).length, 5);
  const open = cardPages(s, view('ventilation'));
  assert.equal((open.match(/habit-card flipped/g) || []).length, 1);
  assert.ok(open.includes(`${HABIT_ART.ventilation}.webp`));
  for (const pair of DATA.p05.pairs) assert.ok(open.includes(`${sceneArt(pair.habit)}.webp`) && !open.includes(`${sceneArt(pair.habit, true)}.webp`), pair.id);
});
test('습관 카드 내기: 카드를 뒤집기 전에는 상황이 보이지 않고, 마지막 장은 빈 칸이 둘이다', () => {
  const s = fixtureFor(3, {}); s.route = 'P06'; s.cards.matched = DATA.p05.pairs.map(p => p.id);
  const first = DATA.p06.rounds[0], last = DATA.p06.rounds.at(-1)!;
  assert.ok(!cardPages(s, view()).includes(first.text));
  assert.ok(cardPages(s, view(first.id)).includes(first.text));
  s.cards.played = DATA.p06.rounds.slice(0, -1).flatMap(r => r.habits.map(h => `${r.id}:${h}`));
  assert.equal((cardPages(s, view(last.id)).match(/class="card-slot"/g) || []).length, 2);
});
