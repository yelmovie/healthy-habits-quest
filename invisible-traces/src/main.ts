import {mountWindowRestoration} from './ui/window-restoration';
import './ui/window-restoration.css';
import { createResearchAudio, createMusic, type Cue } from './audio';
import { mountNarration } from './ui/narration';
import { openNpcGuide } from './npc-guide';
import {openStoryFilm} from './story-film.js';
import {saveCertificatePng} from './ui/cert-png';
import {mountCertificateWax} from './certificate-wax.js';
import './ui/styles';
let disposeNpc: (()=>void) | undefined;
import {learningGuide,missionBrief} from './ui/learning-guidance';
import {DATA,PAGES,STAGES,SITES} from './data/game';
import {SPOTS,placeDone} from './data/new-places';
import {fresh,derive,canEnter,fixtureFor,nextPlacement,addPlacement,placementKey,applyPlacement,planResult,wallsDone,cardRound,playKey,noteStart,noteMiss,type State,type Route} from './simulation/model';
import {confirmResetHtml,replayConfirmHtml,reExperimentHtml,teacherHtml,settingsHtml,questionsHtml,VOLUME_KEY} from './ui/modal-content';
import {PREDICTS,canPredict} from './ui/predict';
import {playbackSpeed,type PlaybackKind} from './simulation/playback';
import {createPlayback} from './playback-runner';
import {activityFocus} from './ui/activity-focus';
import {setStageBackdrop,bindImageRetry} from './ui/page-chrome';
import {installHistory} from './history-nav';
import {createMapMount} from './map-mount';
import {RELATION_SEEN,HABIT_WHY,P02_DONE,SEALED_NOTE,WALLS_DONE,GEL_NOTE} from './data/feedback-lines';
import {actionName,observationButtons,toggleObservations} from './ui/render-parts';
import {gateDrop,mustLook} from './ui/tap-gate';
import {nudgeHit,clickSuppressed,addRub,clearRub,installRub,installDragDrop,installSwipe,installFirmTap} from './ui/pointer-input';
import {readSave,writeSave,resetSave,saveError} from './state/storage';
import {icon} from './ui/icons';
import {header,home,map,shell,pageContent,records,viewFresh,soundOn,type View} from './ui/render';
import {scanAt,placeSignals,signalCaptions} from './ui/stages-observation';
import {checking,runnerHud,slotHint,reflectionMiss} from './ui/stages-strategy';
import {mountRunner,type RunnerHandle} from './ui/runner';
import {levelFor,type Ev} from './game/runner-core';
import {missionCard} from './ui/mission-card';
import {transferScene,transferCheck,TRANSFER_EMPTY,type TransferPick} from './ui/transfer-scene';
import {setMissListener,miss,missStep,clearMisses,HINT_KEYS,scanHint,cluesHint as cluesLadder,relationHint,impactHint,pairHint,playHint,wallHint,spotHint,spotHabitHint} from './ui/hint-ladder';
import {rewardSlotsHtml,bindRewardSound} from './reward-card-set';
const root=document.querySelector<HTMLDivElement>('#app')!,modalRoot=document.querySelector<HTMLDivElement>('#modal-root')!,toastRoot=document.querySelector<HTMLDivElement>('#toast')!;
const loaded=readSave();let state=loaded.state,protectedSave=!!loaded.error;let archive:State|null=null;let view:View=viewFresh();let epoch=0;let travelRequest=0,travellingStage=0;let toastTimer:ReturnType<typeof setTimeout>|null=null;let focusBefore:HTMLElement|null=null;let saveWarning=false;
let later:(()=>void)|null=null;
function hideToast(){toastRoot.className='';if(toastTimer)clearTimeout(toastTimer);toastTimer=later=null;}
// 「…」와 바로 붙은 조사는 한 덩어리로 줄바꿈을 막는다(줄 첫머리에 조사만 남지 않게).
function notify(text:string,tone=''){later=null;/* 진행 점(●●○)을 덮지 않게 그 오른쪽에서 시작한다. */toastRoot.style.setProperty('--after-pips',`${Math.ceil(root.querySelector('.activity-status>.progress-pips:last-child')?.getBoundingClientRect().right??0)+24}px`);toastRoot.replaceChildren(...text.split(/(「[^」]*」\S*)/).map(part=>{if(!part.startsWith('「'))return part;const span=document.createElement('span');span.style.whiteSpace='nowrap';span.textContent=part;return span;}));toastRoot.className=`visible ${tone}`;narration.announce(text);if(toastTimer)clearTimeout(toastTimer);const finish=()=>{if(narration.isToastPlaying())toastTimer=setTimeout(finish,250);else toastRoot.className='';};toastTimer=setTimeout(finish,3700);}
// 설정의 「효과음」은 효과음과 안내 목소리를, 「배경 음악」과 그 크기는 배경 음악만 맡는다. 머리글 소리 버튼은 둘을 함께 켜고 끈다.
// 효과음 크기(기본 100%)는 효과음 갈래 전체(UI·전투·보상·발자국)에 곱한다.
const researchAudio=createResearchAudio(()=>state.settings.sfx,import.meta.env.BASE_URL,()=>state.settings.sfxVolume/100);
// 이야기 영상(인트로·파이널)의 소리 트랙은 대사뿐이다(earshot: 말소리만, 음악 없음). 소리가 나는 영상이 열려 있는 동안 배경 음악은 0.2초에 걸쳐 줄인 뒤 멈추고,
// 닫으면 다시 서서히 올린다(9~16번 통일 기준). 목소리를 꺼서 영상이 소리 없이 나오면 배경 음악은 그대로 둔다.
const music=createMusic(()=>state.settings.music,import.meta.env.BASE_URL,()=>state.settings.musicVolume/100);
// 정답·기록 효과음이 막 났으면 이어지는 대사는 그 소리가 끝날 즈음 시작한다(voiceWait).
// 목소리(인물 대사·안내·악당 말풍선 음성)는 자기 스위치를 따른다. 꺼도 글·말풍선은 그대로 보인다.
const narration=mountNarration({enabled:()=>state.settings.voice,quiet:v=>{researchAudio.quiet(v);music.quiet(v);},context:()=>state.route,delay:()=>researchAudio.voiceWait()});
const mapView=createMapMount({root,modalRoot,researchAudio,state:()=>state,view:()=>view,archive:()=>archive,epoch:()=>epoch,speaking:text=>narration.isSpeaking(text),persist,notify:text=>notify(text),render:()=>render(),startStage:n=>void startStage(n)});
function syncSound(){researchAudio.sync();music.sync();narration.sync();const on=soundOn(state),button=root.querySelector('[data-action="sound"]');if(button&&button.getAttribute('aria-pressed')!==String(on)){button.setAttribute('aria-label',on?'소리 끄기':'소리 켜기');button.setAttribute('aria-pressed',String(on));button.innerHTML=icon(on?'sound':'mute');}}
function sound(kind:Cue='tap'){void researchAudio.play(kind);}
// 틀렸을 때: 부드러운 아쉬움 소리와 단계에 맞는 안내. 벌점이나 실패 화면은 없다.
function wrong(text:string,say=notify){streak=0;sound('miss');say(text,'miss');nudge('miss');}
/** 그림이 먼저, 말은 그 뒤(P05, 2026-12-25): 흔적이 친구에게 닿거나 돌이 깨끗해지는 움직임(1.5초)이 끝나면 알린다. 기다리는 동안 새로 나온 글도 읽지 않는다(ui/narration.ts의 .later). */
function notifyAfterTrace(text:string,tone=''){if(reducedMotion()){notify(text,tone);return;}hideToast();toastRoot.className=`later ${tone}`;later=()=>notify(text,tone);toastTimer=setTimeout(later,1500);}
let hit:[string,string]=['',''],streak=0;
const nudge=(kind:'ok'|'miss')=>nudgeHit(root,hit,kind);
// 틀린 안내는 아이가 다시 무언가를 누르면 내린다(맞힌 뒤에도 틀린 안내가 남아 헷갈리지 않게). 내려가면 그 안내 목소리도 멈춘다.
function act(a:string,id:string){hit=[a,id];if(toastRoot.classList.contains('miss'))hideToast();}
// 성취 카드 소리는 앞 소리(악당 퇴장, 카드 등장)를 끊지 않고 겹쳐 낸다. 지도 파이널은 완성 징글이 끝난 뒤에 열리고(encounterHold),
// 열릴 때 남은 효과음을 정리해 파이널 음악과 겹치지 않게 한다.
bindRewardSound(cue=>void researchAudio.play(cue,true));
// 틀린 뒤 근거 그림을 다시 눌렀을 때(ui/tap-gate.ts): 그 그림의 문장을 다시 읽는다. 길 끊기는 흔적이 친구에게 가는 모습을, 읽을 문장이 없는 사진은 사라진 안내를 다시 보여 준다.
document.addEventListener('look-again',()=>{sound('pick');const line=root.querySelector('.news-card b,.table-card .card-text,.place-ask b')?.textContent,board=root.querySelector<HTMLElement>('.road-board.just-run');
 if(line)narration.announce(line);else if(board){board.classList.remove('just-run');void board.offsetWidth;board.classList.add('just-run');if(!toastRoot.className){toastRoot.className='later';toastTimer=setTimeout(hideToast,1500);}/* 할 일은 흔적이 다 간 뒤에 읽는다 */}else if(state.route==='P03'&&!toastRoot.className)notify(toastRoot.textContent!,'miss');});
