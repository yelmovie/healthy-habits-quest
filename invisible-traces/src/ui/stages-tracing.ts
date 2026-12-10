import { labAssets } from '../data/lab-assets';
import { DATA, LABS, NODE_NAMES } from '../data/game';
import { missStep, HINT_KEYS } from './hint-ladder';
import { contactAt, EARLY_WASH, type State } from '../simulation/model';
import { icon } from './icons';
import { btn, image, playbackControls, windowIllustration } from './render-parts';
export const VISIBLE_LABS = LABS.filter(l => l.id !== 'contact');
export const nextLab = (s: State): string => VISIBLE_LABS.find(l => !s.labs.done.includes(l.id))?.id ?? 'synthesis';
import type { View } from './render';


export const synthesisReady = (actions: string[]) => ['coughEtiquette', 'ventilation'].every(id => actions.includes(id));

const nodeIcons = ['book', 'hand', 'ball', 'hand', 'door', 'hand'];
// 사물 그림: 책·손·공·손·문손잡이·손. 같은 손이라도 이름표로 누구의 손인지 구분한다.
const nodeArt = [labAssets.book, labAssets.handPalm, labAssets.ball, labAssets.handPalm, labAssets.door, labAssets.handPalm];
const nodeImage = (i: number) => `<img src="${nodeArt[i].src}" alt="" width="${nodeArt[i].width}" height="${nodeArt[i].height}" decoding="async" draggable="false">`;
/** 손 씻기 전후 비교 숫자. 숫자 옆에 모형 속 흔적이라는 뜻을 함께 쓴다(실제 감염자 수가 아님). */
export const traceResult = (before: number, after: number) => `모형 속 흔적 ${before}곳 → ${after}곳 (실제 감염자 수가 아니에요)`;
/** 손을 씻어 흔적이 없어진 손과, 그 덕분에 흔적이 옮겨 오지 않은 곳을 쉬운 말로 구분한다. */
export const preventedLabel = (node: string) => node === 'studentA' ? '씻어 냄' : '안 옮겨 옴';
const interventionNames = ['공을 만지기 전', '공을 만진 뒤', 'B가 공을 받은 뒤', 'B가 문손잡이를 잡은 뒤'];
// 사건마다 누가 무엇을 만졌는지 한 문장. 시간 막대와 함께 바뀐다. 「처음」은 시작한 곳(답)을 말하지 않는다.
const SCENES = ['아직 아무도 만지지 않았어요.', '학생 A가 책을 만졌어요.', '학생 A가 공을 만졌어요.', '학생 B가 그 공을 받았어요.', '학생 B가 문손잡이를 잡았어요.', '학생 C가 문손잡이를 잡았어요.'];
export const sceneNumber = (tick: number) => Math.floor(tick + 1e-6);
export const timeLabel = (tick: number) => `사건 ${sceneNumber(tick)} / 5`;
/** 지금 시간에 벌어진 일 한 줄. 손 씻는 때를 넣었으면 그 순간도 이야기에 넣는다. */
export function sceneCaption(tick: number, intervention: number | null = null): string {
  const n = sceneNumber(tick);
  const head = n ? `사건 ${n}` : '처음';
  if (intervention !== null && Math.ceil(intervention) === n) return `${head} · 학생 A가 손을 씻었어요. 그 뒤 ${SCENES[n]}`;
  return `${head} · ${SCENES[n]}${intervention !== null && tick >= intervention && n < intervention ? ' 그리고 학생 A가 손을 씻었어요.' : ''}`;
}
function traceStop(s: State, node: string, i: number, trace: Set<string>, avoided: string[]): string {
  const source = s.timeline.source === node;
  const choosingSource = s.timeline.source !== 'book';
  const tag = choosingSource ? 'button' : 'div';
  const action = choosingSource ? `data-action="source" data-id="${node}" aria-pressed="${source}"` : '';
  return `<div class="trace-stop"><${tag} class="trace-node ${trace.has(node)?'has-trace':''} ${source?'source':''} ${avoided.includes(node)?'trace-protected':''}" data-node="${node}" ${action}>
    <span class="trace-step-number">${i ? `사건 ${i}` : '처음'}</span>
    <span class="trace-object">${nodeImage(i)}</span>
    <b>${node==='door'?'문<wbr>손잡이':NODE_NAMES[node]}</b>
    <span class="trace-state"><span class="trace-state-on">${icon('search',16)} 흔적 있음</span><span class="trace-state-off">흔적 없음</span><span class="prevented-trace">${avoided.includes(node)?preventedLabel(node):''}</span></span>
    <em class="trace-source-label">${icon('flag',16)} 시작</em>
  </${tag}></div>`;
}
/** 손 씻는 때 줄: 물방울이 카드와 카드 사이(그 일이 벌어진 때)에 놓인다. 해 본 때에는 남은 흔적을 점과 숫자로 남겨 서로 비교한다. */
function washRail(s: State): string {
  if (s.timeline.source !== 'book') return '';
  return `<div class="trace-wash-rail" role="group" aria-label="학생 A가 손 씻는 때"><b class="trace-wash-title">${icon('drop', 18)}<span>학생 A가 손 씻는 때</span></b>${DATA.p05.intervention.allowedTicks.map((tick, i) => {
    const tried = s.timeline.tried.includes(tick), active = s.timeline.intervention === tick, left = contactAt(5, tick).size;
    // 늦은 때만 세 번 고르면 아직 안 눌러 본 가장 이른 때가 빛난다.
    const nudge = tick === EARLY_WASH && !tried && missStep(HINT_KEYS.wash) >= 3;
    const timing = interventionNames[i];
    return `<button type="button" class="trace-wash ${active?'active':''} ${tried?'tried':''} ${nudge?'next-target':''}" style="--slot:${i + 1}" data-action="intervene" data-id="${tick}" aria-label="${timing} 손 씻기${tried?`, 모형 흔적 ${left}곳`:''}" aria-pressed="${active}">
      <span class="trace-wash-when">${icon(tried?'check':'drop', 18)}<span>${timing}</span></span>
      ${tried ? `<span class="trace-wash-left"><span class="trace-dots" aria-hidden="true">${'<i class="on"></i>'.repeat(left)}${'<i></i>'.repeat(6 - left)}</span><span>모형 흔적 ${left}곳</span></span>` : '<span class="trace-wash-left trace-wash-try">눌러 보기</span>'}
    </button>`;
  }).join('')}</div>`;
}
/** 지금 할 일 한 줄(두 단계). 왜 하는지와 방법만 말하고 답은 말하지 않는다. */
function traceQuest(s: State): string {
  const found = s.timeline.source === 'book', done = s.completed.includes('P05');
  const text = done ? '두 가지를 모두 알아냈어요. 다른 때도 눌러 비교할 수 있어요.'
    : found ? '물방울을 눌러 손 씻는 때를 바꾸고, 남는 흔적을 비교해요.'
      : '지금은 여섯 곳 모두 보랏빛이에요. 시간을 거꾸로 돌려, 맨 처음부터 흔적이 있던 곳을 찾아요.';
  const step = (n: number, label: string, state: string) => `<span class="trace-quest-step ${state}">${state === 'done' ? icon('check', 16) : `<i>${n}</i>`}${label}</span>`;
  return `<div class="trace-quest"><span class="trace-quest-steps">${step(1, '시작한 곳 찾기', found ? 'done' : 'now')}${step(2, '손 씻는 때 비교', done ? 'done' : found ? 'now' : '')}</span><b class="trace-quest-text">${text}</b></div>`;
}

