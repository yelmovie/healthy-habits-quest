import {mapKeyDirection} from '../map-controls.js';
import Phaser from 'phaser';
import { mountMapEncounters,type MapReaction,type MapEncounterSound } from '../map-encounters.js';
import { encounterLook,encounterStage } from '../map-encounter-theme.js';
import {schoolBuildingPatch,schoolFogSpots,SCHOOL_PARTY,SCHOOL_PROPS} from './school-restoration';
import { asset } from '../data/game';
import { isTap } from '../ui/pointer-input';
import { MAP_SIZE, MONUMENT, NODES, PLACES, START_NODE, TRACE_SPOTS, type Point, nearestOnRoad, placeAt, placeHit, pointAlong, routeBetween, routeLength, step } from './school-map';

export interface MapOptions {
 start:Point|null;overview:boolean;reduced:boolean;signal?:AbortSignal;
 /** 미션 번호(0부터)별 입장 가능 여부와, 지금 해야 할 미션 번호(없으면 -1). */
 open:boolean[];next:number;done:boolean[];newly:number[];newEncounter:number|null;celebration:boolean;
 mapHits:Record<string,number>;encountersEnabled:boolean;onEncounterSave:(patch:Record<string,number>,leaving:()=>boolean)=>void;encounterSpeaking:(text:string)=>boolean;onEncounterSound:(kind:MapEncounterSound,hits:number)=>void;
 /** 주인공이 실제로 걷는 동안 STEP_EVERY ms마다 한 번. 멈추거나 벽에 막혀 제자리면 부르지 않는다. */
 onStep?:()=>void;
 /** 성취 카드가 열릴 차례를 기다리는 동안 참. 악당과 전체 격퇴 파이널이 카드 뒤로 밀린다. */
 encounterHold:()=>boolean;
 /** 성취 카드를 다 모았으면 참: 지도에 탐정단 기념탑을 세운다. */
 decorated:boolean;
 /** 형광 손전등(light)으로 손자국을 비추거나 돋보기(lens)로 발자국 길을 따라갔을 때. first는 이번에 처음 드러난 것인지. */
 onTrace?:(tool:'light'|'lens',first:boolean,place:number)=>void;
 onSelect:(stage:number)=>void;onMove:(p:Point)=>void;onView:(mode:'follow'|'free'|'overview')=>void;onStop:(place:number)=>void;
}
export interface MapHandle { travel:(stage:number)=>Promise<boolean>;cancel:()=>void;destroy:()=>void;decorate:()=>void }
type Direction = 'up'|'down'|'left'|'right';

