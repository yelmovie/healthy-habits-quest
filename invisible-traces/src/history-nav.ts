// 브라우저 뒤로 가기. history 칸의 깊이만 다루고, 화면을 바꾸는 일은 main.ts의 navigate가 한다.
import type {Route} from './simulation/model';
// 브라우저 뒤로 가기: 화면 단계(시작 0·지도 1·활동 2)를 history 칸으로 둬서 앱 안의 앞 화면으로 간다.
// 시작 화면에서 한 번 더 누르면 평소처럼 앱을 나간다. 앱 안 버튼으로 위 단계로 갈 때는 그만큼 history 를 되감는다.
export const depthOf=(r:Route)=>r==='C00'?0:r==='C01'?1:2;
export function installHistory(ctx:{route:()=>Route;lastRoute:()=>Route;canEnter:(r:Route)=>boolean;navigate:(r:Route,fromHistory:boolean)=>void;closeModal:()=>void}){
 let historyDepth=0,historyQuiet=0;
 function sync(route:Route){const want=depthOf(route);if(want>historyDepth){for(let d=historyDepth+1;d<=want;d++)history.pushState({it:d},'');}else if(want<historyDepth){historyQuiet++;history.go(want-historyDepth);}historyDepth=want;}
 addEventListener('popstate',e=>{if(historyQuiet){historyQuiet--;return;}document.querySelector<HTMLDialogElement>('.story-film-dialog')?.close();const it=Math.max(0,Math.min(2,Number((e.state as {it?:number}|null)?.it??0)));historyDepth=it;
 ctx.closeModal();if(depthOf(ctx.route())===it)return;
 const target:Route=it===0?'C00':it===1?'C01':ctx.lastRoute();if(ctx.canEnter(target))ctx.navigate(target,true);
 if(depthOf(ctx.route())!==historyDepth){historyDepth=depthOf(ctx.route());history.replaceState({it:historyDepth},'');}});
 // 저장된 활동·지도로 바로 열리면 history 칸이 하나뿐이다. 첫 조작 때 아래 단계 칸(시작·지도)을 깔아 뒤로 가기가 앱 안에서 멈추게 한다
 // (조작 없이 만든 칸은 브라우저가 뒤로 가기에서 건너뛸 수 있다).
 function boot(){historyDepth=depthOf(ctx.route());history.replaceState({it:historyDepth},'');
 if(historyDepth>0){const lay=()=>{removeEventListener('pointerdown',lay,true);removeEventListener('keydown',lay,true);if(historyQuiet||(history.state as {it?:number}|null)?.it!==historyDepth)return;const top=historyDepth;history.replaceState({it:0},'');for(let d=1;d<=top;d++)history.pushState({it:d},'');};addEventListener('pointerdown',lay,true);addEventListener('keydown',lay,true);}}
 return {sync,boot};
}
