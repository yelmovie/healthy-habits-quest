import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { fresh, playKey, type Route, type State } from '../src/simulation/model';
import type { View } from '../src/ui/render';
import { DATA, PAGES } from '../src/data/game';
import { missionCard, pageStep, APPLY_WHY, CARD_PROBLEMS } from '../src/ui/mission-card';
import { cardPages } from '../src/ui/stages-cards';
import { clearMisses, miss, pairHint, playHint, HINT_KEYS } from '../src/ui/hint-ladder';
import { enterGate, lookAgain } from '../src/ui/tap-gate';
import { BRIEFS, nextInstruction } from '../src/ui/learning-guidance';
import { PREDICTS } from '../src/ui/predict';

// render.ts는 CSS를 함께 불러와서 여기서는 필요한 값만 채운 화면 상태를 쓴다.
const viewFresh = (): View => ({ card: '', clue: '', effect: '', replacement: '', action: '', playing: false, autoMode: '', demoStep: 0 } as View);
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const count = (html: string, part: string) => html.split(part).length - 1;
/** 카드에서 문제와 할 일 두 줄만(보기 단추는 뺀다). */
const lines = (html: string) => text(html.match(/<div class="mission-lines">[\s\S]*?<\/div>/)![0]);

test('미션 3 카드 놀이의 글은 글자 그대로 녹음되어 있다(글이 바뀌면 소리가 안 나온다)', () => {
  const voiced = (JSON.parse(readFileSync(new URL('../src/data/narration.json', import.meta.url), 'utf8')) as { text: string; src: string }[])
    .filter(l => existsSync(new URL(`../public/${l.src}`, import.meta.url))).map(l => l.text).sort((x, y) => y.length - x.length);
  /** 녹음된 문장을 모두 걷어 내고 남는 글자(없어야 한다). */
  const unread = (line: string) => voiced.reduce((rest, text) => rest.split(text).join(''), line).trim();
  const said: string[] = [BRIEFS.P05, BRIEFS.P06, CARD_PROBLEMS.P05, CARD_PROBLEMS.P06];
  for (const id of ['P05', 'P06']) said.push(PAGES.find(p => p.id === id)!.concept.description);
  const s = fresh(), v = viewFresh(); s.route = 'P05';
  said.push(nextInstruction(s, v)); v.card = 'washHands'; said.push(nextInstruction(s, v));
  s.route = 'P06'; v.card = ''; said.push(nextInstruction(s, v));
  for (const round of DATA.p06.rounds) {
    v.card = round.id; said.push(nextInstruction(s, v), round.text, round.seen);
    for (const habit of round.habits) { s.cards.played.push(`${round.id}:${habit}`); if (habit !== round.habits.at(-1)) said.push(nextInstruction(s, v)); }
    for (const a of DATA.p07.actionPool) for (const step of [1, 2, 3]) said.push(playHint(step, round.id, a.id));
  }
  for (const pair of DATA.p05.pairs) { said.push(pair.seen); for (const other of DATA.p05.pairs) for (const step of [1, 2, 3]) said.push(pairHint(step, pair.habit, other.id, [])); }
  for (const line of new Set(said)) assert.equal(unread(line), '', line);
});

test('누를 곳 표시는 후보 모두에 똑같이 붙는다(답만 가리키지 않는다)', () => {
  const s = fresh(), v = viewFresh(); s.route = 'P05';
  // 고르기 전: 습관 그림 다섯 장 모두. 고른 뒤: 아직 열린 길 모두(맞는 길 하나만이 아니다).
  let page = cardPages(s, v);
  assert.equal(count(page, 'habit-card cue'), 5); assert.equal(count(page, 'road-lane cue'), 0);
  v.card = 'washHands'; page = cardPages(s, v);
  assert.equal(count(page, 'road-lane cue'), 5); assert.equal(count(page, 'habit-card cue'), 0);
  s.cards.matched = ['cough']; assert.equal(count(cardPages(s, v), 'road-lane cue'), 4);
  // 카드 내기: 더미를 뒤집기 전에는 더미 하나, 뒤집은 뒤에는 내 카드 다섯 장 모두.
  s.route = 'P06'; v.card = ''; page = cardPages(s, v);
  assert.equal(count(page, 'card-deck cue'), 1); assert.equal(count(page, 'habit-card flipped cue'), 0);
  v.card = DATA.p06.rounds[0].id; page = cardPages(s, v);
  assert.equal(count(page, 'card-deck cue'), 0); assert.equal(count(page, 'habit-card flipped cue'), 5);
});