const VECTORS:Record<Direction,Point> = {up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
const KEYS:Record<string,Direction> = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
// 발자국 소리 간격(ms). 걷는 그림은 13px마다 발을 바꿔 소리로 내기엔 너무 빨라서 시간으로 센다.
const STEP_EVERY = 300;
const LABEL_TOP = 132, ROAD_TAP = 22, PAVEMENT_TAP = 70, WALK_SPEED = 150, TRAVEL_SPEED = 190, TRAVEL_MAX_SECONDS = 1.8, STRIDE = 13, MATE_GAP = 38, DRAG_START = 6;
const FRAME = {width:48,height:58}, HERO_STAND = 0, HERO_STEP = [1,2], MATE = 3, MATE_STEP = [4,5], TEAM_FRAMES = 6;
const TEAM_OUTLINE='team-map-outline', PAD=2;
// 이번에 앱을 연 동안 손전등·돋보기로 드러낸 자리(미션 번호, 발자국 길 번호). 저장하지 않는 놀이 기록이라 다시 열면 다시 찾는다.
const shownTraces=new Set<number>(),shownTrails=new Set<number>();
const TRACE_STOP=36, TRACE_NEAR=44, PROP_SIZE=58;
// 지도 위에 얹는 그림(public/assets/map-ui). 형광 흔적은 실제 병원체가 아니라 손·발이 닿아 옮겨 간 자리를 보여 주는 모형이다.
const UI_ART=['fog-0','fog-1','fog-2','fog-3','prop-0','prop-1','prop-2','prop-3','prop-4','prop-party','monument','arrow','gem','poof','lens','fx-beam','fx-hands','fx-feet','fx-sparkle','fx-ring'];
type TrailStep={sprite:Phaser.GameObjects.Image;at:number};
function outlineTeam(textures:Phaser.Textures.TextureManager){
 if(textures.exists(TEAM_OUTLINE))return;
 const source=textures.get('team').getSourceImage() as HTMLImageElement;
 const atlas=document.createElement('canvas'),mask=document.createElement('canvas');
 const width=FRAME.width+PAD*2,height=FRAME.height+PAD*2;
 atlas.width=width*TEAM_FRAMES;atlas.height=mask.height=height;mask.width=width;
 const ctx=atlas.getContext('2d'),silhouette=mask.getContext('2d');if(!ctx||!silhouette)return;
 for(let i=0;i<TEAM_FRAMES;i++){
  silhouette.clearRect(0,0,width,height);silhouette.globalCompositeOperation='source-over';
  silhouette.drawImage(source,i*FRAME.width,0,FRAME.width,FRAME.height,PAD,PAD,FRAME.width,FRAME.height);
  silhouette.globalCompositeOperation='source-in';silhouette.fillStyle='#fff4d2';silhouette.fillRect(0,0,width,height);
  for(let j=0;j<8;j++){const angle=j*Math.PI/4;ctx.drawImage(mask,i*width+Math.round(Math.cos(angle)),Math.round(Math.sin(angle)));}
  ctx.drawImage(source,i*FRAME.width,0,FRAME.width,FRAME.height,i*width+PAD,PAD,FRAME.width,FRAME.height);
 }
 const texture=textures.addCanvas(TEAM_OUTLINE,atlas);
 if(texture)for(let i=0;i<TEAM_FRAMES;i++)texture.add(i,0,i*width,0,width,height);
}

export async function createMap(parent:HTMLElement,options:MapOptions):Promise<MapHandle>{
 const page=parent.parentElement!,labels=[...page.querySelectorAll<HTMLElement>('.map-place')];
 let resolveReady:()=>void=()=>{},rejectReady:(e:Error)=>void=()=>{};
 const ready=new Promise<void>((resolve,reject)=>{resolveReady=resolve;rejectReady=reject;});
 let active:SchoolMap|undefined;
 // 2026-11-22: 악당을 다 물리치면 성취 카드만. 파이널 영상은 P10 완료(스테이지 완료) 때 한 번만 나오므로 지도 피날레는 끈다(requiredFoes 0).
 const encounters=mountMapEncounters({requiredFoes:0,host:parent,clearStage:()=>options.newEncounter,stages:options.encountersEnabled?PLACES.flatMap((place,i)=>{
  const p=NODES[place.node],toward=NODES['plazaMid'],d=Math.hypot(toward.x-p.x,toward.y-p.y)||1;
  return options.done[i]?[encounterStage(i,i,place.name,nearestOnRoad({x:p.x+(toward.x-p.x)/d*38,y:p.y+(toward.y-p.y)/d*38}).point)]:[];
 }):[],progress:options.mapHits,onSave:options.onEncounterSave,speaking:options.encounterSpeaking,reduced:()=>options.reduced,
 blocked:()=>!!parent.closest('[inert]')||!!page.querySelector('.window-restoration[open]')||options.encounterHold(),tone:options.onEncounterSound,reach:68,contact:19,...encounterLook});

 class SchoolMap extends Phaser.Scene {
  hero!:Phaser.GameObjects.Sprite;mate!:Phaser.GameObjects.Sprite;heroShadow!:Phaser.GameObjects.Ellipse;mateShadow!:Phaser.GameObjects.Ellipse;
  traces:{prints:Phaser.GameObjects.Image;ring:Phaser.GameObjects.Image;scale:number}[]=[];trails:TrailStep[][]=[];monument:Phaser.GameObjects.Image|null=null;
  pos:Point=options.start??NODES[START_NODE];held=new Map<string,Direction>();trail:Point[]=[];walked=0;facing=1;stepClock=0;
  route:Point[]|null=null;routeDone=0;routeSpeed=TRAVEL_SPEED;arrived:((reached:boolean)=>void)|null=null;
  mode:'follow'|'free'|'overview'=options.overview?'overview':'follow';lastPlace=placeAt(this.pos);
  center:Point={...this.pos};freeZoom=1;
  prior:{mode:'follow'|'free';center:Point;zoom:number}|null=null;
  grab:{id:number;x:number;y:number;at:number;center:Point;moved:boolean}|null=null;
  fingers=new Map<number,Point>();pinch:{x:number;y:number;gap:number;ratio:number;point:Point;still:boolean}|null=null;
  constructor(){super('SchoolMap');}
  preload(){
   this.load.image('school',asset('school-map'));this.load.spritesheet('team',asset('map-team'),{frameWidth:FRAME.width,frameHeight:FRAME.height});
   for(const name of UI_ART)this.load.image('ui-'+name,asset('map-ui/'+name));
   if(options.encountersEnabled&&options.done.some(Boolean)){
    for(const name of ['hero','ally'])this.load.spritesheet('encounter-'+name,asset('map-encounters/'+name+'-redraw').replace(/\.webp$/,'.png'),{frameWidth:112,frameHeight:112});
   }
   this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR,(file:Phaser.Loader.File)=>{if(!/^(encounter|ui)-/.test(file.key))rejectReady(new Error('map asset failed'));});
  }
  /** 지도 위 그림 한 장. size는 긴 변의 지도 픽셀 수다. */
  art(name:string,x:number,y:number,size:number){
   const image=this.add.image(x,y,'ui-'+name);return image.setScale(size/Math.max(image.width,image.height));
  }
  /** 새로 생긴 그림이 솟는다: 구름이 퍼지고 → 그림이 튀어 오르고 → 반짝이가 흩어진다. delay<0이면 그냥 놓는다. */
  pop<T extends Phaser.GameObjects.Image>(image:T,delay:number):T{
   if(delay<0||options.reduced)return image;
   const scale=image.scale,size=Math.max(image.displayWidth,image.displayHeight),x=image.x,y=image.y-image.displayHeight*(image.originY-.5),depth=image.depth+1;
   image.setScale(scale*.3,0);
   this.time.delayedCall(delay,()=>{
    const poof=this.art('poof',x,y,size*.9).setDepth(depth);
    this.tweens.add({targets:poof,alpha:0,scale:poof.scale*1.8,duration:560,ease:'Quad.Out',onComplete:()=>poof.destroy()});
    this.tweens.add({targets:image,scaleX:scale,scaleY:scale,duration:520,delay:120,ease:'Back.Out'});
    this.sparkle(x,y,size*.8,420);
   });
   return image;
  }
  sparkle(x:number,y:number,spread:number,delay=0,count=5){
   for(let k=0;k<count;k++){
    const a=-Math.PI/2+(k-(count-1)/2)*.6,s=this.art('fx-sparkle',x,y,Math.max(10,spread*.32)).setDepth(960).setAlpha(0);
    this.tweens.add({targets:s,x:x+Math.cos(a)*spread,y:y+Math.sin(a)*spread,alpha:{from:1,to:0},angle:90,duration:720,delay:delay+k*45,ease:'Quad.Out',onComplete:()=>s.destroy()});
   }
  }
  create(){
   active=this;
   // 지도와 인물은 픽셀 그대로, 얹는 그림은 부드럽게 줄여 그린다.
   for(const name of UI_ART)if(this.textures.exists('ui-'+name))this.textures.get('ui-'+name).setFilter(Phaser.Textures.FilterMode.LINEAR);
   this.add.image(0,0,'school').setOrigin(0);
   this.drawRestoration();
   this.drawRoad();
   this.drawFog();
   this.drawTraces();
   if(options.decorated)this.placeMonument(false);
   this.heroShadow=this.add.ellipse(0,0,28,9,0x12332f,.3);this.mateShadow=this.add.ellipse(0,0,26,8,0x12332f,.3);
   outlineTeam(this.textures);
   const art=this.textures.exists(TEAM_OUTLINE)?TEAM_OUTLINE:'team', foot=art===TEAM_OUTLINE?1-PAD/(FRAME.height+2*PAD):1;
   this.hero=this.add.sprite(0,0,art,HERO_STAND).setOrigin(.5,foot);this.mate=this.add.sprite(0,0,art,MATE).setOrigin(.5,foot);
   this.trail=[{x:this.pos.x-MATE_GAP*.6,y:this.pos.y+6}];
   this.placeTeam();
   if(options.next>=0){
    // 다음에 갈 문 앞을 화살표가 콕콕 짚는다.
    const stop=NODES[PLACES[options.next].node],arrow=this.art('arrow',stop.x,stop.y-44,22).setDepth(900);
    if(!options.reduced)this.tweens.add({targets:arrow,y:'-=8',duration:520,yoyo:true,repeat:-1,ease:'Sine.InOut'});
   }
   this.input.on('pointerdown',this.pointerDown,this);this.input.on('pointermove',this.pointerMove,this);this.input.on('pointerup',this.pointerUp,this);this.input.on('pointerupoutside',this.pointerCancel,this);
   this.input.on('pointerdownoutside',(p:Phaser.Input.Pointer)=>{if(this.grab&&!this.grab.moved&&p.downTime-this.grab.at>700)this.grab=null;}); // 지도에 얹어 둔 손바닥은 단추를 누르는 동안 밀려도 지도를 끌지 않는다
   this.input.on('wheel',this.wheel,this);
   this.scale.on(Phaser.Scale.Events.RESIZE,this.applyView,this);
   this.game.events.on(Phaser.Core.Events.POST_RENDER,this.syncLabels,this);
   this.applyView();
   resolveReady();
  }
  // 아직 조사하지 않은 건물은 색이 빠져 있고, 조사를 마치면 색이 돌아오며 건강한 학교 소품이 놓인다.
  drawRestoration(){
   const art=this.textures.get('school').getSourceImage() as HTMLImageElement;
   const lit=options.done.filter(Boolean).length;
   const tint=this.add.rectangle(0,0,MAP_SIZE.width,MAP_SIZE.height,0x223c61,.13*(1-lit/PLACES.length)).setOrigin(0).setDepth(2);
   if(!options.reduced&&options.newly.some(i=>i<5))this.tweens.add({targets:tint,alpha:{from:.13*(1-Math.max(0,lit-options.newly.filter(i=>i<5).length)/PLACES.length),to:.13*(1-lit/PLACES.length)},duration:1300,ease:'Sine.Out'});
   for(const [i,done] of options.done.entries()){
    const fresh=done&&!options.reduced&&options.newly.includes(i);
    if(!done||fresh){
     const {canvas,x,y}=schoolBuildingPatch(art,i),key=`school-muted-${i}`;
     this.textures.addCanvas(key,canvas);
     const muted=this.add.image(x,y,key).setOrigin(0).setDepth(.5);
     if(fresh)this.tweens.add({targets:muted,alpha:0,duration:1100,delay:500,ease:'Sine.Out',onComplete:()=>muted.destroy()});
    }
    if(done)this.pop(this.art('prop-'+i,SCHOOL_PROPS[i].x,SCHOOL_PROPS[i].y,PROP_SIZE).setOrigin(.5,1).setDepth(4),fresh?1500:-1);
   }
   if(options.celebration)this.pop(this.art('prop-party',SCHOOL_PARTY.x,SCHOOL_PARTY.y,92).setOrigin(.5,1).setDepth(SCHOOL_PARTY.y),options.newly.includes(5)?700:-1);
  }
  // 아직 조사하지 않은 구역은 뭉게진 안개가 덮는다. 잠긴 곳은 더 짙게. 방금 마친 구역은 안개가 바깥으로 흩어진다.
  drawFog(){
   const drift:Phaser.GameObjects.Image[][]=[[],[]];
   for(let i=0;i<PLACES.length;i++){
    const lifting=options.done[i]&&!options.reduced&&options.newly.includes(i);
    if(options.done[i]&&!lifting)continue;
    schoolFogSpots(i).forEach((spot,k)=>{
     const puff=this.art('fog-'+spot.art,spot.x,spot.y,spot.size).setDepth(3).setAlpha(options.open[i]?.55:.92).setFlipX(k%2===1);
     if(!lifting){drift[k%2].push(puff);return;}
     const dx=spot.x-spot.center.x,dy=spot.y-spot.center.y,d=Math.hypot(dx,dy)||1;
     this.tweens.add({targets:puff,x:spot.x+(k?dx/d*52:24),y:spot.y+(k?dy/d*52:-18),scale:puff.scale*1.35,alpha:0,duration:1300,delay:350+k*90,ease:'Sine.In',onComplete:()=>puff.destroy()});
    });
   }
   if(!options.reduced)drift.forEach((puffs,side)=>{if(puffs.length)this.tweens.add({targets:puffs,x:side?'+=9':'-=9',duration:4200,yoyo:true,repeat:-1,ease:'Sine.InOut'});});
  }
  // 마친 미션마다 형광 손전등으로 비춰 볼 자리(보라색 빛 고리)와, 돋보기로 따라가 볼 발자국 길.
  drawTraces(){
   const rings:Phaser.GameObjects.Image[]=[];
   TRACE_SPOTS.forEach((p,i)=>{
    if(!options.done[i])return;
    const seen=shownTraces.has(i);
    const prints=this.art('fx-hands',p.x,p.y-8,46).setDepth(5).setAlpha(seen?.82:0);
    const ring=this.art('fx-ring',p.x,p.y,48).setDepth(5).setVisible(!seen);
    this.traces[i]={prints,ring,scale:prints.scale};if(!seen)rings.push(ring);
   });
   if(rings.length&&!options.reduced)this.tweens.add({targets:rings,alpha:{from:1,to:.55},duration:900,yoyo:true,repeat:-1,ease:'Sine.InOut'});
   for(let k=0;k<TRACE_SPOTS.length-1;k++){
    // 발자국 길은 「흔적의 이동」 미션(3번)을 마친 뒤, 양 끝 장소를 모두 조사했을 때 열린다.
    if(!options.done[2]||!options.done[k+1])continue;
    const route=routeBetween(TRACE_SPOTS[k],TRACE_SPOTS[k+1]),length=routeLength(route),side=k%2?5:-5;
    this.trails[k]=[];
    for(let at=14;at<length-8;at+=24){
     const a=pointAlong(route,at),b=pointAlong(route,at+2),angle=Math.atan2(b.y-a.y,b.x-a.x);
     this.trails[k].push({at,sprite:this.art('fx-feet',a.x-Math.sin(angle)*side,a.y+Math.cos(angle)*side,19).setRotation(angle+Math.PI/2).setDepth(5).setAlpha(shownTrails.has(k)?.82:0)});
    }
   }
   this.paintAbilities();
  }
  /** 능력 버튼의 빛: 아직 비추지 않은 자리·따라가지 않은 길이 남아 있으면 숨 쉬듯 빛난다. */
  paintAbilities(){
   page.querySelector('[data-action="map-light"]')?.toggleAttribute('data-fresh',this.traces.some((t,i)=>t&&!shownTraces.has(i)));
   page.querySelector('[data-action="map-lens"]')?.toggleAttribute('data-fresh',this.trails.some((t,k)=>t&&!shownTrails.has(k)));
  }
  /** 그 자리 바로 앞까지 걸어간다. 이미 가까우면 그대로 참. 걷다가 다른 조작으로 멈추면 거짓. */
  approach(spot:Point){
   if(Math.hypot(spot.x-this.pos.x,spot.y-this.pos.y)<=TRACE_NEAR)return Promise.resolve(true);
   const route=routeBetween(this.pos,spot),stopAt=pointAlong(route,Math.max(0,routeLength(route)-TRACE_STOP));
   this.stopWalking();
   return new Promise<boolean>(resolve=>{this.arrived=resolve;this.walkTo(stopAt);});
  }
  /** 손전등 버튼이나 빛 고리를 누르면: 그 자리 앞까지 걸어가서 비춘다. 비출 자리가 없으면 거짓. */
  async light(target=-1){
   let i=target;
   if(i<0){let score=Infinity;TRACE_SPOTS.forEach((p,k)=>{if(!this.traces[k])return;const s=Math.hypot(p.x-this.pos.x,p.y-this.pos.y)+(shownTraces.has(k)?1000:0);if(s<score){score=s;i=k;}});}
   if(!this.traces[i])return false;
   if(await this.approach(TRACE_SPOTS[i]))this.shine(i);
   return true;
  }
  // 1) 보랏빛이 켜지며 훑는다 2) 형광 손자국이 톡 튀어나온다 3) 반짝인 뒤 은은하게 남는다.
  shine(i:number){
   const spot=TRACE_SPOTS[i],t=this.traces[i],first=!shownTraces.has(i);
   shownTraces.add(i);this.paintAbilities();
   this.tweens.killTweensOf([t.ring,t.prints]);
   if(Math.abs(spot.x-this.pos.x)>2)this.facing=spot.x>this.pos.x?1:-1;
   options.onTrace?.('light',first,i);
   if(options.reduced){t.ring.setVisible(false);t.prints.setAlpha(.9);return;}
   const hx=this.pos.x+this.facing*12,hy=this.pos.y-24,angle=Math.atan2(spot.y-8-hy,spot.x-hx),reach=Math.hypot(spot.x-hx,spot.y-hy)+36;
   const beam=this.add.image(hx,hy,'ui-fx-beam').setOrigin(.03,.5).setDepth(this.hero.depth+1).setRotation(angle-.32).setAlpha(0);
   beam.setScale(reach/beam.width);
   this.tweens.add({targets:beam,alpha:.92,duration:160});
   this.tweens.add({targets:beam,rotation:angle+.14,duration:560,ease:'Sine.InOut',yoyo:true,hold:240,onComplete:()=>this.tweens.add({targets:beam,alpha:0,duration:240,onComplete:()=>beam.destroy()})});
   this.tweens.add({targets:t.ring,alpha:0,scale:t.ring.scale*1.5,duration:420,delay:260,onComplete:()=>t.ring.setVisible(false)});
   t.prints.setScale(t.scale*.5).setAlpha(0);
   this.tweens.add({targets:t.prints,alpha:1,scale:t.scale,duration:420,delay:420,ease:'Back.Out'});
   this.sparkle(spot.x,spot.y-10,30,760,4);
   this.tweens.add({targets:t.prints,alpha:.82,duration:700,delay:1500});
  }
  /** 돋보기 버튼: 가까운 발자국 길의 출발점으로 가서, 돋보기를 따라 길 끝까지 걸으며 형광 발자국을 드러낸다. */
  async lens(){
   let k=-1,score=Infinity;
   this.trails.forEach((steps,i)=>{if(!steps)return;const p=TRACE_SPOTS[i],s=Math.hypot(p.x-this.pos.x,p.y-this.pos.y)+(shownTrails.has(i)?1000:0);if(s<score){score=s;k=i;}});
   if(k<0)return false;
   if(await this.approach(TRACE_SPOTS[k]))this.follow(k);
   return true;
  }
  follow(k:number){
   const steps=this.trails[k],route=routeBetween(TRACE_SPOTS[k],TRACE_SPOTS[k+1]),length=routeLength(route),first=!shownTrails.has(k);
   shownTrails.add(k);this.paintAbilities();
   options.onTrace?.('lens',first,k);
   this.tweens.killTweensOf(steps.map(s=>s.sprite));
   if(options.reduced){for(const s of steps)s.sprite.setAlpha(.9);return;}
   for(const s of steps)s.sprite.setAlpha(0);
   const lens=this.art('lens',route[0].x+8,route[0].y-18,40).setDepth(950),size=lens.scale;
   lens.setScale(0);this.tweens.add({targets:lens,scale:size,duration:240,ease:'Back.Out'});
   // 주인공도 발자국을 따라 걷는다. 돋보기가 조금 앞서간다.
   const walk=routeBetween(this.pos,TRACE_SPOTS[k+1]);
   this.walkTo(pointAlong(walk,Math.max(0,routeLength(walk)-TRACE_STOP)),length/TRAVEL_SPEED);
   let shown=0;
   this.tweens.addCounter({from:0,to:length,duration:length/TRAVEL_SPEED*1000,delay:240,onUpdate:tween=>{
    const d=tween.getValue()??0,p=pointAlong(route,Math.min(length,d+30));lens.setPosition(p.x+8,p.y-18);
    while(shown<steps.length&&steps[shown].at<=d+30){const sprite=steps[shown++].sprite,base=sprite.scale;sprite.setScale(base*.4);this.tweens.add({targets:sprite,alpha:1,scale:base,duration:220,ease:'Back.Out'});}
   },onComplete:()=>{
    const end=route.at(-1)!;this.sparkle(end.x,end.y-10,34,0,5);
    this.tweens.add({targets:lens,scale:size*1.5,alpha:0,duration:320,onComplete:()=>lens.destroy()});
    this.tweens.add({targets:steps.map(s=>s.sprite),alpha:.82,duration:700,delay:900});
   }});
  }
  /** 성취 카드 다섯 장을 다 모으면 서는 탐정단 기념탑. rise면 구름 속에서 솟아오르며 반짝인다. */
  placeMonument(rise:boolean){
   if(this.monument||!this.textures.exists('ui-monument'))return;
   this.monument=this.pop(this.art('monument',MONUMENT.x,MONUMENT.y,74).setOrigin(.5,1).setDepth(MONUMENT.y),rise?0:-1);
  }
  // 걸을 수 있는 길에 작은 보석 디딤돌을 놓는다.
  drawRoad(){
   const seen=new Set<string>();
   for(const place of PLACES){
    const route=routeBetween(NODES[START_NODE],NODES[place.node]),length=routeLength(route);
    for(let d=0;d<length;d+=15){const p=pointAlong(route,d),key=`${Math.round(p.x/8)},${Math.round(p.y/8)}`;if(seen.has(key))continue;seen.add(key);this.art('gem',p.x,p.y,7).setDepth(1.5);}
   }
  }
  fitZoom(){return Math.min(this.scale.width/MAP_SIZE.width,this.scale.height/MAP_SIZE.height);}
  coverZoom(){return Math.max(this.scale.width/MAP_SIZE.width,this.scale.height/MAP_SIZE.height);}
  followZoom(){return Math.max(1,this.coverZoom()*1.15);}
  paintCamera(target:Point,zoom:number,blend=1){
   const cam=this.cameras.main;
   const hw=this.scale.width/2/zoom,hh=this.scale.height/2/zoom;
   const x=this.center.x+(target.x-this.center.x)*blend,y=this.center.y+(target.y-this.center.y)*blend;
   this.center={x:hw*2>=MAP_SIZE.width?MAP_SIZE.width/2:Phaser.Math.Clamp(x,hw,MAP_SIZE.width-hw),y:hh*2>=MAP_SIZE.height?MAP_SIZE.height/2:Phaser.Math.Clamp(y,hh,MAP_SIZE.height-hh)};
   cam.setZoom(zoom);cam.centerOn(this.center.x,this.center.y);
  }
  applyView(){
   const cam=this.cameras.main;cam.setSize(this.scale.width,this.scale.height);
   if(this.mode==='overview')this.paintCamera({x:MAP_SIZE.width/2,y:MAP_SIZE.height/2},this.fitZoom());
   else if(this.mode==='free')this.paintCamera(this.center,this.followZoom()*this.freeZoom);
   else this.paintCamera({x:this.pos.x,y:this.pos.y+this.scale.height*.06/this.followZoom()},this.followZoom(),options.reduced?1:0);
   parent.classList.toggle('hand-on',this.mode==='free');
   page.querySelector('[data-action="map-hand"]')?.setAttribute('aria-pressed',String(this.mode==='free'));
   page.querySelector('[data-action="map-view"]')?.setAttribute('aria-pressed',String(this.mode==='overview'));
   options.onView(this.mode);
  }
  setMode(mode:'follow'|'free'|'overview',restore=false){
   if(this.mode===mode)return;
   if(mode==='overview'&&this.mode!=='overview')this.prior={mode:this.mode,center:{...this.center},zoom:this.freeZoom};
   if(restore&&this.prior){mode=this.prior.mode;this.center=this.prior.center;this.freeZoom=this.prior.zoom;}
   else if(mode==='free')this.freeZoom=this.cameras.main.zoom/this.followZoom();
   else if(mode==='follow')this.freeZoom=1;
   if(mode!=='overview')this.prior=null;
   this.mode=mode;this.applyView();
  }
  toggleView(){this.stopWalking();this.pointerCancel();this.setMode(this.mode==='overview'?'follow':'overview',this.mode==='overview');}
  zoomAt(ratio:number,world:Point,screen:Point){
   this.freeZoom=Phaser.Math.Clamp(ratio,this.fitZoom()/this.followZoom(),1.7);
   const zoom=this.followZoom()*this.freeZoom;
   this.paintCamera({x:world.x-(screen.x-this.scale.width/2)/zoom,y:world.y-(screen.y-this.scale.height/2)/zoom},zoom);
  }
  stopWalking(){this.held.clear();this.route=null;const done=this.arrived;this.arrived=null;done?.(false);}
  placeTeam(){
   this.hero.setPosition(Math.round(this.pos.x),Math.round(this.pos.y));this.heroShadow.setPosition(this.hero.x,this.hero.y-1);
   const mate=this.trail[0];this.mate.setPosition(Math.round(mate.x),Math.round(mate.y));this.mateShadow.setPosition(this.mate.x,this.mate.y-1);
   this.hero.setDepth(this.hero.y+2);this.heroShadow.setDepth(this.hero.y);this.mate.setDepth(this.mate.y+2);this.mateShadow.setDepth(this.mate.y);
  }
  moveTo(next:Point){
   const moved=Math.hypot(next.x-this.pos.x,next.y-this.pos.y);if(moved<.01)return false;
   if(Math.abs(next.x-this.pos.x)>.05)this.facing=next.x>this.pos.x?1:-1;
   this.trail.push(next);while(this.trail.length>2&&routeLength(this.trail)>MATE_GAP)this.trail.shift();
   this.pos=next;this.walked+=moved;options.onMove(next);return true;
  }
  reaction(sprite:Phaser.GameObjects.Sprite,name:string,pose:MapReaction|null){
   const key='encounter-'+name,walkArt=this.textures.exists(TEAM_OUTLINE)?TEAM_OUTLINE:'team';
   if(!pose||!this.textures.exists(key)){if(sprite.texture.key!==walkArt)sprite.setTexture(walkArt).setScale(1).setOrigin(.5,walkArt===TEAM_OUTLINE?1-PAD/(FRAME.height+2*PAD):1);return;}
   const frame=pose.kind==='attack'?4+Number(pose.frame>0):pose.frame;
   sprite.setTexture(key,frame).setScale((name==='hero'?61:51)/(.84*112)).setOrigin(.5,.935);
   sprite.setFlipX(pose.direction>0);sprite.x+=pose.dx;
  }
  update(_time:number,delta:number){
   if(parent.closest('[inert]'))this.stopWalking(); // 안내창을 열면 지도 이동을 취소한다
   const dt=Math.min(delta,50)/1000;let walking=false;
   if(this.route){
    this.routeDone+=this.routeSpeed*dt;walking=this.moveTo(pointAlong(this.route,this.routeDone));
    if(this.routeDone>=routeLength(this.route)){this.route=null;const done=this.arrived;this.arrived=null;walking=false;this.notePlace(!done);done?.(true);}
   }else if(this.held.size){
    const dir=[...new Set(this.held.values())].reduce((sum,d)=>({x:sum.x+VECTORS[d].x,y:sum.y+VECTORS[d].y}),{x:0,y:0});
    walking=this.moveTo(step(this.pos,dir,WALK_SPEED*dt));this.notePlace(true);
   }
   // 걸음은 시간이 아니라 간 거리로 바꿔 어떤 화면에서도 발이 미끄러지지 않게 한다.
   const stride=Math.floor(this.walked/STRIDE)%2;
   this.reaction(this.hero,'hero',null);this.reaction(this.mate,'ally',null);
   this.hero.setFrame(walking?HERO_STEP[stride]:HERO_STAND).setFlipX(walking?this.facing>0:this.facing<0);
   // 전투 자세가 끝나 걷기 그림으로 돌아오면 기본 프레임(0 = 조사원)이 된다. 기록 파트너 프레임을 매번 다시 정한다.
   // 파트너도 걸을 때 발을 바꾼다(조사원과 반대 발).
   this.mate.setFrame(walking?MATE_STEP[1-stride]:MATE).setFlipX(this.facing<0);
   this.placeTeam();
   if(walking){this.hero.y-=stride;this.mate.y-=1-stride;if(this.mode==='free')this.setMode('follow');}
   // 걷기 시작하면 바로 한 걸음, 그 뒤 STEP_EVERY마다. 멈추면 다음 걸음은 다시 바로 난다.
   if(walking){this.stepClock-=delta;if(this.stepClock<=0){this.stepClock=STEP_EVERY;options.onStep?.();}}else this.stepClock=0;
   if(this.mode==='follow'){
    const zoom=this.followZoom(),ease=options.reduced?1:-Math.expm1(-delta/145);
    this.paintCamera({x:this.pos.x,y:this.pos.y+this.scale.height*.06/zoom},zoom,ease);
   }
   const cam=this.cameras.main;
   const reactions=encounters.update({hero:this.pos,ally:this.trail[0],scale:cam.zoom,project:p=>({x:(p.x-this.center.x)*cam.zoom+this.scale.width/2,y:(p.y-this.center.y)*cam.zoom+this.scale.height/2})});
   if(reactions.hero)this.reaction(this.hero,'hero',reactions.hero);if(reactions.ally)this.reaction(this.mate,'ally',reactions.ally);
  }
  // 다음 미션 장소에 걸어 들어가면 바로 입장한다. 지나온 장소는 멈춰 알려 주기만 한다.
  notePlace(mayEnter:boolean){
   const here=placeAt(this.pos);if(here===this.lastPlace)return;this.lastPlace=here;options.onStop(here);
   if(mayEnter&&here>=0&&here===options.next&&options.open[here]){this.held.clear();options.onSelect(here+1);}
  }
  walkTo(target:Point,seconds=TRAVEL_MAX_SECONDS){
   const route=routeBetween(this.pos,target),length=routeLength(route);
   this.held.clear();this.route=route;this.routeDone=0;this.routeSpeed=options.reduced?length/.03:Math.max(TRAVEL_SPEED,length/seconds);
   if(this.mode!=='follow')this.setMode('follow');
  }
  press(dir:Direction,source:string=dir){if(this.route)this.stopWalking();this.pointerCancel();this.held.set(source,dir);if(this.mode!=='follow')this.setMode('follow');}
  enter(){const here=placeAt(this.pos);if(here>=0&&options.open[here])options.onSelect(here+1);}
  travel(stage:number){this.stopWalking();const stop=NODES[PLACES[stage-1].node];if(placeAt(this.pos)===stage-1)return Promise.resolve(true);return new Promise<boolean>(resolve=>{this.arrived=resolve;this.walkTo(stop);});}
  gesture(){const [a,b]=this.fingers.values();return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};}
  // 손가락 둘이 닿기만 하면(still) 아무 일도 없다. 벌리거나 밀기 시작할 때 그 자리부터 확대한다.
  startPinch(still:boolean){const at=this.gesture(),cam=this.cameras.main;this.pinch={...at,ratio:cam.zoom/this.followZoom(),point:cam.getWorldPoint(at.x,at.y),still};}
  pointerDown(pointer:Phaser.Input.Pointer){
   if(pointer.button!==0||parent.closest('[inert]'))return;
   this.fingers.set(pointer.id,{x:pointer.x,y:pointer.y});
   if(this.fingers.size===1)this.grab={id:pointer.id,x:pointer.x,y:pointer.y,at:pointer.downTime,center:{...this.center},moved:false};
   if(this.fingers.size===2){this.startPinch(true);this.grab=null;}
  }
  pointerMove(pointer:Phaser.Input.Pointer){
   if(!pointer.isDown||!this.fingers.has(pointer.id)||parent.closest('[inert]'))return;
   this.fingers.set(pointer.id,{x:pointer.x,y:pointer.y});
   // 「손」이 꺼져 있을 때 손가락은 60px(1cm쯤)부터 끌기다. 얹은 손바닥이 40px쯤 밀려도 「손」이 켜지지 않는다.
   const start=!pointer.wasTouch?DRAG_START:this.mode==='free'?15:60;
   if(this.pinch&&this.fingers.size>=2){
    const at=this.gesture();
    if(this.pinch.still){if(Math.max(Math.hypot(at.x-this.pinch.x,at.y-this.pinch.y),Math.abs(at.gap-this.pinch.gap))<start)return;this.startPinch(false);this.stopWalking();this.setMode('free');parent.classList.add('grabbing');}
    this.zoomAt(this.pinch.ratio*at.gap/this.pinch.gap,this.pinch.point,at);return;
   }
   const grab=this.grab;if(!grab||grab.id!==pointer.id||this.mode==='overview')return;
   if(!grab.moved){
    if(Math.hypot(pointer.x-grab.x,pointer.y-grab.y)<start)return;
    if(pointer.wasTouch)Object.assign(grab,{x:pointer.x,y:pointer.y,center:{...this.center}}); // 밀린 만큼 한꺼번에 튀지 않고 여기서부터 따라간다
    grab.moved=true;this.stopWalking();this.setMode('free');parent.classList.add('grabbing');
   }
   const cam=this.cameras.main;
   this.paintCamera({x:grab.center.x-(pointer.x-grab.x)/cam.zoom,y:grab.center.y-(pointer.y-grab.y)/cam.zoom},cam.zoom);
  }
  wheel(pointer:Phaser.Input.Pointer,_objects:unknown[],_dx:number,dy:number,_dz:number){
   if(parent.closest('[inert]'))return;
   const cam=this.cameras.main,point=cam.getWorldPoint(pointer.x,pointer.y),ratio=cam.zoom/this.followZoom();
   this.stopWalking();this.setMode('free');this.zoomAt(ratio*Math.exp(-dy*.0015),point,pointer);
  }
  pointerCancel(pointer?:Phaser.Input.Pointer){
   if(pointer)this.fingers.delete(pointer.id);else this.fingers.clear();
   if(this.fingers.size<2)this.pinch=null;else if(this.pinch)this.startPinch(this.pinch.still);
   if(!pointer||this.grab?.id===pointer.id)this.grab=null;
   if(!this.fingers.size)parent.classList.remove('grabbing');
  }
  pointerUp(pointer:Phaser.Input.Pointer){
   const tap=this.fingers.has(pointer.id)&&(!pointer.wasTouch||isTap(pointer.identifier));this.pointerCancel(pointer);if(!tap||this.mode==='free')return;
   const world=this.cameras.main.getWorldPoint(pointer.downX,pointer.downY),road=nearestOnRoad(world); // 조금 밀려도 처음 누른 곳
   // 보라색 고리(손전등 자리)를 누르면 그 앞까지 가서 비춘다.
   const trace=TRACE_SPOTS.findIndex((p,i)=>this.traces[i]&&Math.hypot(p.x-world.x,p.y-world.y)<26);
   if(trace>=0){void this.light(trace);return;}
   // 길을 정확히 누르지 않아도 걷게 하되, 건물을 누르면 그 장소로 간다.
   const place=road.gap>ROAD_TAP?placeHit(world):-1;
   if(place>=0){if(options.open[place])options.onSelect(place+1);else options.onStop(place);}
   else if(road.gap<=PAVEMENT_TAP){this.stopWalking();this.walkTo(road.point);}
  }
  syncLabels(){
   const cam=this.cameras.main,cx=cam.midPoint.x,cy=cam.midPoint.y,w=this.scale.width/2,h=this.scale.height/2;
   // 위쪽 도구 줄 아래로만 내려오게 해서 이름표가 버튼에 가리지 않게 한다.
   const blocked=[...document.querySelectorAll<HTMLElement>('.topbar,.map-abilities,.map-next,.map-status,.map-encounter-say:not([hidden]),.map-encounter-clear:not([hidden]),.window-restoration[open] .window-work')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.getBoundingClientRect());
   // 메달 이름표는 키가 커서, 위쪽 도구 줄 바로 아래에 온전히 들어오는 높이까지만 올라간다.
   const bar=document.querySelector('.topbar')?.getBoundingClientRect().bottom??0;
   const placed:DOMRect[]=[];
   const overlaps=(a:DOMRect,b:DOMRect)=>a.left<b.right+6&&a.right>b.left-6&&a.top<b.bottom+6&&a.bottom>b.top-6;
   labels.forEach((label,i)=>{const p=PLACES[i].label,x=Math.round((p.x-cx)*cam.zoom+w),y=Math.max(LABEL_TOP,bar+label.offsetHeight+8,Math.round((p.y-cy)*cam.zoom+h));label.style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`;const r=label.getBoundingClientRect();const clear=r.left>=8&&r.right<=innerWidth-8&&r.top>=8&&r.bottom<=innerHeight-8&&!blocked.some(b=>overlaps(r,b))&&!placed.some(b=>overlaps(r,b));label.style.visibility=clear?'visible':'hidden';if(clear)placed.push(r);});
  }
 }

 const game=new Phaser.Game({type:Phaser.AUTO,parent,width:parent.clientWidth||MAP_SIZE.width,height:parent.clientHeight||MAP_SIZE.height,pixelArt:true,backgroundColor:'#103e43',scale:{mode:Phaser.Scale.RESIZE},input:{activePointers:3},scene:[SchoolMap],audio:{noAudio:true},banner:false,render:{antialias:false}});
 // Phaser 3.90 의 VisibilityHandler 는 game.start() 안에서 document 에 visibilitychange 를 붙이고 game.destroy() 에서 떼지 않는다.
 // 지도를 열 때마다 하나씩 쌓이므로, 이 게임의 start() 동안 붙은 것만 기억했다가 destroy 에서 뗀다.
 const phaserVisibility:EventListenerOrEventListenerObject[]=[],phaser=game as unknown as {start():void},start=phaser.start;
 phaser.start=function(this:Phaser.Game){const add=document.addEventListener;document.addEventListener=function(this:Document,...args:Parameters<Document['addEventListener']>){if(args[0]==='visibilitychange')phaserVisibility.push(args[1]);return add.apply(this,args);} as Document['addEventListener'];try{start.call(this);}finally{document.addEventListener=add;}};
 const controls=new AbortController(),{signal}=controls;let destroyed=false;
 const destroy=()=>{if(destroyed)return;destroyed=true;encounters.destroy();controls.abort();active?.stopWalking();game.destroy(true);for(const listener of phaserVisibility.splice(0))document.removeEventListener('visibilitychange',listener);};
 const cancel=()=>rejectReady(new Error('map cancelled'));
 if(options.signal?.aborted)cancel();
 else options.signal?.addEventListener('abort',cancel,{once:true});
 try{await ready;}catch(error){destroy();throw error;}
 finally{options.signal?.removeEventListener('abort',cancel);}
 const scene=active!,blocked=()=>!!parent.closest('[inert]');
 // 능력 버튼: 아직 잠겨 있으면 도리질만 한다(잠금 배지가 이유를 보여 준다).
 for(const [action,use] of [['map-light',()=>scene.light()],['map-lens',()=>scene.lens()]] as const){
  const button=page.querySelector<HTMLElement>(`[data-action="${action}"]`);if(!button)continue;
  button.addEventListener('animationend',()=>button.classList.remove('is-denied','is-new'),{signal});
  button.addEventListener('click',()=>{if(blocked())return;if(button.getAttribute('aria-disabled')==='true'){button.classList.remove('is-denied');void button.offsetWidth;button.classList.add('is-denied');return;}void use();},{signal});
 }
 if(!options.reduced){if(options.newly.includes(0))page.querySelector('[data-action="map-light"]')?.classList.add('is-new');if(options.newly.includes(2))page.querySelector('[data-action="map-lens"]')?.classList.add('is-new');}
 page.querySelector('[data-action="map-hand"]')?.addEventListener('click',()=>{scene.stopWalking();scene.setMode(scene.mode==='free'?'follow':'free');},{signal});
 page.querySelector('[data-action="map-view"]')?.addEventListener('click',()=>scene.toggleView(),{signal});
 document.addEventListener('keydown',e=>{
  if(blocked()||e.ctrlKey||e.altKey||e.metaKey||(e.target instanceof HTMLElement&&(e.target.isContentEditable||e.target.closest('input,textarea,select'))))return;
  const dir=mapKeyDirection(e);
  if(dir){e.preventDefault();scene.press(dir,e.code||e.key);}
  else if(e.key==='Enter'&&!(e.target as HTMLElement).closest('button,a,input,select')){e.preventDefault();scene.enter();}
 },{signal});
 document.addEventListener('keyup',e=>{const dir=mapKeyDirection(e);if(dir)scene.held.delete(e.code||e.key);},{signal});
 addEventListener('blur',()=>{scene.stopWalking();scene.pointerCancel();},{signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){scene.stopWalking();scene.pointerCancel();}},{signal});
 page.classList.add('ready');
 return {travel:stage=>destroyed?Promise.resolve(false):scene.travel(stage),cancel:()=>scene.stopWalking(),destroy,decorate:()=>{if(!destroyed)scene.placeMonument(true);}};
}
