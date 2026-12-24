import { labAssets } from '../data/lab-assets';
import {DATA,SITES,HABIT_ART,sceneArt} from '../data/game';
import {NEW_PLACES,SPOTS,nextPlace,placeDone,type NewPlace} from '../data/new-places';
import {nextPlacement,type State} from '../simulation/model';
import {EVENT_LABELS} from '../game/runner-core';
import {missStep,HINT_KEYS} from './hint-ladder';
import {icon} from './icons';
import {btn,image,note,actionName,germs,scene,windowIllustration,CREDIT} from './render-parts';
import type {View} from './render';

// ── 달리기 놀이(2026-12-19): 미션 4·5는 옆으로 달리며 점프하는 놀이다. 캔버스는 ui/runner.ts가 그리고, 여기서는 틀과 기록 줄만 만든다.
const EVENT_ACTION:Record<string,string>=Object.fromEntries(DATA.p07.actionPool.map(a=>[a.differenceEvent,a.id]));
/** 달리는 동안 캔버스 위에 뜨는 기록 줄. held: 들고 있는 습관, seen: 이번 달리기에서 지나온 흔적 구간. main.ts가 일이 생길 때마다 다시 그린다. */
export function runnerHud(s:State,held:string,seen:string[]):string{
 const chip=(text:string,on:boolean)=>`<span class="run-chip ${on?'on':''}">${text}</span>`;
 if(s.route==='P02')return chip(`단서 방울 <b>${seen.length}</b> / ${DATA.clues.length}`,seen.length===DATA.clues.length);
 if(s.route==='P07')return chip(s.experiment.action?`바꿀 습관: <b>${actionName(s.experiment.action)}</b>`:'습관 방울 하나를 점프해서 잡아요',!!s.experiment.action);
 if(s.route==='P08'){
  const a=DATA.p07.actionPool.find(a=>a.id===s.experiment.action),runB=s.experiment.tick>=2.5;
  return `${chip(runB?`<b>2번</b> ${a?.name} 지키기`:'<b>1번</b> 그냥 달리기',runB)}<span class="run-slots">${DATA.p07.events.map(e=>{const hit=seen.find(x=>x.split('|')[0]===e.id),safe=!!hit?.endsWith('|safe');return `<i class="run-slot ${hit?safe?'safe':'trace':''}">${image(sceneArt(EVENT_ACTION[e.id],safe))}<em>${hit?safe?icon('check',15):'<i class="germ"></i>':''}</em></i>`;}).join('')}</span>`;
 }
 if(s.route==='P09')return `${chip(held?`잡은 습관: <b>${actionName(held)}</b>`:'습관 방울을 잡아요',!!held)}${btn(`${icon('people',18)}친구에게 묻기 <b>${3-s.strategy.asked.length}</b>`,'questions','small')}`;
 return chip(`실천 <b>${s.final.applied.length} / ${s.strategy.placements.length}</b>`,true);
}
const RUN_LABEL:Record<string,string>={P02:'단서 모으기 달리기. 세 장소를 달리며 점프해서 단서 방울을 모두 모아요.',P07:'급식실 준비 달리기. 점프해서 습관 방울 하나를 잡고 깃발까지 가요.',P08:'급식실 달리기. 세면대에서 몸의 병균을 씻고 깃발까지 달려요.',P09:'운동장 달리기. 알맞은 습관 방울을 잡고 병균 벽에 부딪혀요.',P10:'운동장 실천 달리기. 빛나는 단추를 차례로 밟아요.'};
export function runnerStage(s:State,v:View,overlay=''):string{
 const pad=(run:string,label:string,mark:string)=>`<button type="button" class="runner-btn" data-run="${run}" aria-label="${label}">${mark}</button>`;
 // 몸에 붙은 병균 수는 급식실에서만 보인다(씻어야 깃발 문이 열린다). 숫자는 runner.ts가 바로 고친다.
 return `<div class="strategy-activity runner-activity"><div class="runner-stage" data-runner="${s.route}"><canvas class="runner-canvas" role="img" aria-label="${RUN_LABEL[s.route]}"></canvas>
  <div class="runner-hud" role="status">${runnerHud(s,v.action,[])}</div><div class="runner-count">${s.route==='P08'?'<span class="runner-germs" aria-label="몸에 붙은 병균"><i class="germ"></i><b data-runner-germs>0</b></span>':''}<span class="runner-score" aria-label="모은 별">★ <b data-runner-stars>0</b></span></div>${overlay}
  <div class="runner-pad"><span>${pad('left','왼쪽으로','◀')}${pad('right','오른쪽으로','▶')}</span><span>${pad('fire','공격: 손소독제 뿌리기','<i class="spray-icon"></i>공격')}${pad('jump','점프','점프')}</span></div><p class="runner-keys" aria-hidden="true">← → 이동 · Space 점프 · J 공격</p></div></div>`;
}
const PREDICT_CHOICES=[['fewer','줄어들어요'],['same','똑같아요'],['unsure','모르겠어요']];
const PREDICTIONS:Record<string,string>=Object.fromEntries(PREDICT_CHOICES);
/** 예상 보기의 그림: 병균 셋이 하나로 줄어든 모습 / 그대로 셋 / 물음표. */
const predictMark=(id:string)=>`<span class="predict-germs" aria-hidden="true">${id==='unsure'?'<b>?</b>':[0,1,2].map(i=>`<i class="germ ${id==='fewer'&&i?'gone':''}"></i>`).join('')}</span>`;
const predictOverlay=()=>`<aside class="runner-predict prediction-panel" hidden aria-label="내 예상 고르기"><b>이 습관을 지키면 병균은 어떻게 될까요?</b><div class="prediction-choices">${PREDICT_CHOICES.map(([id,label])=>btn(`${predictMark(id)}${label}`,'predict','small',`data-id="${id}"`)).join('')}</div></aside>`;

