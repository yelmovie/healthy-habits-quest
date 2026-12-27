// 지도 화면 띄우기: 지도 코드(Phaser)를 그때 불러와 붙이고, 악당 격퇴 성취 카드와 발자국 소리를 잇는다.
// 지도 위 「방금 되살아난 건물」·「새로 나온 악당」 대기 목록과 지금 떠 있는 지도는 여기만 가진다.
import {createResearchAudio} from './audio';
import type {State} from './simulation/model';
import type {MapHandle} from './game/pixel-map';
import {NODES,PLACES,traceReason} from './game/school-map';
import {mapStatus,mapViewLabel,type View} from './ui/render';
import {wonRewardCards,ownedRewardCards,winRewardCard,rewardCardDue} from './reward-card-set';

export interface MapMountContext {
 root:HTMLElement;modalRoot:HTMLElement;researchAudio:ReturnType<typeof createResearchAudio>;
 state:()=>State;view:()=>View;archive:()=>State|null;epoch:()=>number;speaking:(text?:string)=>boolean;
 persist:()=>void;notify:(text:string)=>void;render:()=>void;startStage:(n:number)=>void;
}
export function createMapMount(ctx:MapMountContext){
 const {root,modalRoot,researchAudio}=ctx;
 let pendingRestore:number[]=[],pendingEncounter:number|null=null,mapRequest:AbortController|null=null,mapHandle:MapHandle|null=null;
 function mapHint(place:number){const {open,done}=mapStatus(ctx.state(),ctx.view()),status=root.querySelector('.map-status');if(!status)return;const p=PLACES[place];status.textContent=p&&!open[place]?`${p.name}은 앞선 미션을 마치면 열려요.`:p&&done[place]?`${p.name}: 이름표를 누르면 다시 실험해요.`:'';}
async function mount(){const state=ctx.state(),view=ctx.view(),archive=ctx.archive(),currentEpoch=ctx.epoch(),{open,next,done}=mapStatus(state,view),newly=[...pendingRestore],newEncounter=pendingEncounter,last=PLACES[state.evidence.length-1];
 const request=mapRequest=new AbortController(),{signal}=request;
 let loadingCode=true,timer:ReturnType<typeof setTimeout>|undefined;
 const deadline=new Promise<never>((_,reject)=>{timer=setTimeout(()=>{reject(Error('map timeout'));request.abort();},10000);});
 researchAudio.preload(['swing','hit1','hit2','finish','exit','appear','bump','cardWhoosh','cardReveal','cardEpic','cardSlot','cardComplete','unlock'],true);
 const load=async()=>{const {createMap}=await import('./game/pixel-map');if(signal.aborted||ctx.epoch()!==currentEpoch)return null;loadingCode=false;const parent=document.getElementById('pixel-map');if(!parent)return null;
 return createMap(parent,{signal,start:view.mapSpot??(last?NODES[last.node]:null),overview:view.mapOverview,mapHits:state.mapHits,encountersEnabled:!archive,encounterHold:()=>rewardCardDue()||researchAudio.ringing('cardComplete'),onStep:mapStep,encounterSpeaking:ctx.speaking,onEncounterSave:(patch,leaving)=>{const s=ctx.state(),won=wonRewardCards(s.mapHits,patch);s.mapHits={...s.mapHits,...patch};ctx.persist();won.forEach(index=>awardCard(index,leaving));},onEncounterSound:(kind,hits)=>void researchAudio.play(kind==='hit'?(hits===2?'hit2':'hit1'):kind==='contact'?'bump':kind,kind==='hit'||kind==='finish'||kind==='exit'),newEncounter,reduced:state.settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches,open,next,done,newly,celebration:state.completed.includes('P10'),decorated:ownedRewardCards(state.mapHits).every(Boolean),onTrace:(tool,first,place)=>{void researchAudio.play(first?'unlock':'scan',true);const status=root.querySelector('.map-status');if(status)status.textContent=tool==='light'?'병균 모형: 손이 닿은 자리에 병균이 남았어요.':'병균 모형: 발자국을 따라 병균이 옮겨 간 길이 보여요.';
  // 좁은 화면에서는 .map-status가 숨으므로, 방마다 다른 이유와 모형 안내는 알림으로 보여 준다.
  ctx.notify(traceReason(tool,place));},onSelect:n=>void ctx.startStage(n),onMove:p=>{ctx.view().mapSpot=p;},onStop:mapHint,onView:mode=>{ctx.view().mapOverview=mode==='overview';const button=root.querySelector('[data-action=map-view]');if(button){const label=mapViewLabel(mode);button.setAttribute('aria-label',label);button.setAttribute('title',label);}}});
 };
 try{const h=await Promise.race([load(),deadline]);if(!h)return null;
 if(ctx.epoch()!==currentEpoch){h.destroy();return null;}pendingRestore=pendingRestore.filter(i=>!newly.includes(i));
 // 방금 마친 미션의 건물이 되살아나고 다음 장소가 열리는 순간 한 번(메모리의 대기 목록이라 다시 그리거나 새로고침해도 다시 나지 않는다).
 if(newly.length)void researchAudio.play('unlock');if(pendingEncounter===newEncounter)pendingEncounter=null;mapHandle=h;return h;
 }catch{
  if(ctx.epoch()===currentEpoch){
   const parent=document.getElementById('pixel-map');
   if(parent){
    parent.innerHTML='<div class="map-fallback" role="status"><p>지도를 읽지 못했어요. 기록은 그대로예요.</p><button class="btn secondary" type="button">다시 열기</button></div>';
    parent.querySelector('button')!.onclick=()=>loadingCode?location.reload():ctx.render();
   }
  }
  return null;
 }finally{clearTimeout(timer);}
}
// 지도 발자국: 대화창·안내창·카드·파이널 창·창문 복구 패널이 떠 있는 동안에는 내지 않는다.
function mapStep(){if(root.inert||modalRoot.firstChild||document.querySelector('dialog[open], .rc-layer')||root.querySelector('.window-restoration[open]'))return;void researchAudio.step();}
// 악당의 세 번째 타격이 저장되면 퇴장 연출 뒤 성취 카드를 연다. 카드가 열려 있는 동안 #app이 inert라서
// 걷기·악당·전체 격퇴 파이널이 카드를 닫을 때까지 기다린다. 그 사이 지도를 떠났으면 칸만 채운다.
// 퇴장 대사가 나오는 동안에는 카드 소리가 나지 않으므로 대사가 끝난 뒤 카드를 연다. 대사가 끝나지 않아도 9초 뒤에는 연다.
function awardCard(index:number,leaving:()=>boolean){
 const lastSpot=document.querySelector(`#pixel-map [data-encounter="${index}"]`)?.getClientRects()[0];
 const voiceLimit=performance.now()+9000;
 void winRewardCard(index,{delay:ctx.state().settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches?520:760,hits:()=>(ctx.archive()??ctx.state()).mapHits,
  state:()=>ctx.state().route!=='C01'||ctx.archive()?'gone':document.hidden||modalRoot.firstChild||document.querySelector('dialog[open]')||((leaving()||ctx.speaking())&&performance.now()<voiceLimit)?'wait':'open',
  origin:()=>{const spot=document.querySelector(`#pixel-map [data-encounter="${index}"]`)?.getClientRects()[0]??lastSpot;return spot?{x:spot.left,y:spot.top-30}:undefined;}})
  // 다섯 장을 다 모으면 수첩 완성 축하 뒤 지도에 탐정단 기념탑이 선다.
  .then(()=>{const s=ctx.state();if(!ctx.archive()&&s.route==='C01'&&ownedRewardCards(s.mapHits).every(Boolean))mapHandle?.decorate();});
}
 return {
  mount,
  /** 지도로 돌아가면 되살아날 건물(미션 번호, 학교 대응안은 5). */
  queueRestore:(...places:number[])=>{pendingRestore.push(...places);},
  queueEncounter:(index:number)=>{pendingEncounter=index;},
  handle:()=>mapHandle,
  destroy(){mapRequest?.abort();mapRequest=null;mapHandle?.destroy();mapHandle=null;},
 };
}
