import { labAssets } from '../data/lab-assets';
import {DATA,SITES,ACTION_ICONS,EFFECTS} from '../data/game';
import {planCost,nextPlacement,type State} from '../simulation/model';
import {EVENT_LABELS} from '../game/runner-core';
import {missStep,HINT_KEYS} from './hint-ladder';
import {icon} from './icons';
import {predictBar} from './predict';
import {btn,chip,image,note,actionName,playbackControls,windowIllustration,learnerFigure,prop,CREDIT} from './render-parts';
import type {View} from './render';

// 받침이 있으면 '을', 없으면 '를'.
const objectParticle=(word:string)=>(word.charCodeAt(word.length-1)-0xac00)%28>0?'을':'를';

// P01과 같은 장소 그림을 되풀이하지 않도록, 작전 화면에는 해결할 문제가 보이는 장면을 쓴다.
const PLAN_SCENES:Record<string,string>={classroom:'plan-classroom-20261116',cafeteria:'plan-cafeteria-20261116',gym:'plan-gym-20261116'};
const ACTION_ART:Record<string,string>={washHands:labAssets.handwashing.src,coughEtiquette:labAssets.coughCovered.src,ventilation:labAssets.windowOpen.src,personalItems:labAssets.waterGlass.src,portionFood:labAssets.personalPlate.src};
const COMPACT_ACTIONS:Record<string,string>={washHands:'손 씻기',ventilation:'환기',portionFood:'덜어 먹기',coughEtiquette:'기침 예절',personalItems:'내 물품'};
const actionLabel=(id:string,label:string)=>`<span class="action-full">${label}</span><span class="action-compact">${COMPACT_ACTIONS[id]??label}</span>`;

