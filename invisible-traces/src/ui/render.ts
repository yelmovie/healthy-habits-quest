import {achievementPanel} from './achievement';
import {conceptRecall} from './concept-recall';
import {nextInstruction,progressLabel,progressPips} from './learning-guidance';
import {openScenarios} from './transfer-scene';
import {predictBar} from './predict';
import {missionCard} from './mission-card';
import {DATA,STAGES,PAGES,LABS,SITES,CLUE_NAMES,asset} from '../data/game';
import {branches,type State} from '../simulation/model';
import {icon} from './icons';
import {PLACES,type Point} from '../game/school-map';
export interface View {site:string;clue:string;effect:string;lab:string;action:string;mapSpot:Point|null;mapOverview:boolean;teacher:boolean;playing:boolean;replacement:string;focus:string;speed:number;autoMode:string;demoStep:number;labPreview:number|null;conclude:boolean;}
export const viewFresh=():View=>({site:'classroom',clue:'',effect:'',lab:'contact',action:'',mapSpot:null,mapOverview:false,teacher:false,playing:false,replacement:'',focus:'',speed:1,autoMode:'',demoStep:0,labPreview:null,conclude:false});
import {btn,chip,image,actionName,CREDIT} from './render-parts';
export {btn} from './render-parts';
import {observationPages} from './stages-observation';
import {tracingPages,nextLab} from './stages-tracing';
import {strategyPages} from './stages-strategy';
export {comparisonBoard,comparisonTasks} from './stages-strategy';
/** 머리글 소리 버튼은 배경 음악과 효과음(목소리 포함)을 함께 켜고 끈다. 둘 중 하나라도 켜져 있으면 켜짐이다. */
/** 헤더 소리 버튼: 배경 음악·효과음·목소리 중 하나라도 켜져 있으면 「끄기」. */
export const soundOn=(s:State)=>s.settings.music||s.settings.sfx||s.settings.voice;
/** `cards`는 소리 버튼 바로 앞에 넣는 성취 카드 칸(지도 화면에서만 main.ts가 넘긴다). */
export function header(s:State,sandbox:boolean,cards=''){
 const page=PAGES.find(p=>p.id===s.route);
 const onMap=s.route==='C01';
 const tools=`${sandbox&&!onMap?btn(`${icon('undo',20)}<span>본편 복귀</span>`,'exit-replay','small','aria-label="본편 복귀"'):''}${s.route!=='C00'&&!onMap?`<button class="icon-btn" data-action="records" aria-label="연구 기록">${icon('file')}</button>`:''}${cards}<button class="icon-btn" data-action="sound" aria-label="${soundOn(s)?'소리 끄기':'소리 켜기'}" aria-pressed="${soundOn(s)}">${icon(soundOn(s)?'sound':'mute')}</button><button class="icon-btn" data-action="settings" aria-label="설정">${icon('settings')}</button>`;
 // 좌측 상단: 홈 → 되돌아가기(브라우저 뒤로 가기와 같은 처리) → 지도. 지도 화면에는 지도 버튼을 그리지 않는다.
 const back=`<button class="icon-btn" data-action="back" aria-label="되돌아가기">${icon('back',22)}</button>`;
 if(page)return `<header class="topbar activity-topbar"><div class="topbar-nav"><button class="icon-btn" data-action="home" aria-label="처음 화면으로">${icon('home',22)}</button>${back}<button class="icon-btn" data-action="map" aria-label="조사 지도로 돌아가기">${icon('map',22)}</button></div><div class="activity-heading"><span class="activity-mission">미션 ${Number(page.stage.slice(1))} / 5</span><h1>${page.name}</h1></div><nav class="tools" aria-label="공통 도구">${tools}</nav></header>`;
 if(s.route==='C00')return `<header class="topbar title-topbar"><nav class="tools" aria-label="공통 도구">${tools}</nav></header>`;
 return `<header class="topbar map-topbar"><div class="topbar-nav"><button class="brand" data-action="home" aria-label="메인으로"><span class="brand-mark">${icon('home',24)}</span><span>처음 화면</span></button>${back}</div><div class="header-center">${sandbox?chip('flask','다시 실험','purple'):''}</div><nav class="tools" aria-label="공통 도구">${tools}</nav></header>`;
}
// 그림 속 빛나는 자리(%)에 맞춰 신호가 깜빡인다.
const TITLE_SIGNALS=[['purple',26.2,43.6],['blue',50.7,52.8],['amber',78,51.6],['orange',82.6,75.5]] as const;
// 제작·저작권 표기: 시작 화면 우측 하단과 설정의 앱 정보에 같은 문구를 쓴다.
export {CREDIT} from './render-parts';
export function home(s:State){
 const active=s.found.length>0||s.clues.length>0;
 const start=btn(`${active?'이어 하기':'시작하기'} ${icon('arrow',22)}`,active?'continue':'start','primary');
 return `<main class="title-screen"><div class="title-world">${image('school','title-school')}${TITLE_SIGNALS.map(([color,x,y],i)=>`<i class="title-signal ${color}" style="left:${x}%;top:${y}%;animation-delay:${i*.7}s"></i>`).join('')}</div>${image('title-hero','title-person title-hero')}${image('title-mate','title-person title-mate')}<div class="title-center"><h1 class="title-logo">${image('title-logo','','보이지 않는 흔적')}</h1></div><div class="title-bottom"><div class="title-actions">${start}${active?btn('새로 시작','new-start','text'):''}</div></div><p class="title-credit">${CREDIT}</p></main>`;
}
// 지도 위 다섯 장소의 상태. 입장 가능 여부는 캔버스와 이름표가 같은 값을 쓴다.
export function mapStatus(s:State,v:View){const open=STAGES.map((_,i)=>i===0||s.evidence.includes(`E${i}`)||v.teacher);const done=STAGES.map(t=>s.completed.includes(t.pages[1]));return {open,done,next:STAGES.findIndex((_,i)=>open[i]&&!done[i])};}
export const mapViewLabel=(mode:string)=>mode==='overview'?'이전 지도 보기로 돌아가기':'지도 한눈에 보기';
// 지도에 얹는 그림 한 장(public/assets/map-ui). 글자는 그림에 없고 코드가 올린다.
const art=(name:string,cls='')=>`<img class="${cls}" src="${asset('map-ui/'+name)}" alt="" draggable="false">`;
export function map(s:State,v:View){const {open,done,next}=mapStatus(s,v);const nextPlace=PLACES[next];
 // 장소 표시: 큰 메달 하나와 이름판. 상태는 메달의 빛(다음), 체크 배지(완료), 자물쇠 배지와 흐림(잠김)으로만 보여 준다.
 const label=(place:(typeof PLACES)[number],i:number)=>{const state=done[i]?'done':i===next?'next':open[i]?'open':'locked';return `<button class="map-place ${state}" data-action="stage" data-id="${i+1}" ${open[i]?'':'disabled'} aria-label="미션 ${i+1} ${place.name}, ${STAGES[i].name}, ${done[i]?'기록 완료, 다시 실험':open[i]?'조사 가능':'잠김'}"><span class="map-medal">${art('medal-'+i,'map-medal-art')}${state==='done'?art('badge-check','map-medal-badge'):state==='locked'?art('badge-lock','map-medal-badge'):''}</span><b class="map-place-name" style="background-image:url('${asset('map-ui/plate')}')">${place.name}</b></button>`;};
 // 탐정 도구: 손전등은 첫 미션, 돋보기는 「흔적의 이동」 미션(3번)을 마치면 열린다. 잠긴 동안은 자물쇠 배지가 붙는다.
 const ability=(action:string,image:string,name:string,unlocked:boolean,when:string)=>`<button class="map-ability" data-action="${action}" aria-disabled="${!unlocked}" aria-label="${name}${unlocked?'':`, ${when} 열려요`}" title="${name}">${art(image,'map-ability-art')}${unlocked?'':art('badge-lock','map-ability-lock')}</button>`;
 const abilities=`<section class="map-abilities" aria-label="탐정 도구">${ability('map-light','btn-light','형광 손전등으로 손자국 비추기',done[0],'첫 미션을 마치면')}${ability('map-lens','btn-lens','돋보기로 발자국 따라가기',done[2],'미션 3을 마치면')}</section>`;
 return `<main class="map-page"><div id="pixel-map" role="application" aria-label="학교를 비스듬히 내려다보는 픽셀 지도. 장소 이름표나 길을 누르면 걸어가요. 방향키로도 걷고 Enter로 들어가요." style="background-image:url(${asset('school')})"></div><div class="map-places">${PLACES.map(label).join('')}</div><p class="map-status" role="status"></p>${abilities}<aside class="map-next" aria-label="지도 보기와 다음 조사"><div class="map-view-tools">${btn(icon('hand',24),'map-hand','small map-icon-tool','aria-label="손으로 지도 움직이기" title="손으로 지도 움직이기" aria-pressed="false"')}${btn(icon('map',24),'map-view','small map-icon-tool',`aria-label="${v.mapOverview?'이전 지도 보기로 돌아가기':'지도 한눈에 보기'}" title="${v.mapOverview?'이전 지도 보기로 돌아가기':'지도 한눈에 보기'}" aria-pressed="${v.mapOverview}"`)}</div>${next>=0?`${btn(`${nextPlace.to} 가기 ${icon('arrow',20)}`,'stage','primary map-next-cue',`data-id="${next+1}"`)}`:`${btn(`연구 기록 보기 ${icon('arrow',20)}`,'records','primary')}`}</aside></main>`;}
