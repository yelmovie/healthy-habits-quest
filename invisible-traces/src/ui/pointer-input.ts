// 활동 화면의 손 조작: 카드 끌어 놓기(마우스·손가락), 손 씻기 문지르기, 창문 밀기. 무엇을 할지는 main.ts가 넘긴 함수가 정한다.
export type Dragged={kind:string;id:string};
// 이보다 덜 밀린 손가락은 끌기가 아니라 누름이다(크롬이 click으로 치는 거리와 같다).
const SLIP=15;
// 끌기·문지르기·밀기를 막 끝낸 손가락이 이어서 「클릭」으로 들어오지 않게 잠깐 막는다.
let suppressUntil=0;
export const clickSuppressed=()=>Date.now()<suppressUntil;
const suppress=(ms:number)=>{suppressUntil=Date.now()+ms;};

// 손바닥 자국 하나(또는 붙여 댄 두 손끝)의 크기쯤. shortcut: 어림값이다. 실제 태블릿에서 재면 맞춘다.
const PALM=130;
type Spot={x:number;y:number};
// at: 처음 누른 자리, from·now·mark: 화면에서 처음 자리·지금 자리·가장 최근에 다른 손가락이 닿았을 때의 자리, far: 처음 자리에서 가장 멀리 간 거리
type Finger={el:HTMLElement|null;card:boolean;at:Spot;from:Spot;now:Spot;mark:Spot;far:number;since:number;many:boolean;mixed:boolean};
const gap=(a:Spot,b:Spot)=>Math.hypot(a.x-b.x,a.y-b.y);
const taps=new Set<number>();
/** 방금 뗀 손가락이 지도를 누른 것인가. 지도는 손가락을 직접 받으므로 여기에 물어본다. */
export const isTap=(id:number)=>taps.has(id);

/**
 * 손가락이 둘 이상 닿아 있거나(손바닥, ▶를 누른 엄지) 누르다가 조금 밀리면 브라우저가 click을 내지 않는다(안드로이드는 8px부터).
 * 같이 닿은 손가락 가운데 누른 손가락을 골라 처음 누른 자리의 click을 대신 낸다. pointer 신호는 밀리는 순간 끊기기도 해서(pointercancel) touch 신호로 잰다.
 */
export function installFirmTap(){
 const on=new Map<number,Finger>(),quiet={capture:true,passive:true};let made=0;
 const button=(n:Element|null)=>n?.closest<HTMLElement>('button,a,summary,label,[data-action]')??n?.closest<HTMLElement>('canvas')??null,isMap=(el:HTMLElement)=>el.tagName==='CANVAS';
 const fresh=(t:Finger,now:number)=>now-t.since<700;
 const move=(p:Touch)=>{const t=on.get(p.identifier);if(t){t.now={x:p.screenX,y:p.screenY};t.far=Math.max(t.far,gap(t.now,t.from));if(t.far>=SLIP&&(t.mixed||!t.many))t.el=null;}return t;}; // 멀리 간 손가락은 제자리로 돌아와 떼도 누름이 아니다(끌기·문지르기). 달리기 단추를 누른 채로는 끌 것이 없어서 누름으로 남긴다
 // m이 끌거나 벌리는 중이라 같이 닿은 o는 누름이 아닌가. 끌다가 멈춰 있어도 그렇다(얹자마자 40px쯤 밀리는 손바닥은 끄는 것이 아니다). m이 한참 아래에 있으면 구르는 손바닥일 수 있어서 많이 움직였을 때만 그렇게 본다.
 const pulls=(m:Finger,o:Finger)=>{const d=gap(m.now,m.mark);return d>=SLIP*2||(d>=8||m.far>=(m.card?SLIP:60))&&m.now.y-o.now.y<PALM;};
 // 같이 닿은 손가락 가운데 이쪽이 누른 손가락인가. 손바닥은 오래 얹혀 있거나 손가락보다 아래에 있다. 가릴 수 없으면 누르지 않는다(틀린 답으로 세지 않게).
 const chosen=(t:Finger,now:number)=>{const rest=[...on.values()];
  if(!fresh(t,now)||rest.some(o=>pulls(o,t)||gap(o.now,t.now)<PALM&&(o.el===t.el||o.far>=SLIP||!fresh(o,now))))return false; // 가까이 있는 것은 한 손바닥의 자국이거나 붙여 댄 두 손끝이다. 마지막에 떨어지는 쪽이 정한다. 밀린 것 옆에 닿은 것도 같은 손바닥이다
  let ok=true;const lead=isMap(t.el!)?0:PALM; // 지도는 잘못 눌러도 걷기뿐이라 조금만 위여도 손가락으로 본다. 지도에 댄 손바닥은 단추를 막지 않는다
  for(const o of rest)if(fresh(o,now)&&o.el&&(isMap(t.el!)||o.el!==t.el&&!isMap(o.el))){const dy=o.now.y-t.now.y;if(dy<lead)ok=false;if(dy>-lead)o.el=null;}
  if(ok)for(const o of rest)o.el=null;
  return ok;};
 window.addEventListener('touchstart',e=>{taps.clear();
  const touching=[...e.touches].map(p=>p.identifier);for(const id of on.keys())if(!touching.includes(id))on.delete(id); // 화면이 바뀌며 사라진 단추에 닿아 있던 손가락은 떼도 신호가 안 온다
  for(const p of e.changedTouches){const n=p.target as Element,el=button(n),from={x:p.screenX,y:p.screenY};if(!el?.matches('[data-run]'))on.set(p.identifier,{el,card:!!n.closest('[data-drag]'),at:{x:p.clientX,y:p.clientY},from,now:from,mark:from,far:0,since:e.timeStamp,many:false,mixed:false});}
  // 달리기 단추를 누른 엄지는 손바닥이 아니라서 적지 않는다. 그 엄지하고만 같이 닿은 손가락은 달리기 안에서는 가릴 것 없이 누름이다(천천히 눌러도).
  for(const t of on.values()){t.mark=t.now;if(touching.length>1){t.many=true;if(on.size>1||!t.el?.closest('[data-runner]'))t.mixed=true;}}},quiet);
 window.addEventListener('touchmove',e=>{for(const p of e.changedTouches)move(p);},quiet);
 window.addEventListener('touchcancel',e=>{taps.clear();for(const p of e.changedTouches)on.delete(p.identifier);},quiet);
 window.addEventListener('touchend',e=>{const now=e.timeStamp;taps.clear();for(const p of e.changedTouches){const t=move(p);on.delete(p.identifier);if(!t)continue;
  if(t.far>=SLIP)for(const o of on.values())if(t.now.y-o.now.y<PALM)o.el=null; // 끌던 손가락을 뗐다. 그때 닿아 있는 것은 손바닥이다
  if(!t.el||t.mixed&&!chosen(t,now))continue;
  if(isMap(t.el)){taps.add(p.identifier);continue;}
  if(!(t.many||t.far>5&&fresh(t,now))||t.el.matches(':disabled'))continue; // 오래 대고 있다가 밀려서 뗀 것은 망설인 것이다
  const at=t.far<SLIP?t.at:{x:p.clientX,y:p.clientY},under=document.elementFromPoint(at.x,at.y);if(button(under)!==t.el)continue; // 멀리 밀렸으면 뗀 자리도 그 단추여야 한다
  under!.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window,detail:1,clientX:at.x,clientY:at.y}));made=now;}},quiet);
 // 그래도 브라우저가 click을 내면 버린다(한 번 누른 것이 두 번이 되지 않게). 새로 누르기 시작하면(마우스도) 그만 버린다.
 window.addEventListener('pointerdown',()=>{made=0;},true);
 window.addEventListener('click',e=>{if(made&&e.isTrusted&&e.detail&&e.timeStamp-made<400){e.preventDefault();e.stopImmediatePropagation();}},true);
}

