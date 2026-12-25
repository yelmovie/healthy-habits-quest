// 미션 4·5 달리기 놀이의 규칙(그림 없음). 길(Level)은 저장 기록에서 만들고, step()이 한 장면씩 움직여 일어난 일을 알려 준다.
// 악당에 닿아도 실패는 없다(잠깐 밀려날 뿐). 흔적 구간·흔적 벽·실천 단추가 학습 기록과 이어진다.
// 2026-12-24: 손소독제 공격(모든 길), 급식실의 씻는 곳·손소독제·깃발 문. 몸에 붙은 병균(stuck)은 놀이용 수이고, 두 달리기를 견주는 기록(traces)과 따로 센다.
import {DATA,SITES,CLUE_NAMES,clueArt} from '../data/game';
import {placementKey,planResult,wallsDone,type State} from '../simulation/model';

export const GROUND=300,VIEW_H=360,HERO={w:26,h:46},WALL_W=30;
const SPEED=200,JUMP=580,BOUNCE=860,GRAV=1600,HURT=1.2,KNOCK=HURT-.35;
/** 손소독제: 앞으로 닿는 거리, 뿌리는 시간, 다시 뿌리기까지. 악당은 뿌린 뒤 LEAVE초 동안 놀라며 사라진다. */
export const REACH=150,SPRAY=.4,COOL=.55,LEAVE=.9;
/** 흔적 구간 하나를 그냥 지나면 몸에 붙는 병균 수, 세면대에서 하나가 떨어지는 시간, 세면대에 닿는 거리. */
export const STICK=3,WASH=.2,SINK=36;
export interface Box{x:number;y:number;w:number;h:number}
export interface Level{
 theme:'cafeteria'|'field';width:number;start:number;goal:number;
 /** 참이면 습관 방울을 잡아야 도착문이 열린다(P07). */
 needHeld?:boolean;
 /** P02(2026-12-22): 방울을 잡으면 들지 않고 모은다(길에서 사라짐). needAll이면 다 모아야 도착문이 열린다. */
 collect?:boolean;needAll?:boolean;
 /** 길 위 장소 이름표(P02). */
 signs?:{x:number;label:string}[];
 solids:Box[];platforms:Box[];
 /** 운동장만: 밟으면 높이 튀어 오르는 트램펄린, 악당을 위에서 밟아 없애기. */
 springs:Box[];stomp?:boolean;
 foes:{x:number;min:number;max:number;speed:number}[];
 stars:{x:number;y:number}[];
 /** 비누 방패: 잡으면 잠깐 악당이 닿아도 퐁 하고 사라진다. */
 soaps:{x:number;y:number}[];
 /** 급식실만: 앞에 서 있으면 몸의 병균이 하나씩 떨어지는 세면대, 잡으면 한 번에 떨어지는 손소독제. needClean이면 몸이 깨끗해야 깃발 문이 열린다. */
 sinks:{x:number}[];gels:{x:number;y:number}[];needClean?:boolean;
 /** 점프해서 잡는 방울. photo는 단서 사진(P02). */
 items:{id:string;x:number;y:number;label:string;photo?:string}[];
 /** 지나가면 흔적이 묻는 구간. safe면 바꾼 습관이 막아 준다(P08 B 달리기). */
 zones:{id:string;x:number;label:string;safe:boolean;/** 이 상황을 막는 습관(그림 고르기용). */habit:string}[];
 /** 알맞은 습관을 들고 부딪혀야 사라지는 흔적 벽(P09). */
 walls:{id:string;x:number;label:string;open:boolean;/** 그 장소에서 생긴 일의 그림. */habit:string}[];
 /** 차례로 밟는 실천 단추(P10). group이 계획 하나다. */
 pads:{id:string;group:string;x:number;y:number;label:string;hit:boolean;icon?:string}[];
}
export interface Input{left:boolean;right:boolean;jump:boolean;fire?:boolean}
export type Ev={type:'jump'|'bump'|'stomp'|'spring'|'land'|'soap'|'star'|'item'|'zone'|'wall'|'pad'|'station'|'goal'|'spray'|'hit'|'wash'|'gel'|'clean';id:string;safe?:boolean};
export interface World{
 level:Level;time:number;done:boolean;held:string;wallAt:number;traces:number;shield:number;coyote:number;buffer:number;pressed:boolean;cut:boolean;soaps:boolean[];
 stuck:number;wash:number;spray:number;cool:number;fired:boolean;gels:boolean[];
 hero:{x:number;y:number;vx:number;vy:number;ground:boolean;face:1|-1;hurt:number};
 foes:{x:number;y:number;w:number;h:number;min:number;max:number;speed:number;dir:1|-1;out:boolean;hitAt:number}[];
 stars:boolean[];zones:boolean[];
}
export function createWorld(level:Level,held=''):World{
 return {level,time:0,done:false,held,wallAt:0,traces:0,shield:0,coyote:0,buffer:0,pressed:false,cut:false,soaps:level.soaps.map(()=>false),stuck:0,wash:0,spray:0,cool:0,fired:false,gels:level.gels.map(()=>false),hero:{x:level.start,y:GROUND-HERO.h,vx:0,vy:0,ground:true,face:1,hurt:0},
  foes:level.foes.map(f=>({...f,y:GROUND-44,w:34,h:44,dir:1,out:false,hitAt:0})),stars:level.stars.map(()=>false),zones:level.zones.map(()=>false)};
}
const near=(w:World,x:number,y:number,r:number)=>Math.hypot(w.hero.x+HERO.w/2-x,w.hero.y+HERO.h/2-y)<r;
export function step(w:World,inp:Input,elapsed:number):Ev[]{
 const ev:Ev[]=[],L=w.level,h=w.hero,dt=Math.min(elapsed,.034);w.time+=dt;
 if(h.hurt>0)h.hurt-=dt;
 const dir=(inp.right?1:0)-(inp.left?1:0);
 if(h.hurt<=KNOCK){h.vx=dir*SPEED;if(dir)h.face=dir as 1|-1;}
 // 점프 손맛: 조금 일찍 눌러도(0.13초), 발판 끝을 막 벗어나도(0.1초) 뛴다. 짧게 누르면 낮게 뛴다.
 if(inp.jump&&!w.pressed)w.buffer=.13;w.pressed=inp.jump;w.buffer-=dt;w.coyote=h.ground?.1:w.coyote-dt;w.shield=Math.max(0,w.shield-dt);
 // 손소독제 공격: 누를 때마다 한 번. 앞에 악당이 없고 바로 뒤에 있으면 그쪽으로 돌아서 뿌린다.
 w.cool=Math.max(0,w.cool-dt);w.spray=Math.max(0,w.spray-dt);
 const cx=h.x+HERO.w/2,gap=(f:World['foes'][number],face:number)=>(f.x+f.w/2-cx)*face,level=(f:World['foes'][number])=>!f.out&&f.y<h.y+HERO.h+16&&f.y+f.h>h.y-16;
 if(inp.fire&&!w.fired&&w.cool<=0){
  if(!w.foes.some(f=>level(f)&&gap(f,h.face)>-10&&gap(f,h.face)<REACH)&&w.foes.some(f=>level(f)&&gap(f,-h.face)>0&&gap(f,-h.face)<REACH))h.face=-h.face as 1|-1;
  w.cool=COOL;w.spray=SPRAY;ev.push({type:'spray',id:''});
 }
 w.fired=!!inp.fire;
 if(w.spray>0)for(const f of w.foes)if(level(f)&&gap(f,h.face)>-10&&gap(f,h.face)<REACH){f.out=true;f.hitAt=w.time;ev.push({type:'hit',id:''});}
 const air=!h.ground;
 if(w.buffer>0&&w.coyote>0){h.vy=-JUMP;h.ground=false;w.buffer=0;w.coyote=0;w.cut=true;ev.push({type:'jump',id:''});}
 else if(w.cut&&!inp.jump&&h.vy<-220)h.vy=-220; // 낮게 뛰기는 스스로 뛴 점프에만. 트램펄린·밟기 튀어 오름은 깎지 않는다
 h.vy=Math.min(h.vy+GRAV*dt,900);
 const px=h.x,py=h.y;let nx=Math.max(0,Math.min(L.width-HERO.w,h.x+h.vx*dt));
 const blocks:(Box&{wall?:string})[]=[...L.solids,...L.walls.filter(x=>!x.open).map(x=>({x:x.x,y:0,w:WALL_W,h:GROUND,wall:x.id}))];
 const shut=()=>!!(L.needHeld&&!w.held||L.needAll&&L.items.length||L.needClean&&w.stuck>0);
 if(shut())blocks.push({x:L.goal,y:0,w:WALL_W,h:GROUND,wall:'goal'});
 for(const b of blocks)if(nx<b.x+b.w&&nx+HERO.w>b.x&&h.y<b.y+b.h&&h.y+HERO.h>b.y){
  nx=px+HERO.w<=b.x+1?b.x-HERO.w:px>=b.x+b.w-1?b.x+b.w:nx;
  // 악당에게 부딪혀 밀리는 동안(아이가 움직일 수 없는 동안) 닿은 것은 달려가 부딪힌 것이 아니다.
  if(b.wall&&h.hurt<=KNOCK&&w.time>=w.wallAt){w.wallAt=w.time+1.2;ev.push({type:'wall',id:b.wall});}
 }
 h.x=nx;
 let ny=h.y+h.vy*dt,floor=GROUND;h.ground=false;
 if(h.vy>=0)for(const b of [...L.solids,...L.platforms])if(h.x<b.x+b.w&&h.x+HERO.w>b.x&&py+HERO.h<=b.y+.5&&ny+HERO.h>=b.y)floor=Math.min(floor,b.y);
 if(h.vy>=0&&ny+HERO.h>=floor){ny=floor-HERO.h;h.vy=0;h.ground=true;if(air)ev.push({type:'land',id:''});}
 h.y=ny;
 if(air&&h.ground&&floor===GROUND)for(const s of L.springs)if(h.x+HERO.w/2>s.x&&h.x+HERO.w/2<s.x+s.w){h.vy=-BOUNCE;h.ground=false;w.cut=false;ev.push({type:'spring',id:''});}
 for(const f of w.foes){
  if(f.out)continue;
  f.x+=f.dir*f.speed*dt;if(f.x<=f.min){f.x=f.min;f.dir=1;}if(f.x>=f.max){f.x=f.max;f.dir=-1;}
  const touch=h.x<f.x+f.w-4&&h.x+HERO.w>f.x+4&&h.y+HERO.h>f.y+4;
  if(L.stomp&&touch&&h.vy>0&&py+HERO.h<=f.y+14){f.out=true;h.vy=-430;h.ground=false;w.cut=false;ev.push({type:'stomp',id:''});continue;}
  if(w.shield>0&&touch){f.out=true;ev.push({type:'stomp',id:''});continue;}
  if(h.hurt<=0&&h.x<f.x+f.w-7&&h.x+HERO.w>f.x+7&&h.y+HERO.h>f.y+8){h.hurt=HURT;h.vx=(h.x+HERO.w/2<f.x+f.w/2?-1:1)*230;h.vy=-320;h.ground=false;ev.push({type:'bump',id:''});}
 }
 L.stars.forEach((s,i)=>{if(!w.stars[i]&&near(w,s.x,s.y,30)){w.stars[i]=true;ev.push({type:'star',id:String(i)});}});
 L.soaps.forEach((s,i)=>{if(!w.soaps[i]&&near(w,s.x,s.y,30)){w.soaps[i]=true;w.shield=7;ev.push({type:'soap',id:''});}});
 for(const [i,it] of L.items.entries())if(h.vy<0&&w.held!==it.id&&near(w,it.x,it.y,40)){if(L.collect)L.items.splice(i,1);else w.held=it.id;ev.push({type:'item',id:it.id});break;}
 const before=px+HERO.w/2,now=h.x+HERO.w/2;
 L.zones.forEach((z,i)=>{if(!w.zones[i]&&before<z.x&&now>=z.x){w.zones[i]=true;if(!z.safe){w.traces++;w.stuck+=L.needClean?STICK:0;}ev.push({type:'zone',id:z.id,safe:z.safe});}});
 // 씻기: 세면대 앞 땅에 있는 동안 하나씩 떨어진다. 손소독제 병은 잡는 순간 모두 떨어진다.
 if(w.stuck>0&&h.ground&&L.sinks.some(s=>Math.abs(s.x-now)<SINK)){w.wash+=dt;if(w.wash>=WASH){w.wash=0;w.stuck--;ev.push({type:'wash',id:String(w.stuck)});if(!w.stuck)ev.push({type:'clean',id:'sink'});}}else w.wash=0;
 L.gels.forEach((g,i)=>{if(!w.gels[i]&&near(w,g.x,g.y,34)){w.gels[i]=true;const had=w.stuck;w.stuck=0;ev.push({type:'gel',id:String(had)});if(had)ev.push({type:'clean',id:'gel'});}});
 const pad=L.pads.find(p=>!p.hit);
 if(pad&&near(w,pad.x,pad.y,40)){pad.hit=true;ev.push({type:'pad',id:pad.id});if(!L.pads.some(p=>p.group===pad.group&&!p.hit)){ev.push({type:'station',id:pad.group});
  // P08 B 달리기(2026-12-22): 습관 단추를 밟아 습관을 실천해야 그 흔적 구간이 막힌다(실천하지 않으면 A와 똑같이 묻는다).
  // 이미 지나친 뒤 돌아와 밟았으면 그 자리를 다시 열어, 한 번 더 지날 때 지킨 것으로 센다.
  if(pad.group.startsWith('habit:'))L.zones.forEach((z,i)=>{if(z.id===pad.group.slice(6)){z.safe=true;if(w.zones[i]){w.zones[i]=false;w.traces--;}}});}}
 if(!w.done&&h.x+HERO.w>=L.goal&&!shut()){w.done=true;ev.push({type:'goal',id:''});}
 return ev;
}