export function tracingPages(s: State, v: View): string {
  if (s.route === 'P05') {
    const trace = contactAt(s.timeline.tick, s.timeline.intervention);
    const before = contactAt(s.timeline.tick);
    const avoided = [...before].filter(node => !trace.has(node));
    const scene = sceneNumber(s.timeline.tick);
    const stepButton = (dir: number, label: string) => `<button type="button" class="btn secondary scene-step" data-action="scene-step" data-id="${dir}" aria-label="${label}" ${dir < 0 ? (s.timeline.tick <= 0 ? 'disabled' : '') : scene >= 5 ? 'disabled' : ''}>${icon(dir < 0 ? 'back' : 'arrow', 20)}</button>`;
    return `<section class="tracing-page tracing-p05 ${s.timeline.source === 'book' ? 'is-washing' : 'is-finding'}"><p class="mission-question">흔적이 시작된 곳을 고르고, <b>손 씻을 때</b>를 바꿔요.</p>
      ${traceQuest(s)}
      <div class="timeline-layout tracing-timeline">
        <section class="timeline-stage tracing-stage" aria-label="접촉 순서 모형">
          ${image('classroom', 'timeline-background')}
          <div class="timeline-scene tracing-sequence">
            ${DATA.p05.nodes.map((node,i)=>traceStop(s,node,i,trace,avoided)).join('')}
          </div>
          ${washRail(s)}
        </section>
      </div>
      <div class="tracing-play-row">${playbackControls(v, 'timeline')}<div class="tracing-time-controls">${stepButton(-1, '한 사건 앞으로 되감기')}<input id="tracing-time" aria-label="사건 시간 되감기" data-range="timeline" type="range" min="0" max="5" step="0.1" value="${s.timeline.tick}">${stepButton(1, '다음 사건으로')}<span id="time-label">${timeLabel(s.timeline.tick)}</span><p class="scene-caption" id="scene-caption" role="status">${sceneCaption(s.timeline.tick, s.timeline.intervention)}</p><span class="trace-model-note" id="prevention-result"><span>${s.timeline.intervention===null?'':traceResult(before.size,trace.size)}</span></span></div></div></section>`;
  }
  if (s.route === 'P06') {
    // 접촉 실험은 P05 기록과 같은 장면이라 탭을 따로 두지 않는다(자동으로 기록됨).
    const tabs = [...VISIBLE_LABS, { id: 'synthesis', name: '모아 보기', icon: 'link' }];
    return `<section class="tracing-page tracing-p06"><div class="lab-tabs tracing-lab-tabs" aria-label="실험 선택">${tabs.map(l => btn(`${icon(l.icon, 21)}<span>${l.name.replace(/\((.+)\)/, '<span class="lab-term">($1)</span>')}</span>${s.labs.done.includes(l.id) || l.id === 'synthesis' && synthesisReady(s.labs.synthesis) ? icon('check', 16) : ''}`, 'lab', v.lab === l.id ? 'lab-tab selected' : 'lab-tab', `data-id="${l.id}" aria-pressed="${v.lab === l.id}"`)).join('')}</div>
      <section class="lab-device tracing-device tracing-device-${v.lab}">${labDevice(s, v)}</section>
      </section>`;
  }
  return '';
}

