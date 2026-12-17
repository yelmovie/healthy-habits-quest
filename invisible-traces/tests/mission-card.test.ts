import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { fresh } from '../src/simulation/model';
import type { View } from '../src/ui/render';
import { missionCard, pageStep, APPLY_WHY, TRACE_PROBLEM, LAB_PROBLEMS } from '../src/ui/mission-card';
import { tracingPages } from '../src/ui/stages-tracing';
import { nextInstruction } from '../src/ui/learning-guidance';
import { PREDICTS } from '../src/ui/predict';

// render.ts는 CSS를 함께 불러와서 여기서는 필요한 값만 채운 화면 상태를 쓴다.
const viewFresh = (): View => ({ lab: 'contact', clue: '', effect: '', replacement: '', action: '', conclude: false, playing: false, autoMode: '', labPreview: null, demoStep: 0 } as View);
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const count = (html: string, part: string) => html.split(part).length - 1;
/** 카드에서 문제와 할 일 두 줄만(보기 단추는 뺀다). */
const lines = (html: string) => text(html.match(/<div class="mission-lines">[\s\S]*?<\/div>/)![0]);

test('미션 3(P05·P06) 카드는 단계마다 문제와 할 일을 한 줄씩 보여 준다', () => {
  const s = fresh(), v = viewFresh();
  s.route = 'C01'; assert.equal(missionCard(s, v), '', '지도에는 카드가 없다');
  s.route = 'P05';
  for (const step of ['find', 'predict', 'wash', 'conclude', 'done']) {
    if (step === 'predict') s.timeline.source = 'book';
    if (step === 'wash') { s.predictions.P05 = 'late'; s.timeline.tried = [4.5]; }
    if (step === 'conclude') { s.completed.push('P05'); v.conclude = true; }
    if (step === 'done') v.conclude = false;
    const card = missionCard(s, v);
    assert.match(card, new RegExp(`data-phase="${step}"`));
    assert.equal(count(card, 'class="mission-problem'), 1, step);
    assert.equal(count(card, 'class="next-instruction"'), 1, step);
    assert.ok(card.includes(nextInstruction(s, v)), `${step}: 할 일은 nextInstruction 한 곳에서 온다`);
    assert.equal(count(card, 'aria-current="step"'), step === 'done' ? 0 : 1, step);
    assert.equal(/data-action="(zone-predict|conclude)"/.test(card), step === 'predict' || step === 'conclude', `${step}: 보기 단추`);
  }
});

test('시작한 곳 찾기의 문제와 할 일은 글자 그대로 녹음되어 있다(글이 바뀌면 소리가 안 나온다)', () => {
  const voiced = JSON.parse(readFileSync(new URL('../src/data/narration.json', import.meta.url), 'utf8')) as { text: string; src: string }[];
  const s = fresh(), v = viewFresh(); s.route = 'P05';
  for (const tick of [5, 0]) {
    s.timeline.tick = tick;
    for (const line of [TRACE_PROBLEM, nextInstruction(s, v)]) {
      const voice = voiced.find(l => l.text === line);
      assert.ok(voice && existsSync(new URL(`../public/${voice.src}`, import.meta.url)), line);
    }
  }
});

test('문제와 할 일은 답을 말하지 않는다', () => {
  const s = fresh(), v = viewFresh(); s.route = 'P05';
  assert.doesNotMatch(TRACE_PROBLEM, /책/);
  for (const tick of [5, 0]) { s.timeline.tick = tick; assert.doesNotMatch(lines(missionCard(s, v)), /책|학생 A의 손|공|문손잡이/); }
  // 손 씻는 때: 결론을 고르기 전까지 어느 때가 가장 적은지 말하지 않는다.
  s.timeline.source = 'book';
  const early = PREDICTS.P05.options.find(([id]) => id === 'early')![1];
  for (const tried of [[], [4.5], [4.5, 1.5]]) { s.timeline.tried = tried; assert.ok(!lines(missionCard(s, v)).includes(early)); assert.doesNotMatch(lines(missionCard(s, v)), /일찍|먼저 씻|만지기 전/); }
  s.completed.push('P05'); v.conclude = true;
  assert.ok(!lines(missionCard(s, v)).includes(early));
  // 실험: 방법(옷소매·환기·점검 표시·덜기 도구)은 직접 해 본 뒤 결과 글에서 처음 나온다.
  assert.doesNotMatch(LAB_PROBLEMS.droplet, /옷소매|가리|예절/);
  assert.doesNotMatch(LAB_PROBLEMS.water, /정수기|점검/);
  assert.doesNotMatch(LAB_PROBLEMS.saliva, /덜기 도구|집게|내 접시/);
  assert.doesNotMatch(LAB_PROBLEMS.synthesis, /옷소매|가리|예절|창문|환기|손 씻/);
  s.route = 'P06'; v.lab = 'synthesis'; v.conclude = false;
  for (const picked of [[], ['ventilation']]) { s.labs.synthesis = picked; assert.doesNotMatch(lines(missionCard(s, v)), /옷소매|창문|환기|손 씻/); }
});