// ── 미션 5 새 장소 점검(2026-12-24): 벽을 다 없앤 뒤, 학교 밖 새로운 그림에서 위험한 곳을 찾고 알맞은 습관을 고른다.
/** 지금 점검할 장소. 방금 다 막은 장소는 단추를 누를 때까지 그대로 둔다(v.card). 점검이 끝났거나 P10까지 마친 기록이면 없다. */
export const checking=(s:State,v:View):NewPlace|undefined=>s.route==='P09'&&s.evidence.includes('E5')&&!s.completed.includes('P10')?NEW_PLACES.find(p=>p.id===v.card)??nextPlace(s.checks):undefined;
const habitChip=(id:string,solo=false)=>`<span class="habit-chip">${image(HABIT_ART[id])}<b>${actionName(id)}</b>${solo?'<i aria-label="혼자 해냈어요">★</i>':icon('check',16)}</span>`;
const spotBox=([x,y,w,h]:number[])=>`style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"`;
function placeCheck(p:NewPlace,s:State,v:View):string{
 const open=SPOTS.find(x=>x.id===v.focus&&!s.checks[x.id]),done=placeDone(p,s.checks),glow=missStep(HINT_KEYS.spot(p.id))>=2;
 // 두 번 틀리면 틀린 습관 하나, 세 번 틀리면 둘을 뺀 보기만 남긴다(정답을 말하지는 않는다).
 const out=open?DATA.p07.actionPool.map(a=>a.id).filter(id=>id!==open.habit).slice(-[0,0,2,3][missStep(HINT_KEYS.spotHabit(open.id))]||9):[];
 const spots=p.spots.map(x=>{const got=!!s.checks[x.id],now=open===x;
  return got||now?`<span class="spot ${got?'done':'open'}" data-spot="${x.id}" ${spotBox(x.box)}>${got?icon('check',26):''}</span>${got?'':germs(x.germs)}`:`<button type="button" class="spot ${glow&&!open?'glow':''}" data-action="spot" data-id="${x.id}" aria-label="${x.name}" ${spotBox(x.box)} ${open?'disabled':''}></button>`;}).join('');
 const slots=`<ul class="place-slots">${p.spots.map(x=>`<li class="${s.checks[x.id]?'done':open===x?'now':''}">${s.checks[x.id]?habitChip(x.habit,s.checks[x.id]===1):icon(open===x?'hand':'search',24)}</li>`).join('')}</ul>`;
 const last=p===NEW_PLACES.at(-1),ask=done?`<p class="place-ask is-done">${icon('check',24)}<b>${p.name}도 더 안전해졌어요!</b></p><ul class="place-why">${p.spots.map(x=>`<li class="${x.id===Object.keys(s.checks).at(-1)?'':'narration-wait'}">${image(HABIT_ART[x.habit])}<span>${x.seen}</span></li>`).join('')}</ul>${btn(`${last?'점검 결과 보기':'다음 장소로'} ${icon('arrow',22)}`,'spot-next','primary next-target')}`
  :`<p class="place-ask"><b>${open?open.name:`찾을 곳이 ${p.spots.filter(x=>!s.checks[x.id]).length}곳 남았어요.`}</b></p><div class="habit-picks ${open?'':'locked'}" role="group" aria-label="막을 습관 고르기">${DATA.p07.actionPool.map(a=>`<button type="button" class="play-card habit-card habit-pick ${out.includes(a.id)?'obs-ruled-out':open?'cue':''}" data-action="spot-habit" data-id="${a.id}" ${!open||out.includes(a.id)?'disabled':''}><span class="card-art">${image(HABIT_ART[a.id])}</span><b class="card-name">${a.name}</b></button>`).join('')}</div>`;
 return `<div class="strategy-activity place-check"><div class="place-scene ${open?'asking':''}" ${open||done?'':'data-action="spot-miss"'}><div class="place-frame">${image(p.image,'',p.alt)}${spots}</div></div>
 <aside class="place-side"><ol class="place-steps" aria-label="점검할 장소">${NEW_PLACES.map(x=>`<li class="${x===p?'now':placeDone(x,s.checks)?'done':''}">${placeDone(x,s.checks)?icon('check',17):''}${x.name}</li>`).join('')}</ol>${slots}${ask}</aside></div>`;
}
/** P09를 마친 화면: 우리 학교 세 곳과 새로운 세 곳을 어떤 습관으로 지켰는지 그림으로 모아 보여 준다. 별은 처음 고른 습관이 맞은 곳. */
const planDone=(s:State)=>{
 const solo=SPOTS.filter(x=>s.checks[x.id]===1).length,card=(img:string,name:string,chips:string)=>`<li>${image(img)}<b>${name}</b><span>${chips}</span></li>`;
 return `<div class="strategy-activity check-done"><header>${image('medal-places-20261224')}<div><h3>${Object.keys(s.checks).length?'우리 학교도 새로운 곳도 지켰어요!':'우리 학교를 지켰어요!'}</h3>${Object.keys(s.checks).length?`<p>혼자 힘으로 막은 곳 <b>★ ${solo} / ${SPOTS.length}</b></p>`:''}</div></header>
 <ul class="check-cards">${s.strategy.placements.map(p=>{const site=SITES.find(x=>x.id===p.site)!;return card(site.image,site.name,habitChip(p.actionId));}).join('')}${NEW_PLACES.filter(p=>placeDone(p,s.checks)).map(p=>card(p.image,p.name,p.spots.map(x=>habitChip(x.habit,s.checks[x.id]===1)).join(''))).join('')}</ul></div>`;
};
/** 끝 화면의 「오늘의 약속」: 빈칸 문장 대신 내가 세운 대응안을 내 말로 된 약속으로 바꿔 보여 준다(4과08-03 공유와 실천). */
const PROMISE:Record<string,string>={washHands:'간식 먹기 전에 비누로 손을 씻을 거야',coughEtiquette:'기침이 나오면 옷소매로 입과 코를 가릴 거야',ventilation:'친구들이 모인 교실에서는 창문을 열 거야',personalItems:'컵과 리코더는 내 것만 쓸 거야',portionFood:'함께 먹는 음식은 내 접시에 덜어 먹을 거야'};
export const promiseLines=(s:State)=>{const ids=[...new Set(s.strategy.placements.map(p=>p.actionId))].filter(id=>PROMISE[id]);return (ids.length?ids:['washHands','coughEtiquette']).map(id=>`나는 ${PROMISE[id]}.`);};
const runDone=(text:string,again='')=>`<div class="strategy-activity run-done"><p>${icon('check',22)} ${text}</p>${again}</div>`;
/** P08 틀린 그림: 답을 말하지 않고 볼 곳을 좁혀 준다. */
export const slotHint=(step:number,name:string)=>step===1?'이 그림에는 병균이 아직 있어요. 병균이 없는 그림을 찾아요.':`두 번째 달리기에서 「${name}」 습관을 지켰어요. 그 모습이 그려진 그림은 어디 있을까요?`;

