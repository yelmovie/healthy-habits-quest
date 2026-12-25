import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../src/data/game';
import { SPOTS } from '../src/data/new-places';
import { fresh, derive, addPlacement, planResult, sanitize, canEnter, fixtureFor, applyPlacement, placementKey, nextPlacement, MUSIC_VOLUME, SFX_VOLUME, type State } from '../src/simulation/model';

const solvedPlan = () => [{ actionId: 'ventilation', site: 'classroom' }, { actionId: 'portionFood', site: 'cafeteria' }, { actionId: 'washHands', site: 'gym' }];
const roundTrip = (s: State) => sanitize(JSON.parse(JSON.stringify(s)));
/** 미션 5: 세 벽을 다 연 기록(새 장소 점검은 아직). */
const wallsOpen = () => { const s = fixtureFor(5, {}); for (const p of solvedPlan()) addPlacement(s, p); s.strategy.simulated = true; return derive(s); };
const allChecked = () => Object.fromEntries(SPOTS.map(x => [x.id, 1 as const]));

test('작전 배치: 맞지 않는 장소와 중복 배치는 거절하고, 습관 수로는 막지 않는다', () => {
  const s = fresh();
  assert.equal(addPlacement(s, { actionId: 'ventilation', site: 'gym' }), 'wrong-site');
  for (const p of solvedPlan()) assert.equal(addPlacement(s, p), 'ok');
  assert.equal(addPlacement(s, { actionId: 'ventilation', site: 'classroom' }), 'duplicate');
  assert.equal(addPlacement(s, { actionId: 'coughEtiquette', site: 'classroom' }), 'ok');
  assert.equal(planResult(s.strategy.placements).success, true);
  assert.equal(planResult(s.strategy.placements.filter(p => placementKey(p) !== 'gym:washHands')).success, false, '체육 공간의 손 씻기가 빠졌어요');
});

// 2026-12-19 전 계획판에서 만들다 만 저장이 미션 5에서 영영 막히지 않는다.
test('옛 계획판 저장: 세 곳을 다 맞혀 놓은 기록은 벽을 다 연 것으로 잇고, 한 곳에 둘을 놓은 기록도 마지막 벽을 열 수 있다', () => {
  const s = fixtureFor(5, {}); s.route = 'P09'; s.strategy = { asked: [], placements: solvedPlan(), simulated: false };
  assert.equal(roundTrip(s).strategy.simulated, true);
  s.strategy.placements = [{ actionId: 'ventilation', site: 'classroom' }, { actionId: 'coughEtiquette', site: 'classroom' }, { actionId: 'washHands', site: 'gym' }];
  const back = roundTrip(s); assert.equal(back.strategy.simulated, false);
  assert.equal(addPlacement(back, { actionId: 'portionFood', site: 'cafeteria' }), 'ok'); assert.equal(planResult(back.strategy.placements).success, true);
});

// 2026-12-26: 세 벽만 열면 끝나던 미션 5 첫 활동을 새 장소 점검까지 해야 끝나게 했다.
test('미션 5 첫 활동: 세 벽을 다 열어도 새 장소 여섯 곳을 다 점검해야 끝나고, 그때 실천 활동이 열린다', () => {
  const s = wallsOpen();
  assert.ok(!s.completed.includes('P09'), '벽만 열었다'); assert.ok(!s.evidence.includes('E5')); assert.equal(canEnter(s, 'P10'), false);
  SPOTS.forEach((x, i) => { s.checks[x.id] = i % 2 ? 1 : 2; derive(s); assert.equal(s.completed.includes('P09'), i === SPOTS.length - 1, `${i + 1}곳 점검`); });
  assert.ok(s.evidence.includes('E5')); assert.equal(canEnter(s, 'P10'), true);
});

test('저장 복구: 점검을 하다 만 기록은 하던 곳에서 이어지고, 다 한 기록은 마친 채로 열린다', () => {
  const s = wallsOpen(); s.checks = { book: 1, air: 2 };
  const half = roundTrip(s);
  assert.deepEqual(half.checks, { book: 1, air: 2 }); assert.equal(half.route, 'P09'); assert.ok(!half.completed.includes('P09'));
  s.checks = allChecked(); derive(s); s.route = 'P10';
  const all = roundTrip(s); assert.ok(all.completed.includes('P09')); assert.equal(all.route, 'P10');
});