test('누를 곳 표시는 후보 모두에 똑같이 붙는다(답만 가리키지 않는다)', () => {
  const s = fresh(), v = viewFresh(); s.route = 'P05';
  // 되감는 동안에는 시간 막대 하나만(카드는 아직 못 누른다), 처음까지 되감은 뒤에는 카드 여섯 장 모두.
  let page = '';
  for (const tick of [5, 2]) {
    s.timeline.tick = tick; page = tracingPages(s, v);
    assert.equal(count(page, 'trace-rail-hand'), 1); assert.equal(count(page, 'class="cue-hand"'), 0); assert.equal(count(page, 'aria-disabled="true"'), 6);
    assert.equal(count(page, 'playback-toggle') + count(page, 'class="btn'), 0, '같은 일을 하는 단추를 더 두지 않는다');
  }
  // 순서 맞추기로 읽히지 않게 카드에 번호를 달지 않고, 틀리게 고른 그림에 「시작」 표시를 붙이지 않는다.
  s.timeline.source = 'ball'; page = tracingPages(s, v);
  assert.doesNotMatch(page.replace(/<p class="scene-caption".*?<\/p>/, ''), /사건 \d/); assert.doesNotMatch(page, /trace-node[^"]* source /);
  s.timeline.tick = 0; page = tracingPages(s, v);
  assert.equal(count(page, 'trace-rail-hand'), 0); assert.equal(count(page, 'class="cue-hand"'), 6); assert.equal(count(page, 'aria-disabled="false"'), 6);
  // 손 씻는 때: 예상을 고른 뒤, 안 해 본 때 모두.
  s.timeline.source = 'book'; s.timeline.tick = 5;
  assert.equal(count(tracingPages(s, v), 'tried cue') + count(tracingPages(s, v), ' cue" style'), 0, '예상을 고르기 전에는 손 씻기 단추를 가리키지 않는다');
  s.predictions.P05 = 'same'; page = tracingPages(s, v);
  assert.equal(count(page, ' cue" style'), 4);
  s.timeline.tried = [4.5]; assert.equal(count(tracingPages(s, v), ' cue" style'), 3);
  // 실험: 물 두 컵 모두, 「모아 보기」 세 그림 모두.
  s.route = 'P06'; v.lab = 'water';
  assert.equal(count(tracingPages(s, v), 'class="cue-hand"'), 2);
  v.lab = 'synthesis'; page = tracingPages(s, v);
  assert.equal(count(page, 'data-action="synthesis"'), 3); assert.equal(count(page, 'aria-pressed="false"'), 3); assert.equal(count(page, 'class="lab-touch-mark"'), 3);
});

test('실험 탭은 카드의 순서 줄이고, 「모아 보기」를 먼저 끝내면 남은 실험 탭을 누를 곳으로 알린다', () => {
  const s = fresh(), v = viewFresh(); s.route = 'P06'; v.lab = 'droplet';
  let card = missionCard(s, v);
  for (const id of ['droplet', 'air', 'water', 'saliva', 'synthesis']) assert.equal(count(card, `data-action="lab" class="btn lab-tab`) + count(card, `data-id="${id}"`) > 0, true, id);
  assert.equal(count(card, 'data-action="lab"'), 5); assert.equal(count(card, 'data-id="contact"'), 0);
  assert.equal(count(card, ' cue"'), 0);
  v.lab = 'synthesis'; s.labs.synthesis = ['ventilation', 'coughEtiquette']; s.labs.done = ['contact', 'droplet', 'air'];
  card = missionCard(s, v);
  assert.equal(count(card, ' cue"'), 2, '물·침 탭');
  assert.match(lines(card), /안 한 실험/);
});

test('미션 1·2·4·5 화면도 카드 한 장에 순서, 문제 하나, 할 일 하나를 보여 준다', () => {
  for (const route of ['P01', 'P02', 'P03', 'P04', 'P07', 'P08', 'P09'] as const) {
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
      assert.match(lines(card), /먼저 내 예상을 골라요/, route);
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

test('미션 1·2·4·5 카드의 문제와 할 일은 답(고를 것의 이름·결과)을 말하지 않는다', () => {
  const answers: Record<string, RegExp> = {
    P01: /모이|함께 쓰/, P02: /창문|기침|간식|숟가락|공/, P03: /접촉|환경|기침|음식|식기/, P04: /아픈|친구|학급|학교/,
    P07: /손|창문|입|코|음식|컵|줄어/, P08: /손|물건|줄었|줄어/, P09: /환기|손 씻|기침|덜어|개인 물품|장소마다/,
  };
  for (const [route, words] of Object.entries(answers)) {
    const s = fresh(), v = viewFresh(); s.route = route as typeof s.route;
    if (PREDICTS[route]) s.predictions[route] = 'unsure';
    const states: (() => void)[] = [() => {}];
    if (route === 'P02') states.push(() => { s.clues = ['CL01', 'CL02', 'CL03', 'CL04', 'CL05']; });
    if (route === 'P03') states.push(() => { v.clue = 'CL01'; });
    if (route === 'P07') states.push(() => { s.experiment.action = 'washHands'; });
    if (route === 'P08') { s.experiment.action = 'washHands'; s.experiment.prediction = 'fewer'; states.push(() => { s.experiment.tick = 5; }, () => { s.experiment.pinned = 'found'; }); }
    if (route === 'P09') states.push(() => { v.action = 'washHands'; }, () => { v.action = ''; s.strategy.placements = [{ actionId: 'washHands', site: 'gym' }]; });
    for (const [i, set] of states.entries()) { set(); assert.doesNotMatch(lines(missionCard(s, v)).replace('내 예상: 아직 모르겠어요', ''), words, `${route} ${i}`); }
  }
});

test('직접 실천(P10): 계획 확인 → 장소마다 상황 한 줄, 다 하면 카드를 걷는다', () => {
  const s = fresh(), v = viewFresh(); s.route = 'P10';
  s.strategy.placements = [{ actionId: 'ventilation', site: 'classroom' }, { actionId: 'washHands', site: 'gym' }];
  let card = missionCard(s, v);
  assert.match(lines(card), /미션 내가 설계한 계획을 실천해요/); assert.equal(count(card, 'class="next-instruction"'), 1);
  s.final.phase = 'apply'; card = missionCard(s, v);
  assert.ok(lines(card).includes(APPLY_WHY.ventilation)); assert.ok(card.includes(nextInstruction(s, v)));
  s.final.applied = ['classroom:ventilation']; assert.ok(lines(missionCard(s, v)).includes(APPLY_WHY.washHands));
  s.final.applied.push('gym:washHands'); assert.equal(pageStep(s, v), null); assert.equal(missionCard(s, v), '');
  // 상황 글은 무엇을 할지(여는 것, 씻는 것, 가리는 것, 더는 것)를 말하지 않는다.
  for (const why of Object.values(APPLY_WHY)) assert.doesNotMatch(why, /열어|열면|씻|가리|덜어|덜기|내 컵|따로/);
});

test('작전 세우기(P09): 행동 카드를 집으면 예상 보기를 접고 「놓기」 단계로 넘어간다', () => {
  const s = fresh(), v = viewFresh(); s.route = 'P09';
  assert.match(missionCard(s, v), /predict-bar asking/);
  v.action = 'washHands';
  const html = missionCard(s, v);
  assert.doesNotMatch(html, /predict-bar asking/);
  assert.match(html, /data-phase="1"/);
  assert.match(html, /놓을 장소/);
});
