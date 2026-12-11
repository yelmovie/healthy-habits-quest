// 활동 화면의 손 조작: 카드 끌어 놓기(마우스·손가락), 손 씻기 문지르기, 창문 밀기. 무엇을 할지는 main.ts가 넘긴 함수가 정한다.
export type Dragged={kind:string;id:string};
// 끌기·문지르기·밀기를 막 끝낸 손가락이 이어서 「클릭」으로 들어오지 않게 잠깐 막는다.
let suppressUntil=0;
export const clickSuppressed=()=>Date.now()<suppressUntil;
const suppress=(ms:number)=>{suppressUntil=Date.now()+ms;};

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
 // 태블릿·전자칠판: HTML 드래그는 터치에서 동작하지 않아 손가락 끌기를 포인터 이벤트로 따로 처리한다.
 let touchDrag:{kind:string;id:string;source:HTMLElement;x:number;y:number;pointer:number;ghost:HTMLElement|null;over:HTMLElement|null}|null=null;
 root.addEventListener('dragstart',e=>{const el=(e.target as HTMLElement).closest<HTMLElement>('[data-drag]');if(!el||sealed()||touchDrag){e.preventDefault();return;}dragged={kind:el.dataset.drag!,id:el.dataset.id!};e.dataTransfer?.setData('text/plain',el.dataset.id!);});
 root.addEventListener('dragover',e=>{const el=(e.target as HTMLElement).closest<HTMLElement>('[data-drop]');if(el&&dragged?.kind===el.dataset.drop){e.preventDefault();el.classList.add('drop-hover');}});
 root.addEventListener('dragleave',e=>(e.target as HTMLElement).closest('[data-drop]')?.classList.remove('drop-hover'));
 root.addEventListener('drop',e=>{const el=(e.target as HTMLElement).closest<HTMLElement>('[data-drop]');if(!el||!dragged||sealed())return;e.preventDefault();el.classList.remove('drop-hover');if(el.dataset.drop!==dragged.kind)return;const d=dragged;dragged=null;drop(d,el);});
 root.addEventListener('dragend',()=>{dragged=null;root.querySelectorAll('.drop-hover').forEach(x=>x.classList.remove('drop-hover'));});
 root.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||touchDrag)return;const el=(e.target as HTMLElement).closest<HTMLElement>('[data-drag]');if(!el||sealed())return;touchDrag={kind:el.dataset.drag!,id:el.dataset.id!,source:el,x:e.clientX,y:e.clientY,pointer:e.pointerId,ghost:null,over:null};});
 window.addEventListener('pointermove',e=>{const t=touchDrag;if(!t||e.pointerId!==t.pointer)return;if(!t.ghost){if(Math.hypot(e.clientX-t.x,e.clientY-t.y)<12)return;const r=t.source.getBoundingClientRect();const ghost=t.source.cloneNode(true) as HTMLElement;ghost.classList.add('drag-ghost');ghost.setAttribute('aria-hidden','true');Object.assign(ghost.style,{left:`${r.left}px`,top:`${r.top}px`,width:`${r.width}px`,height:`${r.height}px`});document.body.append(ghost);t.ghost=ghost;t.source.classList.add('dragging');}
  t.ghost.style.transform=`translate(${e.clientX-t.x}px,${e.clientY-t.y}px) rotate(-2deg)`;const under=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-drop]')??null;const target=under&&under.dataset.drop===t.kind?under:null;if(t.over!==target){t.over?.classList.remove('drop-hover');target?.classList.add('drop-hover');t.over=target;}});
 function endTouchDrag(e:PointerEvent,cancel:boolean){const t=touchDrag;if(!t||e.pointerId!==t.pointer)return;touchDrag=null;if(!t.ghost)return;t.ghost.remove();t.source.classList.remove('dragging');t.over?.classList.remove('drop-hover');if(!cancel&&t.over&&!sealed())drop(t,t.over);suppress(450);}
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
