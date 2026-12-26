import {DATA,SITES,CLUE_NAMES,CLUE_GERMS,TARGETS,clueArt} from '../data/game';
import type {State} from '../simulation/model';
import type {View} from './render';
import {btn,germs,image} from './render-parts';
import {icon} from './icons';
import {learned} from './stages-cards';
import {runnerStage} from './stages-strategy';
import {missStep,HINT_KEYS,relationRuledOut,scanHalf} from './hint-ladder';
import {scanStep,scanHeld} from './tap-gate';

// 누구에게 생긴 일인지 고르는 그림: 집에서 쉬는 나·빈자리가 생긴 모둠·바뀐 학교 일정
const IMPACT_ART=['impact-self-20261116','impact-others-20261116','impact-school-20261116'];
const siteNames:Record<string,string>={classroom:'교실',cafeteria:'급식실',gym:'체육관'};
// 병균이 옮는 길마다 그 길로 잘 옮는 병(2026-12-24, 4과08-01: 생활 속 감염병의 사례). 사진을 놓은 뒤에만 보인다.
const PATH_DISEASES:Record<string,string>={contact:'눈병, 수족구병','shared-environment':'수두, 홍역',respiratory:'감기, 독감',meal:'장염, A형 간염'};
// 그림 속 흔적이 숨은 자리(그림 기준 %): 기침한 자리 앞 책상, 함께 먹는 그릇, 함께 잡은 공. 사람 몸 위에는 두지 않는다(누가 감염됐다는 표시로 읽히지 않게). 돋보기를 이 근처로 옮기면 신호를 찾는다.
export const SIGNAL_SPOTS:Record<string,[number,number]>={classroom:[50,67],cafeteria:[44.5,79],gym:[23.5,46]};
// 칸이 세로로 길거나 가로로 납작할 때 그림의 어느 쪽을 보여 줄지(object-position %). 흔적이 있는 장면이 잘려 나가지 않게 한다.
export const SITE_VIEW:Record<string,[number,number]>={classroom:[50,60],cafeteria:[45,79],gym:[16,46]};
/** 그림 기준 자리를 칸 기준 자리(%)로 바꾼다. 그림(16:9)은 칸을 가득 채우게 잘려 보이므로 칸 비율에 따라 달라진다. */
export function signalInBox(site:string,boxWidth:number,boxHeight:number):[number,number]{
  const [fx,fy]=SIGNAL_SPOTS[site]??[50,50],[px,py]=SITE_VIEW[site]??[50,50],scale=Math.max(boxWidth/16,boxHeight/9),w=16*scale,h=9*scale;
  const inside=(v:number)=>Math.max(8,Math.min(92,v));
  return [inside(((boxWidth-w)*px/100+fx/100*w)/boxWidth*100),inside(((boxHeight-h)*py/100+fy/100*h)/boxHeight*100)];
}
// 찾으면 병균이 어디에 있었는지 한 줄로 알려 준다. 다음 장(P02)의 단서를 고르는 실마리가 된다.
export const signalCaptions:Record<string,string>={classroom:'안 가리고 기침해서 책상에 병균이 묻었어요.',cafeteria:'같이 떠먹는 그릇에 병균이 묻었어요.',gym:'같이 잡은 공에 병균이 묻었어요.'};
// P02 단서판에 사진을 붙이는 순서: 상관있는 사진과 없는 사진을 섞는다(앞에서부터 다섯 장이 답이 되지 않게).
const BOARD_ORDER=['CL06','CL02','CL04','CL07','CL01','CL03','CL08','CL05'];
const clueText=(id:string)=>DATA.clues.find(c=>c.id===id)?.text??'';
const photo=(id:string)=>`<span class="photo-view">${image(clueArt(id))}</span><b>${CLUE_NAMES[id]}</b>`;