export function strategyPages(s:State,v:View):string {
 switch(s.route){
 case 'P07': return s.evidence.includes('E4')?runDone(`바꾼 습관: <b>${actionName(s.experiment.action)}</b>`,btn(`${icon('undo',19)}<span>다른 습관으로 다시 달리기</span>`,'re-experiment','secondary')):runnerStage(s,v,predictOverlay());
 case 'P08': {
  const a=DATA.p07.actionPool.find(a=>a.id===s.experiment.action);
  if(!a)return note('급식실 준비 달리기에서 습관 방울을 먼저 잡아 주세요.');
  if(s.experiment.tick<5)return runnerStage(s,v);
  return `<div class="strategy-activity run-result ${s.experiment.pinned?'is-found':''}">${comparisonBoard(s)}<div class="comparison-tasks strategy-tasks">${comparisonTasks(s)}</div></div>`;
 }
 case 'P09': {const p=checking(s,v);return p?placeCheck(p,s,v):s.evidence.includes('E5')?planDone(s):runnerStage(s,v);}
 case 'P10': return finalPage(s,v);
 default:return '';
 }
}

const MODEL_LABELS:Record<string,[string,string,string]>={
 washHands:['손','함께 쓰는 물건','손에서 물건으로 옮겨 가는 흔적'],
 coughEtiquette:['기침하는 친구','함께 있는 공간','가리지 않은 기침의 흔적'],
 ventilation:['실내','창문 밖','공기 흐름'],
 personalItems:['친구 A','친구 B','같은 컵을 통해 이어지는 접촉'],
 portionFood:['함께 먹는 음식','내 접시','내 숟가락과 함께 먹는 음식의 접촉']
};

