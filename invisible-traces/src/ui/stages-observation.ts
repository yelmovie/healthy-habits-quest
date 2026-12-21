import {DATA,SITES,CLUE_ICONS,CLUE_NAMES,TARGETS} from '../data/game';
import type {State} from '../simulation/model';
import type {View} from './render';
import {btn,image} from './render-parts';
import {icon} from './icons';
import {clueCheckLabel} from './learning-guidance';
import {missStep,HINT_KEYS,relationRuledOut,scanHalf} from './hint-ladder';
import {scanStep,scanHeld} from './tap-gate';

// 생활 영역 그림: 집에서 쉬는 아이·빈자리가 생긴 모둠·바뀐 학급 일정
const IMPACT_ART=['impact-self-20261116','impact-others-20261116','impact-school-20261116'];
const siteNames:Record<string,string>={classroom:'교실',cafeteria:'급식실',gym:'체육관'};
// 단서를 이은 생활 상황에 과학에서 쓰는 감염 과정 이름을 붙인다(2026-12-21, 4과08-02: 접촉·비말·공기·타액).
const ROUTE_NAMES:Record<string,string>={contact:'과학 이름: 접촉으로 옮겨요','shared-environment':'과학 이름: 공기로 옮겨요',respiratory:'과학 이름: 침방울(비말)로 옮겨요',meal:'과학 이름: 침(타액)·음식으로 옮겨요'};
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
// 신호를 찾으면 무엇이 보였는지 한 줄로 알려 준다. 다음 장(P02)의 단서를 고르는 실마리가 된다.
const signalCaptions:Record<string,string>={classroom:'가리지 않고 기침한 자리 앞 책상에 흔적이 보여요',cafeteria:'함께 먹는 그릇과 숟가락에 흔적이 보여요',gym:'함께 쓴 공과 손에 흔적이 남았어요'};
// 원본 그림의 위치(%). 사진에 없는 사건·소품은 같은 자리 위에 삽화로 얹는다.
const clueSpots:Record<string,[number,number]> = {
  CL01:[11,28], CL05:[49,50], CL06:[80.5,19],
  CL04:[44.5,74], CL08:[88.5,14],
  CL02:[23.5,46], CL03:[86,57], CL07:[57,86],
};
const focusTabs=(active:string,items:[string,string][])=>`<nav class="obs-focus-tabs" aria-label="활동 보기">${items.map(([id,label])=>btn(label,'focus',active===id?'small selected':'small',`data-id="${id}" aria-pressed="${active===id}"`)).join('')}</nav>`;

function clueHotspot(clue: typeof DATA.clues[number], s: State, v: View) {
  const {id,text}=clue, [x,y]=clueSpots[id];
  const selected=s.clues.includes(id);
  return `<button type="button" class="clue-hotspot ${v.clue===id?'inspected':''}" style="--clue-x:${x}%;--clue-y:${y}%" data-action="clue" data-id="${id}" aria-label="${CLUE_NAMES[id]}" aria-describedby="detail-${id}" aria-pressed="${selected}"><span class="clue-hotspot-mark" aria-hidden="true">${icon(selected?'check':'search',22)}</span></button><span id="detail-${id}" hidden>${text}</span>`;
}

