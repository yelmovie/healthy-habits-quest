import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DATA, HABIT_ART, sceneArt } from '../src/data/game';
import { fresh, derive, sanitize, fixtureFor, cardRound, playKey, type State } from '../src/simulation/model';

// 미션 3 「본관 교실」(2026-12-18): 교실 카드 짝 맞추기(P05)와 습관 카드 내기(P06).
const HABITS = DATA.p07.actionPool.map(a => a.id);
const atStage3 = () => fixtureFor(3, fresh().settings);
const roundTrip = (s: State) => sanitize(JSON.parse(JSON.stringify(s)));
const file = (name: string) => new URL(`../public/assets/${name}.webp`, import.meta.url);

test('카드 데이터: 다섯 교실 카드는 다섯 습관과 하나씩 짝이고, 덮인 카드는 짝과 같은 칸에 놓이지 않는다', () => {
  const pairs = DATA.p05.pairs;
  assert.equal(pairs.length, 5);
  assert.deepEqual(pairs.map(p => p.habit).sort(), [...HABITS].sort());
  assert.deepEqual([...DATA.p05.habitOrder].sort(), [...HABITS].sort());
  pairs.forEach((p, i) => assert.notEqual(DATA.p05.habitOrder[i], p.habit, `${p.id}의 짝이 바로 아래 칸에 있어요`));
  for (const id of HABITS) assert.ok(DATA.p05.habitAsk[id as keyof typeof DATA.p05.habitAsk] && DATA.p06.habitDoes[id as keyof typeof DATA.p06.habitDoes] && HABIT_ART[id], `${id} 카드의 글·그림이 비었어요`);
});

test('카드 데이터: 새 상황 카드는 있는 습관만 답으로 쓰고, 다섯 습관을 모두 한 번씩 낸다', () => {
  const rounds = DATA.p06.rounds;
  assert.equal(rounds.length, 4);
  assert.deepEqual(rounds.flatMap(r => r.habits).sort(), [...HABITS].sort());
  assert.equal(rounds.at(-1)!.habits.length, 2, '마지막 장은 두 장을 낸다');
});

test('카드 데이터: 화면에 나오는 글은 80자를 넘지 않고 그림 파일이 있다', () => {
  const texts = [...DATA.p05.pairs.flatMap(p => [p.name, p.path, p.seen]), ...Object.values(DATA.p05.habitAsk), ...DATA.p06.rounds.flatMap(r => [r.text, r.ask, r.seen]), ...Object.values(DATA.p06.habitDoes)];
  for (const text of texts) assert.ok(text.length > 0 && text.length <= 80, text);
  for (const name of [...DATA.p05.pairs.flatMap(p => [sceneArt(p.habit), sceneArt(p.habit, true)]), ...DATA.p06.rounds.flatMap(r => [r.image, r.image.replace('-2026', '-good-2026')]), ...Object.values(HABIT_ART)]) assert.ok(existsSync(file(name)), `${name}.webp가 없어요`);
});

test('P05: 다섯 짝을 모두 맞혀야 끝난다', () => {
  const s = atStage3();
  s.cards.matched = DATA.p05.pairs.slice(0, 4).map(p => p.id); derive(s);
  assert.ok(!s.completed.includes('P05'));
  s.cards.matched.push(DATA.p05.pairs[4].id); derive(s);
  assert.ok(s.completed.includes('P05'));
  assert.ok(!s.completed.includes('P06') && !s.evidence.includes('E3'));
});

test('P06: 상황 카드는 차례로 나오고, 마지막 장은 두 장을 다 내야 끝난다', () => {
  const s = fixtureFor(3, fresh().settings);
  s.cards.matched = DATA.p05.pairs.map(p => p.id);
  const [first, , , last] = DATA.p06.rounds;
  assert.equal(cardRound(s)?.id, first.id);
  for (const r of DATA.p06.rounds.slice(0, 3)) s.cards.played.push(playKey(r.id, r.habits[0]));
  assert.equal(cardRound(s)?.id, last.id);
  s.cards.played.push(playKey(last.id, last.habits[0])); derive(s);
  assert.equal(cardRound(s)?.id, last.id, '한 장만 내면 아직 그 카드다');
  assert.ok(!s.completed.includes('P06'));
  s.cards.played.push(playKey(last.id, last.habits[1])); derive(s);
  assert.equal(cardRound(s), undefined);
  assert.ok(s.completed.includes('P06') && s.evidence.includes('E3'));
});

test('저장: 카드 기록은 다시 읽어도 그대로이고, 없는 카드·틀린 짝은 버린다', () => {
  const s = atStage3();
  s.cards = { matched: ['cough', 'ball'], played: [] };
  assert.deepEqual(roundTrip(s).cards, s.cards);
  const dirty = JSON.parse(JSON.stringify(s));
  dirty.cards = { matched: ['cough', 'cough', 'nope', 7], played: ['recorder:personalItems', 'recorder:washHands', 'x:y', null] };
  assert.deepEqual(sanitize(dirty).cards, { matched: ['cough'], played: ['recorder:personalItems'] });
  dirty.cards = 'broken';
  assert.deepEqual(sanitize(dirty).cards, { matched: [], played: [] });
});

test('저장: 카드 놀이 전의 저장에서 옛 미션 3을 마친 기록은 그대로 마친 것으로 읽는다', () => {
  // 2026-12-18 전 저장 모양: timeline·labs가 있고 cards가 없다.
  const old = JSON.parse(JSON.stringify(fixtureFor(5, fresh().settings))) as Record<string, unknown>;
  delete old.cards;
  old.timeline = { tick: 5, source: 'book', intervention: 1.5, tried: [4.5, 1.5] };
  old.labs = { active: 'synthesis', done: ['contact', 'droplet', 'air', 'water', 'saliva'], values: { droplet: 1, air: 1, water: 1, saliva: 1 }, synthesis: ['coughEtiquette', 'ventilation'] };
  old.route = 'P09';
  const s = sanitize(old);
  assert.ok(s.completed.includes('P06') && s.completed.includes('P08') && s.evidence.includes('E3'));
  assert.equal(s.route, 'P09');
  // 활동 1만 마쳤던 저장은 활동 2부터 한다.
  old.labs = { active: 'air', done: ['contact', 'droplet'], values: {}, synthesis: [] };
  const half = sanitize(old);
  assert.ok(half.completed.includes('P05') && !half.completed.includes('P06'));
  assert.equal(half.route, 'C01', '못 들어가는 활동에 있던 저장은 지도에서 시작한다');
  // 하다 만 옛 활동 1(시작한 곳만 찾음)은 새 활동을 처음부터 한다.
  old.timeline = { tick: 5, source: 'book', intervention: null, tried: [4.5] };
  assert.deepEqual(sanitize(old).cards, { matched: [], played: [] });
});

test('시연 자료: 미션 4부터는 카드 기록을 모두 갖고 시작한다', () => {
  const s = fixtureFor(4, fresh().settings);
  assert.ok(s.completed.includes('P06'));
  assert.equal(fixtureFor(3, fresh().settings).cards.matched.length, 0);
});