// 도식은 연결의 차이를 나타내며, 실제 입자 수·감염 확률을 표현하지 않는다.
function experimentDrawing(action:string,changed:boolean,after:boolean){
 const active=changed&&after;
 const teal='#0b7a74',purple='#7556d4';
 const picture=(src:string,x:number,y:number,width:number,height:number)=>`<image href="${src}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet"/>`;
 const arrow=(x:number,y:number)=>`<path d="M${x-28} ${y}h56m-9-8 9 8-9 8" fill="none" stroke="${active?teal:purple}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" ${!after?'opacity=".35"':''}/>`;
 const signals=(points:number[][])=>after?points.map(([x,y])=>`<image class="experiment-trace" href="${labAssets.trace.src}" x="${x-13}" y="${y-13}" width="26" height="26"/>`).join(''):'';
 let drawing='';
 if(action==='washHands'){
  const hands=active?labAssets.handwashing:labAssets.handPalm;
  drawing=`${picture(hands.src,21,12,145,145)}${picture(labAssets.ball.src,272,30,112,118)}${arrow(213,86)}${signals(active?[]:[[105,111],[196,85],[311,79],[339,105]])}`;
 }else if(action==='coughEtiquette'){
  drawing=`${picture((active?labAssets.coughCovered:labAssets.coughUncovered).src,22,10,125,147)}${picture(labAssets.coughBefore.src,295,10,125,147)}<path d="M126 56q${active?'25-4 43 15':'82-28 171 10'}" fill="none" stroke="${purple}" stroke-width="3" stroke-dasharray="5 8" ${!after?'opacity=".18"':''}/>${signals(active?[[142,56],[157,61]]:[[148,52],[193,45],[236,50],[281,63]])}`;
 }else if(action==='ventilation'){
  drawing=`${picture((active?labAssets.windowOpen:labAssets.windowClosed).src,75,0,270,170)}${active?`<g fill="none" stroke="${teal}" stroke-width="4" stroke-linecap="round"><path d="M84 70h103m-10-8 10 8-10 8M190 111H87m10-8-10 8 10 8"/></g>`:''}${signals(active?[[123,113],[192,66]]:[[96,69],[155,110],[190,59],[227,93],[258,113]])}`;
 }else if(action==='personalItems'){
  drawing=`${picture(labAssets.coughBefore.src,18,16,95,140)}${picture(labAssets.coughBefore.src,307,16,95,140)}${active?`${picture(labAssets.waterGlass.src,129,35,75,100)}${picture(labAssets.waterGlass.src,222,35,75,100)}<path d="M212 40v96" fill="none" stroke="${teal}" stroke-width="3" stroke-dasharray="5 6"/>`:`${picture(labAssets.waterGlass.src,174,35,75,100)}${arrow(140,132)}${arrow(280,132)}`}${signals(active?[]:[[187,63],[214,102],[291,94]])}`;
 }else{
  drawing=`${picture(labAssets.servingBowl.src,15,15,170,130)}${picture(labAssets.personalPlate.src,264,40,145,105)}${arrow(223,93)}<g stroke="${active?teal:purple}" stroke-width="4" fill="none" stroke-linecap="round">${active?'<path d="m182 37 42 25"/><ellipse cx="233" cy="68" rx="12" ry="8"/>':'<path d="m174 39-39 29m27-37 18 15m-9-23 18 15m-9-23 18 15"/>'}</g>${signals(active?[]:[[151,87],[194,111],[312,109]])}`;
 }
 return `<svg class="experiment-drawing" viewBox="0 0 420 170" role="img" aria-label="${active?actionName(action)+' 적용 뒤의 연결 모형':'기본 행동의 연결 모형'}"><rect x="12" y="8" width="396" height="154" rx="24" fill="#fffdf8" opacity=".96"/>${drawing}</svg>`;
}