test('저장 복구: 세 벽만 열면 마치던 때의 기록은 마친 채로 남고, 하지 않은 점검 기록을 만들지 않는다', () => {
  const old = JSON.parse(JSON.stringify(wallsOpen()));
  old.completed = DATA.pages.slice(0, 9).map(p => p.id); old.evidence = ['E1', 'E2', 'E3', 'E4', 'E5']; old.route = 'P10';
  const back = roundTrip(sanitize(old));
  assert.ok(back.completed.includes('P09') && back.evidence.includes('E5')); assert.equal(back.route, 'P10'); assert.deepEqual(back.checks, {});
  const cert = roundTrip(sanitize({ ...old, completed: DATA.pages.map(p => p.id), final: { phase: 'certificate', applied: solvedPlan().map(placementKey), hands: [], coreClaimed: true } }));
  assert.ok(cert.completed.includes('P10')); assert.equal(cert.final.phase, 'certificate'); assert.deepEqual(cert.checks, {});
  assert.ok(!sanitize({ ...old, strategy: { ...old.strategy, placements: solvedPlan().slice(0, 2) } }).completed.includes('P09'), '벽을 다 열지 않은 기록은 마쳤다고 적혀 있어도 받지 않는다');
});

test('작전 결과: 세 장소의 핵심 행동이 모두 있어야 성공한다', () => {
  assert.equal(planResult(solvedPlan()).success, true);
  assert.deepEqual(planResult(solvedPlan().slice(0, 2)).resolved.sort(), ['cafeteria', 'classroom']);
});

test('최종 실천: 보이던 계획만 적용되고 연속 탭이 다음 계획을 적용하지 않는다', () => {
  const s = fixtureFor(5, fresh().settings);
  for (const p of solvedPlan()) addPlacement(s, p);
  s.strategy.simulated = true;
  s.checks = allChecked();
  derive(s);
  assert.ok(s.completed.includes('P09'));
  const first = placementKey(nextPlacement(s)!);
  assert.equal(applyPlacement(s, first), true);
  assert.equal(applyPlacement(s, first), false, '같은 버튼을 두 번 눌러도 한 번만 적용돼요');
  assert.equal(s.final.applied.length, 1);
  assert.equal(applyPlacement(s, 'gym:washHands'), false, '순서가 아닌 계획은 적용되지 않아요');
  for (let p = nextPlacement(s); p; p = nextPlacement(s)) applyPlacement(s, placementKey(p));
  derive(s);
  assert.ok(s.completed.includes('P10'));
  assert.equal(s.final.phase, 'restored');
  assert.equal(new Set(s.final.applied).size, s.final.applied.length);
});

test('저장 복구: 손 씻기의 마지막 그림에서 중단한 이전 기록도 실천이 완료된다', () => {
  const s = fixtureFor(5, { sound: false, reduced: true, large: false });
  s.route = 'P10';
  s.strategy.placements = solvedPlan();
  s.strategy.simulated = true;
  s.completed.push('P09');
  s.final.phase = 'apply';
  s.final.applied = s.strategy.placements.filter(p => p.actionId !== 'washHands').map(placementKey);
  s.final.hands = ['palm', 'back'];
  assert.equal(nextPlacement(roundTrip(s))?.actionId, 'washHands');

  s.final.hands.push('fingers');
  const restored = roundTrip(s);
  assert.ok(restored.completed.includes('P10'));
  assert.deepEqual(restored.final.hands, []);
  assert.deepEqual(roundTrip(restored).final.applied, restored.final.applied);
});

test('저장 복구: 손상되거나 조작된 값은 버리고 허용된 값만 남긴다', () => {
  const s = fresh();
  const raw = { ...JSON.parse(JSON.stringify(s)), found: ['classroom', 'classroom', 'hacker', 3], clues: ['CL01', 'CL99', 'CL02', 'CL03', 'CL04', 'CL05', 'CL06'],
    relations: { CL02: 'contact', CL01: 'nowhere', '<img>': 'contact' }, timeline: { tick: 999, source: 'book', intervention: 2 },
    strategy: { asked: ['x'], placements: [{ actionId: 'ventilation', site: 'classroom' }, { actionId: 'ventilation', site: 'classroom' }, { actionId: 'washHands', site: 'cafeteria' }], simulated: true },
    route: 'P10', settings: { sound: 'yes', reduced: true, large: false } };
  const out = sanitize(raw);
  assert.deepEqual(out.found, ['classroom']);
  assert.equal(out.clues.length, 5);
  assert.ok(!out.clues.includes('CL99'));
  assert.deepEqual(out.relations, { CL02: 'contact' });
  assert.deepEqual(out.cards, { matched: [], played: [] }, '옛 되감기 기록(시작한 곳만 찾음)은 카드 기록으로 넘어오지 않아요');
  assert.deepEqual(out.strategy.placements, [{ actionId: 'ventilation', site: 'classroom' }]);
  assert.equal(out.route, 'C01', '열리지 않은 장으로 바로 들어가지 않아요');
  assert.equal(out.settings.music, true);
  assert.equal(out.settings.sfx, true);
  assert.equal(out.settings.musicVolume, MUSIC_VOLUME);
  assert.equal(out.settings.reduced, true);
});

