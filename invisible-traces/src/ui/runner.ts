// 미션 4·5 달리기 놀이의 화면: 캔버스에 픽셀 그림을 그리고 키보드·화면 단추 입력을 규칙(runner-core)에 넘긴다.
// 학습 기록은 건드리지 않는다. 일어난 일(Ev)만 main.ts에 알린다.
import {asset} from '../data/game';
import {icon} from './icons';
import {createWorld,step,GROUND,VIEW_H,HERO,WALL_W,type Level,type Ev,type Input} from '../game/runner-core';

export interface RunnerHandle{destroy():void;openWall(id:string):void;setHeld(id:string):void}
export interface RunnerOptions{held:string;reduced:boolean;paused:()=>boolean;onEvent:(ev:Ev)=>void}
// 스프라이트 시트(public/assets/run-*.webp, 2026-12-19 GPT 픽셀아트). 주인공 8칸(96px), 소품 12칸(64px).
const HERO_CELL=96,PROP_CELL=96;
export const PROPS=['star','washHands','coughEtiquette','ventilation','personalItems','portionFood','germ','flag','table','platform','slime','check'] as const;
const prop=(name:string)=>PROPS.indexOf(name as typeof PROPS[number]);
const KEYS:Record<string,keyof Input>={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',' ':'jump',ArrowUp:'jump',w:'jump',W:'jump'};
const load=(src:string)=>{const i=new Image();i.src=src;return i;};
const ready=(i:HTMLImageElement)=>i.complete&&i.naturalWidth>0;

export function mountRunner(host:HTMLElement,level:Level,opts:RunnerOptions):RunnerHandle{
 const canvas=host.querySelector('canvas')!,ctx=canvas.getContext('2d')!,stars=host.querySelector('[data-runner-stars]');
 const w=createWorld(level,opts.held),input:Input={left:false,right:false,jump:false};
 const art={bg:load(asset(`run-bg-${level.theme}`)),hero:load(asset('run-hero')),props:load(asset('run-props')),foe:load(asset('map-encounters/villain-redraw').replace(/\.webp$/,'.png'))};
 const font=getComputedStyle(host).fontFamily;
 // 단서 방울(P02)처럼 소품 그림이 없는 방울은 화면의 선 아이콘을 그림으로 바꿔 그린다.
 const iconArt=new Map(level.items.filter(it=>it.icon).map(it=>[it.id,load('data:image/svg+xml,'+encodeURIComponent(icon(it.icon!,40).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace(/currentColor/g,'#5b3fc4')))]));
 let raf=0,last=performance.now(),closed=false,viewW=640,scale=1,cam=Math.max(0,level.start-200),count=0,squash=0;
 const floats:{x:number;y:number;text:string;color:string;life:number}[]=[];
 const puffs:{x:number;y:number;vx:number;vy:number;life:number;color:string;size:number}[]=[];let shake=0,flash=0;
 const burst=(x:number,y:number,color:string,n=10)=>{if(opts.reduced)return;for(let i=0;i<n;i++){const a=Math.PI*2*(i+Math.random()*.6)/n,v=50+Math.random()*110;puffs.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-50,life:.3+Math.random()*.4,color:i%4?color:'#ffffff',size:3+Math.floor(Math.random()*4)});}};
 const say=(text:string,color='#5b3fc4')=>floats.push({x:w.hero.x+HERO.w/2,y:w.hero.y-10,text,color,life:1.1});

 const controller=new AbortController(),{signal}=controller;
 const live=()=>!closed&&host.isConnected&&!opts.paused();
 addEventListener('keydown',e=>{const k=KEYS[e.key];if(!k||!live()||(e.target as HTMLElement).closest?.('input,select,textarea,button:not(.runner-btn)'))return;input[k]=true;e.preventDefault();},{signal});
 addEventListener('keyup',e=>{const k=KEYS[e.key];if(k)input[k]=false;},{signal});
 addEventListener('blur',()=>{input.left=input.right=input.jump=false;},{signal});
 for(const b of host.querySelectorAll<HTMLElement>('[data-run]')){
  const k=b.dataset.run as keyof Input;
  b.addEventListener('pointerdown',e=>{e.preventDefault();input[k]=true;try{b.setPointerCapture(e.pointerId);}catch{/* 이미 뗀 손가락이면 붙잡지 못해도 누름은 그대로 받는다 */}},{signal});
  for(const t of ['pointerup','pointercancel','lostpointercapture'] as const)b.addEventListener(t,()=>{input[k]=false;},{signal});
  b.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
 }

 canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!live())return;e.preventDefault();input.jump=true;setTimeout(()=>{input.jump=false;},220);},{signal});
 // 픽셀 효과(pixelfx)는 이 놀이에서만 쓰므로 따로 불러온다. 다 불러오기 전이나 움직임 줄이기에서는 네모 입자만 나온다.
 let fx:ReturnType<typeof import('../vendor/pixelfx/run-fx.js').createRunFx>|null=null;
 if(!opts.reduced)void import('../vendor/pixelfx/run-fx.js').then(m=>{if(!closed)fx=m.createRunFx();});
 function on(ev:Ev){
  const h=w.hero,cx=h.x+HERO.w/2,cy=h.y+HERO.h/2;
  if(ev.type==='star'||ev.type==='soap'||ev.type==='item'||ev.type==='pad')fx?.spawn('collect',cx,cy+34);
  if(ev.type==='stomp')fx?.spawn('poof',cx,GROUND);
  if(ev.type==='bump')fx?.spawn('spark',cx-10,cy+16);
  if(ev.type==='zone'&&level.zones.find(z=>z.id===ev.id)?.safe)fx?.spawn('collect',cx,cy+34);
  if(ev.type==='star'){count++;if(stars)stars.textContent=String(count);burst(cx,cy,'#ffd447',6);}
  if(ev.type==='bump'){say('앗!','#c0392b');burst(cx,cy,'#b98cff');shake=6;flash=.09;}
  if(ev.type==='zone'){const z=level.zones.find(z=>z.id===ev.id)!;say(z.safe?'막았어요!':'흔적 +1',z.safe?'#0b7a74':'#7556d4');burst(cx,cy,z.safe?'#58d6c8':'#a070ff',14);}
  if(ev.type==='stomp'){say('퐁!','#0b7a74');burst(cx,cy+30,'#b98cff',16);shake=4;}
  if(ev.type==='jump'||ev.type==='land'){squash=ev.type==='jump'?-.22:.2;burst(cx,h.y+HERO.h,'#fffdf8',4);}
  if(ev.type==='spring'){squash=-.35;say('뿅!','#c0392b');}
  if(ev.type==='soap'){say('비누 방패!','#0b7a74');burst(cx,cy,'#9fe8ff',14);}
  if(ev.type==='item'){burst(cx,cy,'#58d6c8',8);if(level.collect)say('단서 +1','#5b3fc4');}
  if(ev.type==='pad'||ev.type==='station')burst(cx,cy,'#58d6c8',ev.type==='station'?18:8);
  if(ev.type==='station'&&ev.id.startsWith('habit:'))say('실천했어요!','#0b7a74');
  opts.onEvent(ev);
 }
 const cell=(i:number,x:number,y:number,size:number)=>{if(ready(art.props))ctx.drawImage(art.props,i*PROP_CELL,0,PROP_CELL,PROP_CELL,Math.round(x-size/2),Math.round(y-size/2),size,size);};
 function label(text:string,x:number,y:number,fill='#fffdf8',ink='#2a2540'){
  ctx.font=`700 12px ${font}`;const tw=ctx.measureText(text).width+14;
  ctx.fillStyle=fill;ctx.strokeStyle=ink;ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(x-tw/2,y-10,tw,20,6);ctx.fill();ctx.stroke();
  ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y+1);
 }
 function bubble(x:number,y:number,r:number){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle='rgba(170,235,255,.35)';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='rgba(255,255,255,.95)';ctx.stroke();ctx.fillStyle='rgba(255,255,255,.9)';ctx.fillRect(x-r*.45,y-r*.55,r*.3,r*.2);}
 function draw(t:number){
  const cw=canvas.clientWidth,ch=canvas.clientHeight;if(!cw||!ch)return;
  const dpr=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(cw*dpr)||canvas.height!==Math.round(ch*dpr)){canvas.width=Math.round(cw*dpr);canvas.height=Math.round(ch*dpr);}
  scale=canvas.height/VIEW_H;viewW=canvas.width/scale;
  const target=Math.max(0,Math.min(level.width-viewW,w.hero.x-viewW*.38));cam+=(target-cam)*(opts.reduced?1:.14);
  ctx.setTransform(scale,0,0,scale,0,0);ctx.imageSmoothingEnabled=false;
  // 배경: 한 장을 좌우로 이어 붙여 천천히 흐른다. 바닥은 코드가 그린다.
  ctx.fillStyle=level.theme==='field'?'#bfe6ff':'#f3ead8';ctx.fillRect(0,0,viewW,VIEW_H);
  if(ready(art.bg)){const bw=art.bg.naturalWidth*GROUND/art.bg.naturalHeight,off=-(cam*.4)%bw;for(let x=off;x<viewW;x+=bw-1)ctx.drawImage(art.bg,x,0,bw,GROUND);}
  ctx.fillStyle=level.theme==='field'?'#62bb4d':'#a8979b';ctx.fillRect(0,GROUND,viewW,VIEW_H-GROUND);
  ctx.fillStyle=level.theme==='field'?'#3f9a3a':'#8b7b82';ctx.fillRect(0,GROUND,viewW,4);
  for(let x=-(cam%48);x<viewW;x+=48)ctx.fillRect(x,GROUND+4,2,VIEW_H-GROUND);
  const sx=shake>0&&!opts.reduced?(Math.random()-.5)*shake:0,sy=shake>0&&!opts.reduced?(Math.random()-.5)*shake:0;
  ctx.translate(-Math.round(cam*scale)/scale+sx,sy);
  const seen=(x:number,pad=120)=>x>cam-pad&&x<cam+viewW+pad,bob=(i:number)=>opts.reduced?0:Math.sin(t/300+i)*4;
  // 흔적 구간
  for(const z of level.zones)if(seen(z.x)){
   const g=ctx.createLinearGradient(z.x-34,0,z.x+34,0),c=z.safe?'88,214,200':'150,100,255';
   g.addColorStop(0,`rgba(${c},0)`);g.addColorStop(.5,`rgba(${c},.5)`);g.addColorStop(1,`rgba(${c},0)`);
   ctx.fillStyle=g;ctx.fillRect(z.x-34,40,68,GROUND-40);
   for(let i=0;i<4;i++)cell(prop(z.safe?'check':'germ'),z.x+Math.sin(i*2.1)*18,80+i*52+bob(i),z.safe?22:26);
   label(z.label,z.x,84,z.safe?'#dff8f3':'#efe6ff');
  }
  for(const b of level.solids)if(seen(b.x)){if(ready(art.props))ctx.drawImage(art.props,prop('table')*PROP_CELL,0,PROP_CELL,PROP_CELL,b.x,b.y-(b.w-b.h),b.w,b.w);else{ctx.fillStyle='#6cc5b6';ctx.fillRect(b.x,b.y,b.w,b.h);}}
  for(const b of level.platforms)if(seen(b.x)){if(ready(art.props))ctx.drawImage(art.props,prop('platform')*PROP_CELL,0,PROP_CELL,PROP_CELL,b.x,b.y+b.w*.36-b.w,b.w,b.w);else{ctx.fillStyle='#8a5a34';ctx.fillRect(b.x,b.y,b.w,b.h);}}
  level.soaps.forEach((s,i)=>{if(w.soaps[i]||!seen(s.x))return;const y=s.y+bob(i+2);bubble(s.x,y,15);cell(prop('washHands'),s.x,y,22);});
  for(const b of level.springs)if(seen(b.x)){ctx.fillStyle='#2a2540';ctx.fillRect(b.x+6,b.y+6,4,6);ctx.fillRect(b.x+b.w-10,b.y+6,4,6);ctx.fillStyle='#ff6b5e';ctx.fillRect(b.x,b.y,b.w,7);ctx.fillStyle='#ffd447';ctx.fillRect(b.x+4,b.y+2,b.w-8,3);const up=opts.reduced?0:Math.round(Math.sin(t/180+b.x)*3),ax=b.x+b.w/2,ay=b.y-30+up;ctx.fillStyle='#2a2540';ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(ax+9,ay+10);ctx.lineTo(ax+3,ay+10);ctx.lineTo(ax+3,ay+19);ctx.lineTo(ax-3,ay+19);ctx.lineTo(ax-3,ay+10);ctx.lineTo(ax-9,ay+10);ctx.closePath();ctx.fill();}
  level.stars.forEach((s,i)=>{if(!w.stars[i]&&seen(s.x))cell(prop('star'),s.x,s.y+bob(i),26);});
  // 흔적 벽
  for(const x of level.walls)if(seen(x.x)){
   if(!x.open){for(let y=GROUND-32;y>20;y-=56)cell(prop('slime'),x.x+WALL_W/2,y+bob(y),64);}
   else cell(prop('check'),x.x+WALL_W/2,GROUND-70+bob(1),34);
   label(`${x.label} 흔적 벽`,x.x+WALL_W/2,66,x.open?'#dff8f3':'#efe6ff'); // 위쪽 기록 줄에 가리지 않게 내려 둔다(2026-12-21)
  }
  // 습관 방울
  level.items.forEach((it,i)=>{if(!seen(it.x))return;const y=it.y+bob(i),held=w.held===it.id;
   ctx.beginPath();ctx.arc(it.x,y,25,0,Math.PI*2);ctx.fillStyle=held?'rgba(88,214,200,.55)':'rgba(255,255,255,.78)';ctx.fill();ctx.lineWidth=held?4:2.5;ctx.strokeStyle=held?'#0b7a74':'#2a2540';ctx.stroke();
   const art2=iconArt.get(it.id);if(art2){if(ready(art2))ctx.drawImage(art2,it.x-17,y-17,34,34);}else cell(prop(it.id),it.x,y,40);label(it.cost?`${it.label} ⚡${it.cost}`:it.label,it.x,y+38,held?'#dff8f3':'#fffdf8');});
  for(const g of level.signs??[])if(seen(g.x)){ctx.fillStyle='#8a5a34';ctx.fillRect(g.x-3,GROUND-150,6,150);ctx.font=`800 16px ${font}`;label(g.label,g.x,GROUND-160,'#fff3c4');}
  // 실천 단추
  const nextPad=level.pads.find(p=>!p.hit);
  // 다음 단추가 화면 밖이면 그쪽 가장자리에 화살표를 띄운다(지나쳤을 때 어디로 갈지 알게).
  if(nextPad&&!seen(nextPad.x,-20)){const right=nextPad.x>cam,ex=right?cam+viewW-34:cam+34,ey=150+bob(3),d=right?1:-1;ctx.fillStyle='#ffd447';ctx.strokeStyle='#2a2540';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(ex+d*16,ey);ctx.lineTo(ex-d*8,ey-16);ctx.lineTo(ex-d*8,ey+16);ctx.closePath();ctx.fill();ctx.stroke();}
  for(const p of level.pads)if(seen(p.x)){
   const now=p===nextPad,r=now&&!opts.reduced?20+Math.sin(t/160)*3:20;
   ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fillStyle=p.hit?'#58d6c8':now?'#ffd447':'rgba(255,255,255,.7)';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#2a2540';ctx.stroke();
   if(p.hit)cell(prop('check'),p.x,p.y,30);else if(p.icon)cell(prop(p.icon),p.x,p.y,30);label(p.label,p.x,p.y-34,now?'#fff3c4':'#fffdf8');
  }
  if(level.goal<level.width){cell(prop('flag'),level.goal+22,GROUND-48,96);if(level.needHeld&&!w.held)label('습관 방울을 먼저!',level.goal+22,GROUND-110,'#efe6ff');if(level.needAll&&level.items.length)label(`단서 방울 ${level.items.length}개 남음`,level.goal+22,GROUND-110,'#efe6ff');}
  // 악당(왼쪽을 보는 그림이라 오른쪽으로 걸을 때 뒤집는다)
  for(const f of w.foes)if(!f.out&&seen(f.x)&&ready(art.foe)){const frame=Math.floor(t/220)%3,cx=f.x+f.w/2;ctx.save();ctx.translate(cx,0);if(f.dir>0)ctx.scale(-1,1);ctx.drawImage(art.foe,frame*112,0,112,112,-34,GROUND-66,68,68);ctx.restore();}
  // 주인공: 0 서기, 1~4 달리기, 5 뛰기, 6 내려오기, 7 놀람
  const h=w.hero,frame=h.hurt>.5?7:!h.ground?(h.vy<0?5:6):h.vx?1+Math.floor(t/90)%4:0;
  if(!(h.hurt>0&&Math.floor(t/80)%2)||opts.reduced){
   const sq=opts.reduced?0:squash;ctx.save();ctx.translate(h.x+HERO.w/2,h.y+HERO.h);ctx.scale((h.face<0?-1:1)*(1+sq),1-sq);
   if(ready(art.hero))ctx.drawImage(art.hero,frame*HERO_CELL,0,HERO_CELL,HERO_CELL,-36,-70,72,72);else{ctx.fillStyle='#1f9c93';ctx.fillRect(-HERO.w/2,-HERO.h,HERO.w,HERO.h);}
   ctx.restore();
   if(w.shield>0&&(w.shield>1.5||Math.floor(t/120)%2))bubble(h.x+HERO.w/2,h.y+HERO.h/2-4,36);
   for(let i=0;i<w.traces;i++)cell(prop('germ'),h.x+HERO.w/2+Math.cos(i*1.9)*15,h.y+8+i*8,14); // 몸에 묻은 흔적 모형
  }
  fx?.draw(ctx,t);
  for(const p of puffs){ctx.globalAlpha=Math.min(1,Math.max(0,p.life*3));ctx.fillStyle=p.color;ctx.fillRect(Math.round(p.x),Math.round(p.y),p.size,p.size);}
  ctx.globalAlpha=1;
  for(const f of floats){ctx.globalAlpha=Math.min(1,f.life*2);ctx.font=`800 15px ${font}`;ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#fffdf8';ctx.strokeText(f.text,f.x,f.y);ctx.fillStyle=f.color;ctx.fillText(f.text,f.x,f.y);}
  ctx.globalAlpha=1;
  if(flash>0&&!opts.reduced){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(0,0,canvas.width,canvas.height);}
 }
 function frame(t:number){
  if(closed)return;raf=requestAnimationFrame(frame);
  const dt=(t-last)/1000;last=t;
  if(live()){
   for(const ev of step(w,input,dt)){if(closed)return;on(ev);}
   squash*=Math.max(0,1-dt*9);shake=Math.max(0,shake-dt*26);flash=Math.max(0,flash-dt);
   if(w.hero.ground&&w.hero.vx&&!opts.reduced&&Math.random()<dt*9)puffs.push({x:w.hero.x+HERO.w/2-w.hero.face*10,y:GROUND-4,vx:-w.hero.face*30,vy:-30,life:.3,color:'#fffdf8',size:3});
   for(const p of puffs){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=300*dt;p.life-=dt;}
   for(const f of floats){f.y-=28*dt;f.life-=dt;}
   for(let i=puffs.length;i--;)if(puffs[i].life<=0)puffs.splice(i,1);
   for(let i=floats.length;i--;)if(floats[i].life<=0)floats.splice(i,1);
  }else input.left=input.right=input.jump=false;
  draw(t);
  canvas.dataset.x=String(Math.round(w.hero.x));canvas.dataset.air=w.hero.ground?'':'1';canvas.dataset.held=w.held; // 점검 스크립트와 보조 기기가 읽는 현재 위치
 }
 raf=requestAnimationFrame(frame);
 return {
  destroy(){closed=true;cancelAnimationFrame(raf);controller.abort();},
  openWall(id){const x=level.walls.find(x=>x.id===id);if(x){x.open=true;for(let y=GROUND-30;y>40;y-=60)burst(x.x+WALL_W/2,y,'#58d6c8',12);for(let y=GROUND;y>80;y-=90)fx?.spawn('poof',x.x+WALL_W/2,y);shake=8;}},
  setHeld(id){w.held=id;},
 };
}