export function observationPages(s:State,v:View):string {
  switch(s.route){
    case 'P01':return `<section class="observation-page observation-p01">
      <div class="obs-scan-toolbar"><nav class="obs-site-tabs" aria-label="살펴볼 장소">${SITES.map(x=>btn(`${icon(s.found.includes(x.id)?'check':x.icon,20)}<span>${siteNames[x.id]}</span>`,'site-preview',v.site===x.id?'small selected':'small',`data-id="${x.id}" aria-pressed="${v.site===x.id}"`)).join('')}</nav></div>
      <div class="site-scenes">${SITES.map(x=>{const found=s.found.includes(x.id);return `<button class="site-scene ${found?'discovered':''} ${v.site===x.id?'obs-current':''} ${!found?'obs-next':''} ${!found&&missStep(HINT_KEYS.scan(x.id))>=3?`obs-half-${scanHalf(SIGNAL_SPOTS[x.id][0])}`:''}" data-action="discover" data-id="${x.id}" aria-label="${x.name} ${found?'단서 모으러 가기':'병균 찾기'}"><span class="obs-site-visual" data-scan="${x.id}" style="--hx:${SIGNAL_SPOTS[x.id][0]}%;--hy:${SIGNAL_SPOTS[x.id][1]}%;--view:${SITE_VIEW[x.id][0]}% ${SITE_VIEW[x.id][1]}%">${image(x.image,'site-image')}<span class="signal-spot ${found?'found':''}" aria-hidden="true">${found?'<i class="germ"></i><i class="germ"></i><i class="germ"></i>':''}</span><span class="scanner-orb scan-lens" style="${found?'left:var(--hx);top:var(--hy)':''}">${icon(found?'check':'search',38)}</span><span class="obs-viewfinder" aria-hidden="true"></span>${found?`<span class="signal-caption">${signalCaptions[x.id]}</span>`:''}</span><span class="site-bottom"><strong>${siteNames[x.id]}</strong></span></button>`;}).join('')}</div>
    </section>`;
    case 'P02':{
      // 먼저 세 장소를 달리며 단서 방울을 모으고(runner), 그다음 단서판의 사진 여덟 장에서 병균과 상관있는 다섯 장을 단서 상자에 넣는다(누르기·끌기 모두 됨).
      const done=s.completed.includes('P02'),full=s.clues.length===5,shaky=missStep(HINT_KEYS.clues)>=3;
      if(!done&&!s.clues.length&&!v.clueRun)return runnerStage(s,v);
      if(done)return `<section class="case-desk is-done"><div class="case-box" aria-label="완성한 단서 상자">${s.clues.map(id=>`<figure class="case-photo" aria-label="${clueText(id)}"><span class="photo-view">${image(clueArt(id))}${germs(CLUE_GERMS[id]??[])}</span><b>${CLUE_NAMES[id]}</b></figure>`).join('')}</div>${learned('P02')}</section>`;
      return `<section class="case-desk"><div class="case-board" aria-label="단서 사진 판">${BOARD_ORDER.map(id=>s.clues.includes(id)?'<span class="photo-gap" aria-hidden="true"></span>'
        :`<button type="button" class="photo-card ${v.replacement===id?'selected':''}" data-action="clue" data-id="${id}" draggable="true" data-drag="clue" aria-label="${CLUE_NAMES[id]}: ${clueText(id)}">${photo(id)}</button>`).join('')}</div>
        <aside class="case-box ${full?'is-full':''}" data-drop="clue" aria-label="단서 상자"><p class="case-count">${icon('bag',30)}<span>단서 상자</span><b>${s.clues.length} / 5</b></p>${Array.from({length:5},(_,i)=>{const id=s.clues[i];
        return id?`<button type="button" class="case-photo ${v.clue===id?'just-in':''} ${v.replacement?'swap':''} ${shaky&&full&&!DATA.clues.find(c=>c.id===id)?.core?'shaky':''}" data-action="remove-clue" data-id="${id}" data-drop="clue" aria-label="${CLUE_NAMES[id]} ${v.replacement?'바꾸기':'빼기'}">${photo(id)}<i>${icon(v.replacement?'undo':'close',18)}</i></button>`:`<span class="case-empty" aria-hidden="true">${i+1}</span>`;}).join('')}</aside>${s.clues.length?'':'<span class="drag-hand" aria-hidden="true"></span>'}</section>`;
    }
    case 'P03':{
      // 위에는 모은 사진, 아래에는 병균이 옮는 길 그림 네 장. 맞게 놓은 사진은 길 그림에 붙고, 그 길로 옮는 병 이름이 보인다.
      const done=s.completed.includes('P03');
      const photos=done?'':`<div class="path-photos">${s.clues.map(id=>s.relations[id]?'<span class="photo-gap" aria-hidden="true"></span>'
        :`<button type="button" class="photo-card path-photo ${v.clue===id?'selected':v.clue?'':'cue'}" draggable="true" data-drag="relation" data-id="${id}" data-action="select-clue" aria-pressed="${v.clue===id}" aria-label="${CLUE_NAMES[id]}: ${clueText(id)}">${photo(id)}</button>`).join('')}</div>`;
      return `<section class="path-page ${done?'is-done':''}">${photos}<div class="path-cards">${TARGETS.map(t=>{const attached=s.clues.filter(id=>s.relations[id]===t.id),out=!!v.clue&&missStep(HINT_KEYS.relation(v.clue))>=3&&relationRuledOut(v.clue)===t.id;
        return `<button type="button" class="path-card ${attached.length?'linked':''} ${v.clue&&!out?'cue':''} ${out?'obs-ruled-out':''}" ${out?'disabled':''} data-action="link-target" data-id="${t.id}" data-drop="relation" aria-label="${t.name}${attached.length?`, 놓은 사진 ${attached.map(id=>CLUE_NAMES[id]).join(', ')}`:''}"><strong>${icon(t.icon,26)}${t.name}</strong><span class="path-scene">${image(RELATION_ART[t.id])}${attached.map(id=>`<span class="path-pin">${image(clueArt(id))}</span>`).join('')}</span>${attached.length?`<small><b>${PATH_DISEASES[t.id]}</b>이 이렇게 옮아요.</small>`:''}</button>`;}).join('')}</div>${done?learned('P03'):''}</section>`;
    }
    case 'P04':{
      // 소식 카드가 한 장씩 크게 올라오고, 누구에게 생긴 일인지 그림 하나만 누르면 된다.
      const placed=Object.values(s.impacts),links=DATA.p04.links,current=v.effect||links.find(x=>!placed.includes(x.id))?.id||'',selected=links.find(x=>x.id===current&&!placed.includes(x.id));
      // 세 번 틀리면 아직 비어 있는 틀린 그림 하나를 빼서 두 개 가운데 고르게 한다.
      const ruledOut=selected&&missStep(HINT_KEYS.impact(selected.id))>=3?['school','others','self'].find(d=>d!==selected.domain&&!s.impacts[d])??'':'';
      return `<section class="who-page">${selected?`<div class="news-row"><button type="button" class="news-card" data-action="select-effect" data-id="${selected.id}" draggable="true" data-drag="impact" aria-pressed="true">${icon('file',40)}<b>${selected.effect}</b></button><span class="news-count" aria-label="카드 ${placed.length+1} / ${links.length}">${links.map(x=>`<i class="${placed.includes(x.id)?'done':x.id===selected.id?'now':''}">${placed.includes(x.id)?icon('check',18):''}</i>`).join('')}</span></div>`:''}
      <div class="who-cards">${['self','others','school'].map((d,i)=>{const x=links.find(x=>x.id===s.impacts[d]),out=d===ruledOut;return `<button type="button" class="who-card ${x?'linked':''} ${selected&&!x&&!out?'cue':''} ${out?'obs-ruled-out':''}" ${out?'disabled':''} data-action="impact-domain" data-id="${d}" data-drop="impact"><span class="who-art" aria-hidden="true">${image(IMPACT_ART[i])}</span><strong>${['나','친구','학교'][i]}</strong>${x?`<small>${icon('check',20)}<span>${x.reason}</span></small>`:''}</button>`;}).join('')}</div></section>`;
    }
    default:return '';
  }
}