test('소리 설정: 「소리 피드백」 하나이던 저장을 배경 음악·효과음으로 이어받는다', () => {
  const read = (settings: unknown) => sanitize({ ...fresh(), settings }).settings;
  assert.deepEqual(read({ sound: false, reduced: false, large: true }), { music: false, sfx: false, musicVolume: MUSIC_VOLUME, sfxVolume: SFX_VOLUME, voice: false, reduced: false, large: true }, '꺼 둔 소리는 둘 다 꺼짐');
  assert.deepEqual(read({ sound: true, reduced: false, large: false }), fresh().settings, '켜 둔 소리는 둘 다 켜짐·기본 크기');
  assert.deepEqual(read(undefined), fresh().settings, '값이 없으면 둘 다 켜짐');
  assert.equal(MUSIC_VOLUME, 30, '기본 크기는 나누기 전 고정값 0.3과 같다');
  const split = read({ sound: false, music: true, sfx: false, musicVolume: 55 });
  assert.deepEqual([split.music, split.sfx, split.musicVolume], [true, false, 55], '새 값이 있으면 새 값이 우선');
  assert.equal(read({ musicVolume: 400 }).musicVolume, 100);
  assert.equal(read({ musicVolume: -5 }).musicVolume, 0);
  assert.equal(read({ musicVolume: '70' }).musicVolume, MUSIC_VOLUME);
  const saved = JSON.parse(JSON.stringify(sanitize({ ...fresh(), settings: { sound: false } })));
  assert.deepEqual(Object.keys(saved.settings).sort(), ['large', 'music', 'musicVolume', 'reduced', 'sfx', 'sfxVolume', 'voice']);
  assert.deepEqual(sanitize(saved).settings, saved.settings, '다시 읽어도 그대로');
  const demo = fixtureFor(5, { sound: false, reduced: true, large: false }).settings;
  assert.deepEqual([demo.music, demo.sfx, demo.reduced], [false, false, true], '점검용 시연 설정도 같은 규칙');
});

test('저장 복구: 다른 버전 기록은 덮어쓰지 않도록 오류로 알린다', () => {
  assert.throws(() => sanitize({ version: 2 }));
  assert.throws(() => sanitize(null));
  assert.throws(() => sanitize({ ...fresh(), contentVersion: 'old' }));
});

test('저장 복구: 완료된 기록은 저장 후 다시 읽어도 그대로다', () => {
  for (let stage = 1; stage <= 5; stage++) {
    const s = fixtureFor(stage, fresh().settings);
    const back = roundTrip(s);
    assert.deepEqual(back.completed, s.completed, `미션 ${stage}`);
    assert.deepEqual(back.evidence, s.evidence, `미션 ${stage}`);
    assert.equal(back.route, s.route);
  }
});

test('길 잇기: 사진 다섯 장을 모두 놓아야 끝나고, 네 장만 놓고 마쳤던 옛 저장은 마친 채로 남는다', () => {
  const s = fixtureFor(3, {}); delete s.relations.CL04; derive(s);
  assert.ok(!s.completed.includes('P03'), '음식 길이 비면 아직 끝나지 않는다');
  assert.equal(roundTrip(s).relations.CL04, undefined, '하다 만 기록은 대신 놓아 주지 않는다');
  const full = fixtureFor(5, {}), old = JSON.parse(JSON.stringify(full)); delete old.relations.CL04;
  const back = sanitize(old);
  assert.deepEqual([back.completed, back.evidence, back.route], [full.completed, full.evidence, full.route], '2026-12-24 전에는 두 갈래만 이어도 마쳤다');
  assert.equal(back.relations.CL04, 'meal');
});

test('진행 잠금: 앞 장을 끝내야 다음 장에 들어간다', () => {
  const s = fresh();
  assert.ok(canEnter(s, 'P01'));
  assert.ok(!canEnter(s, 'P02'));
  s.found = [...DATA.p01.requiredSites];
  derive(s);
  assert.ok(canEnter(s, 'P02'));
  assert.ok(!canEnter(s, 'P03'));
});

