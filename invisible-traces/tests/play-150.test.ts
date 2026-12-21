import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh } from '../src/simulation/model';
import { reflectionMiss, promiseLines } from '../src/ui/stages-strategy';

// 2026-12-21 태블릿 실플레이 개선: P08 되돌아보기는 내 예상과 결과(언제나 줄어듦)가 어긋나면 받지 않는다.
test('P08 되돌아보기는 예상과 어긋난 고르기를 받지 않는다', () => {
  const s = fresh();
  s.experiment.prediction = 'same';
  assert.ok(reflectionMiss(s, 'matched'), '비슷할 것 → 같았어요는 어긋남');
  assert.equal(reflectionMiss(s, 'different'), '');
  assert.equal(reflectionMiss(s, 'unsure'), '');
  s.experiment.prediction = 'fewer';
  assert.ok(reflectionMiss(s, 'different'));
  assert.equal(reflectionMiss(s, 'matched'), '');
  s.experiment.prediction = 'unsure';
  assert.equal(reflectionMiss(s, 'matched'), '');
  assert.equal(reflectionMiss(s, 'different'), '');
});

test('끝 화면 약속은 내가 세운 대응안에서 나온다', () => {
  const s = fresh();
  s.strategy.placements = [{ actionId: 'ventilation', site: 'classroom' }, { actionId: 'portionFood', site: 'cafeteria' }, { actionId: 'washHands', site: 'gym' }];
  const lines = promiseLines(s);
  assert.equal(lines.length, 3);
  assert.ok(lines.every(l => l.startsWith('나는 ') && !l.includes('___')));
  s.strategy.placements = [];
  assert.ok(promiseLines(s).length > 0, '계획이 없어도 빈칸 문장이 나오지 않는다');
});