// 잠기고 열릴 때마다(ui/tap-gate.ts) 할 일 글을 바꾼다. 첫 번째 틀림은 화면을 다시 그리지 않아서 위 카드만 새로 그린다.
function paintCard(){const card=root.querySelector('.mission-card');if(card)card.outerHTML=missionCard(state,view);}
document.addEventListener('gate-again',paintCard);
document.addEventListener('map-finale-music',e=>{if((e as CustomEvent<boolean>).detail)researchAudio.stop();});
function persist(){if(archive||protectedSave)return;if(!writeSave(state)&&!saveWarning){saveWarning=true;notify(saveError()??'이 기기에 저장하지 못했어요. 창을 닫으면 기록이 사라질 수 있어요.');}}
// 성취 기록: 틀릴 때마다 횟수와 도움 단계를 남긴다. 다시 하기(archive) 중에는 다시 하기 기록에만 남는다.
setMissListener((page,step)=>{if(page!==state.route)return;noteMiss(state,page,step);persist();});
let pendingOutro:ReturnType<typeof setTimeout>|null=null;
function cancelPendingOutro(){if(pendingOutro)clearTimeout(pendingOutro);pendingOutro=null;}
function showCertificate(){cancelPendingOutro();hideToast();update(s=>s.final.phase='certificate');sound('success');}
function queueMapEncounter(previous:Set<string>){
 if(archive)return;
 for(const [i,stage] of STAGES.entries()){
  const page=stage.pages[1];
  if(!state.completed.includes(page)||previous.has(page))continue;
  mapView.queueEncounter(i);
  const current=state;
  queueMicrotask(()=>{if(current===state&&state.route===page&&!archive)missionReview(i);});
 }
}
const reviewCaptions=[
 ['학교에서 모은 단서를 살펴봐요.','어떤 행동과 관련된 흔적일까요?','단서 하나로 감염 여부를 알 수는 없어요.'],
 ['몸이 아프면 쉬어야 할 때가 있어요.','학교에서 하던 활동도 달라질 수 있어요.','가족과 친구들의 생활에도 영향을 줄 수 있어요.'],
 ['기침할 때 침방울이 어떻게 퍼질까요?','옷소매로 입과 코를 가려요.','가리면 침방울이 멀리 퍼지는 것을 줄일 수 있어요.'],
 ['무엇을 바꾸었을 때 차이가 생겼을까요?','나머지 조건은 같게 두어요.','창문을 열기 전과 후를 비교해요.'],
 ['두 손바닥을 마주 대고 문질러요.','손등도 꼼꼼하게 닦아요.','손가락 사이까지 씻어요.']
];
function missionReview(i:number){
 const name=i===2?'cough-etiquette-film':`mission-review-${i+1}`;
 const captions=reviewCaptions[i];
 modal(`<header><h2>${STAGES[i].name}</h2><button class="btn primary" data-modal="close">건너뛰기</button></header>
  <video playsinline muted controls preload="auto" aria-label="미션 ${i+1} 개념 영상"></video><p aria-live="polite">${captions[0]}</p>`,false,'mission-review');
 const video=modalRoot.querySelector('video')!,caption=modalRoot.querySelector('p')!;
 let last=0;
 video.ontimeupdate=()=>{const step=Math.min(2,Math.floor((video.currentTime/(video.duration||12))*3));if(last!==step){caption.textContent=captions[step];last=step;}};
 video.onerror=()=>{if(video.isConnected){video.hidden=true;caption.textContent=captions.join(' ');}};
 video.onended=()=>{if(video.isConnected)closeModal();};
 if(i===4)afterBrief=()=>{cancelPendingOutro();pendingOutro=setTimeout(()=>{pendingOutro=null;if(!archive&&state.route==='P10'&&['restored','ending'].includes(state.final.phase))playFilm('outro');},250);};
 video.src=`${import.meta.env.BASE_URL}assets/${name}.mp4`;
 void video.play().catch(()=>{if(video.isConnected)video.controls=true;});
}
const playback=createPlayback({root,state:()=>state,view:()=>view,sealed,persist,render,queueMapEncounter});
const {stop,play,paintComparison,paintPlaybackControls,showPlay}=playback;
function update(fn:(s:State)=>void,redraw=true){const before=new Set(state.evidence),pages=new Set(state.completed);fn(state);derive(state);persist();const newEvidence=state.evidence.filter(e=>!before.has(e)),evidence=newEvidence.length>0;
 if(!archive){mapView.queueRestore(...newEvidence.map(e=>Number(e.slice(1))-1));if(state.completed.includes('P10')&&!pages.has('P10')){mapView.queueRestore(5);}}
 if(archive&&!view.teacher){const solo=state.completed.filter(p=>!pages.has(p)&&(state.achievement.log[p]?.hints??9)<=2&&!archive!.achievement.again.includes(p));if(solo.length){archive.achievement.again.push(...solo);writeSave(archive);}}
 queueMapEncounter(pages);// 활동을 마친 순간에도 기록 완성과 같은 성공 소리를 한 번만 낸다.
 if(evidence||state.completed.some(p=>!pages.has(p))){hideToast();sound('success');}if(redraw)render();
 // P02를 마친 순간: 고른 단서가 무엇과 이어지는지 되짚는다.
 if(!pages.has('P02')&&state.completed.includes('P02'))notify(P02_DONE,'success');}