test('연구 기록: 단서 5개는 핵심 단서가 모두 있어야 인정된다', () => {
  const s = fresh();
  s.found = [...DATA.p01.requiredSites];
  s.clues = ['CL01', 'CL02', 'CL03', 'CL04', 'CL06'];
  derive(s);
  assert.ok(!s.evidence.includes('E1'));
  s.clues = [...DATA.p02.requiredClues];
  derive(s);
  assert.ok(s.evidence.includes('E1'));
});

test('시연 자료: 각 미션 시연은 앞 미션 기록을 모두 갖고 시작한다', () => {
  for (let stage = 1; stage <= 5; stage++) {
    const s = fixtureFor(stage, fresh().settings);
    assert.equal(s.evidence.length, stage - 1, `미션 ${stage}`);
    assert.ok(canEnter(s, s.route));
  }
  assert.equal(DATA.p05.pairs.length, 5);
});

test('콘텐츠: 성취기준·장 구성·필수 단서가 비어 있지 않다', () => {
  assert.ok(Array.isArray(DATA.standards) && DATA.standards.length > 0);
  assert.equal(DATA.stages.length, 5);
  assert.equal(DATA.pages.length, 10);
  assert.ok(DATA.p02.requiredClues.every(id => DATA.clues.some(c => c.id === id)));
});

test('콘텐츠: 검수 상태와 출처가 데이터에 남아 있다', () => {
  // 교사 검수 전에는 needsReview 가 true 여야 한다. 검수 뒤에는 검토자와 날짜가 함께 있어야 한다.
  assert.equal(typeof DATA.review.needsReview, 'boolean');
  if (!DATA.review.needsReview) assert.ok(DATA.review.reviewedBy && DATA.review.reviewedAt);
  assert.ok(DATA.review.scope.length > 0);
  assert.ok(DATA.sources.curriculum.startsWith('https://') && DATA.sources.prevention.startsWith('https://'));
});

test('소리 3차: 목소리 스위치와 효과음 크기를 3차 전 저장에서 이어받는다', () => {
  const read = (settings: unknown) => sanitize({ ...fresh(), settings }).settings;
  assert.deepEqual([fresh().settings.voice, fresh().settings.sfxVolume], [true, SFX_VOLUME], '새 학생은 목소리 켜짐·효과음 크기 기본');
  assert.equal(SFX_VOLUME, 100, '기본 100%는 3차 전 효과음 크기 그대로');
  const off = read({ music: true, sfx: false, musicVolume: 40, reduced: false, large: false });
  assert.deepEqual([off.music, off.sfx, off.voice, off.sfxVolume, off.musicVolume], [true, false, false, SFX_VOLUME, 40], '효과음 꺼짐 저장 → 목소리도 꺼짐');
  const on = read({ music: false, sfx: true, musicVolume: 30, reduced: false, large: false });
  assert.deepEqual([on.music, on.sfx, on.voice, on.sfxVolume], [false, true, true, SFX_VOLUME], '효과음 켜짐 저장 → 목소리 켜짐');
  const none = read({ reduced: true });
  assert.deepEqual([none.music, none.sfx, none.voice, none.sfxVolume], [true, true, true, SFX_VOLUME], '값 없음 → 전부 켜짐');
  const split = read({ sfx: false, voice: true, sfxVolume: 35 });
  assert.deepEqual([split.sfx, split.voice, split.sfxVolume], [false, true, 35], '새 값이 있으면 새 값이 우선');
  assert.equal(read({ sfxVolume: 140 }).sfxVolume, 100);
  assert.equal(read({ sfxVolume: '50' }).sfxVolume, SFX_VOLUME);
});

test('2026-12-22: 옛 저장(달라진 칸만 찾고 「무엇이 달라졌나」를 아직 안 고른 상태)은 그 결과가 채워지고, 되돌아보기는 그대로 남는다', () => {
  const s = fixtureFor(4, {}); const action = DATA.p07.actionPool[0];
  s.route = 'P08'; s.experiment = { ...s.experiment, action: action.id, prediction: 'fewer', tick: 5, pinned: action.differenceEvent, explanation: '', reflection: '' };
  const back = sanitize(JSON.parse(JSON.stringify(s)));
  assert.equal(back.experiment.explanation, action.metric); assert.equal(back.experiment.reflection, '');
});