test('활동 화면은 모두 카드 한 장에 순서, 문제 하나, 할 일 하나를 보여 준다', () => {
  const s0 = fresh(); s0.route = 'C01'; assert.equal(missionCard(s0, viewFresh()), '', '지도에는 카드가 없다');
  for (const route of ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07', 'P08', 'P09'] as const) {
    const s = fresh(), v = viewFresh(), p = PREDICTS[route]; s.route = route;
    if (route === 'P08') { s.experiment.action = 'washHands'; s.experiment.prediction = 'fewer'; }
    let card = missionCard(s, v);
    assert.match(card, /mission-card-row" data-phase="0"/, route);
    assert.equal(count(card, 'class="mission-problem'), 1, route);
    assert.equal(count(card, 'class="next-instruction"'), 1, route);
    assert.ok(card.includes(nextInstruction(s, v)), `${route}: 할 일은 nextInstruction 한 곳에서 온다`);
    assert.equal(count(card, 'aria-current="step"'), 1, route);
    // 예상이 있는 화면은 예상부터: 보기 단추는 그때만 카드에 있고, 고른 뒤에는 내 예상이 남는다.
    assert.equal(count(card, 'data-action="zone-predict"'), p ? 3 : 0, route);
    if (p) {
      assert.match(lines(card), /내 생각을 골라요/, route);
      s.predictions[route] = p.options[0][0]; card = missionCard(s, v);
      assert.equal(count(card, 'data-action="zone-predict"'), 0, route);
      assert.ok(lines(card).includes(`내 예상: ${p.options[0][1]}`), route);
      assert.ok(!text(card).includes(p.seen), `${route}: 알아낸 것은 끝낸 뒤에만`);
    }
    // 끝낸 뒤: 문제를 접고 아래 단추만 알린다. 예상을 골랐던 화면은 알아낸 것을 내 예상 옆에 둔다.
    s.completed.push(route); card = missionCard(s, v);
    assert.match(card, /data-phase="done"/, route); assert.equal(count(card, 'aria-current="step"'), 0, route);
    assert.match(lines(card), /아래 단추를 눌러요/, route);
    assert.equal(lines(card).includes('알아낸 것'), !!p, route); assert.doesNotMatch(lines(card), /문제/, route);
  }
});

test('카드의 문제와 할 일은 답(고를 것의 이름·결과)을 말하지 않는다', () => {
  const answers: Record<string, RegExp> = {
    P01: /모이|함께 쓰/, P02: /창문|기침|간식|숟가락|공/, P03: /접촉|환경|기침|음식|식기/, P04: /아픈|친구|학급|학교/,
    P05: /손 씻|기침|환기|창문|내 물건|덜어|공|컵|숟가락/, P06: /손 씻|기침|환기|창문|내 물건|덜어|리코더|떡볶이|태블릿/,
    P07: /손|창문|입|코|음식|컵|줄어/, P08: /손|물건|줄었|줄어/, P09: /환기|창문|손 씻|기침|덜어|내 물건|곳마다/,
  };
  for (const [route, words] of Object.entries(answers)) {
    const s = fresh(), v = viewFresh(); s.route = route as typeof s.route;
    if (PREDICTS[route]) s.predictions[route] = 'unsure';
    const states: (() => void)[] = [() => {}];
    if (route === 'P02') states.push(() => { s.clues = ['CL01', 'CL02', 'CL03', 'CL04', 'CL05']; });
    if (route === 'P03') states.push(() => { v.clue = 'CL01'; });
    if (route === 'P05') states.push(() => { v.card = 'washHands'; });
    if (route === 'P06') states.push(() => { v.card = DATA.p06.rounds[0].id; }, () => { s.cards.played = DATA.p06.rounds.slice(0, -1).flatMap(r => r.habits.map(h => `${r.id}:${h}`)); v.card = DATA.p06.rounds.at(-1)!.id; });
    if (route === 'P07') states.push(() => { s.experiment.action = 'washHands'; });
    if (route === 'P08') { s.experiment.action = 'washHands'; s.experiment.prediction = 'fewer'; states.push(() => { s.experiment.tick = 5; }, () => { s.experiment.pinned = 'found'; }); }
    if (route === 'P09') states.push(() => { v.action = 'washHands'; }, () => { v.action = ''; s.strategy.placements = [{ actionId: 'washHands', site: 'gym' }]; });
    for (const [i, set] of states.entries()) { set(); assert.doesNotMatch(lines(missionCard(s, v)).replace('내 예상: 모르겠어요', ''), words, `${route} ${i}`); }
  }
});

test('직접 실천(P10): 계획 확인 → 장소마다 상황 한 줄, 다 하면 카드를 걷는다', () => {
  const s = fresh(), v = viewFresh(); s.route = 'P10';
  s.strategy.placements = [{ actionId: 'ventilation', site: 'classroom' }, { actionId: 'washHands', site: 'gym' }];
  let card = missionCard(s, v);
  assert.match(lines(card), /미션 내가 고른 습관을 실천해요/); assert.equal(count(card, 'class="next-instruction"'), 1);
  s.final.phase = 'apply'; card = missionCard(s, v);
  assert.ok(lines(card).includes(APPLY_WHY.ventilation)); assert.ok(card.includes(nextInstruction(s, v)));
  s.final.applied = ['classroom:ventilation']; assert.ok(lines(missionCard(s, v)).includes(APPLY_WHY.washHands));
  s.final.applied.push('gym:washHands'); assert.equal(pageStep(s, v), null); assert.equal(missionCard(s, v), '');
  // 상황 글은 무엇을 할지(여는 것, 씻는 것, 가리는 것, 더는 것)를 말하지 않는다.
  for (const why of Object.values(APPLY_WHY)) assert.doesNotMatch(why, /열어|열면|씻|가리|덜어|덜기|내 컵|따로/);
});

test('작전 세우기(P09): 습관 방울을 잡으면 예상 보기를 접고 「벽 없애기」 단계로 넘어간다', () => {
  const s = fresh(), v = viewFresh(); s.route = 'P09';
  assert.match(missionCard(s, v), /predict-bar asking/);
  v.action = 'washHands';
  const html = missionCard(s, v);
  assert.doesNotMatch(html, /predict-bar asking/);
  assert.match(html, /data-phase="1"/);
  assert.match(html, /병균 벽/);
});

// 2026-12-26: 안 맞는 방울로 잠긴 동안에도 할 일이 「병균 벽으로 달려가 부딪혀요.」로 남아 있었다.
test('병균 벽(P09)의 할 일: 잠기면 빛나는 그림, 보고 나면 알맞은 방울, 새 방울을 잡으면 다시 벽이다. 모두 녹음된 문장이다', () => {
  const voiced = (JSON.parse(readFileSync(new URL('../src/data/narration.json', import.meta.url), 'utf8')) as { text: string }[]).map(l => l.text);
  const s = fresh(), v = viewFresh(), todo = () => { const line = nextInstruction(s, v); assert.ok(voiced.includes(line), line); return line; };
  s.route = 'P09'; v.action = 'washHands'; assert.equal(todo(), '병균 벽으로 달려가 부딪혀요.');
  enterGate('P09'); miss(HINT_KEYS.site('washHands')); v.focus = 'washHands'; assert.equal(todo(), '반짝이는 곳을 눌러 봐요.');
  lookAgain(); assert.equal(todo(), '그림을 보고 알맞은 습관 방울을 잡아요.', '들고 있는 방울은 방금 안 맞았다');
  v.action = 'ventilation'; assert.equal(todo(), '병균 벽으로 달려가 부딪혀요.'); clearMisses();
});

// 2026-12-26: 새 장소 점검은 잠겨서 습관 카드가 안 눌리는 동안에도 할 일이 「병균을 막을 습관을 골라요.」였다.
test('새 장소 점검(P09)의 할 일: 잠기면 빛나는 그림, 보고 나면 다시 습관 고르기다', () => {
  const s = fresh(), v = viewFresh(), key = HINT_KEYS.spotHabit('book'); s.route = 'P09'; s.strategy.simulated = true;
  s.strategy.placements = [{ actionId: 'ventilation', site: 'classroom' }, { actionId: 'portionFood', site: 'cafeteria' }, { actionId: 'washHands', site: 'gym' }];
  assert.equal(nextInstruction(s, v), '병균이 옮을 것 같은 곳을 눌러요.');
  v.focus = 'book'; assert.equal(nextInstruction(s, v), '병균을 막을 습관을 골라요.');
  enterGate(''); enterGate('P09'); miss(key); assert.equal(nextInstruction(s, v), '반짝이는 곳을 눌러 봐요.');
  lookAgain(); assert.equal(nextInstruction(s, v), '병균을 막을 습관을 골라요.'); clearMisses(key);
  s.checks = { book: 2, air: 1 }; v.card = 'library'; assert.equal(nextInstruction(s, v), '단추를 눌러 다음으로 가요.'); clearMisses();
});

/** 틀리면 잠기는 미션 2·3의 네 활동: [화면, 틀린 보기의 키, 하던 할 일, 그 화면으로 만들기]. */
const LAST = DATA.p06.rounds.at(-1)!, LOCKS: [Route, string, string, (s: State, v: View) => void][] = [
  ['P03', HINT_KEYS.relation('CL01'), '알맞은 길 그림에 놓아요.', (_, v) => { v.clue = 'CL01'; }],
  ['P04', HINT_KEYS.impact('IM02'), '카드를 읽고 알맞은 그림을 눌러요.', s => { s.predictions.P04 = 'all'; }],
  ['P05', HINT_KEYS.pair('washHands'), '병균을 막을 수 있는 길에 놓아요.', (_, v) => { v.card = 'washHands'; }],
  ['P06', HINT_KEYS.play(DATA.p06.rounds[0].id), '병균을 막을 습관 카드를 내요.', (_, v) => { v.card = DATA.p06.rounds[0].id; }],
  ['P06', HINT_KEYS.play(LAST.id), '이번에는 습관 카드가 두 장 필요해요.', (s, v) => { s.cards.played = DATA.p06.rounds.slice(0, -1).flatMap(r => r.habits.map(h => playKey(r.id, h))); v.card = LAST.id; }],
  ['P06', HINT_KEYS.play(LAST.id), '한 장 더 내요.', (s, v) => { s.cards.played = [...DATA.p06.rounds.slice(0, -1).flatMap(r => r.habits.map(h => playKey(r.id, h))), playKey(LAST.id, LAST.habits[0])]; v.card = LAST.id; }],
];

// 2026-12-26: 미션 2·3의 네 활동도 잠겨서 보기가 안 눌리는 동안 할 일이 그대로였다.
test('미션 2·3의 할 일: 몇 번째 틀려도 잠기면 빛나는 그림, 보고 나면 하던 일로 돌아온다', () => {
  for (const [route, key, line, change] of LOCKS) {
    const s = fresh(), v = viewFresh(); s.route = route; change(s, v); enterGate(''); enterGate(route);
    assert.equal(nextInstruction(s, v), line);
    for (const n of [1, 2, 3]) {
      miss(key); assert.equal(nextInstruction(s, v), '반짝이는 곳을 눌러 봐요.', `${route} ${n}번째 틀림`);
      lookAgain(); assert.equal(nextInstruction(s, v), line, `${route} ${n}번째 다시 본 뒤`);
    }
    clearMisses();
  }
});

test('할 일 글이 잠기고 열리며 바뀌어도, 할 일 칸은 그동안 나오는 가장 긴 글만큼 자리를 잡아 화면이 밀리지 않는다', () => {
  /** 칸이 차지하는 글: 자리 글이 따로 없으면 보이는 글이다. */
  const room = (s: State, v: View) => missionCard(s, v).match(/class="mission-todo"[^>]*data-room="([^"]+)"/)?.[1] ?? nextInstruction(s, v);
  for (const [route, key, line, change] of LOCKS) {
    const s = fresh(), v = viewFresh(); s.route = route; change(s, v); enterGate(''); enterGate(route);
    const before = room(s, v); assert.ok(before.length >= Math.max(line.length, '반짝이는 곳을 눌러 봐요.'.length), `${route}: ${before}`);
    miss(key); assert.equal(room(s, v), before, `${route} 잠긴 동안`); lookAgain(); assert.equal(room(s, v), before); clearMisses();
  }
  // 병균 벽은 방울을 잡을 때도 글이 바뀐다. 달리는 내내 같은 자리다.
  const s = fresh(), v = viewFresh(), longest = '그림을 보고 알맞은 습관 방울을 잡아요.'; s.route = 'P09'; s.predictions.P09 = 'each'; enterGate(''); enterGate('P09');
  assert.equal(room(s, v), longest); v.action = 'washHands'; assert.equal(room(s, v), longest);
  miss(HINT_KEYS.site('washHands')); v.focus = 'washHands'; assert.equal(room(s, v), longest); lookAgain(); assert.equal(room(s, v), longest); clearMisses();
});