// 처음 조사를 시작할 때 인트로, 학교 대응안을 처음 완성했을 때 아웃트로를 한 번 보여 준다(건너뛸 수 있음).
function playFilm(kind:'intro'|'outro',after?:()=>void){if(kind==='outro')cancelPendingOutro();const base=`${import.meta.env.BASE_URL}assets/story/${kind}-film`;
 // 목소리가 꺼져 있으면 영상 속 대사도 끈다(자막은 영상 안에 남는다). 그때 배경 음악은 평소 크기 그대로.
 const voiced=state.settings.voice;
 const opened=openStoryFilm(document,{src:`${base}.mp4`,poster:`${base}-poster.jpg`,label:kind==='intro'?'인트로 영상: 우리 학교에 남은 흔적':'파이널 영상: 우리의 발견이 학교를 바꿨어요',
  muted:!voiced,autoplay:!(state.settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches),
  onCertificate:kind==='outro'&&state.completed.includes('P10')?showCertificate:undefined,
  onClose:()=>{if(voiced)music.film(false);after?.();}});
 if(opened){narration.stop();researchAudio.stop();if(voiced)music.film(true);}
 return opened;}
// 조사 수첩: 아직 마치지 않은 활동에 들어갈 때 한 번(이번 접속 동안) 왜·무엇을 하는지 카드로 알린다. 시연·다시 실험·뒤로 가기에서는 띄우지 않는다.
const briefed=new Set<string>();let afterBrief:(()=>void)|null=null;
function navigate(route:Route,fromHistory=false){if(!canEnter(state,route)){notify('앞 미션을 먼저 끝내면 열려요.');return;}const brief=route!==state.route&&!fromHistory&&!archive&&/^P\d\d$/.test(route)&&!state.completed.includes(route)&&!briefed.has(route);if(!fromHistory)hist.sync(route);if(route!==state.route){streak=0;cancelPendingOutro();cancelPendingApply();clearMisses();}narration.stop();stop();if(route!==state.route)hideToast();state.route=route;if(route!=='C00'&&route!=='C01'){state.lastRoute=route;noteStart(state,route);}view.clue='';view.effect='';view.replacement='';view.action='';view.focus='';view.card='';view.demoStep=0;playback.reset();derive(state);persist();render();if(brief){briefed.add(route);modal(missionBrief(state),false,'mission-brief-modal');}}
function render(keepTimer=false){
 const focus=activityFocus(state,view);
 const oldActivity=root.querySelector<HTMLElement>('.activity-layout');
 const scrollTop=oldActivity?.dataset.page===state.route&&state.route!=='P10'?oldActivity.querySelector<HTMLElement>('.page-content')?.scrollTop:0;
 runner?.destroy();runner=null;disposeNpc?.();if(!keepTimer){stop();playback.reset();}epoch++;travelRequest++;travellingStage=0;mapView.destroy();document.body.classList.toggle('reduced',state.settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches);document.body.classList.toggle('large-text',state.settings.large);document.body.classList.toggle('on-map',state.route==='C01');document.body.classList.toggle('on-home',state.route==='C00');document.body.classList.toggle('on-activity',state.route.startsWith('P'));
 music.scene(state.route==='P10'&&['restored','ending','certificate'].includes(state.final.phase)?'final':'main');music.focus(state.route.startsWith('P'));
 setStageBackdrop(state.route);
 if(state.route==='P07'&&!state.experiment.baselineSeen){state.experiment.baselineSeen=true;persist();}
 // P09에서 방금 본 계획을 다시 보여 주는 확인 화면은 건너뛰고 바로 실천한다.
 if(state.route==='P10'&&state.final.phase==='report'&&state.completed.includes('P09')){state.final.phase='apply';persist();}
 const body=state.route==='C00'?home(state):state.route==='C01'?map(state,view):shell(state,view,pageContent(state,view));
 root.innerHTML=header(state,!!archive,state.route==='C01'?rewardSlotsHtml((archive??state).mapHits):'')+body;
 const restored=focus.flatMap(selector=>[...root.querySelectorAll<HTMLElement>(selector)]).find(el=>!el.hasAttribute('disabled')&&el.getClientRects().length>0);
 const content=root.querySelector<HTMLElement>('.page-content');
 if(content&&scrollTop)content.scrollTop=scrollTop;
 if(state.route==='P01')placeSignals(root);
 restored?.focus();
 const certificate=root.querySelector<HTMLElement>('[data-cert-paper]');if(certificate)mountCertificateWax(certificate,{label:'학교 조사\n탐구 인증',art:import.meta.env.BASE_URL+'assets/ui/certificate-wax-seal-20261123.webp',reduced:state.settings.reduced,onImpact:()=>void researchAudio.play('hit2',true)});
 if(protectedSave||saveWarning){const warning=document.createElement('div');warning.className='storage-warning';warning.setAttribute('role','status');warning.textContent=saveError()??'현재 탐구는 임시 상태예요. 창을 닫기 전에 연구 기록을 확인해 주세요.';root.prepend(warning);}
 if(state.route==='C01'){void mapView.mount();mountWindowRestoration(root.querySelector('.map-abilities')!,state,persist,()=>sound('success'));}
 mountRun();
 bindImageRetry(root);
}
// ── 달리기 놀이(미션 4·5): 캔버스가 알려 준 일을 학습 기록으로 옮긴다. 달리는 중에는 화면을 다시 그리지 않고 기록 줄만 고친다.
let runner:RunnerHandle|null=null,runSeen:string[]=[];
const reducedMotion=()=>state.settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches;
function mountRun(){const host=root.querySelector<HTMLElement>('[data-runner]'),level=host&&levelFor(state);if(!host||!level)return;runSeen=[];
 runner=mountRunner(host,level,{held:state.route==='P07'?state.experiment.action:view.action,reduced:reducedMotion(),paused:()=>root.inert||document.hidden||mustLook()||!!host.querySelector('.runner-predict:not([hidden])'),onEvent:runEvent});}