// ── 달리기 놀이(2026-12-19): 미션 4·5는 옆으로 달리며 점프하는 놀이다. 캔버스는 ui/runner.ts가 그리고, 여기서는 틀과 기록 줄만 만든다.
const EVENT_ACTION:Record<string,string>=Object.fromEntries(DATA.p07.actionPool.map(a=>[a.differenceEvent,a.id]));
const slotBody=(event:string,note:string)=>`${icon(ACTION_ICONS[EVENT_ACTION[event]],18)}<small>${EVENT_LABELS[event]}</small><em>${note}</em>`;
/** 달리는 동안 캔버스 위에 뜨는 기록 줄. held: 들고 있는 습관, seen: 이번 달리기에서 지나온 흔적 구간. main.ts가 일이 생길 때마다 다시 그린다. */
export function runnerHud(s:State,held:string,seen:string[]):string{
 const chip=(text:string,on:boolean)=>`<span class="run-chip ${on?'on':''}">${text}</span>`;
 if(s.route==='P02')return chip(`단서 방울 <b>${seen.length}</b> / ${DATA.clues.length}`,seen.length===DATA.clues.length);
 if(s.route==='P07')return chip(s.experiment.action?`바꿀 습관: <b>${actionName(s.experiment.action)}</b>`:'습관 방울 하나를 점프해서 잡아요',!!s.experiment.action);
 if(s.route==='P08'){
  const a=DATA.p07.actionPool.find(a=>a.id===s.experiment.action),runB=s.experiment.tick>=2.5;
  return `${chip(runB?`<b>B</b> ${a?.name}만 바꿈`:'<b>A</b> 기본 하루',runB)}<span class="run-slots">${DATA.p07.events.map(e=>{const hit=seen.find(x=>x.split('|')[0]===e.id),safe=!!hit?.endsWith('|safe'),on=!!hit;return `<i class="run-slot ${on?safe?'safe':'trace':''}">${slotBody(e.id,on?safe?'막음':'흔적':'')}</i>`;}).join('')}</span>`;
 }
 if(s.route==='P09'){
  const cost=planCost(s.strategy.placements);
  return `<span class="run-chip strategy-energy"><b>${5-cost}<small>/ 5</small></b><span>에너지</span><span class="energy-cells" aria-hidden="true">${[0,1,2,3,4].map(i=>`<i class="${i<5-cost?'available':''}"></i>`).join('')}</span></span>${chip(held?`들고 있는 습관: <b>${actionName(held)}</b>`:'벽 앞에서 습관 방울을 잡아요',!!held)}${btn(`${icon('people',18)}현장 질문 <b>${3-s.strategy.asked.length}</b>`,'questions','small')}`;
 }
 return chip(`실천 <b>${s.final.applied.length} / ${s.strategy.placements.length}</b>`,true);
}
const RUN_LABEL:Record<string,string>={P02:'현장 단서 달리기. 세 장소를 달리며 점프해서 단서 방울을 모두 모아요.',P07:'급식실 준비 달리기. 점프해서 습관 방울 하나를 잡고 출발 깃발까지 가요.',P08:'급식실 달리기. 흔적 구간 다섯 곳을 지나 깃발까지 달려요.',P09:'운동장 작전 달리기. 알맞은 습관 방울을 잡고 흔적 벽에 부딪혀요.',P10:'운동장 실천 달리기. 빛나는 실천 단추를 차례로 밟아요.'};
export function runnerStage(s:State,v:View,overlay=''):string{
 const pad=(run:string,label:string,mark:string)=>`<button type="button" class="runner-btn" data-run="${run}" aria-label="${label}">${mark}</button>`;
 return `<div class="strategy-activity runner-activity"><div class="runner-stage" data-runner="${s.route}"><canvas class="runner-canvas" role="img" aria-label="${RUN_LABEL[s.route]}"></canvas>
  <div class="runner-hud" role="status">${runnerHud(s,v.action,[])}</div><span class="runner-score" aria-label="모은 별">★ <b data-runner-stars>0</b></span>${overlay}
  <div class="runner-pad"><span>${pad('left','왼쪽으로','◀')}${pad('right','오른쪽으로','▶')}</span>${pad('jump','점프','점프')}</div><p class="runner-keys" aria-hidden="true">← → 이동 · Space 점프</p></div></div>`;
}
const PREDICT_CHOICES=[['fewer','줄어들 것 같아요','down'],['same','비슷할 것 같아요','equal'],['unsure','아직 모르겠어요','question']];
const predictOverlay=()=>`<aside class="runner-predict prediction-panel" hidden aria-label="내 예상 고르기"><b>이 습관 하나만 바꾸면 흔적은?</b><div class="prediction-choices">${PREDICT_CHOICES.map(([id,label,mark])=>btn(`<span class="predict-mark" aria-hidden="true">${icon(mark,22)}</span>${label}`,'predict','small',`data-id="${id}"`)).join('')}</div></aside>`;
/** P09를 마친 화면(2026-12-21): 빈 운동장에 한 줄만 있던 것을, 장소마다 고른 습관과 그 습관이 끊는 길, 내 예상과 본 것으로 보여 준다. */
const planDone=(s:State)=>`<div class="strategy-activity run-done plan-done">${predictBar(s)}<h3>${icon('check',22)} 우리 학교 대응안</h3>${s.experiment.action?`<p class="plan-evidence">${icon('search',18)} 급식실 실험에서 「${actionName(s.experiment.action)}」 하나만 바꿨더니 흔적이 5곳에서 4곳으로 줄었어요.</p>`:''}<ul class="plan-done-list">${s.strategy.placements.map(p=>{const site=SITES.find(x=>x.id===p.site);return `<li>${icon(site?.icon??'pin',26)}<b>${site?.name??''}</b><span><strong>${actionName(p.actionId)}</strong><small>${EFFECTS[p.actionId]??''}</small></span></li>`;}).join('')}</ul></div>`;
/** 끝 화면의 「오늘의 약속」: 빈칸 문장 대신 내가 세운 대응안을 내 말로 된 약속으로 바꿔 보여 준다(4과08-03 공유와 실천). */
const PROMISE:Record<string,string>={washHands:'간식 먹기 전에 비누로 손을 씻을 거야',coughEtiquette:'기침이 나오면 옷소매로 입과 코를 가릴 거야',ventilation:'친구들이 모인 교실은 창문을 열어 환기할 거야',personalItems:'컵과 리코더는 내 것만 쓸 거야',portionFood:'함께 먹는 음식은 내 접시에 덜어 먹을 거야'};
export const promiseLines=(s:State)=>{const ids=[...new Set(s.strategy.placements.map(p=>p.actionId))].filter(id=>PROMISE[id]);return (ids.length?ids:['washHands','coughEtiquette']).map(id=>`나는 ${PROMISE[id]}.`);};
const runDone=(text:string,again='')=>`<div class="strategy-activity run-done"><p>${icon('check',22)} ${text}</p>${again}</div>`;
/** P08 틀린 칸: 답 칸을 말하지 않고 견줄 곳을 좁혀 준다. */
export const slotHint=(step:number,name:string)=>step===1?'A 줄과 B 줄을 칸마다 나란히 견줘 봐요.':step===2?`「${name}」와 이어지는 구간은 어디였을까요?`:'B 줄에서 흔적이 묻지 않은 칸을 찾아요.';