// 다 마친 활동의 주 버튼: 「다음」 대신 다음에 할 일을 말한다.
const NEXT_LABEL:Record<string,string>={P01:'현장 조사하기',P02:'단서 분석하기',P03:'영향 살펴보기',P04:'시간 되감기',P05:'경로 실험하기',P06:'조건 실험하기',P07:'두 하루 비교하기',P08:'작전 세우기',P09:'계획 실천하기'};
export function shell(s:State,v:View,content:string){
 const done=s.completed.includes(s.route);
 const following=PAGES.find(p=>p.id===s.route)?.next;
 const lab=s.route==='P06'&&s.labs.done.includes(v.lab)?nextLab(s):undefined;
 let advance='';
 if(s.route!=='P10'&&done&&!(v.conclude&&s.route==='P05'))advance=btn(`${following==='C01'?'조사 지도':NEXT_LABEL[s.route]??'조사 이어 가기'} ${icon('arrow',20)}`,'next','primary next-target');
 else if(lab&&lab!==v.lab)advance=btn(`${lab==='synthesis'?'모아 보기':`${LABS.find(x=>x.id===lab)?.name??''} 실험하기`} ${icon('arrow',20)}`,'lab','primary next-target',`data-id="${lab}"`);
 else if(s.route==='P09'&&s.strategy.placements.length&&!v.action&&!s.strategy.simulated)advance=btn(`${icon('play',20)}작전 실행`,'simulate','primary');
 // 진행은 글 대신 점으로 보여 준다(글은 화면 낭독기용 이름으로만 남긴다).
 const pips=progressPips(s);
 const instruction=nextInstruction(s,v);
 // 미션 3(P05·P06)은 문제와 할 일을 화면 맨 위 카드에 둔다. 그때 아래 막대에는 할 일을 다시 쓰지 않는다.
 const card=missionCard(s,v);
 const task=content.replace(/<p class="mission-question">[\s\S]*?<\/p>/,'');
 return `<main class="play-layout activity-layout" data-page="${s.route}" data-focus="${v.focus}"><section class="play-main"><div id="page-content" class="page-content">${card||predictBar(s,v.conclude)}${task}</div><footer class="actionbar"><button class="icon-btn activity-info" data-action="model-info" aria-label="힌트와 학습 모형 안내">${icon('info',22)}</button><div class="activity-status" role="status">${card?'':`<b class="next-instruction">${instruction}</b>`}${pips?`<span class="activity-progress progress-pips" role="img" aria-label="${progressLabel(s)}">${'<i class="on"></i>'.repeat(pips[0])}${'<i></i>'.repeat(Math.max(0,pips[1]-pips[0]))}</span>`:''}</div>${advance}</footer></section></main>`;
}
export function pageContent(s:State,v:View):string {
 const page=Number(s.route.slice(1));
 if(page<=4)return observationPages(s,v);
 if(page<=6)return tracingPages(s,v);
 return strategyPages(s,v);
}
export function records(s:State,mine:State=s){return `<h2>연구 기록</h2>${conceptRecall(s)}<div class="record-list">${DATA.evidence.map(e=>`<div class="record-entry ${s.evidence.includes(e.id)?'ready':''}"><span class="record-icon">${icon(s.evidence.includes(e.id)?'check':'lock',22)}</span><div><b>${e.name}</b><p>${s.evidence.includes(e.id)?e.id==='E1'?s.clues.map(id=>CLUE_NAMES[id]).join(' · '):e.id==='E2'?`설명한 관계 ${branches(s)}가지 · 생활 영향 3영역`:e.id==='E3'?'흔적의 이동과 다섯 생활 상황을 조사했어요.':e.id==='E4'?`${actionName(s.experiment.action)} 전후의 차이를 설명했어요.`:s.strategy.placements.map(p=>`${SITES.find(x=>x.id===p.site)?.name}: ${actionName(p.actionId)}`).join(' · '):'앞으로 탐구하며 채워갈 기록이에요.'}</p></div></div>`).join('')}</div>${achievementPanel(mine)}${openScenarios(s.evidence).length?`<div class="transfer-list"><b>새 장면에 써 보기</b><div class="modal-actions">${openScenarios(s.evidence).map((x,i)=>`<button class="btn ${i?'secondary':'primary'}" data-modal="transfer-open" data-id="${x.id}">${x.name}</button>`).join('')}</div></div>`:''}`;}