function paintRun(){const hud=root.querySelector('.runner-hud');if(hud)hud.innerHTML=runnerHud(state,view.action,runSeen);paintCard();}
// 한 판이 끝난 뒤 다음 화면은 연출이 보이도록 조금 뒤에 그린다(그 사이 화면이 바뀌었으면 그리지 않는다).
function afterRun(fn:()=>void,ms=900){const now=epoch;setTimeout(()=>{if(now===epoch)fn();},ms);}
let washAt=0,gelTold=false;
function runEvent(ev:Ev){
 const x=state.experiment,action=DATA.p07.actionPool.find(a=>a.id===x.action);
 if(ev.type==='star'||ev.type==='soap'||ev.type==='gel'){sound('pick');return;}
 // 손소독제 공격(모든 달리기)과 씻기(급식실). 물소리는 병균이 떨어질 때마다 다시 틀지 않고 이어서 들리게 한다.
 // 안전 안내는 분사 소리가 끝난 뒤에 말한다. 그 사이 화면이 바뀌면 다음에 뿌릴 때 말한다.
 if(ev.type==='spray'){sound('swing');if(!gelTold){const e=epoch;setTimeout(()=>{if(gelTold||e!==epoch)return;gelTold=true;notify(GEL_NOTE);},800);}return;}
 if(ev.type==='hit'){sound('hit1');return;}
 if(ev.type==='wash'){if(performance.now()-washAt>1200){washAt=performance.now();sound('water');}return;}
 // 2번 달리기에서 아직 습관을 안 지켰으면 깃발로 가라고 하지 않는다(단추를 지나치지 않게).
 if(ev.type==='clean'){sound('reveal');if(x.tick<2.5||runSeen.includes(`${action?.differenceEvent}|safe`))notify('몸이 깨끗해졌어요! 이제 깃발까지 가요.','success');return;}
 if(ev.type==='bump'){sound('miss');return;}
 if(ev.type==='stomp'){sound('place');return;}
 if(ev.type==='jump'||ev.type==='land'||ev.type==='spring')return;
 switch(state.route){
 case 'P02':
  if(ev.type==='item'){runSeen.push(ev.id);sound('pick');paintRun();}
  if(ev.type==='wall')notify('아직 못 모은 단서 방울이 있어요. 왼쪽으로 돌아가 모아요.');
  if(ev.type==='goal'){view.clueRun=true;sound('success');afterRun(()=>{render();notify('단서를 다 모았어요!','success');});}
  return;
 case 'P07':
  if(ev.type==='item'){sound('place');update(s=>{s.experiment={...s.experiment,action:ev.id,prediction:'',tick:0,pinned:'',explanation:'',reflection:''};},false);paintRun();notify(`「${actionName(ev.id)}」 습관을 골랐어요!`);}
  if(ev.type==='wall')notify('먼저 습관 방울 하나를 점프해서 잡아요.');
  if(ev.type==='goal'){sound('reveal');const ask=root.querySelector<HTMLElement>('.runner-predict');if(ask){ask.hidden=false;ask.querySelector('button')?.focus();}}
  return;
 case 'P08':
  if(ev.type==='station'&&ev.id.startsWith('habit:')){sound('reveal');notify('습관을 지켰어요! 무엇이 달라지는지 잘 봐요.','success');}
  if(ev.type==='zone'){runSeen=[...runSeen.filter(k=>k!==ev.id),ev.safe?`${ev.id}|safe`:ev.id];sound(ev.safe?'reveal':'scan');paintRun();
   if(ev.safe)notify(`「${action!.name}」 덕분에 병균이 안 붙었어요!`,'success');else if(runSeen.length===1)notify('병균이 몸에 붙었어요! 세면대 앞에 서서 씻어요.');}
  if(ev.type==='wall')notify('몸에 병균이 남았어요. 세면대 앞에 서서 씻어요.');
  if(ev.type==='goal'){const first=x.tick<2.5;
   // 2번 달리기에서 습관을 실천하지 않고 지나가면 1번과 똑같다: 기록하지 않고 같은 길을 다시 달린다(벌점 없음).
   if(!first&&!runSeen.includes(`${action?.differenceEvent}|safe`)){sound('miss');afterRun(()=>{render();notify('습관 단추를 안 밟았어요. 탁자 위 단추를 밟고 다시 달려요.');});return;}
   update(s=>{s.experiment.tick=first?2.5:5;},false);sound('success');afterRun(()=>{render();if(first)notify('이번에는 습관을 지키면서 달려요!');});}
  return;
 case 'P09':
  if(ev.type==='item'){view.action=ev.id;sound('pick');paintRun();}
  if(ev.type==='wall'){if(!view.action){notify('먼저 습관 방울 하나를 점프해서 잡아요.');return;}breakWall(view.action,ev.id);}
  return;
 case 'P10':
  if(ev.type==='pad')sound('water');
  if(ev.type==='station'){const id=ev.id.split(':')[1];update(s=>{applyPlacement(s,ev.id);},false);paintRun();notify(HABIT_WHY[id],'success');if(state.completed.includes('P10'))afterRun(render,1100);}
  return;
 }}
// 병균 벽: 그 장소의 병균을 막는 습관(필수 또는 대신 인정하는 습관)일 때만 벽이 사라지고 계획에 적힌다.
function breakWall(actionId:string,site:string){
 const need=DATA.p09.requiredActions as Record<string,string[]>,alt=DATA.p09.alternativeActions as Record<string,string[]>;
 if(![...(need[site]??[]),...(alt[site]??[])].includes(actionId)){const step=miss(HINT_KEYS.site(actionId));view.focus=actionId;wrong(wallHint(step,site));paintRun();return;}
 let result='';update(s=>{result=addPlacement(s,{actionId,site});if(result==='ok'&&planResult(s.strategy.placements).success)s.strategy.simulated=true;},false);
 if(result!=='ok')return;
 clearMisses(HINT_KEYS.site(actionId));sound('place');view.action=view.focus='';runner?.setHeld('');runner?.openWall(site);paintRun();
 if(wallsDone(state)){hideToast();clearMisses('P09');afterRun(()=>{render();notify(WALLS_DONE,'success');},1100);}
 else notify(`${SITES.find(x=>x.id===site)?.name}의 병균 벽이 사라졌어요!`,'success');
}
function cancelMapTravel(){travelRequest++;travellingStage=0;mapView.handle()?.cancel();const b=root.querySelector<HTMLButtonElement>('.map-next-cue');if(b){b.disabled=false;b.removeAttribute('aria-busy');}}
async function startStage(n:number,confirmed=false){
 const stage=STAGES[n-1],unlocked=n===1||state.evidence.includes(`E${n-1}`);
 if(!stage||state.route!=='C01'||(!unlocked&&!view.teacher)||travellingStage===n)return;
 // 끝낸 미션은 바로 다시 시작하지 않고 먼저 묻는다(본편 기록은 그대로 둔다).
 if(!confirmed&&!archive&&!view.teacher&&state.completed.includes(stage.pages[1])){modal(replayConfirmHtml(n));return;}
 cancelMapTravel();travellingStage=n;const request=travelRequest,current=epoch,button=root.querySelector<HTMLButtonElement>('.map-next-cue');
 if(button){button.disabled=true;button.setAttribute('aria-busy','true');}
 try{
 const map=mapView.handle();
 if(current!==epoch||request!==travelRequest||root.inert)return;
 if(map&&!await map.travel(n))return;
 if(current!==epoch||request!==travelRequest||root.inert)return;
 // 연습하다가 아직 안 끝낸 미션으로 넘어가면 연습을 마치고 원래 기록에 이어서 쓴다(연습으로 남아 저장되지 않는 일을 막는다).
 if(archive&&!view.teacher&&!archive.completed.includes(stage.pages[1])){state=archive;archive=null;}
 let notice='';if(view.teacher||!unlocked||state.completed.includes(stage.pages[1])){if(!archive)archive=structuredClone(state);state=fixtureFor(n,state.settings);notice=view.teacher||!unlocked?'예시 기록을 사용하는 교사용 시연이에요.':practiceNote(n);}
 navigate(stage.pages[0] as Route);if(notice)notify(notice);
 }finally{if(request===travelRequest)cancelMapTravel();}}
// 다시 실험에 들어갈 때 영향 받는 기록 범위를 한 번 더 알린다.
const practiceNote=(n:number)=>`연습이에요! 원래 기록은 그대로 있고, 미션 ${n} 연습 기록만 새로 써요.`;
function exitReplay(){if(!archive)return;state=archive;archive=null;view.teacher=false;navigate('C01');}
function closeModal(){const review=modalRoot.querySelector('video');if(review){review.pause();review.removeAttribute('src');review.load();}narration.stop();modalRoot.innerHTML='';root.inert=false;focusBefore?.focus();focusBefore=null;const next=afterBrief;afterBrief=null;next?.();}
function modal(content:string,closeX=true,layout=''){if(state.route==='C01')cancelMapTravel();narration.stop();stop();persist();paintPlaybackControls();if(!root.inert)focusBefore=document.activeElement as HTMLElement;root.inert=true;modalRoot.innerHTML=`<div class="modal-backdrop ${layout}"><section class="modal" role="dialog" aria-modal="true" aria-label="조사 안내">${closeX?`<button class="icon-btn modal-close" data-modal="close" aria-label="닫기">${icon('close')}</button>`:''}${content}</section></div>`;modalRoot.querySelector<HTMLButtonElement>('button')?.focus({preventScroll:true});}
function confirmReset(fromTitle=false){modal(confirmResetHtml(fromTitle));modalRoot.querySelector<HTMLButtonElement>('.modal-actions [data-modal="close"]')?.focus();}
function teacher(fromSettings=false){modal(teacherHtml(archive??state,fromSettings));}
// 「새 장면에 써 보기」에서 고른 답. 저장하지 않는 연습이라 창을 열 때마다 비운다.
let transferPick:TransferPick={...TRANSFER_EMPTY},transferId='playground';
function settings(){modal(settingsHtml(state,!!archive&&state.route==='C01'),false);
 // 낮은 화면에서는 첫 버튼에 초점이 가면서 목록이 밀려 올라가 맨 위 스위치가 잘린다. 처음에는 맨 위부터 보인다.
 syncPlaybackOption();
 modalRoot.querySelector('.science-settings-body')?.scrollTo(0,0);}
