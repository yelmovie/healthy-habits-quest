import test from 'node:test';
import assert from 'node:assert/strict';
import { tracingPages, synthesisReady } from '../src/ui/stages-tracing';
import { fresh } from '../src/simulation/model';
import type { View } from '../src/ui/render';
test('기침 종합은 아무 두 행동이 아니라 기침 예절과 환기를 확인한다', () => {
  assert.equal(synthesisReady(['washHands', 'ventilation']), false);
  assert.equal(synthesisReady(['coughEtiquette', 'washHands']), false);
  assert.equal(synthesisReady(['coughEtiquette', 'ventilation']), true);
});
test('물 출처 비교는 물의 겉모습이 아니라 공급 정보로만 달라진다', () => {
  const s = fresh(); s.route = 'P06';
  const html = tracingPages(s, { lab: 'water', playing: false } as View);
  // 출처 모를 물은 맑은 컵 그대로, 관리된 물은 같은 맑은 컵 + 점검된 정수기(출처 정보)다.
  assert.equal((html.match(/src="\/assets\/water-glass-20261108.webp"/g) || []).length, 1);
  assert.equal((html.match(/src="\/assets\/water-managed-20261116.webp"/g) || []).length, 1);
  assert.doesNotMatch(html, /water-unknown/);
  assert.match(html, /출처를 모르는 물/);
});

test('기침 두 상태는 독립 그림을 바꾸고 침방울은 그림 한 장으로 보여 준다', () => {
  const s = fresh(); s.route = 'P06';
  const before = tracingPages(s, { lab: 'droplet', labPreview: 0 } as View);
  const after = tracingPages(s, { lab: 'droplet', labPreview: 1 } as View);
  assert.match(before, /cough-before-20261108.webp/);
  assert.match(before, /cough-uncovered-20261110.webp/);
  assert.doesNotMatch(after, /cough-uncovered-20261110.webp/);
  assert.doesNotMatch(before, /cough-covered-20261108.webp/);
  assert.match(after, /cough-covered-20261108.webp/);
  for (const html of [before, after]) {
    assert.match(html, /tracing-cough-path/);
    assert.equal((html.match(/fx-spray-20261201.webp/g) || []).length, 1, '침방울은 CSS 점이 아니라 그림');
    assert.match(html, /data-action="lab-set"/);
    assert.match(html, /함께 있는 친구/);
  }
});

// The contact target is a lever handle, not a lock or a security control.
test('접촉 경로의 문손잡이는 전용 손잡이 아이콘을 쓴다', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../src/ui/stages-tracing.ts', import.meta.url), 'utf8');
  assert.match(source, /'ball', 'hand', 'door', 'hand'/);
  const { icon } = await import('../src/ui/icons');
  assert.notEqual(icon('door'), icon('lock'));
});