// 작은 화면은 활동의 초점만 전환한다. 단서 선택·정답 연결은 학습자가 직접 한다.
export function observationPages(s:State,v:View):string {
  switch(s.route){
    case 'P01':return `<section class="observation-page observation-p01">
      <p class="mission-question">어디에 <b>신호</b>가 있을까요?</p>
      <div class="obs-scan-toolbar"><nav class="obs-site-tabs" aria-label="살펴볼 장소">${SITES.map(x=>btn(`${icon(s.found.includes(x.id)?'check':x.icon,20)}<span>${siteNames[x.id]}</span>`,'site-preview',v.site===x.id?'small selected':'small',`data-id="${x.id}" aria-pressed="${v.site===x.id}"`)).join('')}</nav></div>
      <p class="trace-model-notice">보랏빛은 모형에서 옮겨 가는 흔적이에요.</p><div class="site-scenes">${SITES.map(x=>{const found=s.found.includes(x.id);return `<button class="site-scene ${found?'discovered':''} ${v.site===x.id?'obs-current':''} ${!found?'obs-next':''} ${!found&&missStep(HINT_KEYS.scan(x.id))>=3?`obs-half-${scanHalf(SIGNAL_SPOTS[x.id][0])}`:''}" data-action="discover" data-id="${x.id}" aria-label="${x.name} ${found?'현장 조사하기':'신호 찾기'}"><span class="obs-site-visual" data-scan="${x.id}" style="--hx:${SIGNAL_SPOTS[x.id][0]}%;--hy:${SIGNAL_SPOTS[x.id][1]}%;--view:${SITE_VIEW[x.id][0]}% ${SITE_VIEW[x.id][1]}%">${image(x.image,'site-image')}<span class="signal-spot ${found?'found':''}" aria-hidden="true"></span><span class="scanner-orb scan-lens" style="${found?'left:var(--hx);top:var(--hy)':''}">${icon(found?'check':'search',38)}</span><span class="obs-viewfinder" aria-hidden="true"></span>${found?`<span class="signal-caption">${signalCaptions[x.id]}</span>`:''}</span><span class="site-bottom"><strong>${siteNames[x.id]}</strong></span></button>`;}).join('')}</div>
    </section>`;
    case 'P02':{
      const clues=DATA.clues.filter(c=>c.site===v.site), tray=v.focus==='tray', review=s.clues.length===5&&!s.completed.includes('P02');
      const inspected=clues.find(c=>c.id===v.clue);
      return `<section class="observation-page observation-p02 ${tray?'obs-mode-tray':'obs-mode-clues'}">
        <p class="mission-question">사건을 설명할 <b>단서 5개</b>를 골라요.</p>
        <div class="obs-toolbar">${focusTabs(tray?'tray':'clues',[['clues','현장'],['tray',`단서함 ${s.clues.length}/5`]])}<nav class="obs-site-tabs" aria-label="조사 장소">${SITES.map(x=>btn(siteNames[x.id],'site',v.site===x.id?'small selected':'small',`data-id="${x.id}" aria-pressed="${v.site===x.id}"`)).join('')}</nav><label class="obs-site-picker"><select data-select="observation-site" aria-label="조사 장소">${SITES.map(x=>`<option value="${x.id}" ${v.site===x.id?'selected':''}>${siteNames[x.id]}</option>`).join('')}</select></label></div>
        <div class="evidence-layout"><div class="clue-board">
          <div class="clue-visual"><div class="clue-scene" aria-label="${siteNames[v.site]} 조사 그림">${image(SITES.find(x=>x.id===v.site)!.image,'clue-backdrop')}${clues.map(c=>clueHotspot(c,s,v)).join('')}</div></div>
          ${inspected?`<div class="clue-field-note" role="status">${icon(CLUE_ICONS[inspected.id],23)}<div><b>${CLUE_NAMES[inspected.id]}</b><span>${inspected.text}</span></div></div>`:''}
        </div>
        <aside class="evidence-tray"><div class="panel-heading ${v.replacement?'obs-replacement':''}">${icon('bag',22)}<b>단서함 ${s.clues.length}/5</b></div>${s.clues.length===5?`<p class="obs-clue-check" role="status">${clueCheckLabel(s)}</p>`:''}<div class="obs-evidence-slots ${review||v.replacement?'reviewing':''}">${Array.from({length:5},(_,i)=>{const id=s.clues[i];return id?`<button class="evidence-slot filled" data-action="remove-clue" data-id="${id}" aria-label="${CLUE_NAMES[id]} ${v.replacement?'교체':'빼기'}">${icon(CLUE_ICONS[id],20)}<b>${CLUE_NAMES[id]}</b>${icon(v.replacement?'undo':'close',17)}</button>`:`<div class="evidence-slot" aria-hidden="true">${icon('bag',20)}</div>`;}).join('')}</div></aside></div>
      </section>`;
    }
    case 'P03':{
      const targets=v.focus==='targets';
      return `<section class="observation-page observation-p03 ${targets?'obs-mode-targets':'obs-mode-sources'}"><p class="mission-question">단서를 <b>어떤 생활 상황</b>에 연결할까요?</p>${focusTabs(targets?'targets':'sources',[['sources','단서'],['targets','생활 상황']])}
      <div class="relationship-board"><div class="source-cards">${s.clues.map(id=>`<button class="source-card ${v.clue===id?'selected':''} ${s.relations[id]?'linked':''} ${!v.clue&&!s.completed.includes('P03')?'obs-next':''}" draggable="true" data-drag="relation" data-id="${id}" data-action="select-clue" aria-pressed="${v.clue===id}"><span class="clue-icon">${icon(CLUE_ICONS[id],30)}</span><span><strong>${CLUE_NAMES[id]}</strong>${s.relations[id]?`<small>${TARGETS.find(t=>t.id===s.relations[id])?.name}</small>`:''}</span>${icon(s.relations[id]?'check':v.clue===id?'arrow':'link',20)}</button>`).join('')}</div>
      <div class="obs-target-section">${v.clue?`<div class="obs-active-selection ready"><b>${CLUE_NAMES[v.clue]}</b>${icon('arrow',22)}</div>`:''}<div class="target-cards">${TARGETS.map(t=>{const attached=Object.entries(s.relations).filter(([,target])=>target===t.id),out=!!v.clue&&missStep(HINT_KEYS.relation(v.clue))>=3&&relationRuledOut(v.clue)===t.id;return `<button class="target-card ${attached.length?'obs-linked-target':''} ${v.clue&&!out?'obs-next':''} ${out?'obs-ruled-out':''}" ${out?'disabled':''} data-action="link-target" data-id="${t.id}" data-drop="relation" aria-label="${t.name}, 연결한 단서 ${attached.length}개"><span class="obs-target-title"><span class="target-icon">${icon(t.icon,30)}</span><strong>${t.name}</strong></span>${relationshipScene(t.id)}${attached.length?`<small class="obs-science-name">${ROUTE_NAMES[t.id]}</small>`:''}<span class="obs-link-count">${attached.length?`${icon('check',17)} ${attached.length}개 연결`:icon('arrow',19)}</span></button>`;}).join('')}</div></div></div>
      </section>`;
    }
    case 'P04':{
      // 빠른 분류: 아직 놓지 않은 카드가 차례로 위에 올라오고, 그림 하나만 누르면 된다.
      const placed=Object.values(s.impacts),current=v.effect||DATA.p04.links.find(x=>!placed.includes(x.id))?.id||'';
      const domains=v.focus!=='effects',selected=DATA.p04.links.find(x=>x.id===current);
      // 세 번 틀리면 아직 비어 있는 틀린 그림 하나를 빼서 두 개 가운데 고르게 한다.
      const ruledOut=selected&&missStep(HINT_KEYS.impact(selected.id))>=3?['school','others','self'].find(d=>d!==selected.domain&&!s.impacts[d])??'':'';
      return `<section class="observation-page observation-p04 ${domains?'obs-mode-domains':'obs-mode-effects'}"><p class="mission-question"><b>누구의 생활</b>에 영향을 줄까요?</p>${focusTabs(domains?'domains':'effects',[['effects','영향 카드'],['domains','생활 영역']])}
      <div class="impact-layout"><div class="impact-effects">${DATA.p04.links.map(x=>`<button class="impact-effect ${current===x.id?'selected current-card':''} ${Object.values(s.impacts).includes(x.id)?'linked':''} ${current===x.id?'obs-next':''}" data-action="select-effect" data-id="${x.id}" draggable="true" data-drag="impact" aria-pressed="${current===x.id}">${icon('file',30)}<span>${x.effect}</span>${icon(Object.values(s.impacts).includes(x.id)?'check':current===x.id?'arrow':'link',20)}</button>`).join('')}</div>
      <div class="obs-impact-targets">${selected?`<div class="obs-active-selection ready"><b>${selected.effect}</b></div>`:''}<div class="impact-domains">${['self','others','school'].map((d,i)=>{const x=DATA.p04.links.find(x=>x.id===s.impacts[d]),out=d===ruledOut;return `<button class="impact-domain domain-${i} ${x?'obs-impact-linked':''} ${selected&&!out?'obs-next':''} ${out?'obs-ruled-out':''}" ${out?'disabled':''} data-action="impact-domain" data-id="${d}" data-drop="impact"><span class="obs-impact-scene obs-impact-art" aria-hidden="true">${image(IMPACT_ART[i],'obs-impact-image')}</span><strong>${['나','친구·주변 사람','학급·학교생활'][i]}</strong>${x?`<small class="obs-domain-reason">${icon('check',18)}<span>${x.reason}</span></small>`:''}</button>`;}).join('')}</div></div></div>
      </section>`;
    }
    default:return '';
  }
}

