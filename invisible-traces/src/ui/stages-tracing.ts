import { labAssets } from '../data/lab-assets';
import { DATA, LABS, NODE_NAMES } from '../data/game';
import { contactAt, EARLY_WASH, type State } from '../simulation/model';
import { icon } from './icons';
import { missStep, HINT_KEYS, sourceRuledOut } from './hint-ladder';
import { image, playbackControls, windowIllustration } from './render-parts';
import { tracePhase } from './predict';
export const VISIBLE_LABS = LABS.filter(l => l.id !== 'contact');
export const nextLab = (s: State): string => VISIBLE_LABS.find(l => !s.labs.done.includes(l.id))?.id ?? 'synthesis';
import type { View } from './render';


export const synthesisReady = (actions: string[]) => ['coughEtiquette', 'ventilation'].every(id => actions.includes(id));

/** 누를 곳 손 표시. 지금 할 일의 대상에만 붙이고, 후보가 여럿이면 모두 똑같이 붙여 답을 가리키지 않는다. */
const cueHand = `<span class="cue-hand" aria-hidden="true">${icon('hand', 20)}</span>`;
const nodeIcons = ['book', 'hand', 'ball', 'hand', 'door', 'hand'];
// 사물 그림: 책·손·공·손·문손잡이·손. 같은 손이라도 이름표로 누구의 손인지 구분한다.
const nodeArt = [labAssets.book, labAssets.handPalm, labAssets.ball, labAssets.handPalm, labAssets.door, labAssets.handPalm];
const nodeImage = (i: number) => `<img src="${nodeArt[i].src}" alt="" width="${nodeArt[i].width}" height="${nodeArt[i].height}" decoding="async" draggable="false">`;
/** 손 씻기 전후 비교 숫자. 숫자 옆에 모형 속 흔적이라는 뜻을 함께 쓴다(실제 감염자 수가 아님). */
export const traceResult = (before: number, after: number) => `모형 속 흔적 ${before}곳 → ${after}곳 (실제 감염자 수가 아니에요)`;
/** 손을 씻어 흔적이 없어진 손과, 그 덕분에 흔적이 옮겨 오지 않은 곳을 쉬운 말로 구분한다. */
export const preventedLabel = (node: string) => node === 'studentA' ? '씻어 냄' : '안 옮겨 옴';
/** 화면에는 그림 표시(씻은 손은 물방울, 옮겨 오지 않은 곳은 체크)만, 글은 화면 낭독기에만 준다. */
export const preventedMark = (node: string) => `${icon(node === 'studentA' ? 'drop' : 'check', 16)}<span class="sr-only">${preventedLabel(node)}</span>`;
const interventionNames = ['공을 만지기 전', '공을 만진 뒤', 'B가 공을 받은 뒤', 'B가 문손잡이를 잡은 뒤'];
// 사건마다 누가 무엇을 만졌는지 한 문장. 시간 막대와 함께 바뀐다. 「처음」은 시작한 곳(답)을 말하지 않는다.
const SCENES = ['아직 아무도 만지지 않았어요.', '학생 A가 책을 만졌어요.', '학생 A가 공을 만졌어요.', '학생 B가 그 공을 받았어요.', '학생 B가 문손잡이를 잡았어요.', '학생 C가 문손잡이를 잡았어요.'];
export const sceneNumber = (tick: number) => Math.floor(tick + 1e-6);
export const timeLabel = (tick: number) => `사건 ${sceneNumber(tick)} / 5`;
/** 지금 시간에 벌어진 일 한 줄. 손 씻는 때를 넣었으면 그 순간도 이야기에 넣는다. */
export function sceneCaption(tick: number): string {
  // 「사건 n」은 바로 옆 시간 표시(#time-label)에, 손 씻은 때는 손 씻기 줄과 「씻어 냄」 표시에 있어 문장에서는 뺀다.
  return SCENES[sceneNumber(tick)];
}
function traceStop(s: State, node: string, i: number, trace: Set<string>, avoided: string[]): string {
  const cue = s.timeline.source !== 'book' && s.timeline.tick <= 0;
  const source = s.timeline.source === node;
  const choosingSource = s.timeline.source !== 'book';
  const out = choosingSource && missStep(HINT_KEYS.source) >= 3 && sourceRuledOut(s.timeline.source) === node;
  const tag = choosingSource ? 'button' : 'div';
  const action = choosingSource ? `data-action="source" data-id="${node}" aria-pressed="${source}"` : '';
  return `<div class="trace-stop"><${tag} class="trace-node ${trace.has(node)?'has-trace':''} ${source?'source':''} ${avoided.includes(node)?'trace-protected':''} ${out?'obs-ruled-out':cue?'cue':''}" data-node="${node}" ${action} ${out?'disabled':''}>
    <span class="trace-step-number">${i ? `사건 ${i}` : '처음'}</span>
    <span class="trace-object">${nodeImage(i)}${cue && !out ? cueHand : ''}</span>
    <b>${choosingSource ? (node==='door'?'문<wbr>손잡이':NODE_NAMES[node]) : `<span class="sr-only">${NODE_NAMES[node]}</span>${/^student/.test(node) ? `<span aria-hidden="true">${node.slice(-1)}</span>` : ''}`}</b>
    <span class="trace-state">${choosingSource ? `<span class="trace-state-on">${icon('search',16)} 흔적 있음</span><span class="trace-state-off">흔적 없음</span><span class="prevented-trace"></span>` : `<span class="trace-state-on">${icon('search',16)}<span class="sr-only">흔적 있음</span></span><span class="trace-state-off"><span class="sr-only">흔적 없음</span></span><span class="prevented-trace">${avoided.includes(node)?preventedMark(node):''}</span>`}</span>
    <em class="trace-source-label">${icon('flag',16)} 시작</em>
  </${tag}></div>`;
}
/** 손 씻는 때 줄: 물방울이 카드와 카드 사이(그 일이 벌어진 때)에 놓인다. 해 본 때에는 남은 흔적을 점과 숫자로 남겨 서로 비교한다. */
function washRail(s: State, cue: boolean): string {
  if (s.timeline.source !== 'book') return '';
  return `<div class="trace-wash-rail" role="group" aria-label="학생 A가 손 씻는 때"><b class="trace-wash-title" aria-hidden="true">${icon('drop', 18)}<span>A가 손 씻는 때</span></b>${DATA.p05.intervention.allowedTicks.map((tick, i) => {
    const tried = s.timeline.tried.includes(tick), active = s.timeline.intervention === tick, left = contactAt(5, tick).size;
    const timing = interventionNames[i];
    return `<button type="button" class="trace-wash ${active?'active':''} ${tried?'tried':cue?'cue':''}" style="--slot:${i + 1}" data-action="intervene" data-id="${tick}" aria-label="${timing} 손 씻기${tried?`, 모형 흔적 ${left}곳`:''}" aria-pressed="${active}">
      <span class="trace-wash-when">${icon(tried?'check':'drop', 18)}<span>${timing}</span></span>
      ${tried ? `<span class="trace-wash-left"><span class="trace-dots" aria-hidden="true">${'<i class="on"></i>'.repeat(left)}${'<i></i>'.repeat(6 - left)}</span><span>모형 흔적 ${left}곳</span></span>` : `<span class="trace-wash-left trace-wash-try" aria-hidden="true">${icon('hand', 22)}</span>`}
    </button>`;
  }).join('')}</div>`;
}
export function tracingPages(s: State, v: View): string {
  if (s.route === 'P05') {
    const trace = contactAt(s.timeline.tick, s.timeline.intervention);
    const before = contactAt(s.timeline.tick);
    const avoided = [...before].filter(node => !trace.has(node));
    const scene = sceneNumber(s.timeline.tick);
    const phase = tracePhase(s, v.conclude), rewinding = v.playing && v.autoMode === 'rewind';
    // 시작한 곳을 찾는 동안에는 한 번 눌러 처음까지 되감는다(막대와 ◀ 는 그대로 쓸 수 있다). 처음에 닿으면 자동재생 단추로 돌아온다.
    const finding = phase === 'find' && s.timeline.tick > 0;
    const rewind = finding ? `<button type="button" class="btn primary rewind-toggle${rewinding ? '' : ' cue'}" data-action="auto-play" data-kind="rewind" aria-pressed="${rewinding}">${icon(rewinding ? 'pause' : 'rewind', 20)}<span>${rewinding ? '되감는 중' : '처음으로 되감기'}</span>${rewinding ? '' : cueHand}</button>` : '';
    // 여섯 곳이 다 보이는 첫 모습과 되감는 동안에는 되감기 하나만 둔다. 그 밖에는 자동재생으로 다시 볼 수 있다.
    const transport = rewind + (finding && (s.timeline.tick >= 5 || rewinding) ? '' : playbackControls(v, 'timeline'));
    const stepButton = (dir: number, label: string) => `<button type="button" class="btn secondary scene-step" data-action="scene-step" data-id="${dir}" aria-label="${label}" ${dir < 0 ? (s.timeline.tick <= 0 ? 'disabled' : '') : scene >= 5 ? 'disabled' : ''}>${icon(dir < 0 ? 'back' : 'arrow', 20)}</button>`;
    return `<section class="tracing-page tracing-p05 ${s.timeline.source === 'book' ? 'is-washing' : 'is-finding'} phase-${phase}"><p class="mission-question">흔적이 시작된 곳을 고르고, <b>손 씻을 때</b>를 바꿔요.</p>
      <div class="timeline-layout tracing-timeline">
        <section class="timeline-stage tracing-stage" aria-label="접촉 순서 모형">
          ${image('classroom', 'timeline-background')}
          <div class="timeline-scene tracing-sequence">
            ${DATA.p05.nodes.map((node,i)=>traceStop(s,node,i,trace,avoided)).join('')}
          </div>
          ${washRail(s, phase === 'wash')}
        </section>
      </div>
      <div class="tracing-play-row">${transport}<div class="tracing-time-controls">${stepButton(-1, '한 사건 앞으로 되감기')}<input id="tracing-time" aria-label="사건 시간 되감기" data-range="timeline" type="range" min="0" max="5" step="0.1" value="${s.timeline.tick}">${stepButton(1, '다음 사건으로')}<span id="time-label">${timeLabel(s.timeline.tick)}</span><p class="scene-caption" id="scene-caption" role="status">${sceneCaption(s.timeline.tick)}</p><span class="trace-model-note" id="prevention-result"><span>${s.timeline.intervention===null?'':traceResult(before.size,trace.size)}</span></span></div></div></section>`;
  }
  if (s.route === 'P06') {
    // 실험 탭과 문제 글은 위 미션 카드(mission-card.ts)에 있다.
    return `<section class="tracing-page tracing-p06"><section class="lab-device tracing-device tracing-device-${v.lab}">${labDevice(s, v)}</section></section>`;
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
  // 무엇을 알아보는지는 위 미션 카드의 「문제」 줄이 말한다(mission-card.ts LAB_PROBLEMS).
  const result = (text: string, changed: boolean, compact = text, show = true) => !show ? '' : `<p class="device-result tracing-device-result ${changed ? 'is-observed' : ''}">${icon(changed ? 'check' : 'search', 20)}<span class="tracing-result-full">${text}</span><span class="tracing-result-compact">${compact}</span></p>`;
  switch (v.lab) {
    case 'contact':
      return `<div class="tracing-device-art tracing-contact">${DATA.p05.nodes.map((x, i) => `<div class="tracing-contact-node ${i <= v.demoStep ? 'observed' : ''}"><span class="tracing-contact-order">${i + 1}</span>${icon(nodeIcons[i], 66)}<b><span class="tracing-contact-name">${NODE_NAMES[x]}</span><span class="tracing-contact-short">${['책', 'A의 손', '공', 'B의 손', '손잡이', 'C의 손'][i]}</span></b>${i < 5 ? `<span class="tracing-contact-arrow" aria-hidden="true">${icon('arrow', 23)}</span>` : ''}</div>`).join('')}</div>
        ${result('늦게 손을 씻어도 이미 다른 물체에 옮겨진 흔적은 남아요.', s.labs.done.includes('contact'), '옮겨진 흔적은 남아요.')}`;
    case 'droplet':
      return `<div class="tracing-device-art">${coughFigure(!!value)}</div>
        ${result('흔적이 퍼지는 범위가 줄었어요. 기침할 때 튀는 침방울을 「비말」이라고 해요.', !!value, '흔적 범위가 줄었어요.', !!value)}`;
    case 'air':
      return `<div class="tracing-device-art tracing-room ${value?'aired':''}"><span class="tracing-air-haze" aria-hidden="true">${[0,1,2,3].map(i=>`<img class="haze-${i}" src="${labAssets.haze.src}" alt="" draggable="false">`).join('')}</span><button type="button" class="window-demo illustrated-window tracing-window lab-picture-control ${value?'open':''}" ${value?'':'data-gesture="window"'} data-action="lab-set" data-id="air" data-value="${value?0:1}" aria-pressed="${!!value}" aria-label="${value?'창문 닫기':'창문 열기'}">${windowIllustration(!!value)}<span class="lab-touch-mark" aria-hidden="true">${icon(value?'undo':'hand',19)}</span></button></div>
        ${result('바깥 공기가 들어오자 방 안에 떠 있던 흔적이 줄었어요.', !!value, '떠 있던 흔적이 줄었어요.', !!value)}`;
    case 'water':
      return `<div class="tracing-device-art water-options tracing-water-options"><button class="water-card ${value === 1 ? 'selected' : 'cue'}" data-action="water" data-id="1" aria-pressed="${value === 1}">${value === 1 ? '' : cueHand}${waterGlass(true)}<strong>학교 정수기에서 받은 물</strong><small>점검 표시가 있어요</small></button><button class="water-card ${value === 2 ? 'selected rethink' : ''} ${value === 1 ? '' : 'cue'}" data-action="water" data-id="2" aria-pressed="${value === 2}">${value === 1 ? '' : cueHand}${waterGlass(false)}<strong>출처를 모르는 물</strong><small>누가 언제 받았는지 몰라요</small></button></div>
        ${result(value === 1 ? '맑은 건 둘 다 같아요. 점검 표시가 있어 믿고 마실 수 있어요.' : '두 물 모두 맑아요. 맑아 보여도 어디서 온 물인지 모르면 안심할 수 없어요.', value === 1, value === 1 ? '점검 표시를 확인했어요.' : '어디서 온 물일까요?', value !== 0)}`;
    case 'synthesis': {
      const open = s.labs.synthesis.includes('ventilation');
      return `<div class="tracing-device-art tracing-synthesis-scene ${synthesisReady(s.labs.synthesis) ? 'is-ready' : ''}"><span class="tracing-air-haze" aria-hidden="true">${[0,1].map(i=>`<img class="haze-${i}" src="${labAssets.haze.src}" alt="" draggable="false">`).join('')}</span>
        <button type="button" class="tracing-synthesis-window lab-picture-control ${open?'open':''}" data-action="synthesis" data-id="ventilation" aria-pressed="${open}" aria-label="${open?'창문 닫기':'창문 열기'}"><img src="${(open?labAssets.windowOpen:labAssets.windowClosed).src}" alt="" draggable="false"><b>${open?'열린 창문':'닫힌 창문'}</b><span class="lab-touch-mark" aria-hidden="true">${icon(open?'undo':'hand',19)}</span></button>
        ${coughFigure(s.labs.synthesis.includes('coughEtiquette'),true)}
        <button type="button" class="tracing-synthesis-hand lab-picture-control" data-action="synthesis" data-id="washHands" aria-pressed="false"><img src="${labAssets.handPalm.src}" alt="" draggable="false"><b>손 씻기</b><span class="lab-touch-mark" aria-hidden="true">${icon('hand',19)}</span></button>
        </div>${result(synthesisReady(s.labs.synthesis) ? '기침 예절은 침방울을, 환기는 방 안 공기를 바꿔요.' : '하나를 바꿨어요. 기침과 닫힌 방을 하나씩 바꿔 봐요.', synthesisReady(s.labs.synthesis), undefined, s.labs.synthesis.length > 0)}`;
    }
    default:
      return `<div class="tracing-device-art serving-demo tracing-serving ${value ? 'separated' : ''}"><div class="shared-bowl">${value ? foodIllustration() : image('shared-before-20261201', 'tracing-food-drawing tracing-food-before', '함께 먹는 음식에 저마다 자기 숟가락을 넣은 모습')}<b>${value ? '함께 먹는 음식' : '자기 숟가락으로 떠먹어요'}</b></div><div class="serving-tool" draggable="true" data-drag="serving" data-id="serve">${prop('tongs', 'serving-tool-art')}<span>덜기 도구</span></div><button class="personal-plate ${value ? '' : 'next-target cue'}" data-action="lab-set" data-id="saliva" data-value="1" data-drop="serving" aria-label="내 접시에 덜기">${value ? foodIllustration(true) : `${prop('plate', 'tracing-empty-plate-art')}${cueHand}`}<b>내 접시</b></button></div>
        ${result('덜어 먹으니 내 숟가락이 닿지 않아요. 입에서 나온 침을 「타액」이라고 해요.', !!value, '닿지 않아요.', !!value)}`;
  }
}