// 손 씻기: 문지르면(끌기) 한 번에, 톡 누르면 세 번에 한 부분이 깨끗해진다. 키보드는 바로 완료.
const rub:Record<string,number>={};
export function addRub(el:HTMLElement,id:string,amount:number){rub[id]=Math.min(100,(rub[id]??0)+amount);el.style.setProperty('--rub',`${rub[id]}%`);el.style.setProperty('--dirt',`${1-rub[id]/100}`);el.classList.add('rubbing');return rub[id]>=100;}
export function clearRub(id:string){delete rub[id];}
export function installRub(root:HTMLElement,{canRub,finish}:{canRub:(id:string)=>boolean;finish:(id:string,key:string)=>void}){
 let rubbing:{id:string;key:string;el:HTMLElement;x:number;y:number;pointer:number}|null=null;
 root.addEventListener('pointerdown',e=>{const el=(e.target as HTMLElement).closest<HTMLElement>('.hand-zone');if(!el||!canRub(el.dataset.id!))return;rubbing={id:el.dataset.id!,key:el.dataset.key??'',el,x:e.clientX,y:e.clientY,pointer:e.pointerId};});
 window.addEventListener('pointermove',e=>{const r=rubbing;if(!r||e.pointerId!==r.pointer||!r.el.isConnected)return;const d=Math.hypot(e.clientX-r.x,e.clientY-r.y);r.x=e.clientX;r.y=e.clientY;if(d<2)return;if(addRub(r.el,r.id,d/3.2)){rubbing=null;suppress(450);finish(r.id,r.key);}});
 window.addEventListener('pointerup',()=>{rubbing=null;});
 window.addEventListener('pointercancel',()=>{rubbing=null;});
}