function syncPlaybackOption(){
 const toggle=modalRoot.querySelector<HTMLButtonElement>('[data-modal="toggle-playback"]');
 if(toggle){toggle.setAttribute('aria-checked',String(observationButtons));toggle.textContent='자동재생 버튼 표시 · '+(observationButtons?'켜짐':'꺼짐');}
}

function sealed():boolean{const route=state.route;if(route==='P10')return false;const i=PAGES.findIndex(p=>p.id===route);return i>=0&&state.evidence.includes(`E${Math.floor(i/2)+1}`);}
root.addEventListener('click',e=>{if(clickSuppressed())return;const target=(e.target as HTMLElement).closest<HTMLElement>('[data-action]');if(!target||target.hasAttribute('disabled'))return;const a=target.dataset.action!,id=target.dataset.id??'';act(a,id);if(a!=='spot-miss')sound(['observe','scan'].includes(a)?'scan':['select-clue','select-effect','clue','questions','zone-predict','card-flip','deck-flip','spot'].includes(a)?'pick':'tap');
 if(['home','back','map','records','settings','sound','teacher','start','new-start','continue','new-game','next','exit-replay','stage','print','certificate','film','cert-png','cert-close'].includes(a)){
 switch(a){case 'home':navigate('C00');return;case 'back':history.back();return;case 'map':navigate('C01');return;case 'records':modal(records(state,archive??state));return;case 'settings':settings();return;case 'teacher':teacher();return;case 'new-game':confirmReset();return;case 'new-start':confirmReset(true);return;
 case 'continue':navigate(state.found.length?state.lastRoute:'C01');return;
 case 'sound':{const on=!soundOn(state);state.settings.music=on;state.settings.sfx=on;state.settings.voice=on;syncSound();persist();return;} // 다시 그리지 않는다(달리는 중이면 처음부터 다시 달리게 된다)
 case 'start':{const target=state.found.length?state.lastRoute:'C01';if(!state.found.length&&!state.completed.length&&playFilm('intro',()=>navigate(target)))return;navigate(target);return;}
 case 'exit-replay':exitReplay();return;
 case 'stage':void startStage(Number(id));return;
 case 'film':playFilm(id==='outro'?'outro':'intro');return;
 case 'next':if(state.completed.includes(state.route)&&!checking(state,view)){const p=PAGES.find(p=>p.id===state.route)!;navigate(p.next as Route);}return;
 case 'print':window.print();return;
 case 'cert-png':{const paper=root.querySelector<HTMLElement>('[data-cert-paper]');if(paper)void saveCertificatePng(paper,'학교-과학-조사-인증서.png').then(()=>notify('인증서를 PNG로 저장했어요.','success')).catch(()=>notify('PNG를 만들지 못했어요. 「인증서 인쇄 / PDF 저장」을 써 주세요.'));return;}
 case 'cert-close':hideToast();update(s=>s.final.phase='ending');return;
 case 'certificate':showCertificate();return;}
 }
 if(a==='auto-play'){if(!observationButtons)return;play(target.dataset.kind as PlaybackKind);return;}
 if(a==='questions'){questions();return;}
 if(a==='model-info'){modal(learningGuide(state,view),true,'activity-guide');return;}
 // 같은 활동 안에서 보는 화면(탭·장소·실험·카드)을 바꾸면 앞 화면의 오답 안내는 지운다.
 if(['focus','site-preview','site','select-clue','select-effect'].includes(a))hideToast();
 if(a==='focus'){view.focus=id;render();return;}
 if(a==='zone-predict'){if(canPredict(state)&&PREDICTS[state.route].options.some(([o])=>o===id))update(s=>s.predictions[s.route]=id);return;}
 if(a==='site-preview'){view.site=id;render();return;}
 if(sealed()&&!['site','comparison-play','re-experiment','select-clue','select-effect','reflect','spot','spot-miss','spot-habit','spot-next'].includes(a)){notify(SEALED_NOTE);return;}
 switch(a){
 case 'discover':{// 돋보기로 찾은 그 손짓의 클릭이 바로 현장 이동으로 이어지지 않게 한다(그 그림만, 잠깐).
 if(scanGrace.id===id&&Date.now()<scanGrace.until)return;if(state.found.includes(id)&&state.completed.includes('P01')){view.site=id;navigate('P02');return;}if(state.found.includes(id))return;const me=e as MouseEvent,vis=target.querySelector<HTMLElement>('.obs-site-visual');if(me.detail!==0&&vis&&!scanAt(vis,id,me.clientX,me.clientY)){const step=miss(HINT_KEYS.scan(id));wrong(scanHint(step));if(step===3)render();return;}discover(id);return;}
 case 'site':inspectSite(id);return;
 case 'clue':pickClue(id);return;
 case 'remove-clue':if(Date.now()-removedAt<400)return;removedAt=Date.now();removeClue(id);return; // 두 번 톡톡 눌러도 한 장만 뺀다(빈 자리로 다음 사진이 당겨 온다)
 case 'select-clue':view.clue=id;view.focus='targets';render();return;
 case 'link-target':if(!view.clue){if(!state.completed.includes('P03'))notify('먼저 사진을 한 장 골라요.');return;}linkRelation(view.clue,id);return;
 case 'select-effect':view.effect=id;view.focus='domains';render();return;
 case 'impact-domain':linkImpact(id);return;
 case 'card-flip':view.card=view.card===id?'':id;view.focus='';if(later)later();else hideToast();render();flipped('.habit-card.flipped');return;
 case 'card-match':cardMatch(id);return;
 case 'deck-flip':{const round=cardRound(state);view.card=round?.id??'';hideToast();render();flipped('.table-card');if(round)narration.announce(round.text);return;} // 앞 알림을 걷고 상황 문장부터 읽는다
 case 'card-play':cardPlay(id);return;
 case 'comparison-play':play('comparison');return;
 case 'experiment-action':update(s=>{s.experiment.action=id;s.experiment.prediction='';s.experiment.tick=0;s.experiment.pinned='';s.experiment.explanation='';s.experiment.reflection='';});root.querySelector('.prediction-panel')?.scrollIntoView({block:'nearest'});return;
 case 'predict':if(!state.experiment.action)return;update(s=>{s.experiment.prediction=id;s.experiment.tick=0;},false);navigate('P08');return;
 case 'reflect':{if(!state.experiment.pinned||!['matched','different','unsure'].includes(id))return;const miss=reflectionMiss(state,id);if(miss){wrong(miss);return;}update(s=>{s.experiment.reflection=id;s.experiment.explanation=DATA.p07.actionPool.find(x=>x.id===s.experiment.action)!.metric;});return;}
 case 'difference':{
  const action=DATA.p07.actionPool.find(x=>x.id===state.experiment.action);
  if(!action||state.experiment.tick<5||state.experiment.pinned)return;
  if(id!==action.differenceEvent){wrong(slotHint(miss(HINT_KEYS.zone),action.name));return;}
  clearMisses(HINT_KEYS.zone);sound('reveal');update(s=>{s.experiment.pinned=id;s.experiment.explanation=action.metric;});notify(HABIT_WHY[action.id],'success'); // 달라진 그림을 찾으면 바로 예상과 견주기로(2026-12-22)
  return;
 }
 // 습관을 바꾸면 미션 4 기록을 새로 쓰므로, 먼저 영향 받는 기록 범위를 보여 주고 묻는다.
 case 're-experiment':{modal(reExperimentHtml(actionName((archive??state).experiment.action)));modalRoot.querySelector<HTMLButtonElement>('.modal-actions [data-modal="close"]')?.focus();return;}
 case 'question':if(state.strategy.asked.includes(id))return;if(state.strategy.asked.length>=3){notify('세 번 다 물어봤어요. 들은 답을 다시 읽어 봐요.');return;}update(s=>s.strategy.asked.push(id));return;
 // 새 장소 점검(P09): 위험한 곳 찾기 → 막을 습관 고르기 → 다음 장소. 괜찮은 곳을 눌러도 벌점은 없고, 두 번째부터는 찾을 곳이 반짝인다.
 case 'spot':view.card=checking(state,view)?.id??'';view.focus=id;hideToast();render();return;
 case 'spot-miss':{const place=checking(state,view);if(!place)return;const step=miss(HINT_KEYS.spot(place.id)),me=e as MouseEvent;sound('miss');if(step===2)render();notify(spotHint(step),'miss');
  const frame=root.querySelector<HTMLElement>('.place-frame'),r=frame?.getBoundingClientRect();if(!frame||!r||!me.detail)return;
  const ok=document.createElement('span');ok.className='spot-ok';ok.textContent='괜찮아요';ok.style.left=`${(me.clientX-r.left)/r.width*100}%`;ok.style.top=`${(me.clientY-r.top)/r.height*100}%`;frame.append(ok);setTimeout(()=>ok.remove(),1100);return;}
 case 'spot-habit':{const spot=SPOTS.find(x=>x.id===view.focus);if(!spot||state.checks[spot.id])return;const key=HINT_KEYS.spotHabit(spot.id);
  if(id!==spot.habit){const step=miss(key);wrong(spotHabitHint(step,spot.ask));if(step>1)render();return;}
  const solo=missStep(key)?2:1;clearMisses(key);sound('place');nudge('ok');view.focus='';update(s=>{s.checks[spot.id]=solo;});cleaned(`[data-spot="${spot.id}"]`);const place=checking(state,view)!;if(placeDone(place,state.checks)){sound('success');narration.announce(`${place.name}도 더 안전해졌어요!`);}else notify(spot.seen,'success');return;}
 case 'spot-next':view.card='';view.focus='';hideToast();render();if(!checking(state,view)){sound('success');narration.announce('우리 학교도 새로운 곳도 지켰어요!');}return;
 case 'begin-apply':update(s=>s.final.phase='apply');return;
 case 'apply':applyWithReveal(id);return;
 case 'hand-zone':if(Date.now()<applyLock||state.final.hands.includes(id))return;if((e as MouseEvent).detail===0||addRub(target,id,34))finishZone(id,target.dataset.key??'');return;
 }
});
// 단서와 생활 상황은 근거가 맞을 때만 잇는다. 틀린 연결에 완료 표시가 붙어 오개념이 남지 않게 한다.
function linkRelation(clue:string,target:string){if(!DATA.p03.acceptedBranches.some(b=>b.requiresAll.some(([from,to])=>from===clue&&to===target))){view.clue=clue;wrong(relationHint(miss(HINT_KEYS.relation(clue)),clue,target));render();return;}clearMisses(HINT_KEYS.relation(clue));sound('place');nudge('ok');combo();update(s=>{s.relations[clue]=target;view.clue='';view.focus='';});if(RELATION_SEEN[clue])notify(RELATION_SEEN[clue],'success');}
// 미션 3: P05는 습관 그림을 길에 놓고(누르고 놓기도 된다), P06은 습관 카드를 낸다. 틀리면 단계 안내(맞는 짝은 말하지 않는다), 맞으면 왜 막히는지 한 문장으로 되짚는다. 방금 뒤집은 카드만 뒤집히는 움직임을 낸다.
const flipped=(card:string)=>root.querySelector(card)?.classList.add('just-flipped');
// 맞는 습관을 대면 그 교실 카드의 보랏빛 흔적이 흩어져 사라진다(2026-12-22, 결과가 눈에 보이게).
const cleaned=(card:string)=>{if(!reducedMotion())root.querySelector(card)?.classList.add('just-cleaned');combo();};
// 오락실 손맛(2026-12-22): 틀리지 않고 이어 맞히면 「연속 N」이 튀어 오른다. 틀려도 벌점은 없고 다시 1부터.
function combo(){streak++;if(streak<2)return;if(streak>=3)sound('cardSlot');if(reducedMotion())return;const el=document.createElement('div');el.className='combo-pop';el.setAttribute('aria-hidden','true');el.innerHTML=`<b>연속 ${streak}</b><span>${'★'.repeat(Math.min(streak,5))}</span>`;document.body.append(el);setTimeout(()=>el.remove(),1200);}
function cardMatch(id:string){const habit=view.card,pair=DATA.p05.pairs.find(p=>p.id===id);if(!pair||state.cards.matched.includes(id))return;if(!habit){notify('습관 그림 하나를 골라요.');return;}
 if(pair.habit!==habit){const step=miss(HINT_KEYS.pair(habit));wrong(pairHint(step,habit,id,state.cards.matched),notifyAfterTrace);view.focus=id;render();if(!reducedMotion())root.querySelector('.road-board')?.classList.add('just-run');return;}
 clearMisses(HINT_KEYS.pair(habit));sound('place');nudge('ok');view.card=view.focus='';const marks=()=>[...root.querySelectorAll('.stone,.road-kid .germ')],hot=marks().map(x=>x.classList.contains('hot'));update(s=>{s.cards.matched.push(id);});cleaned(`[data-action="card-match"][data-id="${id}"]`);if(!reducedMotion())marks().forEach((x,i)=>x.classList.toggle('cooling',hot[i]&&!x.classList.contains('hot')));notifyAfterTrace(pair.seen,'success');}
