import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { DATA } from '../src/data/game';
import { HABIT_WHY, P02_DONE, RELATION_SEEN, WALLS_DONE } from '../src/data/feedback-lines';
import { SPOTS } from '../src/data/new-places';
import { TRACE_NOTICE } from '../src/game/school-map';
import { BRIEFS, STEPS } from '../src/ui/learning-guidance';
import { PREDICTS } from '../src/ui/predict';
import { signalCaptions } from '../src/ui/stages-observation';

const lines = JSON.parse(readFileSync(new URL('../src/data/narration.json', import.meta.url), 'utf8')) as { id: string; text: string; src: string }[];
// 악당 대사 표는 빌드 변수(import.meta.env)를 써서 시험에서 바로 부를 수 없다. 줄마다 [소품, 대사 다섯]인 글자 표만 읽는다.
const villain = [...readFileSync(new URL('../src/map-encounter-theme.js', import.meta.url), 'utf8').matchAll(/^ {2}(\[".*\]),$/gm)].flatMap(row => JSON.parse(row[1]).slice(1) as string[]);

// 목소리는 화면 글과 글자 그대로 같을 때만 나온다: 글만 고치면 아이에게 소리가 안 들린다.
test('설명, 문제, 알아낸 것은 모두 글자 그대로 녹음되어 있다', () => {
  const recorded = new Set(lines.map(l => l.text));
  const said = [
    ...Object.values(BRIEFS), ...Object.values(STEPS).flatMap(steps => steps.map(([, text]) => text)), ...Object.values(PREDICTS).flatMap(p => [p.q, p.seen]),
    ...Object.values(signalCaptions), P02_DONE, ...Object.values(RELATION_SEEN), ...DATA.p04.links.flatMap(x => [x.effect, x.reason]),
    ...DATA.p05.pairs.flatMap(p => [p.path, p.seen]), ...DATA.p06.rounds.flatMap(r => [r.text, r.ask, r.seen]), ...Object.values(HABIT_WHY),
    WALLS_DONE, ...SPOTS.flatMap(s => [s.name, s.ask, s.seen]), ...DATA.p09.questions.map(q => q.answer), TRACE_NOTICE, ...villain,
  ];
  assert.equal(villain.length, 25);
  assert.deepEqual([...new Set(said)].filter(text => !recorded.has(text)), []);
  assert.deepEqual(lines.filter(l => !existsSync(new URL(`../public/${l.src}`, import.meta.url))).map(l => l.src), []);
});

test('한 문장이 두 번 읽히지 않는다: 다른 문장 안에 통째로 든 줄이 없다', () => {
  const inside = lines.flatMap(a => lines.filter(b => a !== b && a.text.includes(b.text)).map(b => `${a.id} > ${b.id}`));
  assert.deepEqual(inside, ['k-p07-ask > k-q-5']); // 「이 습관을 지키면 병균은 어떻게 될까요?」는 카드의 짧은 물음을 품는다(습관을 고른 뒤 한 번만 뜬다)
});
