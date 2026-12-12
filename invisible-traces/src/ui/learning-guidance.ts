import { icon } from './icons';
import { DATA, PAGES, asset } from '../data/game';
import { branches, nextPlacement, type State } from '../simulation/model';
import type { View } from './render';

// 단서 5개가 찬 뒤의 오답 안내. 어느 단서가 틀렸는지는 알려 주지 않고, 그 흔적이 앞뒤 장소에서도 이어지는지 찾게 한다.
// 앞 두 문장은 기존 음성(p02-retry)과 같은 글이라 그대로 읽힌다.
export const CLUE_RECHECK = '사건과 관계가 먼 단서가 섞여 있어요. 다시 비교해 바꿔보세요. 같은 흔적이 앞 장소와 다음 장소에서도 이어지는지 찾아봐요.';
/** 「단서 5개」와 따로 보여 주는 확인 상태: 다섯 개를 다 모아야 사건과 이어지는지 확인한다. */
export const clueCheckLabel = (s: State) => `사건과 이어지는지 ${s.completed.includes('P02') ? '확인 완료' : s.clues.length === 5 ? '다시 비교' : '확인 전'}`;
/** 활동마다 머리글에 보이는 상황 한 줄: 무슨 일이 있었고 왜 이 활동을 하는지. 답이나 결과는 넣지 않는다. */
export const BRIEFS: Record<string, string> = {
  P01: '어느 아침, 학교 세 곳에 보랏빛 흔적이 생겼어요. 어디에 숨었는지 찾아요.',
  P02: '흔적은 왜 생겼을까요? 그 자리에서 있었던 일 가운데 흔적과 이어지는 단서를 모아요.',
  P03: '모은 단서는 어떤 생활 모습일까요? 닮은 장면끼리 이어요.',
  P04: '흔적을 따라 감염병이 퍼지면 생활이 어떻게 달라질까요?',
  P05: '흔적이 손과 물건을 따라 옮겨 갔어요. 시작한 곳을 찾고, 학생 A가 손 씻는 때를 바꿔 봐요.',
  P06: '병원체가 옮겨 가는 길은 손 말고도 있어요. 네 가지 길을 하나씩 실험해요.',
  P07: '점심시간에 행동 하나만 바꾸면 흔적이 달라질까요? 먼저 예상해요.',
  P08: '행동 하나만 다른 두 하루예요. 어디가 어떻게 달라졌는지 찾아요.',
  P09: '세 장소에서 흔적이 이어지지 않게 에너지 5로 계획을 세워요.',
  P10: '내가 세운 계획을 손으로 직접 해 봐요.',
};
/** 「조사 수첩」: 활동마다 왜 하는지(한 문장)와 어떻게 하는지. 처음 들어갈 때 카드에는 왜만 보여 주고(방법은 아래 안내 줄과 겹친다), (i) 창에서 둘 다 다시 본다.
 *  답이나 결과는 넣지 않는다. 새 글이라 음성이 없다(카드의 상황 줄 BRIEFS만 읽힌다). */
