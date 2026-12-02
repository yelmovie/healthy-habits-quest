import { DATA, LABS } from '../data/game';
import { normalizeMapHits } from '../map-encounter-progress.js';
export type Route = 'C00'|'C01'|`P${string}`;
export interface Placement { actionId:string; site:string }
export interface State {
 version:1; contentVersion:string; route:Route; lastRoute:Route;
 settings:{music:boolean;sfx:boolean;musicVolume:number;sfxVolume:number;voice:boolean;reduced:boolean;large:boolean};
 found:string[]; clues:string[]; relations:Record<string,string>; impacts:Record<string,string>;
 timeline:{tick:number;source:string;intervention:number|null;tried:number[]};
 labs:{active:string;done:string[];values:Record<string,number>;synthesis:string[]};
 experiment:{action:string;prediction:string;tick:number;pinned:string;explanation:string;baselineSeen:boolean;reflection?:string};
 strategy:{asked:string[];placements:Placement[];simulated:boolean};
 final:{phase:'report'|'apply'|'restored'|'ending'|'certificate';applied:string[];hands:string[];coreClaimed:boolean};
 restoration:Record<string,number>; mapHits:Record<string,number>; completed:string[]; evidence:string[];
 /** 성취 기록(2026-12-01 추가 키). log: 이 기록에서 시작한 활동의 틀린 횟수·가장 높은 도움 단계(1~3). again: 다시 하기에서 도움 2단계 안으로 해낸 활동. */
 achievement:{log:Record<string,{tries:number;hints:number}>;again:string[]};
 /** 구역마다 해 보기 전에 고른 예상(2026-12-02 추가 키, 채점하지 않음). 활동 번호 → 보기 id. */
 predictions:Record<string,string>;
}
/** 배경 음악 크기 기본값(%). 30%가 스위치를 나누기 전의 고정 크기(0.3)와 같다. */
export const MUSIC_VOLUME=30;
/** 효과음 크기 기본값(%). 100%가 3차 전에 나던 효과음 크기 그대로다(각 소리의 gain에 곱한다). */
export const SFX_VOLUME=100;
// 예상 보기 id(ui/predict.ts와 같은 값). 저장을 읽을 때 모르는 값은 버린다.
const PREDICT_OPTIONS:Record<string,string[]>={P01:['crowd','empty','unsure'],P04:['me','all','unsure'],P05:['early','late','same'],P09:['one','each','unsure']};
export const fresh = ():State => ({version:1,contentVersion:DATA.contentVersion,route:'C00',lastRoute:'C01',settings:{music:true,sfx:true,musicVolume:MUSIC_VOLUME,sfxVolume:SFX_VOLUME,voice:true,reduced:false,large:false},found:[],clues:[],relations:{},impacts:{},timeline:{tick:5,source:'',intervention:null,tried:[]},labs:{active:'contact',done:[],values:{},synthesis:[]},experiment:{action:'',prediction:'',tick:0,pinned:'',explanation:'',baselineSeen:false,reflection:''},strategy:{asked:[],placements:[],simulated:false},final:{phase:'report',applied:[],hands:[],coreClaimed:false},restoration:{},mapHits:{},completed:[],evidence:[],achievement:{log:{},again:[]},predictions:{}});
export function contactAt(tick:number,intervention:number|null=null): Set<string> {
 const trace = new Set(DATA.p05.initialTrace);
 const events:({tick:number;id:string;from?:string;to?:string;wash?:boolean})[] = DATA.p05.events.map(e=>({...e}));
 if(intervention!==null) events.push({id:'wash',tick:intervention,wash:true});
 for(const e of events.sort((a,b)=>a.tick-b.tick||a.id.localeCompare(b.id))){if(e.tick>tick)break;if(e.wash)trace.delete('studentA');else if(e.from&&e.to&&trace.has(e.from))trace.add(e.to);}
 return trace;
}
export const EARLY_WASH=1.5;
export function timingCompared(s:State){return s.timeline.tried.includes(EARLY_WASH)&&s.timeline.tried.length>=2;}
export function tryIntervention(s:State,tick:number){if(!DATA.p05.intervention.allowedTicks.includes(tick))return;s.timeline.intervention=tick;s.timeline.tick=5;if(!s.timeline.tried.includes(tick))s.timeline.tried.push(tick);}
export function branches(s:State) { return DATA.p03.acceptedBranches.filter(b=>b.requiresAll.every(([from,to])=>s.relations[from]===to)).length; }
export function planCost(p:Placement[]) { return p.reduce((sum,p)=>sum+(DATA.p09.actions.find(a=>a.id===p.actionId)?.cost??99),0); }
export const placementKey=(p:Placement)=>`${p.site}:${p.actionId}`;
export function validPlacement(p:Placement){return DATA.p09.actions.some(a=>a.id===p.actionId&&(a.sites as string[]).includes(p.site));}
export function planResult(p:Placement[]) {
 const keys=p.map(placementKey);const valid=keys.length===new Set(keys).size&&p.every(validPlacement)&&planCost(p)<=DATA.p09.energyBudget;
 // 교실은 환기나 기침 예절 가운데 하나만 놓아도 인정한다(둘 다 교실 단서와 이어지고, 에너지 5로는 둘을 함께 놓을 수 없다).
 const has=(site:string,actionId:string)=>p.some(p=>p.site===site&&p.actionId===actionId),alt:Record<string,string[]>=DATA.p09.alternativeActions;
 const resolved=Object.entries(DATA.p09.requiredActions).filter(([site,actions])=>actions.every(a=>has(site,a))||(alt[site]??[]).some(a=>has(site,a))).map(([site])=>site);
 return {valid,resolved,success:valid&&resolved.length===3};
}
export function addPlacement(s:State,p:Placement):'ok'|'duplicate'|'wrong-site'|'budget' {
 if(!validPlacement(p))return 'wrong-site';if(s.strategy.placements.some(x=>placementKey(x)===placementKey(p)))return 'duplicate';
 if(planCost([...s.strategy.placements,p])>5)return 'budget';s.strategy.placements.push(p);s.strategy.simulated=false;return 'ok';
}
export const nextPlacement=(s:State)=>s.strategy.placements.find(p=>!s.final.applied.includes(placementKey(p)));
// 화면에 보이던 계획만 적용한다. 연속 탭이 다음 계획까지 적용하지 않게 key를 대조한다.
export function applyPlacement(s:State,key:string):boolean {const p=nextPlacement(s);if(!p||placementKey(p)!==key)return false;s.final.applied.push(key);s.final.hands=[];return true;}
export function derive(s:State):State {
 const done:string[]=[]; const pass=(id:string,ok:boolean)=>{if(ok)done.push(id);return ok;};
 const one=pass('P01',DATA.p01.requiredSites.every(x=>s.found.includes(x)));
 const two=pass('P02',one&&s.clues.length===5&&DATA.p02.requiredClues.every(x=>s.clues.includes(x)));
 const three=pass('P03',two&&branches(s)>=2);
 const four=pass('P04',three&&DATA.p04.links.every(x=>s.impacts[x.domain]===x.id));
 // 손 씻는 때를 두 번 이상 넣어 보고, 그중 가장 이른 때를 확인해야 비교했다고 본다.
 const five=pass('P05',four&&s.timeline.source==='book'&&timingCompared(s));
 const six=pass('P06',five&&LABS.every(x=>s.labs.done.includes(x.id))&&['coughEtiquette','ventilation'].every(x=>s.labs.synthesis.includes(x)));
 const action=DATA.p07.actionPool.find(a=>a.id===s.experiment.action);
 const seven=pass('P07',six&&!!action&&['fewer','same','unsure'].includes(s.experiment.prediction)&&s.experiment.baselineSeen);
 const eight=pass('P08',seven&&!!action&&s.experiment.pinned===action.differenceEvent&&s.experiment.explanation===action.metric&&(s.experiment.reflection===undefined||['matched','different','unsure'].includes(s.experiment.reflection)));
 const nine=pass('P09',eight&&s.strategy.simulated&&planResult(s.strategy.placements).success);
 const ten=pass('P10',nine&&s.strategy.placements.every(p=>s.final.applied.includes(placementKey(p))));
 s.completed=done;s.evidence=[two?'E1':'',four?'E2':'',six?'E3':'',eight?'E4':'',nine?'E5':''].filter(Boolean);
 if(ten){s.final.coreClaimed=true;if(s.final.phase==='apply'||s.final.phase==='report')s.final.phase='restored';}
 return s;
}
const uniq=(v:unknown,allowed:string[],max=100):string[]=>Array.isArray(v)?[...new Set(v.filter((x):x is string=>typeof x==='string'&&allowed.includes(x)))].slice(0,max):[];
const record=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};
const num=(v:unknown,min:number,max:number,def:number)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):def;
const str=(v:unknown,allowed:string[],def='')=>typeof v==='string'&&allowed.includes(v)?v:def;
/** 「소리 피드백」 하나(sound)만 있던 저장과 점검 스크립트의 설정도 받는다. */
export type SettingsInput=Partial<State['settings']>&{sound?:boolean};
/** 설정 읽기. 배경 음악·효과음 값이 없으면 예전 sound에서 이어받는다: 꺼짐이면 둘 다 꺼짐, 켜짐이거나 값이 없으면 둘 다 켜짐.
 * 목소리 값이 없는 저장(3차 전)은 그때의 효과음 스위치를 따른다(그때까지 안내 목소리가 효과음 스위치를 따랐다). 효과음 크기가 없으면 기본값. */