/** 낱장 소품 그림(빈 접시·덜기 도구·내 물병). */
export const prop = (name: 'plate' | 'tongs' | 'bottle', cls = '') => `<img class="${cls}" src="${labAssets[name].src}" alt="" draggable="false">`;
export function learnerFigure(covered = false, coughing = false): string {
  const art = covered ? labAssets.coughCovered : coughing ? labAssets.coughUncovered : labAssets.coughBefore;
  return `<img class="tracing-learner" src="${art.src}" width="${art.width}" height="${art.height}" alt="" aria-hidden="true" data-cough-state="${covered ? 'covered' : 'uncovered'}" decoding="async" draggable="false">`;
}

function coughFigure(covered: boolean, synthesis = false): string {
  const action = synthesis ? 'data-action="synthesis" data-id="coughEtiquette"' : `data-action="lab-set" data-id="droplet" data-value="${covered?0:1}"`;
  return `<div class="tracing-cough-view ${covered?'is-covered':''}"><div class="tracing-cough-people">
    <button type="button" class="tracing-cough-person lab-picture-control" ${action} aria-pressed="${covered}" aria-label="${covered?'가리지 않은 기침 보기':'옷소매로 입과 코 가리기'}">${learnerFigure(covered,true)}<b>${covered?'옷소매로 가림':'가리지 않음'}</b><span class="lab-touch-mark" aria-hidden="true">${icon(covered?'undo':'hand',19)}</span></button>
    <div class="tracing-cough-path" aria-hidden="true"><img class="tracing-spray" src="${labAssets.spray.src}" alt="" draggable="false"></div>
    <div class="tracing-cough-person tracing-cough-friend">${learnerFigure()}<b>함께 있는 친구</b></div>
  </div></div>`;
}