export const WHYS: Record<string, readonly [why: string, how: string]> = {
  P01: ['병원체는 눈에 보이지 않아서, 옮겨 갈 수 있는 길을 보랏빛 흔적으로 그렸어요.',
    '돋보기를 움직여 세 장소에서 보랏빛 신호를 하나씩 찾아요.'],
  P02: ['흔적을 옮길 수 있는 일이 「단서」예요. 단서를 알아야 막을 방법도 찾을 수 있어요.',
    '돋보기를 눌러 그 자리에서 있었던 일을 읽어요. 상관없는 일도 섞여 있으니 가려서 5개를 모아요.'],
  P03: ['닮은 단서끼리 묶으면 흔적이 옮겨 가는 길이 몇 가지인지 보여요.',
    '단서를 하나 고르고, 같은 일이 그려진 생활 장면에 이어요.'],
  P04: ['어떤 일이 생기는지 알아야 예방이 왜 중요한지 알 수 있어요.',
    '카드에 적힌 일이 누구에게 생기는지 그림에서 골라요.'],
  P05: ['처음 있던 곳과 옮겨 간 순서를 알면 어디에서 끊을 수 있는지 보여요.',
    '① 시간을 거꾸로 돌려 흔적이 시작된 곳을 찾아요. ② 학생 A가 손 씻는 때를 바꿔 남는 흔적을 비교해요.'],
  P06: ['옮겨 가는 길이 다르면 막는 방법도 다를까요?',
    '실험을 하나씩 열고, 그림을 눌러 바꾸기 전과 후를 비교해요.'],
  P07: ['여러 가지를 한꺼번에 바꾸면 무엇 때문에 달라졌는지 알 수 있을까요?',
    '그림에서 바꿀 행동 하나를 고르고, 어떻게 될지 먼저 예상해요.'],
  P08: ['다른 점이 행동 하나뿐이라, 달라진 곳이 내 생각의 증거가 돼요.',
    '시간을 움직여 B에서 달라진 곳을 찾고, 어떻게 달라졌는지 골라요.'],
  P09: ['에너지가 5뿐이라 꼭 필요한 행동을 골라야 해요.',
    '장소 그림을 살펴보고, 행동 카드를 알맞은 장소에 놓아요.'],
  P10: ['계획은 직접 해 봐야 내 습관이 돼요.',
    '계획한 행동을 화면에서 손으로 직접 해 봐요.'],
};
const whyLines = (route: string) => {
  const w = WHYS[route];
  return w ? `<dl class="guide-why"><div><dt>왜 해요?</dt><dd>${w[0]}</dd></div><div><dt>어떻게 해요?</dt><dd>${w[1]}</dd></div></dl>` : '';
};
/** 활동을 처음 열 때 뜨는 카드. 기록 파트너가 수첩을 들고 알려 준다. */
export function missionBrief(s: State): string {
  const page = PAGES.find(p => p.id === s.route);
  if (!page || !WHYS[s.route]) return '';
  return `<div class="mission-brief"><span class="mission-brief-face" style="background-image:url(${asset('dialogue/recorder')})" aria-hidden="true"></span>
  <header class="guide-head"><div class="eyebrow">조사 수첩</div></header>
  <p class="guide-brief">${BRIEFS[s.route]}</p>
  <p class="brief-why"><b>왜 해요?</b>${WHYS[s.route][0]}</p>
  <div class="modal-actions"><button class="btn primary" data-modal="close">조사 시작</button></div></div>`;
}
/** 아래 막대의 진행 표시. 최소 목표와 지금까지 한 개수를 한 분수로 섞지 않는다(「관계 3/2」 방지). */
export function progressLabel(s: State): string {
  switch (s.route) {
    case 'P01': return `신호 ${s.found.length} / ${DATA.p01.requiredSites.length}`;
    case 'P02': return `단서 ${s.clues.length} / 5 · ${clueCheckLabel(s)}`;
    case 'P03': return `이은 단서 ${Object.keys(s.relations).length}개 · 완성한 관계 ${branches(s)}가지 · 목표 ${DATA.p03.minExplainedBranches}가지 이상`;
    case 'P04': return `연결 ${Object.keys(s.impacts).length} / 3`;
    case 'P10': return `실천 ${s.final.applied.length} / ${s.strategy.placements.length}`;
    default: return '';
  }
}

/** 아래 막대의 진행 점: [한 개수, 전체]. 글(progressLabel)은 낭독기용 이름으로 함께 쓴다. P02는 단서함 칸이 곧 진행 표시라 점을 두지 않는다. */
export function progressPips(s: State): [number, number] | null {
  switch (s.route) {
    case 'P01': return [s.found.length, DATA.p01.requiredSites.length];
    case 'P03': return [Object.keys(s.relations).length, s.clues.length];
    case 'P04': return [Object.keys(s.impacts).length, 3];
    case 'P10': return [s.final.applied.length, s.strategy.placements.length];
    default: return null;
  }
}

