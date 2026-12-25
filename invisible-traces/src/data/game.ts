import content from './content.json';
export const DATA = content;
export const STAGES = DATA.stages;
export const PAGES = DATA.pages;
export const SITES = [
 { id: 'classroom', name: '교실', icon: 'window', image: 'site-classroom-20261201', subtitle: '함께 지내는 공간' },
 { id: 'cafeteria', name: '급식실', icon: 'plate', image: 'site-cafeteria-20261201', subtitle: '같이 먹는 시간' },
 { id: 'gym', name: '체육관', icon: 'ball', image: 'site-gym-20261201', subtitle: '물건을 함께 쓴 뒤' },
];
export const CLUE_NAMES: Record<string,string> = { CL01:'닫힌 창문',CL02:'같이 만진 공',CL03:'안 씻고 먹는 간식',CL04:'같이 떠먹는 음식',CL05:'안 가린 기침',CL06:'느린 시계',CL07:'풀린 운동화 끈',CL08:'접힌 급식표' };
export const TARGETS = [ {id:'contact',name:'손으로 옮아요',icon:'hand'}, {id:'shared-environment',name:'공기로 옮아요',icon:'window'}, {id:'respiratory',name:'기침으로 옮아요',icon:'air'}, {id:'meal',name:'음식으로 옮아요',icon:'plate'} ];
/** 습관 카드 그림(미션 3 카드 놀이). 이름은 DATA.p07.actionPool에서 읽는다. */
export const HABIT_ART: Record<string,string> = {washHands:'handwashing-20261112',coughEtiquette:'cough-covered-20261108',ventilation:'window-open-20261112',personalItems:'prop-bottle-20261201',portionFood:'personal-plate-20261112'};
/** 다섯 상황의 앞뒤 그림(2026-12-24). now: 병균이 옮는 모습, good: 습관을 지킨 모습. 카드(미션 3)·달리기와 찾기(미션 4)·병균 벽(미션 5)이 같은 그림을 써서 아이가 처음부터 끝까지 같은 장면으로 알아본다. */
const SCENE_ART: Record<string,string> = {washHands:'hand',coughEtiquette:'cough',ventilation:'window',personalItems:'cup',portionFood:'food'};
export const sceneArt = (habit:string,good=false) => `${good?'good':'now'}-${SCENE_ART[habit]}-20261224`;
/** 앞 그림 위에 병균 모형을 얹는 자리(그림 기준 %): 손, 입 앞, 방 안 공기, 컵 둘레(컵을 가리지 않게), 숟가락. 사람 얼굴 위에는 두지 않는다. */
export const SCENE_GERMS: Record<string,[number,number][]> = {washHands:[[30,60],[39,70],[48,74]],coughEtiquette:[[45,44],[52,50],[46,57]],ventilation:[[22,20],[51,14],[80,22]],personalItems:[[48,34],[58.5,41],[49,78]],portionFood:[[41,63],[53,60],[57,73]]};
export const SCENE_ALT: Record<string,[string,string]> = {washHands:['씻지 않은 손으로 과자를 집는 모습','비누로 손을 씻는 모습'],coughEtiquette:['입을 가리지 않고 기침하는 모습','소매로 입과 코를 가리고 기침하는 모습'],ventilation:['창문이 닫힌 방에 친구들이 모인 모습','창문을 활짝 열어 바람이 들어오는 모습'],personalItems:['컵 하나를 친구와 같이 쓰는 모습','저마다 자기 물병으로 마시는 모습'],portionFood:['그릇 하나를 여럿이 숟가락으로 떠먹는 모습','집게로 내 접시에 덜어 먹는 모습']};
/** 단서 사진(2026-12-24). 달리기 방울·단서판·단서 상자·길 잇기가 같은 사진을 쓴다. */
export const clueArt = (id:string) => `clue-${id.toLowerCase()}-20261224`;
/** 단서 사진 위에 병균 모형을 얹는 자리(그림 기준 %): 방 안 공기, 공, 손, 숟가락, 침방울. 다 골라 넣은 뒤에만 보여 준다. */
export const CLUE_GERMS: Record<string,[number,number][]> = {CL01:[[18,56],[42,60],[72,55]],CL02:[[49,30],[36,60],[64,56]],CL03:[[52,44],[33,60],[58,58]],CL04:[[35,38],[64,37],[49,62]],CL05:[[40,52],[46,60],[52,54]]};
export const asset = (name:string) => `${import.meta.env?.BASE_URL ?? '/'}assets/${name}.webp`;
