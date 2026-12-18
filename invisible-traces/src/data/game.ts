import content from './content.json';
export const DATA = content;
export const STAGES = DATA.stages;
export const PAGES = DATA.pages;
export const SITES = [
 { id: 'classroom', name: '교실', icon: 'window', image: 'site-classroom-20261201', subtitle: '함께 지내는 공간' },
 { id: 'cafeteria', name: '급식 공간', icon: 'plate', image: 'site-cafeteria-20261201', subtitle: '같이 먹는 시간' },
 { id: 'gym', name: '체육 활동 공간', icon: 'ball', image: 'site-gym-20261201', subtitle: '물건을 함께 쓴 뒤' },
];
export const CLUE_ICONS: Record<string,string> = { CL01:'window',CL02:'ball',CL03:'hand',CL04:'plate',CL05:'air',CL06:'clock',CL07:'walk',CL08:'file' };
export const CLUE_NAMES: Record<string,string> = { CL01:'닫힌 창문',CL02:'함께 쓴 공',CL03:'간식 먹기 전',CL04:'함께 먹는 음식과 숟가락',CL05:'기침하는 순간',CL06:'느린 시계',CL07:'풀린 운동화 끈',CL08:'접힌 급식표' };
export const TARGETS = [ {id:'contact',name:'손·물건의 접촉',icon:'hand'}, {id:'shared-environment',name:'함께 있는 환경',icon:'window'}, {id:'respiratory',name:'기침과 주변 공간',icon:'air'}, {id:'meal',name:'음식·식기의 사용',icon:'plate'} ];
export const ACTION_ICONS: Record<string,string> = {washHands:'hand',ventilation:'window',portionFood:'plate',coughEtiquette:'air',personalItems:'bag'};
/** 습관 카드 그림(미션 3 카드 놀이). 이름은 DATA.p07.actionPool에서 읽는다. */
export const HABIT_ART: Record<string,string> = {washHands:'handwashing-20261112',coughEtiquette:'cough-covered-20261108',ventilation:'window-open-20261112',personalItems:'prop-bottle-20261201',portionFood:'personal-plate-20261112'};
export const EFFECTS: Record<string,string> = {washHands:'손에서 물건으로 이어지는 흔적이 줄었어요.',coughEtiquette:'가리지 않은 기침의 흔적 범위가 줄었어요.',ventilation:'바깥 공기와 바뀌며 공기 중 흔적이 줄었어요.',personalItems:'같은 컵을 통해 이어지는 접촉이 줄었어요.',portionFood:'개인 식기와 공용 음식의 접촉이 줄었어요.'};
export const asset = (name:string) => `${import.meta.env?.BASE_URL ?? '/'}assets/${name}.webp`;