export function readSettings(input:unknown):State['settings'] {
 const r=record(input),on=(v:unknown)=>typeof v==='boolean'?v:r.sound!==false,sfx=on(r.sfx);
 return {music:on(r.music),sfx,musicVolume:num(r.musicVolume,0,100,MUSIC_VOLUME),sfxVolume:num(r.sfxVolume,0,100,SFX_VOLUME),voice:typeof r.voice==='boolean'?r.voice:sfx,reduced:r.reduced===true,large:r.large===true};
}
export function sanitize(input:unknown):State {
 const r=record(input);if(r.version!==1||r.contentVersion!==DATA.contentVersion)throw new Error('이전 형식의 기록이 있어요. 새 연구를 시작하거나 원래 버전에서 확인해 주세요.');
 const s=fresh(),tl=record(r.timeline),labs=record(r.labs),ex=record(r.experiment),st=record(r.strategy),fin=record(r.final);
 s.settings=readSettings(r.settings);
 s.found=uniq(r.found,DATA.p01.requiredSites);s.clues=uniq(r.clues,DATA.clues.map(c=>c.id),5);
 for(const [a,b]of Object.entries(record(r.relations)))if(DATA.p03.sourceNodes.includes(a)&&['contact','shared-environment','respiratory','meal'].includes(String(b)))s.relations[a]=String(b);
 for(const [a,b]of Object.entries(record(r.impacts)))if(DATA.p04.links.some(x=>x.domain===a&&x.id===b))s.impacts[a]=String(b);
 s.timeline={tick:num(tl.tick,0,5,5),source:str(tl.source,DATA.p05.nodes),intervention:typeof tl.intervention==='number'&&DATA.p05.intervention.allowedTicks.includes(tl.intervention)?tl.intervention:null,tried:Array.isArray(tl.tried)?[...new Set(tl.tried.filter((x):x is number=>typeof x==='number'&&DATA.p05.intervention.allowedTicks.includes(x)))]:[]};
 // 비교 기록이 생기기 전 저장은 이른 손 씻기를 고른 기록이 곧 완료 기록이었으므로 그대로 인정한다.
 if(!Array.isArray(tl.tried)&&s.timeline.intervention===EARLY_WASH)s.timeline.tried=[...DATA.p05.intervention.allowedTicks];
 s.labs.active=str(labs.active,[...LABS.map(l=>l.id),'synthesis'],'contact');
 s.labs.done=uniq(labs.done,LABS.map(l=>l.id));for(const [a,b]of Object.entries(record(labs.values)))if(['droplet','air','water','saliva'].includes(a))s.labs.values[a]=num(b,0,1,0);
 s.labs.synthesis=uniq(labs.synthesis,['coughEtiquette','ventilation','washHands']);
 const action=DATA.p07.actionPool.find(a=>a.id===ex.action);s.experiment={action:action?.id??'',prediction:str(ex.prediction,['fewer','same','unsure']),tick:num(ex.tick,0,5,0),pinned:str(ex.pinned,DATA.p07.events.map(e=>e.id)),explanation:str(ex.explanation,DATA.p07.actionPool.map(a=>a.metric)),baselineSeen:ex.baselineSeen===true};
 // 이전에 완료한 비교 기록은 보존한다. 새 탐구는 예측 돌아보기에 정답 없이 답한다.
 if(ex.reflection!==undefined||!action||s.experiment.pinned!==action.differenceEvent||s.experiment.explanation!==action.metric)s.experiment.reflection=str(ex.reflection,['matched','different','unsure']);
 s.strategy.asked=uniq(st.asked,DATA.p09.questions.map(q=>q.id),3);
 if(Array.isArray(st.placements))for(const entry of st.placements.slice(0,20)){const p=record(entry);addPlacement(s,{actionId:String(p.actionId),site:String(p.site)});}
 s.strategy.simulated=st.simulated===true;
 s.final.applied=uniq(fin.applied,s.strategy.placements.map(placementKey));s.final.hands=uniq(fin.hands,['palm','back','fingers']);
 s.final.phase=str(fin.phase,['report','apply','restored','ending','certificate'],'report') as State['final']['phase'];
 const pending=nextPlacement(s);
 // A save from the previous hand-washing reveal can already contain all three zones.
 if(s.final.phase==='apply'&&pending?.actionId==='washHands'&&s.final.hands.length===3)applyPlacement(s,placementKey(pending));
 derive(s);
 s.restoration=Object.fromEntries(Object.entries(record(r.restoration)).filter(([k,v])=>s.evidence.includes(k)&&Number.isInteger(v)&&Number(v)>=0&&Number(v)<=2).map(([k,v])=>[k,Number(v)]));
 const ach=record(r.achievement),pageIds=DATA.pages.map(p=>p.id);
 for(const [id,v]of Object.entries(record(ach.log)))if(pageIds.includes(id)){const e=record(v);s.achievement.log[id]={tries:Math.round(num(e.tries,0,999,0)),hints:Math.round(num(e.hints,0,3,0))};}
 s.achievement.again=uniq(ach.again,pageIds);
 for(const [id,v]of Object.entries(record(r.predictions)))if(PREDICT_OPTIONS[id]?.includes(String(v)))s.predictions[id]=String(v);
 s.mapHits=normalizeMapHits(r.mapHits,DATA.stages.flatMap((stage,i)=>s.completed.includes(stage.pages[1])?[String(i)]:[]));
 if(!s.completed.includes('P10')&&['restored','ending','certificate'].includes(s.final.phase))s.final.phase='apply';
 const route=str(r.route,['C00','C01',...DATA.pages.map(p=>p.id)],'C00') as Route;
 s.lastRoute=str(r.lastRoute,['C01',...DATA.pages.map(p=>p.id)],'C01') as Route;
 s.route=canEnter(s,route)?route:'C01';if(!canEnter(s,s.lastRoute))s.lastRoute='C01';return s;
}
export function canEnter(s:State,route:Route){if(route==='C00'||route==='C01')return true;const i=DATA.pages.findIndex(p=>p.id===route);return i===0||(i>0&&s.completed.includes(DATA.pages[i-1].id));}
export function fixtureFor(stage:number,settings:SettingsInput):State {
 const s=fresh();s.settings=readSettings(settings);if(stage>1){s.found=[...DATA.p01.requiredSites];s.clues=[...DATA.p02.requiredClues];}
 if(stage>2){for(const b of DATA.p03.acceptedBranches)for(const [from,to]of b.requiresAll)s.relations[from]=to;for(const x of DATA.p04.links)s.impacts[x.domain]=x.id;}
 if(stage>3){s.timeline.source='book';s.timeline.intervention=1.5;s.timeline.tried=[4.5,1.5];s.labs.done=LABS.map(x=>x.id);s.labs.values={droplet:1,air:1,water:1,saliva:1};s.labs.synthesis=['coughEtiquette','ventilation'];}
 if(stage>4){s.experiment={action:'washHands',prediction:'fewer',tick:5,pinned:'before-meal',explanation:'hand-object-contact',baselineSeen:true,reflection:'matched'};}
 s.route=DATA.stages[stage-1].pages[0] as Route;s.lastRoute=s.route;return derive(s);
}