// Keep the instruction tied to the learner's state without identifying an answer.
export function nextInstruction(s: State, v: View): string {
  if (s.completed.includes(s.route) && s.route !== 'P10') return v.conclude && s.route === 'P05' ? '씻어 본 결과를 보고 답을 골라요.' : '아래 단추를 눌러요.';
  switch (s.route) {
    // 예상이 있는 화면(P01·P04·P09)은 시작하기 전에 먼저 예상을 묻는다(predict.ts canPredict와 같은 조건).
    case 'P01': return !s.predictions.P01 && !s.found.length ? '먼저 내 예상을 골라요.' : '돋보기를 움직여 숨은 신호를 찾아요.';
    case 'P02': return v.replacement ? '단서함에서 바꿀 단서를 눌러요.'
      : s.clues.length === 5 ? '사건과 이어지는 단서인지 앞뒤 장소에서 비교해요.' : '돋보기를 눌러 단서 5개를 모아요.';
    case 'P03': return v.clue ? '이 단서와 이어지는 생활 상황을 눌러요.' : '연결할 단서를 골라요.';
    case 'P04': return !s.predictions.P04 && !Object.keys(s.impacts).length ? '먼저 내 예상을 골라요.' : '카드 속 일이 누구에게 생길지 그림을 골라요.';
    case 'P05':
      // 저절로 움직이는 동안에는 아직 없는 단추를 누르라고 하지 않는다.
      if (s.timeline.source !== 'book' && v.playing) return v.autoMode === 'rewind' ? '처음으로 되감고 있어요.' : '흔적이 옮겨 가는 모습을 살펴봐요.';
      if (s.timeline.source !== 'book') return s.timeline.tick > 0 ? '「처음으로 되감기」를 눌러요.' : '처음 흔적이 있던 그림 하나를 눌러요.';
      if (!s.predictions.P05 && !s.timeline.tried.length) return '먼저 내 예상을 골라요.'; // predict.ts canPredict와 같은 조건
      return s.timeline.tried.length === 0 ? '「A가 손 씻는 때」에서 하나를 눌러 봐요.' : '다른 때도 눌러 비교해요.';
    case 'P06': {
      // 「모아 보기」: 바꾼 개수만 알려 준다(어느 그림인지는 말하지 않는다).
      if (v.lab === 'synthesis') return s.labs.synthesis.length < 2 ? `바꿀 그림을 눌러요. (${s.labs.synthesis.length} / 2)` : '아직 안 한 실험을 위에서 골라 눌러요.';
      if (s.labs.done.includes(v.lab) || v.lab === 'contact') return '다음 실험 단추를 눌러요.';
      const instructions: Record<string, string> = {
        droplet: '기침하는 친구를 눌러 봐요.',
        air: '창문을 눌러 열어 봐요.',
        water: '두 컵을 살펴보고 마실 물을 눌러요.',
        saliva: '덜기 도구를 내 접시로 끌어요. 접시를 눌러도 돼요.',
      };
      return instructions[v.lab] ?? '살펴볼 실험을 골라요.';
    }
    case 'P07': return s.experiment.action ? '내 예상을 골라요.' : '그림에서 바꿀 곳 하나를 눌러요.';
    case 'P08': {
      const action = DATA.p07.actionPool.find(a => a.id === s.experiment.action);
      const event = DATA.p07.events.find(e => e.id === action?.differenceEvent);
      if (!event) return '조건 실험실에서 행동을 먼저 골라요.';
      if (s.experiment.tick < event.time) return '재생하거나 시간 막대를 움직여요.';
      if (s.experiment.explanation) return '하나 골라요.';
      return s.experiment.pinned ? '그림에서 어떻게 달라졌는지 골라요.' : '두 그림을 보고 B에서 행동이 바뀐 곳을 눌러요.';
    }
    case 'P09': return !s.predictions.P09 && !s.strategy.simulated && !s.strategy.placements.length && !v.action ? '먼저 내 예상을 골라요.'
      : v.action ? '행동을 놓을 장소를 눌러요.'
      : s.strategy.simulated ? '남은 연결을 보고 배치를 바꿔요.'
        : s.strategy.placements.length ? '더 배치하거나 작전을 실행해요.' : '장소 그림을 보고 아래 행동을 골라요.';
    case 'P10': {
      if (s.final.phase === 'report') return '그림으로 내 계획을 확인해요.';
      const placement = nextPlacement(s);
      if (placement?.actionId === 'washHands') return '손 그림을 문지르거나 눌러요.';
      if (placement?.actionId === 'ventilation') return '창문을 누르거나 오른쪽으로 밀어요.';
      if (placement?.actionId === 'coughEtiquette') return '기침하는 친구를 눌러 옷소매로 가려요.';
      if (placement?.actionId === 'personalItems') return '내 물병을 눌러 따로 써요.';
      return '덜기 도구를 끌거나 내 접시를 눌러요.';
    }
    default: return '';
  }
}