/** 두 번 달린 모습을 「다른 그림 찾기」로 놓는다(2026-12-24). 위는 그냥 달린 1번, 아래는 습관 하나를 지킨 2번이고, 바꾼 습관의 그림 한 장만 다르다(모형이며 실제 감염 수가 아니다).
 *  찾은 뒤에는 그 그림의 앞과 뒤를 크게 보여 준다. */
export function comparisonBoard(s:State){
 const a=DATA.p07.actionPool.find(a=>a.id===s.experiment.action);if(!a)return '';
 if(s.experiment.pinned)return `<div class="diff-result"><figure>${scene(a.id)}<figcaption><b>1번</b> 그냥 달렸을 때</figcaption></figure><span class="diff-habit">${image(HABIT_ART[a.id])}<b>${a.name}</b>${icon('arrow',34)}</span><figure class="after">${scene(a.id,true)}<figcaption><b>2번</b> 습관을 지켰을 때</figcaption></figure></div>`;
 const row=(b:boolean)=>DATA.p07.events.map(e=>{const clean=b&&e.id===a.differenceEvent,body=scene(EVENT_ACTION[e.id],clean);
  return b?`<button type="button" class="run-slot ${clean?'safe':'trace'}" data-action="difference" data-id="${e.id}" aria-label="2번 그림 ${EVENT_LABELS[e.id]}, ${clean?'병균 없음':'병균 있음'}">${body}</button>`:`<span class="run-slot trace">${body}</span>`;}).join('');
 const label=(n:number,text:string)=>`<div class="compare-label"><b class="compare-letter">${n}번</b><span>${text}</span></div>`;
 return `<div class="run-compare"><section class="run-row">${label(1,'같은 길,<br> 그냥 달리기')}<div class="run-slots">${row(false)}</div></section><section class="run-row modified">${label(2,`같은 길,<br> ${a.name}만 지키기`)}<div class="run-slots" role="group" aria-label="2번에서 병균이 사라진 그림 고르기">${row(true)}</div></section></div>`;
}