// ---------- 길 만들기 ----------
export const HABIT_SHORT:Record<string,string>=Object.fromEntries(DATA.p07.actionPool.map(a=>[a.id,a.name]));
/** 급식실 흔적 구간 이름(DATA.p07.events 순서). */
export const EVENT_LABELS:Record<string,string>={'before-meal':'안 씻은 손',cough:'안 가린 기침','after-window':'닫힌 창문',drink:'같이 쓰는 컵',serve:'함께 떠먹기'};
const PAD_PLAN:Record<string,[string,number][]>={ // [단추 이름, 땅에서의 높이]
 ventilation:[['창문 손잡이',210]],washHands:[['손바닥',20],['손등',20],['손가락 사이',20]],coughEtiquette:[['옷소매',70]],portionFood:[['덜기 집게',104],['내 접시',20]],personalItems:[['내 물병',70]],
};
const table=(x:number):Box=>({x,y:GROUND-34,w:90,h:34});
const plat=(x:number,up=84,w=110):Box=>({x,y:GROUND-up,w,h:14});
const spring=(x:number):Box=>({x,y:GROUND-12,w:64,h:12});
const starRow=(x:number,y:number,n=3)=>Array.from({length:n},(_,i)=>({x:x+i*34,y}));
const habits=()=>DATA.p07.actionPool.map(a=>a.id);
const empty=(theme:Level['theme'],width:number,goal:number):Level=>({theme,width,start:40,goal,solids:[],platforms:[],springs:[],foes:[],stars:[],soaps:[],sinks:[],gels:[],items:[],zones:[],walls:[],pads:[]});
/** 지금 기록으로 달릴 길. 달리기 화면이 아니면(끝낸 기록·마무리 화면) null. */
export function levelFor(s:State):Level|null{
 // 미션 1 현장 단서 달리기(2026-12-22): 세 장소를 달리며 점프로 단서 방울 여덟 개를 모은다. 고르기는 달린 뒤 단서함에 끌어 넣으며 한다.
 if(s.route==='P02'){
  if(s.completed.includes('P02')||s.clues.length)return null;
  const L=empty('cafeteria',3160,3040);L.collect=true;L.needAll=true;L.signs=SITES.map((site,k)=>({x:k*1000+160,label:site.name}));
  SITES.forEach((site,k)=>{const base=k*1000;
   DATA.clues.filter(c=>c.site===site.id).forEach((c,i)=>L.items.push({id:c.id,x:base+330+i*230,y:GROUND-(i%2?138:106),label:CLUE_NAMES[c.id],photo:clueArt(c.id)}));
   L.platforms.push(plat(base+500,70,90));L.foes.push({x:base+880,min:base+870,max:base+960,speed:45+k*8});L.stars.push(...starRow(base+140,GROUND-90,2));
  });
  return L;
 }
 if(s.route==='P07'){
  if(s.evidence.includes('E4'))return null;
  const L=empty('cafeteria',1560,1430);L.needHeld=true;
  L.items=habits().map((id,i)=>({id,x:360+i*190,y:GROUND-(i%2?138:106),label:HABIT_SHORT[id]}));
  L.platforms=[plat(230,70,90)];L.stars=[...starRow(236,GROUND-100,2),...starRow(1250,GROUND-60)];L.foes=[{x:1180,min:1180,max:1330,speed:55}];
  return L;
 }
 if(s.route==='P08'){
  const a=DATA.p07.actionPool.find(x=>x.id===s.experiment.action);
  if(!a||s.experiment.tick>=5)return null;
  const runB=s.experiment.tick>=2.5,L=empty('cafeteria',3520,3380);
  // 2026-12-24: 씻는 곳. 길 가운데 세면대 둘과 손소독제 둘, 그리고 깃발 문 바로 앞 세면대(문에 막히면 그 자리에서 씻게 된다).
  L.needClean=true;L.sinks=[{x:700},{x:1860},{x:L.goal-34}];
  DATA.p07.events.forEach((e,i)=>{
   const x=560+i*580,tx=x-330+(i%2)*40;L.zones.push({id:e.id,x,label:EVENT_LABELS[e.id],safe:false,habit:DATA.p07.actionPool.find(x=>x.differenceEvent===e.id)!.id});
   // B 달리기: 바꾼 습관의 구간 앞 탁자 위에 습관 단추 하나. 밟아야(실천해야) 그 구간이 막힌다.
   if(runB&&e.id===a.differenceEvent)L.pads.push({id:`habit:${e.id}:0`,group:`habit:${e.id}`,x:tx+45,y:GROUND-60,label:HABIT_SHORT[a.id],hit:false,icon:a.id});
   L.solids.push(table(tx));L.foes.push({x:x-210,min:x-210,max:x-80,speed:50+i*8});
   if(i%2){L.platforms.push(plat(x+110,86));L.gels.push({x:x+165,y:GROUND-150});}
   if(!(runB&&e.id===a.differenceEvent&&!(i%2)))L.stars.push(...(i%2?starRow(x+125,GROUND-118):starRow(x-320+(i%2)*40+12,GROUND-70)));
  });
  return L;
 }
// 운동장 방울 자리: 높은 방울(2·4번째)은 트램펄린 가운데보다 조금 앞(달리며 튀어도, 제자리에서 튀어도 닿는 곳).
// 두 트램펄린은 한 번 튄 거리(약 214)보다 멀리 두어, 연달아 튀다 엉뚱한 방울을 잡지 않게 한다.
const BUBBLE_X=[330,440,560,720,830];
 if(s.route==='P09'){
  if(wallsDone(s))return null;
  const L=empty('field',3480,3330);L.stomp=true;const resolved=planResult(s.strategy.placements).resolved,ids=habits();
  SITES.forEach((site,k)=>{
   const base=k*1050;
   L.items.push(...ids.map((_,i)=>{const id=ids[(i+k*2)%ids.length];return {id,x:base+BUBBLE_X[i],y:GROUND-(i%2?215:106),label:HABIT_SHORT[id]};}));
   L.walls.push({id:site.id,x:base+990,label:site.name,open:resolved.includes(site.id),habit:(DATA.p09.requiredActions as Record<string,string[]>)[site.id][0]});
   L.springs.push(spring(base+378),spring(base+658));
   L.foes.push({x:base+110,min:base+110,max:base+200,speed:55+k*10},{x:base+890,min:base+890,max:base+955,speed:70});L.stars.push(...starRow(base+90,GROUND-120,2),...starRow(base+600,GROUND-150,2));if(k===1)L.soaps.push({x:base+775,y:GROUND-190});
  });
  const cleared=L.walls.findIndex(x=>!x.open);L.start=cleared<0?L.walls[2].x+60:cleared?L.walls[cleared-1].x+60:40;
  return L;
 }
 if(s.route==='P10'&&s.final.phase==='apply'){
  const plan=s.strategy.placements,L=empty('field',520+plan.length*760,1e9);L.stomp=true;
  plan.forEach((p,i)=>{
   const x=460+i*760,key=placementKey(p),done=s.final.applied.includes(key);
   (PAD_PLAN[p.actionId]??[['실천',20]]).forEach(([label,up],n)=>L.pads.push({id:`${key}:${n}`,group:key,x:x+n*96,y:GROUND-up,label,hit:done,icon:p.actionId}));
   if(p.actionId==='portionFood')L.platforms.push(plat(x-56,60,110));
   if(p.actionId==='ventilation')L.springs.push(spring(x-62)); // 단추는 트램펄린 가운데보다 조금 앞: 달리며 튀어도 닿는다
   L.foes.push({x:x-300,min:x-300,max:x-215,speed:60});L.stars.push(...starRow(x-300,GROUND-110,2));
  });
  const next=L.pads.find(p=>!p.hit);L.start=next?Math.max(40,next.x-380):40;
  return L;
 }
 return null;
}
