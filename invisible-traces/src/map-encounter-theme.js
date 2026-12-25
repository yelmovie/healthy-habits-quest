const base=import.meta.env.BASE_URL+'assets/map-encounters/';
const story = [
  ["vent", "숨어 있던 손자국을 찾아냈어? 장갑에 탐정 방지 기능을 넣을걸!", "다음 손자국은 내 이름처럼 크게 찍지!", "앗, 내 장갑에서 형광이 번쩍!", "가려 둔 손자국이 또렷해졌어!", "흥, 신호 광장 기록은 돌려줄게!"],
  ["label", "사진마다 병균이 옮아가는 길을 다 찾았어? 내가 사진을 섞어 놨는데!", "다음엔 사진마다 내 얼굴도 몰래 찍어 둘 테다!", "앗, 섞어 둔 사진이 제자리로!", "숨긴 이야기 카드까지 찾아냈잖아!", "쳇, 체육관 사진은 돌려줄게!"],
  ["flip", "길 다섯 개를 다 막았어? 카드도 내가 몽땅 뒤집어 놨는데!", "내 장갑 카드는 왜 없어? 섭섭하다고!", "앗, 뒤집어 둔 카드가 펼쳐져!", "마지막에 두 장을 같이 내다니!", "흥, 습관 카드는 모두 돌려줄게!"],
  ["pane", "급식실에서 바꾸기 전후를 비교했어? 내가 몰래 숨긴 표식이 딱 걸렸네!", "다음엔 표식을 식판 밑에 붙여야지!", "앗, 가렸던 비교 기록이 보이잖아!", "내가 숨긴 두 번째 장이 열렸어!", "쳇, 급식실 표식은 깨끗이 지워 둘게!"],
  ["file", "운동장 단추를 다 밟았어? 내가 불을 싹 꺼 놨는데!", "오늘의 약속에 ‘도깨비랑 놀기’도 넣어 줘!", "앗, 꺼 둔 단추에 불이 들어와!", "도서관이랑 캠핑장까지 지켰잖아!", "흥, 나도 약속할게. 장갑부터 깨끗이 빨 거야!"],
];
export const encounterLook = {palette:'#e5ff83', effect:'handprint', art:{left:base+'villain-redraw.png',frames:6}};
export function encounterStage(index,id,name,point){
  const [prop,one,two,hitOne,hitTwo,finish]=story[index];
  return {id:String(id),name,speaker:"자국 도깨비",x:point.x,y:point.y,lines:[one,two],prop,hit:[hitOne,hitTwo],finish};
}