const REFLECTIONS=[['matched','내 예상과 같아요'],['different','내 예상과 달라요'],['unsure','잘 모르겠어요']];
/** P08 되돌아보기 확인(2026-12-21): 결과는 언제나 「줄었다」(B에서 한 칸만 막힘)라, 예상(줄어듦·비슷함)과 고른 말이 어긋나면 받지 않고 다시 견주게 한다. 「아직 모르겠어요」는 어느 쪽이든 받는다. */
export function reflectionMiss(s:State,id:string):string{
 const want=s.experiment.prediction==='fewer'?'matched':s.experiment.prediction==='same'?'different':'';
 if(!want||id==='unsure'||id===want)return '';
 return `처음에 「${PREDICTIONS[s.experiment.prediction]}」를 골랐어요. 병균 그림은 5장에서 4장으로 줄었어요. 다시 골라 봐요.`;
}
export function comparisonTasks(s:State){
 const a=DATA.p07.actionPool.find(a=>a.id===s.experiment.action);if(!a)return '';
 if(!s.experiment.pinned)return '';
 const change=btn(`${icon('undo',19)}<span>다른 습관으로 해 보기</span>`,'re-experiment','text');
 const count=`<p class="diff-count"><span>병균 그림</span> <b>5장</b>${icon('arrow',22)}<b class="less">4장</b></p>`;
 // 다 견준 뒤: 다섯 습관을 모두 지킨 모습을 차례로 보여 줘, 습관마다 막는 길이 다르다는 것을 눈으로 알게 한다.
 if(s.experiment.reflection)return `${count}<section class="all-habits"><p><b>습관을 더 지키면 병균이 더 줄어요!</b></p><div>${DATA.p07.events.map((e,i)=>`<span style="--i:${i}">${scene(EVENT_ACTION[e.id],true)}</span>`).join('')}</div></section>${change}`;
 return `${count}<div class="prediction-reflection" role="group" aria-label="내 예상과 비교하기"><span class="prediction-record">내 예상: <b>${PREDICTIONS[s.experiment.prediction]??'아직 고르지 않았어요'}</b></span><div class="reflection-choices">${REFLECTIONS.map(([id,label])=>btn(label,'reflect','small',`data-id="${id}"`)).join('')}</div></div>`;
}

function finalWindow(open: boolean, key: string): string {
 return `<button type="button" class="window-demo illustrated-window final-window ${open?'open':''}" data-action="apply" data-gesture="final-window" data-id="${key}" aria-label="${open?'열린 창문':'창문 열기'}" ${open?'disabled':''}>
  ${windowIllustration(open)}
  ${open?`<span class="final-reveal">${icon('check',22)} 바깥 공기가 들어와요!</span>`:`<span class="swipe-hint" aria-hidden="true">${icon('hand',25)}${icon('arrow',22)}</span>`}
 </button>`;
}

