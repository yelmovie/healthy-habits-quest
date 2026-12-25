import test from 'node:test';
import assert from 'node:assert/strict';
import {DATA} from '../src/data/game';
import {SPOTS} from '../src/data/new-places';
import {fresh,fixtureFor,derive,sanitize,addPlacement} from '../src/simulation/model';
import {observationPages} from '../src/ui/stages-observation';
import type {View} from '../src/ui/render';
const viewFresh=():View=>({site:'classroom',card:'',clue:'',effect:'',replacement:'',action:''} as View);
import {comparisonBoard,comparisonTasks,strategyPages} from '../src/ui/stages-strategy';
import {clearMisses,miss,wallHint,HINT_KEYS} from '../src/ui/hint-ladder';

test('가득 찬 단서 상자는 넣은 사진을 모두 같은 모양으로 보여 주고, 세 번 틀렸을 때만 상관없는 사진이 흔들린다',()=>{
 const s=fixtureFor(2,{});s.route='P02';s.clues=[...DATA.p02.requiredClues.slice(0,4),'CL06'];derive(s);
 const before=structuredClone(s.clues),html=observationPages(s,viewFresh());
 assert.equal((html.match(/class="case-photo\s+"/g) ?? []).length, 5);
 assert.match(html, /case-box is-full/);
 for(let n=0;n<3;n++){assert.doesNotMatch(observationPages(s,viewFresh()),/shaky/);miss(HINT_KEYS.clues);}
 const shaky=[...observationPages(s,viewFresh()).matchAll(/shaky" data-action="remove-clue" data-id="(\w+)"/g)].map(m=>m[1]);assert.deepEqual(shaky,['CL06']);clearMisses();
 assert.deepEqual(s.clues,before);
 assert.ok(!s.completed.includes('P02'));
 s.clues=s.clues.map(c=>c==='CL06'?DATA.p02.requiredClues[4]:c);derive(s);assert.ok(s.completed.includes('P02'));
 assert.match(observationPages(s,viewFresh()),/case-desk is-done/);
});

test('예측 세 가지와 돌아보기 세 가지는 정오 판정 없이 비교 기록을 완성한다',()=>{
 for(const prediction of ['fewer','same','unsure'])for(const reflection of ['matched','different','unsure']){
  const s=fixtureFor(4,{});s.route='P08';s.experiment={action:'washHands',prediction,tick:5,pinned:'before-meal',explanation:'hand-object-contact',baselineSeen:true,reflection:''};
  derive(s);assert.ok(s.completed.includes('P07'));assert.ok(!s.completed.includes('P08'));
  assert.ok(comparisonTasks(s).includes({fewer:'줄어들어요',same:'똑같아요',unsure:'모르겠어요'}[prediction]!));
  s.experiment.reflection=reflection;derive(s);assert.ok(s.completed.includes('P08'));assert.equal(s.experiment.prediction,prediction);
  const restored=sanitize(s);assert.equal(restored.experiment.reflection,reflection);assert.ok(restored.evidence.includes('E4'));
 }
});

test('기존 완료 기록과 인증서 단계는 새 돌아보기 항목이 없어도 유지한다',()=>{
 const s=fixtureFor(5,{});delete s.experiment.reflection;derive(s);
 const restored=sanitize(s);assert.deepEqual(restored.evidence,s.evidence);assert.ok(restored.completed.includes('P08'));
 restored.strategy.placements=[{site:'classroom',actionId:'ventilation'},{site:'cafeteria',actionId:'portionFood'},{site:'gym',actionId:'washHands'}];restored.strategy.simulated=true;restored.completed.push('P09');
 restored.final.applied=restored.strategy.placements.map(p=>`${p.site}:${p.actionId}`);restored.final.phase='certificate';derive(restored);
 assert.equal(sanitize(restored).final.phase,'certificate');assert.ok(sanitize(restored).completed.includes('P10'));
});

test('인증서에는 종이 밖에 인쇄·PNG·닫기 단추가 있고, 닫은 저장에서도 마친 기록과 다시 여는 단추가 남는다',()=>{
 const s=fixtureFor(5,{});s.route='P10';s.strategy.placements=[{site:'classroom',actionId:'ventilation'},{site:'cafeteria',actionId:'portionFood'},{site:'gym',actionId:'washHands'}];s.strategy.simulated=true;s.checks=Object.fromEntries(SPOTS.map(x=>[x.id,1]));
 s.final.applied=s.strategy.placements.map(p=>`${p.site}:${p.actionId}`);derive(s);s.final.phase='certificate';
 const html=strategyPages(s,viewFresh()),paper=html.slice(html.indexOf('data-cert-paper'),html.indexOf('</section>'));
 assert.deepEqual([...html.matchAll(/data-action="([^"]+)"/g)].map(m=>m[1]),['print','cert-png','cert-close','film']);assert.doesNotMatch(paper,/<button|닫기/);
 s.final.phase='ending';const closed=sanitize(s);assert.equal(closed.final.phase,'ending');assert.ok(closed.completed.includes('P10'));
 assert.match(strategyPages(closed,viewFresh()),/data-action="certificate"/);
});

test('부분 진행·잘못된 돌아보기는 비교를 완료시키지 않는다',()=>{
 const s=fixtureFor(4,{});s.experiment={action:'washHands',prediction:'same',tick:5,pinned:'before-meal',explanation:'hand-object-contact',baselineSeen:true,reflection:'invalid'};
 assert.ok(!derive(s).completed.includes('P08'));assert.equal(sanitize(s).experiment.reflection,'');
 const old=fresh();delete old.experiment.reflection;assert.equal(sanitize(old).experiment.reflection,'');
});

test('안 맞는 습관은 기존 계획을 보존하고 벽 앞 그림에서 볼 것을 묻는다',()=>{
 const s=fixtureFor(5,{});assert.equal(addPlacement(s,{site:'cafeteria',actionId:'portionFood'}),'ok');const before=structuredClone(s.strategy.placements);
 assert.equal(addPlacement(s,{site:'gym',actionId:'ventilation'}),'wrong-site');assert.deepEqual(s.strategy.placements,before);
 assert.match(wallHint(2,'gym'),/손이 더러운데/);assert.doesNotMatch(wallHint(2,'gym'),/손 씻기|창문 열기|덜어 먹기/);
});

test('두 달리기 비교: 누르기 전 2번 줄 다섯 칸이 모두 같은 단추이고, 바꾼 습관과 이어진 칸 하나만 병균이 없다', () => {
 const s=fixtureFor(4,{});s.route='P08';s.experiment.tick=5;
 for (const action of DATA.p07.actionPool) {
  s.experiment.action=action.id;s.experiment.pinned='';
  const html=comparisonBoard(s);
  assert.deepEqual([...html.matchAll(/<button type="button" class="run-slot (\w+)" data-action="difference" data-id="([^"]+)"/g)].map(m=>m[2]), DATA.p07.events.map(e=>e.id));
  assert.equal((html.match(/<button type="button" class="run-slot safe"/g)??[]).length,1);
  assert.match(html,new RegExp(`class="run-slot safe" data-action="difference" data-id="${action.differenceEvent}"`));
  assert.doesNotMatch(html,/recorded/);
  s.experiment.pinned=action.differenceEvent;assert.doesNotMatch(comparisonBoard(s),/data-action="difference"/);
 }
});
