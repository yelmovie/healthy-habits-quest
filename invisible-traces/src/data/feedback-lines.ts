// 활동을 맞게 마쳤을 때 방금 본 것을 되짚는 문장들. 문장을 고치면 같은 줄을 읽는 음성(public/assets/voice)도 함께 맞춘다.
import type {Placement} from '../simulation/model';

// P03 맞게 이었을 때 방금 본 장면을 한 문장으로 되짚는다(정답!으로 끝내지 않음).
export const RELATION_SEEN:Record<string,string>={CL01:'창문이 닫혀 있으면 방 안 공기가 그대로 머물러요.',CL02:'여러 손이 공을 차례로 만져서 손에서 공으로, 공에서 다른 손으로 이어져요.',CL03:'공을 만진 손으로 간식을 집으면 손에 묻은 것이 입 가까이 가요.',CL04:'입에 넣었던 숟가락이 함께 먹는 음식에 닿았어요.',CL05:'가리지 않은 기침에서 침방울이 주변으로 튀어요.'};
// 실천한 뒤 화면에서 달라진 것을 한 문장으로 되짚는다.
export const APPLY_SEEN:Record<string,string>={ventilation:'창문을 여니 바깥 공기가 들어와 방 안에 머물던 흔적이 줄었어요.',portionFood:'덜기 도구로 덜어서 내 숟가락이 함께 먹는 음식에 닿지 않았어요.',coughEtiquette:'옷소매로 가리니 침방울이 멀리 퍼지지 않았어요.',personalItems:'내 물병을 쓰니 같은 컵으로 입이 이어지지 않아요.',washHands:'손을 씻어서 손에 묻은 흔적이 간식으로 옮겨 가지 않아요.'};
export const P02_DONE='고른 다섯 단서는 모두 손, 입, 함께 쓰는 물건, 방 안 공기와 이어져요. 흔적이 옮겨 갈 수 있는 순간들이에요.';
export const SYNTHESIS_WASH='손 씻기도 중요해요. 지금은 기침과 닫힌 공간을 각각 바꾸는 행동을 생각해 보세요.';
export const SEALED_NOTE='이 미션의 기록이 완성됐어요. 지도에서 다시 실험할 수 있어요.';
export const WASH_CONCEPT='씻는 때에 따라 남는 흔적이 달라져요.';
export const earlyWashText=(p05Done:boolean)=>p05Done?`공을 만지기 전에 씻으니 흔적이 책에만 남았어요. ${WASH_CONCEPT}`:'공을 만지기 전에 씻으니 흔적이 책에만 남았어요.';
// 계획에 없는 행동을 생활에서 함께 지키자고 말한다. 환기 계획일 때는 음성(p09-done)과 글자 그대로 같은 문장이 된다.
export function planDoneText(placements:Placement[]){
 const rest=([['ventilation','환기'],['coughEtiquette','기침 예절'],['personalItems','개인 물품 사용']] as const).filter(([id])=>!placements.some(p=>p.actionId===id)).map(([,name])=>name);
 const josa=(word:string)=>(word.charCodeAt(word.length-1)-0xac00)%28>0?'과':'와';
 return `대응안 완성! 에너지는 계획 놀이의 규칙이에요. 생활에서는 ${rest.length>1?`${rest[0]}${josa(rest[0])} ${rest[1]}`:rest[0]??'오늘 고른 행동'}도 함께 지켜요.`;
}
