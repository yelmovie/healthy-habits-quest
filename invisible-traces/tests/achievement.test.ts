import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fresh, fixtureFor, sanitize, noteStart, noteMiss, standardLevel, type State } from '../src/simulation/model';

const roundTrip = (s: State) => sanitize(JSON.parse(JSON.stringify(s)));
const settings = { sound: false };

test('성취 기록: 예전 저장(키 없음)으로 열어도 깨지지 않고, 기록 없는 완료는 「해냈어요」로만 보인다', () => {
  const old = JSON.parse(JSON.stringify(fixtureFor(5, settings))) as Record<string, unknown>;
  delete old.achievement;
  const s = sanitize(old);
  assert.deepEqual(s.achievement, { log: {}, again: [] });
  assert.equal(standardLevel(s, '4과08-01'), 'done');
  assert.equal(standardLevel(s, '4과08-03'), 'going');
});

test('성취 기록: 틀린 횟수·가장 높은 도움 단계가 저장을 거쳐도 남고, 단계 규칙대로 계산된다', () => {
  const s = fresh();
  for (const p of ['P01', 'P02', 'P04']) noteStart(s, p);
  noteMiss(s, 'P01', 1); noteMiss(s, 'P01', 2);
  noteMiss(s, 'P02', 3);
  noteMiss(s, 'P03', 1); // 기록 칸이 없는 활동은 남기지 않는다
  const r = roundTrip(s);
  assert.deepEqual(r.achievement.log, { P01: { tries: 2, hints: 2 }, P02: { tries: 1, hints: 3 }, P04: { tries: 0, hints: 0 } });
  r.completed = ['P01', 'P02', 'P04'];
  assert.equal(standardLevel(r, '4과08-01'), 'helped', 'P02에서 3단계 도움을 썼어요');
  r.achievement.again.push('P02');
  assert.equal(standardLevel(r, '4과08-01'), 'solo', '다시 하기에서 해내면 혼자 해냈어요');
  noteMiss(r, 'P01', 3);
  assert.equal(r.achievement.log.P01.hints, 2, '끝낸 활동은 더 쌓이지 않아요');
  assert.equal(standardLevel(r, '4과08-02'), 'going');
});

test('성취 기록: 이미 끝낸 활동에는 새 기록 칸을 만들지 않고, 엉뚱한 값은 걸러 낸다', () => {
  const s = fixtureFor(2, settings);
  noteStart(s, 'P01');
  assert.equal(s.achievement.log.P01, undefined);
  const bad = JSON.parse(JSON.stringify(s));
  bad.achievement = { log: { P01: { tries: -5, hints: 9 }, X99: { tries: 1, hints: 1 } }, again: ['P02', 'nope', 3] };
  const r = sanitize(bad);
  assert.deepEqual(r.achievement, { log: { P01: { tries: 0, hints: 3 } }, again: ['P02'] });
});