// 생활 상황 그림(손·물건 / 함께 있는 환경 / 기침 / 음식·식기). CSS 아이콘 대신 장면 그림으로 보여 준다.
const RELATION_ART:Record<string,string>={contact:'rel-contact-20261116','shared-environment':'rel-environment-20261116',respiratory:'rel-respiratory-20261116',meal:'rel-meal-20261116'};
function relationshipScene(id:string):string {
  return `<span class="obs-relationship-scene obs-relationship-art" aria-hidden="true">${image(RELATION_ART[id],'obs-rel-image')}</span>`;
}
// P01 돋보기: 그림 위에서 움직이면 따라오고, 흔적 자리에 닿으면 신호를 찾는다. 키보드는 바로 찾는다.
export function scanAt(vis:HTMLElement,id:string,x:number,y:number){const r=vis.getBoundingClientRect(),px=(x-r.left)/r.width*100,py=(y-r.top)/r.height*100;const lens=vis.querySelector<HTMLElement>('.scan-lens');if(lens){lens.style.left=`${Math.max(8,Math.min(92,px))}%`;lens.style.top=`${Math.max(10,Math.min(90,py))}%`;}const [hx,hy]=signalInBox(id,r.width,r.height);const d=Math.hypot(px-hx,(py-hy)*r.height/r.width);lens?.classList.toggle('near',d<34);return scanStep(id,px,py,d,Date.now());}
// P01: 신호 자리는 그림 기준이다. 칸 비율에 맞춰 화면 자리로 옮겨 둔다(그릴 때마다, 화면 크기가 바뀔 때마다).
export function placeSignals(root:ParentNode){root.querySelectorAll<HTMLElement>('.obs-site-visual[data-scan]').forEach(vis=>{const r=vis.getBoundingClientRect();if(!r.width||!r.height)return;const [x,y]=signalInBox(vis.dataset.scan!,r.width,r.height);vis.style.setProperty('--hx',`${x}%`);vis.style.setProperty('--hy',`${y}%`);});}
// 신호 위를 처음 짚은 누름(scanHeld)은 「이 자리에는 없어요」 안내 없이 돋보기만 밝힌다. 한 번 더 짚거나 조금 움직이면 찾는다. main.ts보다 먼저 읽는다(캡처 단계).
if(typeof document!=='undefined')document.addEventListener('click',e=>{const b=(e.target as Element|null)?.closest?.<HTMLElement>('#app .site-scene[data-action="discover"]:not(.discovered)'),vis=b?.querySelector<HTMLElement>('.obs-site-visual[data-scan]');if(!vis||!e.detail)return;scanAt(vis,vis.dataset.scan!,e.clientX,e.clientY);if(scanHeld())e.stopPropagation();},true);