export function recheckInstruction(s: State, v: View): string {
  switch(s.route) {
    case 'P02': return '같은 흔적이 앞 장소와 다음 장소에서도 이어지는지 단서를 다시 눌러 비교해요.';
    case 'P03': case 'P04': return '카드를 다시 읽고, 고른 그림에 같은 일이 있는지 살펴봐요.';
    case 'P05': case 'P08': return '시간 막대를 움직여 흔적이 나타난 곳과 사라진 곳을 비교해요.';
    case 'P06': return '무엇을 바꿨는지, 흔적이 어디까지 남았는지 처음과 결과를 비교해요.';
    case 'P07': return '내가 바꾼 행동이 어느 장면에 영향을 줄지 생각해요.';
    case 'P09': return '작전 실행 뒤 흔적이 남은 장소 그림을 다시 봐요.';
    default: return nextInstruction(s,v);
  }
}

export function learningGuide(s: State, v?: View): string {
  const page = PAGES.find(p => p.id === s.route);
  if (!page) return '';
  const modelNote = s.route === 'P06'
    ? '<p>접촉은 앞 실험에서 살펴봤어요. 비말과 공기 중 작은 입자는 함께 퍼질 수 있고, 병마다 전파 방식이 달라요.</p>' : '';
  const concept = s.route === 'P03' ? '창문 닫힘은 경로가 아니라 공기 흐름에 영향을 주는 조건이에요.' : page.concept.description;
  const reviewed = s.completed.includes(s.route);
  return `<header class="guide-head"><h2>관찰 힌트</h2></header>
  ${whyLines(s.route)}
  ${v ? `<p class="guide-goal">${recheckInstruction(s, v)}</p>` : ''}
  <details class="learning-standards"><summary>그림을 읽는 약속</summary><p>보라색은 옮겨 갈 수 있는 흔적을 나타내는 모형이에요. 실제 병원체나 감염 여부·확률을 나타내지 않아요.</p>${modelNote}</details>
  <details class="learning-standards"><summary>${reviewed?'활동에서 알아본 것':'활동 목표'}</summary><p>${page.learningObjectives.join(' ')}</p>${reviewed?`<p><b>${page.concept.term}</b> · ${concept}</p><p>${page.reflection}</p><p>${page.evidence}</p>`:''}</details>
  <details class="learning-standards"><summary>성취기준</summary><p>${page.standards.map(id => `${id} · ${DATA.standards.find(s => s.id === id)?.focus}`).join('<br>')}</p></details>`;
}

export function curriculumGuide(): string {
  return `<details class="learning-standards"><summary>성취기준 원문</summary>${DATA.standards.map(x => `<p><b>[${x.id}]</b> ${x.text}</p>`).join('')}<p><small>교육부 고시 제2022-33호 [별책 9] 과학과 교육과정 17~18쪽</small></p></details>
  <details class="learning-standards"><summary>페이지별 성취기준·확인할 배움</summary><div class="curriculum-pages">${PAGES.map(page => `<section><b>${page.id} · ${page.name}</b><small>${page.standards.join(' · ')}</small><p>${page.learningObjectives.join(' ')}</p><p>함께 이야기하기 · ${page.reflection}</p></section>`).join('')}</div></details>`;
}
