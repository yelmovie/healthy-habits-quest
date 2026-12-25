// 활동을 맞게 마쳤을 때 방금 본 것을 되짚는 문장들. 문장을 고치면 같은 줄을 읽는 음성(src/data/narration.json)도 함께 맞춘다.
import {DATA} from './game';

/** 습관마다 한 문장: 무엇을 어떻게 막는지. 길 끊기(미션 3)·찾기(미션 4)·새 장소 점검과 실천(미션 5)이 같은 말을 되풀이해, 새로운 곳에서도 떠올리게 한다. */
export const HABIT_WHY:Record<string,string>=Object.fromEntries(DATA.p05.pairs.map(p=>[p.habit,p.seen]));
// P03 맞게 이었을 때 방금 본 장면을 한 문장으로 되짚는다(정답!으로 끝내지 않음).
export const RELATION_SEEN:Record<string,string>={CL01:'창문을 닫으면 병균이 섞인 공기가 방 안에 머물러요.',CL02:'공을 같이 만지면 병균이 손에서 공으로, 공에서 다른 손으로 옮아요.',CL03:'씻지 않은 손으로 먹으면 손에 묻은 병균이 입으로 들어가요.',CL04:'입에 넣은 숟가락을 다시 넣으면 병균이 음식으로 옮아요.',CL05:'입을 안 가리고 기침하면 침방울이 멀리 튀어요.'};
export const P02_DONE='맞아요! 다섯 장 모두 병균이 옮아가는 순간이에요.';
export const SEALED_NOTE='이 미션은 다 끝냈어요. 지도에서 다시 해 볼 수 있어요.';
/** 병균 벽 셋을 다 없앤 뒤: 새 장소 점검으로 넘어가는 말. */
export const WALLS_DONE='우리 학교를 지켰어요! 이제 새로운 곳을 점검해요.';
/** 손소독제 놀이를 진짜로 따라 하지 않게 하는 말. 달리기에서 처음 뿌릴 때 한 번 읽고, 안내와 설정에도 둔다. */
export const GEL_NOTE='진짜 손소독제는 손에만 발라요. 사람에게 뿌리지 않아요.';
