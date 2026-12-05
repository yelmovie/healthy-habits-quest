// 화면을 다시 그릴 때마다 붙이는 바탕 처리: 미션 장소 배경, 그림을 못 읽었을 때 다시 읽기 단추.
import {PAGES,asset} from '../data/game';
const STAGE_BACKDROPS:Record<string,string>={S1:'bg-plaza-20261116',S2:'bg-gym-20261116',S3:'bg-classroom-20261116',S4:'bg-cafeteria-20261116',S5:'bg-field-20261116'};
// 미션마다 지도 속 장소 그림을 활동 화면 뒤에 깐다(신호 광장·체육관·본관 교실·급식실·운동장).
export function setStageBackdrop(route:string){const stage=PAGES.find(p=>p.id===route)?.stage;const bg=stage?STAGE_BACKDROPS[stage]:'';// CSS 변수 속 상대 주소는 스타일 파일 위치 기준으로 풀리므로 문서 기준 절대 주소로 바꿔 넣는다.
 if(bg)document.body.style.setProperty('--stage-bg',`url("${new URL(asset(bg),document.baseURI).href}")`);else document.body.style.removeProperty('--stage-bg');document.body.classList.toggle('has-stage-bg',!!bg);}
export function bindImageRetry(root:ParentNode){
 root.querySelectorAll<HTMLImageElement>('img').forEach(img=>{img.addEventListener('error',()=>{img.classList.add('failed-image');img.alt='배경 그림을 불러오지 못했어요.';const scene=img.parentElement;if(scene&&!scene.querySelector('.image-retry')){const button=document.createElement('button');button.className='image-retry btn small';button.textContent='그림 다시 읽기';button.onclick=()=>{img.classList.remove('failed-image');img.src=img.src;button.remove();};scene.append(button);}}, {once:true});});
}