// 물 자체는 두 쪽 모두 똑같이 맑은 컵이다(겉모습으로 정답을 알 수 없게). 관리된 물에만 출처인 점검된 정수기가 함께 보인다.
function waterGlass(managed: boolean): string {
  const art = managed ? labAssets.waterManaged : labAssets.waterGlass;
  return `<img class="tracing-water-glass" src="${art.src}" alt="${managed ? '점검 표시가 있는 학교 정수기에서 받은 맑은 물 한 컵' : '어디서 받았는지 모르는 맑은 물 한 컵'}" width="${art.width}" height="${art.height}" decoding="async" draggable="false">`;
}

function foodIllustration(personal = false): string {
  const art = personal ? labAssets.personalPlate : labAssets.servingBowl;
  return `<img class="tracing-food-drawing" src="${art.src}" width="${art.width}" height="${art.height}" alt="${personal ? '내 접시에 덜어 담은 음식' : '함께 먹는 음식과 덜기 도구'}" draggable="false">`;
}

function labDevice(s: State, v: View): string {
  const value = v.labPreview ?? s.labs.values[v.lab] ?? 0;
  // 실험 이름은 쉬운 말(침방울·침)로 두고, 교육과정 낱말(비말·타액)은 실험을 해 본 뒤 결과 문장에서 이름 붙인다(한 화면 새 용어 하나).
  const heading = (title: string) => `<h2 class="tracing-device-heading">${title}</h2>`;
  const result = (text: string, changed: boolean, compact = text, show = true) => !show ? '' : `<p class="device-result tracing-device-result ${changed ? 'is-observed' : ''}">${icon(changed ? 'check' : 'search', 20)}<span class="tracing-result-full">${text}</span><span class="tracing-result-compact">${compact}</span></p>`;
  switch (v.lab) {
    case 'contact':
      return `${heading('손에서 물건으로, 다시 다른 손으로')}
        <div class="tracing-device-art tracing-contact">${DATA.p05.nodes.map((x, i) => `<div class="tracing-contact-node ${i <= v.demoStep ? 'observed' : ''}"><span class="tracing-contact-order">${i + 1}</span>${icon(nodeIcons[i], 66)}<b><span class="tracing-contact-name">${NODE_NAMES[x]}</span><span class="tracing-contact-short">${['책', 'A의 손', '공', 'B의 손', '손잡이', 'C의 손'][i]}</span></b>${i < 5 ? `<span class="tracing-contact-arrow" aria-hidden="true">${icon('arrow', 23)}</span>` : ''}</div>`).join('')}</div>
        ${result('늦게 손을 씻어도 이미 다른 물체에 옮겨진 흔적은 남아요.', s.labs.done.includes('contact'), '옮겨진 흔적은 남아요.')}`;
    case 'droplet':
      return `${heading('기침 뒤 흔적은 어떻게 퍼질까요?')}<div class="tracing-device-art">${coughFigure(!!value)}</div>
        ${result('흔적이 퍼지는 범위가 줄었어요. 기침할 때 튀는 침방울을 「비말」이라고 해요.', !!value, '흔적 범위가 줄었어요.', !!value)}`;
    case 'air':
      return `${heading('창문을 열면 무엇이 달라질까요?')}
        <div class="tracing-device-art tracing-room ${value?'aired':''}"><span class="tracing-air-haze" aria-hidden="true">${[0,1,2,3].map(i=>`<img class="haze-${i}" src="${labAssets.haze.src}" alt="" draggable="false">`).join('')}</span><button type="button" class="window-demo illustrated-window tracing-window lab-picture-control ${value?'open':''}" ${value?'':'data-gesture="window"'} data-action="lab-set" data-id="air" data-value="${value?0:1}" aria-pressed="${!!value}" aria-label="${value?'창문 닫기':'창문 열기'}">${windowIllustration(!!value)}<span class="lab-touch-mark" aria-hidden="true">${icon(value?'undo':'hand',19)}</span></button></div>
        ${result('바깥 공기가 들어오자 방 안에 떠 있던 흔적이 줄었어요.', !!value, '떠 있던 흔적이 줄었어요.', !!value)}`;
    case 'water':
      return `${heading('맑아 보이면 모두 괜찮을까요?')}
        <div class="tracing-device-art water-options tracing-water-options"><button class="water-card ${value === 1 ? 'selected' : ''}" data-action="water" data-id="1" aria-pressed="${value === 1}">${waterGlass(true)}<strong>학교 정수기에서 받은 물</strong><small>점검 표시가 있어요</small></button><button class="water-card ${value === 2 ? 'selected rethink' : ''}" data-action="water" data-id="2" aria-pressed="${value === 2}">${waterGlass(false)}<strong>출처를 모르는 물</strong><small>누가 언제 받았는지 몰라요</small></button></div>
        ${result(value === 1 ? '맑은 건 둘 다 같아요. 점검 표시가 있어 믿고 마실 수 있어요.' : '두 물 모두 맑아요. 맑아 보여도 어디서 온 물인지 모르면 안심할 수 없어요.', value === 1, value === 1 ? '점검 표시를 확인했어요.' : '어디서 온 물일까요?', value !== 0)}`;
    case 'synthesis': {
      const open = s.labs.synthesis.includes('ventilation');
      return `<div class="tracing-device-art tracing-synthesis-scene"><span class="tracing-air-haze" aria-hidden="true">${[0,1].map(i=>`<img class="haze-${i}" src="${labAssets.haze.src}" alt="" draggable="false">`).join('')}</span>
        <button type="button" class="tracing-synthesis-window lab-picture-control ${open?'open':''}" data-action="synthesis" data-id="ventilation" aria-pressed="${open}" aria-label="${open?'창문 닫기':'창문 열기'}"><img src="${(open?labAssets.windowOpen:labAssets.windowClosed).src}" alt="" draggable="false"><b>${open?'열린 창문':'닫힌 창문'}</b><span class="lab-touch-mark" aria-hidden="true">${icon(open?'undo':'hand',19)}</span></button>
        ${coughFigure(s.labs.synthesis.includes('coughEtiquette'),true)}
        <button type="button" class="tracing-synthesis-hand lab-picture-control" data-action="synthesis" data-id="washHands"><img src="${labAssets.handPalm.src}" alt="" draggable="false"><b>손 씻기</b><span class="lab-touch-mark" aria-hidden="true">${icon('hand',19)}</span></button>
        </div>${result(synthesisReady(s.labs.synthesis) ? '기침 예절은 튀는 침방울을, 환기는 방 안에 머무는 공기를 바꿔요.' : '하나를 바꿨어요. 기침과 닫힌 방을 하나씩 바꿔 봐요.', synthesisReady(s.labs.synthesis), undefined, s.labs.synthesis.length > 0)}`;
    }
    default:
      return `${heading('함께 먹는 음식에 무엇이 닿을까요?')}
        <div class="tracing-device-art serving-demo tracing-serving ${value ? 'separated' : ''}"><div class="shared-bowl">${value ? foodIllustration() : image('shared-before-20261201', 'tracing-food-drawing tracing-food-before', '함께 먹는 음식에 저마다 자기 숟가락을 넣은 모습')}<b>${value ? '함께 먹는 음식' : '자기 숟가락으로 떠먹어요'}</b></div><div class="serving-tool" draggable="true" data-drag="serving" data-id="serve">${prop('tongs', 'serving-tool-art')}<span>덜기 도구</span></div><button class="personal-plate ${value ? '' : 'next-target'}" data-action="lab-set" data-id="saliva" data-value="1" data-drop="serving" aria-label="내 접시에 덜기">${value ? foodIllustration(true) : prop('plate', 'tracing-empty-plate-art')}<b>내 접시</b></button></div>
        ${result('덜기 도구로 덜어서 내 숟가락이 함께 먹는 음식에 닿지 않아요. 입에서 나온 침을 「타액」이라고 해요.', !!value, '닿지 않아요.', !!value)}`;
  }
}