export function installDragDrop(root:HTMLElement,{sealed,drop}:{sealed:()=>boolean;drop:(d:Dragged,el:HTMLElement)=>void}){
 let dragged:Dragged|null=null;
 // 태블릿·전자칠판: HTML 드래그는 터치에서 동작하지 않아 손가락 끌기를 포인터 이벤트로 따로 처리한다. 손바닥이 다른 카드에 닿아 있어도 끌리게 손가락마다 따로 적는다.
 const touchDrags=new Map<number,{kind:string;id:string;source:HTMLElement;x:number;y:number;ghost:HTMLElement|null;over:HTMLElement|null}>();
 root.addEventListener('dragstart',e=>{const el=(e.target as HTMLElement).closest<HTMLElement>('[data-drag]');if(!el||sealed()||touchDrags.size){e.preventDefault();return;}dragged={kind:el.dataset.drag!,id:el.dataset.id!};e.dataTransfer?.setData('text/plain',el.dataset.id!);});
 root.addEventListener('dragover',e=>{const el=(e.target as HTMLElement).closest<HTMLElement>('[data-drop]');if(el&&dragged?.kind===el.dataset.drop){e.preventDefault();el.classList.add('drop-hover');}});
 root.addEventListener('dragleave',e=>(e.target as HTMLElement).closest('[data-drop]')?.classList.remove('drop-hover'));
 root.addEventListener('drop',e=>{const el=(e.target as HTMLElement).closest<HTMLElement>('[data-drop]');if(!el||!dragged||sealed())return;e.preventDefault();el.classList.remove('drop-hover');if(el.dataset.drop!==dragged.kind)return;const d=dragged;dragged=null;drop(d,el);});
 root.addEventListener('dragend',()=>{dragged=null;root.querySelectorAll('.drop-hover').forEach(x=>x.classList.remove('drop-hover'));});
 root.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;const el=(e.target as HTMLElement).closest<HTMLElement>('[data-drag]');if(!el||sealed())return;touchDrags.set(e.pointerId,{kind:el.dataset.drag!,id:el.dataset.id!,source:el,x:e.clientX,y:e.clientY,ghost:null,over:null});});
 window.addEventListener('pointermove',e=>{const t=touchDrags.get(e.pointerId);if(!t)return;if(!t.ghost){if(Math.hypot(e.clientX-t.x,e.clientY-t.y)<SLIP)return;const r=t.source.getBoundingClientRect();const ghost=t.source.cloneNode(true) as HTMLElement;ghost.classList.add('drag-ghost');ghost.setAttribute('aria-hidden','true');Object.assign(ghost.style,{left:`${r.left}px`,top:`${r.top}px`,width:`${r.width}px`,height:`${r.height}px`});document.body.append(ghost);t.ghost=ghost;t.source.classList.add('dragging');}
  t.ghost.style.transform=`translate(${e.clientX-t.x}px,${e.clientY-t.y}px) rotate(-2deg)`;const under=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-drop]')??null;const target=under&&under.dataset.drop===t.kind?under:null;if(t.over!==target){t.over?.classList.remove('drop-hover');target?.classList.add('drop-hover');t.over=target;}});
 function endTouchDrag(e:PointerEvent,cancel:boolean){const t=touchDrags.get(e.pointerId);if(!t)return;touchDrags.delete(e.pointerId);if(!t.ghost)return;t.ghost.remove();t.source.classList.remove('dragging');t.over?.classList.remove('drop-hover');if(!cancel&&t.over&&!sealed())drop(t,t.over);suppress(450);}
 window.addEventListener('pointerup',e=>endTouchDrag(e,false));window.addEventListener('pointercancel',e=>endTouchDrag(e,true));
}

/** 오른쪽으로 40px 넘게 밀면 swipe(종류, id). epoch가 바뀌면(다시 그렸으면) 무시한다. */
export function installSwipe(root:HTMLElement,{epoch,sealed,swipe}:{epoch:()=>number;sealed:()=>boolean;swipe:(kind:string,key:string)=>void}){
 let gesture:{x:number;id:number;kind:string;key:string;epoch:number}|null=null;
 root.addEventListener('pointerdown',e=>{const el=(e.target as HTMLElement).closest<HTMLElement>('[data-gesture]');if(el&&!el.hasAttribute('disabled')&&!sealed()&&e.button===0){gesture={x:e.clientX,id:e.pointerId,kind:el.dataset.gesture!,key:el.dataset.id??'',epoch:epoch()};el.setPointerCapture(e.pointerId);}});
 root.addEventListener('pointerup',e=>{if(gesture&&gesture.id===e.pointerId&&gesture.epoch===epoch()){const g=gesture;gesture=null;if(e.clientX-g.x>40){suppress(300);swipe(g.kind,g.key);}}});
 root.addEventListener('pointercancel',()=>gesture=null);
 return {cancel(){gesture=null;}};
}
// 방금 누르거나 놓은 자리. 틀리면 그 자리가 살짝 흔들리고, 맞게 놓으면 톡 튄다(소리·안내와 함께 손끝에서 바로 보이게).
export function nudgeHit(root:HTMLElement,[a,id]:[string,string],kind:'ok'|'miss'){if(!a)return;requestAnimationFrame(()=>{const el=root.querySelector<HTMLElement>(`[data-action="${a}"][data-id="${CSS.escape(id)}"]`);const part=el?.querySelector<HTMLElement>('.scan-lens')??el;if(!part)return;part.classList.remove('nudge-ok','nudge-miss');void part.offsetWidth;part.classList.add(`nudge-${kind}`);part.addEventListener('animationend',()=>part.classList.remove(`nudge-${kind}`),{once:true});});}