function cardPlay(habit:string){const round=cardRound(state);if(!round)return;if(view.card!==round.id){notify('주황 카드를 먼저 눌러 뒤집어요.');return;}const key=playKey(round.id,habit);if(state.cards.played.includes(key))return;
 if(!round.habits.includes(habit)){const step=miss(HINT_KEYS.play(round.id));wrong(playHint(step,round.id,habit));if(step===3)render();return;}
 sound('place');nudge('ok');update(s=>{s.cards.played.push(key);});cleaned('.table-card');if(cardRound(state)?.id!==round.id){clearMisses(HINT_KEYS.play(round.id));notify(round.seen,'success');}}
function discover(id:string){if(state.found.includes(id))return;hideToast();clearMisses(HINT_KEYS.scan(id));sound('reveal');update(s=>{if(!s.found.includes(id))s.found.push(id);});root.querySelector(`[data-scan="${id}"] .signal-spot`)?.classList.add('just-found');narration.announce(signalCaptions[id]);}
// 누르고 있는 손가락과 처음 댄 자리. 거의 안 움직이는 손바닥은 돋보기를 옮기지 않고, 손바닥이 떨어져도 끌던 손가락은 이어서 찾는다.
const scanning=new Map<number,PointerEvent>();let scanGrace={id:'',until:0};
root.addEventListener('pointerdown',e=>{if((e.target as HTMLElement).closest('.obs-site-visual'))scanning.set(e.pointerId,e);});
window.addEventListener('pointerup',e=>{scanning.delete(e.pointerId);});
window.addEventListener('pointercancel',e=>{scanning.delete(e.pointerId);});
window.addEventListener('click',()=>scanning.clear(),true); // 다른 손가락이 그림을 누르면, 얹혀 있던 손바닥은 떨려도 돋보기를 옮기지 않는다
root.addEventListener('pointermove',e=>{if(state.route!=='P01'||sealed())return;const vis=(e.target as HTMLElement).closest<HTMLElement>('.obs-site-visual[data-scan]');const from=scanning.get(e.pointerId);if(!vis||(e.pointerType!=='mouse'&&(!from||scanning.size>1&&Math.hypot(e.clientX-from.clientX,e.clientY-from.clientY)<6)))return;const id=vis.dataset.scan!;if(state.found.includes(id))return;if(scanAt(vis,id,e.clientX,e.clientY)){scanning.delete(e.pointerId);scanGrace={id,until:Date.now()+700};discover(id);}});
function inspectSite(id:string){view.site=id;view.clue='';view.replacement='';view.focus='clues';render();}
function pickClue(id:string){
 view.clue=id;
 view.replacement='';
 if(state.clues.includes(id)){update(s=>s.clues=s.clues.filter(x=>x!==id));return;}
 if(state.clues.length===5){view.replacement=id;view.focus='tray';render();return;}
 sound('place');update(s=>s.clues.push(id));cluesHint();
}
let removedAt=0;
function removeClue(id:string){
 const candidate=view.replacement;
 // 넣은 사진을 모두 빼도 단서판에 머문다(다시 열었을 때 달리기로 되돌아가지 않게).
 view.replacement='';view.focus='clues';view.clueRun=true;
 if(candidate)hideToast();
 update(s=>{s.clues=candidate?s.clues.map(x=>x===id?candidate:x):s.clues.filter(x=>x!==id);});
 cluesHint();
}
function cluesHint(){if(state.route==='P02'&&state.clues.length===5&&!state.completed.includes('P02')){const step=miss(HINT_KEYS.clues);wrong(cluesLadder(step,state.clues));if(step===3)render();}}
function linkImpact(id:string){if(!view.effect)view.effect=DATA.p04.links.find(x=>!Object.values(state.impacts).includes(x.id))?.id??'';if(!view.effect){notify('먼저 카드를 골라요.');return;}if(DATA.p04.links.find(x=>x.id===view.effect)?.domain!==id){const step=miss(HINT_KEYS.impact(view.effect));wrong(impactHint(step,view.effect,id));if(step===3)render();return;}clearMisses(HINT_KEYS.impact(view.effect));sound('place');nudge('ok');combo();const why=DATA.p04.links.find(x=>x.domain===id)!.reason;update(s=>{s.impacts[id]=view.effect;view.effect='';view.focus='';});narration.announce(why);}
// 적용 직후 같은 자리에 다음 계획 버튼이 그려지므로, 연속 탭이 그 버튼까지 누르지 않게 잠깐 막는다.
let applyLock=0;
let applyTimer:ReturnType<typeof setTimeout>|null=null;
function cancelPendingApply(){
 if(applyTimer)clearTimeout(applyTimer);
 applyTimer=null;applyLock=0;
}
function focusPractice(){
 root.querySelector<HTMLElement>('.apply-device [data-action="apply"]:not([disabled]), .hand-zone:not(.done), .ending-card [data-action="certificate"]')?.focus();
}
function applyWithReveal(key:string){
 if(Date.now()<applyLock||state.route!=='P10')return;
 const p=nextPlacement(state);
 if(!p||placementKey(p)!==key)return;
 const keyboard=document.activeElement?.matches('.apply-device [data-action="apply"]:focus-visible');
 const current=state,seen=HABIT_WHY[p.actionId];
 applyLock=Date.now()+1400;
 view.demoStep=1;render();sound(p.actionId==='ventilation'?'slide':'reveal');
 applyTimer=setTimeout(()=>{
  applyTimer=null;applyLock=0;
  if(state!==current||state.route!=='P10')return;
  view.demoStep=0;
  update(s=>{applyPlacement(s,key);});
  if(keyboard)focusPractice();
  notify(seen,'success');
  applyLock=Date.now()+250;
 },1200);
}
function finishZone(id:string,key:string){
 clearRub(id);sound('water');
 const keyboard=document.activeElement?.matches('.hand-zone:focus-visible');
 const last=state.final.hands.length===2;
 update(s=>{
  s.final.hands.push(id);
  if(last)applyPlacement(s,key);
 });
 if(keyboard)focusPractice();
 if(last){applyLock=Date.now()+250;notify(HABIT_WHY.washHands,'success');}
}
installRub(root,{canRub:id=>state.route==='P10'&&!state.final.hands.includes(id),finish:finishZone});
function questions(){
 const remaining=root.querySelector('[data-action="questions"] b');if(remaining)remaining.textContent=String(3-state.strategy.asked.length);
 modal(questionsHtml(state,sealed()));
}
root.addEventListener('input',e=>{const el=e.target as HTMLInputElement;if(el.dataset.range==='comparison'){if(playback.running()){stop();showPlay('comparison-play','비교 재생');paintPlaybackControls();}state.experiment.tick=Number(el.value);paintComparison();}});
root.addEventListener('change',e=>{const el=e.target as HTMLInputElement|HTMLSelectElement;if(el.dataset.select==='observation-site'){hideToast();inspectSite(el.value);return;}if(el.dataset.select==='playback-speed'){view.speed=playbackSpeed(Number(el.value));playback.reschedule();return;}if(el.dataset.range==='comparison'){persist();render();}if(el.dataset.select==='explanation'&&sealed()){notify(SEALED_NOTE);render();return;}if(el.dataset.select==='explanation'){const a=DATA.p07.actionPool.find(x=>x.id===state.experiment.action);if(a&&el.value!==a.metric){notify('이 행동과 직접 관련된 변화인지 두 장면을 다시 살펴봐요.');}update(s=>s.experiment.explanation=el.value);}});
modalRoot.addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLElement>('[data-modal]');if(!b||b.hasAttribute('disabled'))return;sound();switch(b.dataset.modal){
case 'toggle-playback':stop();toggleObservations();syncPlaybackOption();render();return;
case 'print-achievement':document.body.classList.add('print-achievement');addEventListener('afterprint',()=>document.body.classList.remove('print-achievement'),{once:true});window.print();return;case 'exit-replay':closeModal();exitReplay();return;case 'teacher':teacher(true);return;case 'settings':settings();modalRoot.querySelector<HTMLButtonElement>('[data-modal="teacher"]')?.focus();return;case 'records':modal(records(state,archive??state));return;
case 'replay':closeModal();void startStage(Number(b.dataset.id),true);return;
case 'confirm-re-experiment':closeModal();archive??=structuredClone(state);state=fixtureFor(4,state.settings);navigate('P07');notify(practiceNote(4));return;
case 'transfer-open':transferPick={...TRANSFER_EMPTY};transferId=b.dataset.id||'playground';modal(transferScene(transferPick,false,transferId));return;
case 'transfer':{const kind=b.dataset.kind as keyof TransferPick,id=b.dataset.id!;transferPick[kind]=id;modal(transferScene(transferPick,false,transferId));modalRoot.querySelector<HTMLElement>(`[data-kind="${kind}"][data-id="${id}"]`)?.focus();return;}
case 'transfer-check':{modal(transferScene(transferPick,true,transferId));const checked=transferCheck(transferPick,transferId);sound(checked.ok?'success':'miss');modalRoot.querySelector<HTMLElement>('[data-modal="transfer-check"]')?.focus();return;}
case 'question':{const id=b.dataset.id!;if(!state.strategy.asked.includes(id)&&state.strategy.asked.length<3&&!sealed()){state.strategy.asked.push(id);derive(state);persist();}questions();const answer=DATA.p09.questions.find(q=>q.id===id)?.answer;if(answer)narration.announce(answer);return;}case 'close':closeModal();return;case 'film':closeModal();playFilm(b.dataset.id==='outro'?'outro':'intro');return;case 'unlock':if(!archive)archive=structuredClone(state);state=structuredClone(state);view.teacher=true;closeModal();navigate('C01');notify('미션을 고르면 예시 기록으로 열려요. 학생 기록은 그대로예요.');return;case 'reset':confirmReset();return;case 'confirm-reset':case 'confirm-new':{const next=fresh();next.settings={...state.settings};if(!resetSave(next)){notify(saveError()??'새로 시작하지 못했어요. 지금까지 한 기록은 그대로 있어요.');return;}state=next;archive=null;protectedSave=false;saveWarning=false;view=viewFresh();closeModal();if(b.dataset.modal==='confirm-new'&&playFilm('intro',()=>navigate('C01')))return;navigate('C01');return;}
case 'voice-guide':narration.say('title-1');return;
case 'npc':closeModal();disposeNpc?.();disposeNpc=openNpcGuide({text:'보이지 않는 병균을 함께 찾아보자! 병균이 어떻게 옮아가는지 알아내고, 알맞은 습관으로 막아 보자.',stop:()=>narration.stop(),reduced:()=>state.settings.reduced,closed:()=>root.querySelector<HTMLButtonElement>('[data-action="settings"]')?.focus({preventScroll:true})});return;}});
modalRoot.addEventListener('change',e=>{const input=e.target as HTMLInputElement;if('settingVolume' in input.dataset){persist();return;}const key=input.dataset.setting as 'music'|'sfx'|'voice'|'reduced'|'large'|undefined;if(key){state.settings[key]=input.checked;for(const volume of modalRoot.querySelectorAll<HTMLInputElement>('[data-setting-volume]'))volume.disabled=!state.settings[volume.dataset.settingVolume==='sfx'?'sfx':'music'];const guide=modalRoot.querySelector<HTMLButtonElement>('[data-modal="voice-guide"]');if(guide)guide.disabled=!state.settings.voice;syncSound();persist();document.body.classList.toggle('large-text',state.settings.large);document.body.classList.toggle('reduced',state.settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches);}});
// 배경 음악·효과음 크기: 막대를 움직이는 동안 바로 반영하고, 손을 떼면(change) 저장한다. 효과음 크기는 다음 효과음부터 그 비율로 난다.
modalRoot.addEventListener('input',e=>{const input=e.target as HTMLInputElement;if(!('settingVolume' in input.dataset))return;const key=VOLUME_KEY[input.dataset.settingVolume==='sfx'?'sfx':'music'],value=Math.max(0,Math.min(100,Number(input.value)||0));state.settings[key]=value;const output=input.parentElement?.querySelector('output');if(output)output.textContent=`${value}%`;if(key==='musicVolume')music.sync();else researchAudio.sync();});
document.addEventListener('keydown',e=>{if(!modalRoot.firstChild)return;if(e.key==='Escape'){closeModal();return;}if(e.key==='Tab'){const focusable=Array.from(modalRoot.querySelectorAll<HTMLElement>('button,input,select,[tabindex="0"]')).filter(x=>!x.hasAttribute('disabled'));const first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}});
function dropOn(d:{kind:string;id:string},el:HTMLElement){
 // 미션 3: 습관 그림을 길에 끌어 놓기(P05), 손에 든 습관 카드를 놓인 교실 카드에 끌어 내기(P06). 누르기도 그대로 된다.
 if(d.kind==='pair'){if(gateDrop('card-match',el.dataset.id!))return;act('card-match',el.dataset.id!);if(view.card!==d.id)view.card=d.id;cardMatch(el.dataset.id!);return;}
 if(d.kind==='play'){if(gateDrop('card-play',d.id))return;act('card-play',d.id);cardPlay(d.id);return;}
 if(d.kind==='clue'){if(gateDrop('clue',d.id))return;act('clue',d.id);if(el.dataset.action==='remove-clue'&&state.clues.length===5){view.replacement=d.id;removeClue(el.dataset.id!);}else pickClue(d.id);return;}
 if(d.kind==='relation'&&gateDrop('link-target',el.dataset.id!))return;if(d.kind==='impact'&&gateDrop('impact-domain',el.dataset.id!))return;
 act(el.dataset.action??'',el.dataset.id??'');sound();if(d.kind==='relation')linkRelation(d.id,el.dataset.id!);if(d.kind==='impact'){view.effect=d.id;linkImpact(el.dataset.id!);}if(d.kind==='final-serve')applyWithReveal(d.id);}
