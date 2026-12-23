// 나의 성취 기록(학생) · 성취 기록 요약(교사). 저장 값은 model의 achievement, 단계는 그때그때 계산한다.
import { DATA, PAGES } from '../data/game';
import { SPOTS } from '../data/new-places';
import { standardLevel, type Level, type State } from '../simulation/model';
import { icon } from './icons';

/** 성취기준을 아이 말로(코드 standards 요약문을 옮김). */
const KID: Record<string, string> = {
  '4과08-01': '감염병에 걸리면 나, 친구, 학교가 어떻게 되는지 말할 수 있어요.',
  '4과08-02': '병균이 손, 공기, 기침, 음식으로 옮는다는 것을 말할 수 있어요.',
  '4과08-03': '새로운 곳에서도 병균을 막을 습관을 골라 지킬 수 있어요.',
};
const LEVEL: Record<Level, { text: string; icon: string }> = {
  solo: { text: '혼자 해냈어요', icon: 'spark' },
  helped: { text: '도움받아 해냈어요', icon: 'people' },
  done: { text: '해냈어요', icon: 'check' },
  going: { text: '아직 도전 중', icon: 'clock' },
};
const pagesOf = (code: string) => PAGES.filter(p => (p.standards as string[]).includes(code));
const badge = (l: Level) => `<span class="ach-badge ach-${l}">${icon(LEVEL[l].icon, 20)}${LEVEL[l].text}</span>`;

export function achievementPanel(s: State): string {
  return `<section class="ach-panel" aria-label="나의 성취 기록"><h3>나의 성취 기록</h3><ul>${DATA.standards.map(st => {
    const level = standardLevel(s, st.id), again = pagesOf(st.id).some(p => s.achievement.again.includes(p.id));
    return `<li><p>${KID[st.id] ?? st.focus}</p>${badge(level)}${again ? '<small>다시 도전해서 해냈어요</small>' : ''}</li>`;
  }).join('')}</ul></section>`;
}

/** 교사용 한 장: 이름·개인정보 없음, 이 기기 안의 기록만. */
export function achievementSheet(s: State): string {
  const cell = (id: string) => {
    if (!s.completed.includes(id)) return ['아직', '-', '-'];
    const e = s.achievement.log[id], again = s.achievement.again.includes(id) ? ' · 다시 하기로 해냄' : '';
    return e ? ['완료' + again, `${e.tries}번`, e.hints ? `${e.hints}단계` : '쓰지 않음'] : ['완료(기록 전)' + again, '-', '-'];
  };
  const got = (how: number) => SPOTS.filter(x => s.checks[x.id] === how).length;
  return `<section class="ach-sheet" aria-label="학생 성취 기록 요약"><h3>학생 성취 기록 요약</h3><p class="ach-note">이 기기의 기록만 보여 줘요. 이름은 저장하지 않고 밖으로 보내지 않아요. 도움 단계: 1 다시 볼 곳 · 2 비교할 단서 · 3 틀린 보기 하나 지우기.</p>
<table><thead><tr><th>성취기준</th><th>단계</th><th>활동</th><th>결과</th><th>틀린 횟수</th><th>가장 높은 도움</th></tr></thead><tbody>${DATA.standards.map(st => {
    const pages = pagesOf(st.id);
    return pages.map((p, i) => { const [r, t, h] = cell(p.id); return `<tr>${i ? '' : `<td rowspan="${pages.length}"><b>${st.id}</b><br>${st.focus}</td><td rowspan="${pages.length}">${LEVEL[standardLevel(s, st.id)].text}</td>`}<td>${p.id} ${p.name}</td><td>${r}</td><td>${t}</td><td>${h}</td></tr>`; }).join('');
  }).join('')}</tbody></table><p class="ach-note">새 장소 점검(적용 확인): 처음에 맞힌 곳 ${got(1)} · 다시 골라 맞힌 곳 ${got(2)} / 모두 ${SPOTS.length}곳</p><div class="modal-actions"><button class="btn secondary" data-modal="print-achievement">${icon('file', 20)} 성취 기록 인쇄</button></div></section>`;
}