// 병균이 옮는 길 그림(손 / 공기 / 기침 / 음식).
const RELATION_ART:Record<string,string>={contact:'rel-contact-20261116','shared-environment':'rel-environment-20261116',respiratory:'rel-respiratory-20261116',meal:'rel-meal-20261116'};
// P01 돋보기: 그림 위에서 움직이면 따라오고, 흔적 자리에 닿으면 신호를 찾는다. 키보드는 바로 찾는다.
export function scanAt(vis:HTMLElement,id:string,x:number,y:number){const r=vis.getBoundingClientRect(),px=(x-r.left)/r.width*100,py=(y-r.top)/r.height*100;const lens=vis.querySelector<HTMLElement>('.scan-lens');if(lens){lens.style.left=`${Math.max(8,Math.min(92,px))}%`;lens.style.top=`${Math.max(10,Math.min(90,py))}%`;}const [hx,hy]=signalInBox(id,r.width,r.height);const d=Math.hypot(px-hx,(py-hy)*r.height/r.width);lens?.classList.toggle('near',d<34);return scanStep(id,px,py,d,Date.now());}
// P01: 신호 자리는 그림 기준이다. 칸 비율에 맞춰 화면 자리로 옮겨 둔다(그릴 때마다, 화면 크기가 바뀔 때마다).
export function placeSignals(root:ParentNode){root.querySelectorAll<HTMLElement>('.obs-site-visual[data-scan]').forEach(vis=>{const r=vis.getBoundingClientRect();if(!r.width||!r.height)return;const [x,y]=signalInBox(vis.dataset.scan!,r.width,r.height);vis.style.setProperty('--hx',`${x}%`);vis.style.setProperty('--hy',`${y}%`);});}
// 신호 위를 처음 짚은 누름(scanHeld)은 「이 자리에는 없어요」 안내 없이 돋보기만 밝힌다(앞서 뜬 안내도 내린다). 한 번 더 짚거나 조금 움직이면 찾는다. main.ts보다 먼저 읽는다(캡처 단계).
if(typeof document!=='undefined')document.addEventListener('click',e=>{const b=(e.target as Element|null)?.closest?.<HTMLElement>('#app .site-scene[data-action="discover"]:not(.discovered)'),vis=b?.querySelector<HTMLElement>('.obs-site-visual[data-scan]');if(!vis||!e.detail)return;scanAt(vis,vis.dataset.scan!,e.clientX,e.clientY);if(scanHeld()){e.stopPropagation();document.querySelector('#toast.miss')?.removeAttribute('class');}},true);