installDragDrop(root,{sealed,drop:dropOn});
const swipe=installSwipe(root,{epoch:()=>epoch,sealed,swipe:(kind,key)=>{if(kind==='final-window')applyWithReveal(key);}});
installFirmTap();
function viewport(){document.documentElement.style.setProperty('--app-height',`${visualViewport?.height??innerHeight}px`);document.body.classList.toggle('zoomed',(visualViewport?.scale??1)>1.01);swipe.cancel();if(state.route==='P01')placeSignals(root);}
window.addEventListener('resize',viewport);visualViewport?.addEventListener('resize',viewport);document.addEventListener('visibilitychange',()=>{if(document.hidden){const was=playback.running();stop();persist();if(was)render();}});
if(import.meta.env.PROD&&'serviceWorker' in navigator)addEventListener('load',()=>void navigator.serviceWorker.register('./sw.js').catch(()=>{/* 오프라인 캐시 없이도 앱은 동작한다. */}));
const hist=installHistory({route:()=>state.route,lastRoute:()=>state.lastRoute,canEnter:r=>canEnter(state,r),navigate,closeModal:()=>{if(modalRoot.innerHTML)closeModal();}});
viewport();derive(state);hist.boot();
render();
// 첫 누름이 소리 엔진을 여는 비용(약 200ms)을 지지 않게, 페이지를 다 읽은 뒤 한가할 때 미리 연다(멈춘 채로 열리고 첫 조작이 켠다).
// 첫 화면 그리기보다 먼저 열면 시작 버튼이 그만큼 늦게 보여서 load 뒤로 미룬다.
const warmAudio=()=>'requestIdleCallback' in window?requestIdleCallback(()=>researchAudio.warm(),{timeout:800}):setTimeout(()=>researchAudio.warm(),300);
if(document.readyState==='complete')warmAudio();else addEventListener('load',warmAudio,{once:true});
if(loaded.error)setTimeout(()=>notify(`기존 기록을 보존했어요. ${loaded.error} 새 연구는 설정의 「탐험 기록 초기화」에서 시작할 수 있어요.`),400);