export function strategyPages(s:State,v:View):string {
 switch(s.route){
 case 'P07': return s.evidence.includes('E4')?runDone(`바꾼 습관: <b>${actionName(s.experiment.action)}</b>`,btn(`${icon('undo',19)}<span>다른 습관으로 다시 달리기</span>`,'re-experiment','secondary')):runnerStage(s,v,predictOverlay());
 case 'P08': {
  const a=DATA.p07.actionPool.find(a=>a.id===s.experiment.action);
  if(!a)return note('급식실 준비 달리기에서 습관 방울을 먼저 잡아 주세요.');
  if(s.experiment.tick<5)return runnerStage(s,v);
  return `<div class="strategy-activity run-result">${comparisonBoard(s)}<div class="comparison-tasks strategy-tasks">${comparisonTasks(s)}</div></div>`;
 }
 case 'P09': return s.evidence.includes('E5')?planDone(s):runnerStage(s,v);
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

const DIFFERENCE_ZONES = [
  { id: 'left', label: '왼쪽' },
  { id: 'center', label: '가운데' },
  { id: 'right', label: '오른쪽' },
] as const;

const CHANGE_ZONE: Record<string, typeof DIFFERENCE_ZONES[number]['id']> = {
  washHands: 'left',
  coughEtiquette: 'left',
  ventilation: 'center',
  personalItems: 'center',
  portionFood: 'right',
};
export const differenceZone = (id: string) => CHANGE_ZONE[id];
// 세 번 틀리면 A와 똑같은 칸 하나를 빼서 두 칸만 남긴다.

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

/** 두 번 달린 기록을 나란히 놓는다. 다른 구간은 같고, 바꾼 습관과 이어진 칸 하나만 다르다(모형의 흔적이며 실제 감염 수가 아니다). */
export function comparisonBoard(s:State){
 const a=DATA.p07.actionPool.find(a=>a.id===s.experiment.action);if(!a)return '';
 const pinned=!!s.experiment.pinned,result=s.experiment.explanation===a.metric?EFFECTS[a.id]:'';
 const row=(b:boolean)=>DATA.p07.events.map(e=>{const clean=b&&e.id===a.differenceEvent,body=slotBody(e.id,clean?'흔적 없음':'흔적');
  return b&&!pinned?`<button type="button" class="run-slot ${clean?'safe':'trace'}" data-action="difference" data-id="${e.id}" aria-label="B ${EVENT_LABELS[e.id]}, ${clean?'흔적 없음':'흔적 묻음'}">${body}</button>`:`<span class="run-slot ${clean?'safe':'trace'} ${clean&&pinned?'recorded':''}">${body}</span>`;}).join('');
 return `<div class="prediction-record">내 예상: <b>${PREDICTIONS[s.experiment.prediction]??'아직 고르지 않았어요'}</b></div><div class="run-compare"><section class="run-row"><div class="compare-label"><b class="compare-letter">A</b><span>같은 길 · 기본 하루 · 모형 흔적 5곳</span></div><div class="run-slots">${row(false)}</div></section><section class="run-row modified ${pinned?'pinned':''}"><div class="compare-label"><b class="compare-letter">B</b><span>같은 길 · ${a.name}만 바꿈 · 모형 흔적 4곳</span></div><div class="run-slots"${pinned?'':' role="group" aria-label="B 줄에서 달라진 칸 고르기"'}>${row(true)}</div></section></div>${result?`<p class="comparison-outcome">${result}</p>`:''}`;
}

const PREDICTIONS:Record<string,string>={fewer:'줄어들 것 같아요',same:'비슷할 것 같아요',unsure:'아직 모르겠어요'};
const REFLECTIONS=[['matched','예상과 같았어요'],['different','예상과 달랐어요'],['unsure','아직 잘 모르겠어요']];
const SHORT_EFFECTS:Record<string,string>={washHands:'손에서 물건으로 가는 흔적이 줄었어요',coughEtiquette:'기침할 때 퍼지는 흔적이 줄었어요',ventilation:'방 안 공기에 떠 있던 흔적이 줄었어요',personalItems:'같은 컵으로 이어지던 흔적이 줄었어요',portionFood:'숟가락에서 음식으로 가는 흔적이 줄었어요'};
/** P08 되돌아보기 확인(2026-12-21): 결과는 언제나 「줄었다」(B에서 한 칸만 막힘)라, 예상(줄어듦·비슷함)과 고른 말이 어긋나면 받지 않고 다시 견주게 한다. 「아직 모르겠어요」는 어느 쪽이든 받는다. */
export function reflectionMiss(s:State,id:string):string{
 const want=s.experiment.prediction==='fewer'?'matched':s.experiment.prediction==='same'?'different':'';
 if(!want||id==='unsure'||id===want)return '';
 const mine=PREDICT_CHOICES.find(([x])=>x===s.experiment.prediction)?.[1]??'';
 return `내 예상은 「${mine}」였어요. 흔적은 5곳에서 4곳으로 줄었어요. 예상과 결과를 다시 견줘 봐요.`;
}
export function comparisonTasks(s:State){
 const a=DATA.p07.actionPool.find(a=>a.id===s.experiment.action);if(!a)return '';
 const change=btn(`${icon('undo',19)}<span>행동 바꾸기</span>`,'re-experiment','text');
 if(!s.experiment.pinned)return change;
 if(s.experiment.explanation===a.metric){
  const mine=PREDICT_CHOICES.find(([id])=>id===s.experiment.prediction)?.[1].replace(' 것 같아요',' 것')??'';
  const summary=s.experiment.reflection?`<p class="reflection-summary">${mine?`내 예상은 「${mine}」, `:''}해 보니 흔적이 <b>5곳 → 4곳</b>으로 줄었어요. 「${a.name}」 하나만 바꿨으니 줄어든 까닭은 「${a.name}」이에요.</p>`:'';
  return `<p class="reflection-found">${icon('check',20)} 해 보니: <b>${SHORT_EFFECTS[a.id]}</b></p>${change}<div class="prediction-reflection" role="group" aria-label="내 예상과 견주기"><div class="reflection-choices">${REFLECTIONS.map(([id,label])=>btn(label,'reflect',`small ${s.experiment.reflection===id?'selected':''}`,`data-id="${id}" aria-pressed="${s.experiment.reflection===id}"`)).join('')}</div>${summary}</div>`;
 }
 // 세 번 틀리면 틀린 보기 하나를 빼서 두 개만 남긴다.
 const pool=DATA.p07.actionPool,i=pool.findIndex(x=>x.id===a.id),options=[pool[i],pool[(i+1)%pool.length],...(missStep(HINT_KEYS.explain)>=3?[]:[pool[(i+3)%pool.length]])].sort((x,y)=>x.metric.localeCompare(y.metric));
 return `<div class="explain-step" role="group" aria-label="달라진 점 고르기"><div class="explain-choices">${options.map(x=>btn(SHORT_EFFECTS[x.id],'explain','choice',`data-id="${x.metric}"`)).join('')}</div></div>${change}`;
}

const SCENE_HINTS:Record<string,string>={classroom:'교실 그림에서 기침하는 친구와 닫힌 창문을 살펴봐요.',cafeteria:'자기 숟가락이 함께 먹는 음식에 닿는지 살펴봐요.',gym:'공을 만진 뒤 음식을 먹기 전의 손을 떠올려요.'};
export const strategySceneHint=(site:string)=>SCENE_HINTS[site]??'그 장소에서 흔적이 이어지는 장면을 다시 살펴봐요.';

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
 <p class="cert-award">위 조사원은 학교에 남은 보이지 않는 흔적을 관찰하고 근거를 비교하여<br>손 씻기·기침 예절·환기·덜어 먹기 실천 계획을 수립하였으므로 이 인증서를 수여함.</p>
 <div class="cert-foot"><p class="cert-date"><small>완료한 날</small><b>${certDate()}</b></p><span class="cert-stamp" aria-hidden="true"><span>조사<br>완료</span></span><p class="cert-giver"><small>수여자</small><b>기록 파트너</b></p></div>
 <small class="cert-credit">${CREDIT}</small>
 </div></section>
 <aside class="cert-panel" aria-label="인증서 저장">
 <div class="ending-actions">${btn(`${icon('print',20)} 인증서 인쇄 / PDF 저장`,'print','primary')}${btn(`${icon('file',20)} PNG로 저장`,'cert-png','secondary')}${btn(`${icon('play',20)} 파이널 영상`,'film','text','data-id="outro"')}</div></aside>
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
