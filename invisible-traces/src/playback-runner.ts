// 자동재생(관찰 재생): 시간 막대 재생(P05·P08)과 단계별 시연(돋보기·실험·실천). 타이머와 재생 상태는 여기만 가진다.
import {DATA} from './data/game';
import {derive,contactAt,applyPlacement,placementKey,type State,type Route} from './simulation/model';
import {demonstrationSteps,playbackDelay,type PlaybackKind,type DemoStep} from './simulation/playback';
import {icon} from './ui/icons';
import {comparisonBoard,comparisonTasks,type View} from './ui/render';
import {nextInstruction} from './ui/learning-guidance';
import {traceResult,preventedLabel,sceneCaption,sceneNumber,timeLabel} from './ui/stages-tracing';

export interface PlaybackContext {
 root:HTMLElement;state:()=>State;view:()=>View;sealed:()=>boolean;persist:()=>void;render:(keepTimer?:boolean)=>void;queueMapEncounter:(previous:Set<string>)=>void;
}
export function createPlayback(ctx:PlaybackContext){
 const {root}=ctx;
 let timer:ReturnType<typeof setTimeout>|null=null;
 let session:{kind:PlaybackKind|'rewind';route:Route;steps:DemoStep[];index:number}|null=null;let token=0;
 function stop(){const view=ctx.view();if(timer)clearTimeout(timer);timer=null;view.playing=false;view.autoMode='';token++;}
 function paintInstruction(){const el=root.querySelector('.next-instruction');const text=nextInstruction(ctx.state(),ctx.view());if(el&&el.textContent!==text)el.textContent=text;}
 function paintTimeline(){const state=ctx.state();paintInstruction();const trace=contactAt(state.timeline.tick,state.timeline.intervention);const baseline=contactAt(state.timeline.tick);const result=root.querySelector('#prevention-result span');if(result&&state.timeline.intervention!==null)result.textContent=traceResult(baseline.size,trace.size);root.querySelectorAll<HTMLElement>('[data-node]').forEach(el=>{el.classList.toggle('has-trace',trace.has(el.dataset.node!));const protectedNode=baseline.has(el.dataset.node!)&&!trace.has(el.dataset.node!);el.classList.toggle('trace-protected',protectedNode);const label=el.querySelector('.prevented-trace');if(label)label.textContent=protectedNode?preventedLabel(el.dataset.node!):'';});const text=root.querySelector('#time-label');if(text)text.textContent=timeLabel(state.timeline.tick);const caption=root.querySelector('#scene-caption');const line=sceneCaption(state.timeline.tick);if(caption&&caption.textContent!==line)caption.textContent=line;root.querySelectorAll<HTMLButtonElement>('[data-action="scene-step"]').forEach(b=>{b.disabled=Number(b.dataset.id)<0?state.timeline.tick<=0:sceneNumber(state.timeline.tick)>=5;});const range=root.querySelector<HTMLInputElement>('[data-range="timeline"]');if(range)range.value=String(state.timeline.tick);}
 function paintComparison(){
  const state=ctx.state();
  paintInstruction();
  const live=root.querySelector<HTMLElement>('.comparison-live'),tasks=root.querySelector<HTMLElement>('.comparison-tasks');
  const text=root.querySelector('#comparison-time'),range=root.querySelector<HTMLInputElement>('[data-range="comparison"]');
  const action=DATA.p07.actionPool.find(x=>x.id===state.experiment.action);
  const event=DATA.p07.events.find(x=>x.id===action?.differenceEvent);
  const after=String(!!event&&state.experiment.tick>=event.time);
  if(live&&live.dataset.after!==after){live.dataset.after=after;live.innerHTML=comparisonBoard(state);}
  if(tasks&&tasks.dataset.after!==after){tasks.dataset.after=after;tasks.innerHTML=comparisonTasks(state);}
  if(text)text.textContent=`${state.experiment.tick.toFixed(1)} / 5`;
  if(range&&document.activeElement!==range)range.value=String(state.experiment.tick);
 }
 function showPlay(action:string,label:string){const b=root.querySelector(`[data-action="${action}"]`);if(b){b.innerHTML=icon('play',20);b.setAttribute('aria-label',label);}}
 function paintPlaybackControls(){
  const view=ctx.view();
  root.querySelectorAll<HTMLElement>('.playback-toggle').forEach(b=>{const active=view.playing&&view.autoMode===b.dataset.kind;b.innerHTML=`${icon(active?'pause':'play',20)}<span>${active?'직접 해보기':'자동재생'}</span>`;b.setAttribute('aria-pressed',String(active));b.classList.toggle('selected',active);});
  root.querySelectorAll('.playback-state').forEach(el=>el.textContent=view.playing?'과정을 함께 관찰해요':'직접 조작할 수도 있어요');
 }
 function performDemo(step:DemoStep){
  const state=ctx.state(),view=ctx.view();
  const previous=new Set(state.completed);
  if(step.type==='scan'){view.site=step.site;view.demoStep++;if(step.record&&!ctx.sealed()&&!state.found.includes(step.site))state.found.push(step.site);}
  if(step.type==='contact')view.demoStep=step.node;
  if(step.type==='lab'){view.labPreview=step.value;if(!ctx.sealed()){state.labs.values[step.lab]=step.value;if(step.value===1&&!state.labs.done.includes(step.lab))state.labs.done.push(step.lab);}}
  if(step.type==='apply'||step.type==='hand'){
   const current=state.strategy.placements.find(p=>!state.final.applied.includes(placementKey(p)));
   if(state.final.phase!=='apply'||!current||placementKey(current)!==step.key)return;
   if(step.type==='hand'){if(!state.final.hands.includes(step.zone))state.final.hands.push(step.zone);if(state.final.hands.length===3)applyPlacement(state,step.key);}
   else applyPlacement(state,step.key);
  }
  derive(state);ctx.queueMapEncounter(previous);ctx.persist();
 }
 function schedule(){
  const current=session;if(!current||!ctx.view().playing)return;
  const mine=token;
  timer=setTimeout(()=>{
   timer=null;const state=ctx.state(),view=ctx.view();if(mine!==token||!view.playing||state.route!==current.route||root.inert||document.hidden){stop();paintPlaybackControls();return;}
   if(current.kind==='rewind'){
    // 한 사건씩 사라지는 모습이 보이게 0.25씩 되감는다(다섯 사건에 2.4초).
    state.timeline.tick=Math.max(0,Math.round((state.timeline.tick-.25)*1000)/1000);paintTimeline();
    if(state.timeline.tick<=0){stop();session=null;ctx.persist();ctx.render(true);return;}
   }else if(current.kind==='timeline'||current.kind==='comparison'){
    const target=current.kind==='timeline'?state.timeline:state.experiment;
    target.tick=Math.min(5,Math.round((target.tick+.12*view.speed)*1000)/1000);
    if(current.kind==='timeline')paintTimeline();else paintComparison();
    if(target.tick>=5){stop();session=null;ctx.persist();ctx.render(true);return;}
   }else{
    const step=current.steps[current.index++];if(step)performDemo(step);
    if(current.index>=current.steps.length){stop();session=null;ctx.render(true);return;}
    ctx.render(true);
   }
   schedule();
  },current.kind==='rewind'||current.kind==='timeline'||current.kind==='comparison'?120:playbackDelay(ctx.view().speed));
 }
 function play(which:PlaybackKind|'rewind'){
  const state=ctx.state(),view=ctx.view();
  if(which==='rewind'){
   // P05 「처음으로 되감기」. 다시 누르면 멈춘다. 움직임 줄이기를 켰으면 바로 처음으로 간다.
   const again=view.playing&&view.autoMode==='rewind';if(view.playing)stop();
   if(again||state.route!=='P05'){ctx.persist();ctx.render(true);return;}
   if(document.body.classList.contains('reduced')){state.timeline.tick=0;session=null;ctx.persist();ctx.render(true);return;}
   session={kind:'rewind',route:state.route,steps:[],index:0};view.playing=true;view.autoMode='rewind';ctx.render(true);schedule();return;
  }
  if(!['scan','timeline','lab','comparison','apply'].includes(which))return;
  if(view.playing&&view.autoMode===which){stop();ctx.persist();ctx.render(true);return;}
  if(view.playing)stop();
  if(which==='lab'&&['water','synthesis'].includes(view.lab))return;
  if(which==='apply'&&state.final.phase!=='apply')return;
  const resumable=session?.kind===which&&session.route===state.route;
  if(!resumable){
   const steps=demonstrationSteps(state,which,view.lab);
   if(which!=='timeline'&&which!=='comparison'&&!steps.length)return;
   session={kind:which,route:state.route,steps,index:0};
   if(which==='timeline'&&state.timeline.tick>=5)state.timeline.tick=0;
   if(which==='comparison'&&state.experiment.tick>=5)state.experiment.tick=0;
   view.demoStep=0;
  }
  view.playing=true;view.autoMode=which;ctx.render(true);schedule();
 }
 return {
  stop,play,paintTimeline,paintComparison,paintPlaybackControls,showPlay,
  /** 다른 화면으로 가면 이어 재생할 자리를 버린다. */
  reset(){session=null;},
  running:()=>timer!==null,
  /** 재생 속도를 바꾸면 다음 칸부터 새 간격으로. */
  reschedule(){if(timer){clearTimeout(timer);timer=null;schedule();}},
 };
}