// 인증서(2026-11-22 디자인): A4 가로 종이 한 장 + 종이 밖 버튼. 학교·학년/반·번호·이름은 인쇄한 뒤 손으로 쓰는 밑줄 빈칸이다.
function certificatePage(){
 return `<div class="ending strategy-ending certificate cert-stage">${image('restored','ending-background')}<div class="cert-layout">
 <section class="cert-paper" data-cert-paper aria-label="학교 과학 조사 인증서">${image('certificate-frame-20261122','cert-frame')}<div class="cert-content">
 <p class="cert-kicker">보이지 않는 흔적 · 학교 과학 조사</p>
 <h2 class="cert-title">학교 과학 조사 인증서</h2>
 <div class="cert-to"><p>${[['school','학교'],['class','학년/반'],['number','번호']].map(([id,label])=>`<span class="cert-slot cert-slot-${id}"><small>${label}</small><b></b></span>`).join('')}</p><p><span class="cert-slot cert-slot-name"><small>이름</small><b></b></span></p></div>
 <p class="cert-award">위 조사원은 보이지 않는 병균이 옮는 길을 찾아내고<br>손 씻기·기침 예절·창문 열기·덜어 먹기로 학교를 지켰으므로 이 인증서를 드립니다.</p>
 <div class="cert-foot"><p class="cert-date"><small>완료한 날</small><b>${certDate()}</b></p><span class="cert-stamp" aria-hidden="true"><span>조사<br>완료</span></span><p class="cert-giver"><small>수여자</small><b>기록 파트너</b></p></div>
 <small class="cert-credit">${CREDIT}</small>
 </div></section>
 <aside class="cert-panel" aria-label="인증서 저장">
 <div class="ending-actions">${btn(`${icon('print',20)} 인증서 인쇄 / PDF 저장`,'print','primary')}${btn(`${icon('file',20)} PNG로 저장`,'cert-png','secondary')}${btn(`${icon('close',20)} 닫기`,'cert-close','secondary')}${btn(`${icon('play',20)} 파이널 영상`,'film','text','data-id="outro"')}</div></aside>
 </div></div>`;
}
// 인증서 날짜: 인증서를 연 날을 `2026. 11. 22.` 꼴로(저장 구조는 바꾸지 않는다).
const certDate=(d=new Date())=>`${d.getFullYear()}. ${d.getMonth()+1}. ${d.getDate()}.`;
function finalPage(s:State,v:View){
 if(s.final.phase==='certificate')return certificatePage();
 if(['restored','ending','certificate'].includes(s.final.phase)){
  return `<div class="ending strategy-ending">${image('restored','ending-background')}<div class="ending-card"><h2>우리의 발견이 학교를 바꿨어요.</h2><p class="ending-share"><b>오늘의 약속</b>${promiseLines(s).map(line=>`<span>${line}</span>`).join('')}<small>집에 가서 가족에게도 이 약속을 알려 줘요.</small></p><div class="ending-actions">${btn(`${icon('file',20)} 조사 인증서`,'certificate','primary next-target')}${btn(`${icon('play',20)} 파이널 영상`,'film','text','data-id="outro"')}</div></div></div>`;
 }
 if(s.final.phase==='report')return `<div class="strategy-activity strategy-report"><div class="final-plan-cards">${s.strategy.placements.map((p,i)=>`<section class="final-plan-card"><div class="final-plan-picture">${image(SITES.find(x=>x.id===p.site)?.image??'classroom')}${experimentDrawing(p.actionId,true,true)}</div><div class="final-plan-caption"><b>${i+1}</b><span><small class="final-plan-place">${SITES.find(x=>x.id===p.site)?.name}</small><strong>${actionName(p.actionId)}</strong></span></div></section>`).join('')}</div>${btn(`직접 실천하기 ${icon('arrow',22)}`,'begin-apply','primary next-target')}</div>`;
 return nextPlacement(s)?runnerStage(s,v):'';
}

function realHandwashingGuide(){
 // 게임은 세 부위만 연습한다. 실제로 더 할 것(비누·30초·엄지·손톱 밑)만 한 줄로 둔다(활동 화면 글 80자 안).
 return `<aside class="wash-real-guide" aria-label="실제 손 씻기 안내"><b>${icon('drop',20)} 실제로는 비누로 30초, 엄지·손톱 밑도!</b></aside>`;
}