// ---------- 성취 기록 ----------
export type Level='solo'|'helped'|'done'|'going';
/** 활동에 처음 들어올 때 기록 칸을 만든다. 이미 끝낸 활동이나 이 기능 전에 시작한 활동은 만들지 않는다(없는 사실을 지어내지 않음). */
export function noteStart(s:State,page:string){if(/^P\d\d$/.test(page)&&!s.completed.includes(page)&&!s.achievement.log[page])s.achievement.log[page]={tries:0,hints:0};}
/** 틀릴 때마다: 횟수 +1, 그때 받은 도움 단계 가운데 가장 높은 것. 기록 칸이 있고 아직 못 끝낸 활동만. */
export function noteMiss(s:State,page:string,step:number){const e=s.achievement.log[page];if(!e||s.completed.includes(page))return;e.tries=Math.min(e.tries+1,999);e.hints=Math.max(e.hints,Math.min(3,step));}
/** 성취기준 하나에 묶인 활동을 모아 단계를 계산한다(저장하지 않는다).
 * 미완료 있음 → going / 기록 없는 완료가 섞임 → done / 모두 도움 2단계 안(또는 다시 하기로 해냄) → solo / 그 밖 → helped. */
export function standardLevel(s:State,code:string):Level{
 const pages=DATA.pages.filter(p=>(p.standards as string[]).includes(code)).map(p=>p.id);
 if(pages.some(p=>!s.completed.includes(p)))return 'going';
 const solo=(p:string)=>s.achievement.again.includes(p)||(s.achievement.log[p]?.hints??9)<=2;
 if(pages.some(p=>!s.achievement.log[p]&&!s.achievement.again.includes(p)))return 'done';
 return pages.every(solo)?'solo':'helped';
}
