// 미션 5 「새 장소 점검」(2026-12-24): 배운 습관을 학교 밖 새로운 상황에 써 보는 마지막 확인(4과08-02·03).
// 그림에서 병균이 옮을 수 있는 곳을 찾고, 그 길을 막는 습관을 고른다. 다섯 습관이 모두 한 번 이상 나온다.
export interface Spot {
  id: string;
  /** 이 길을 막는 습관(DATA.p07.actionPool의 id). */
  habit: string;
  /** 그림에서 누르는 자리(그림 기준 %): 왼쪽, 위, 너비, 높이. */
  box: [number, number, number, number];
  /** 찾은 뒤 병균 모형을 놓는 자리(그림 기준 %). */
  germs: [number, number][];
  /** 낭독기 이름이자 찾았을 때 보이는 말. */
  name: string;
  /** 습관을 잘못 골랐을 때 다시 볼 곳. 습관 이름은 말하지 않는다. */
  ask: string;
  /** 맞혔을 때 왜 막히는지. */
  seen: string;
}
export interface NewPlace { id: string; name: string; image: string; alt: string; spots: Spot[] }
export const NEW_PLACES: NewPlace[] = [
  { id: 'library', name: '도서관', image: 'place-library-20261224', alt: '도서관에서 세 친구가 그림책 한 권을 같이 잡고 보고, 창문은 닫혀 있는 모습', spots: [
    { id: 'book', habit: 'washHands', box: [20, 61, 27, 22], germs: [[24, 72], [33, 66], [43, 75]], name: '책 한 권을 여러 손이 만져요.', ask: '책을 만진 곳은 몸의 어디일까요?', seen: '책을 본 뒤 손을 씻으면 손에 묻은 병균이 줄어요.' },
    { id: 'air', habit: 'ventilation', box: [65, 3, 30, 33], germs: [[70, 14], [81, 24], [92, 12]], name: '창문이 꼭 닫혀 있어요.', ask: '방 안에 계속 머무는 것은 무엇일까요?', seen: '창문을 열면 방 안 공기가 새 공기로 바뀌어요.' },
  ] },
  { id: 'bus', name: '체험 학습 버스', image: 'place-bus-20261224', alt: '버스에서 한 친구가 입을 가리지 않고 기침하고, 다른 두 친구가 물병 하나를 건네는 모습', spots: [
    { id: 'cough', habit: 'coughEtiquette', box: [4, 25, 21, 32], germs: [[20, 46], [24, 50], [23.5, 41]], name: '입을 가리지 않고 기침해요.', ask: '병균이 몸의 어디에서 튀어나올까요?', seen: '소매로 가리면 침방울이 멀리 튀지 않아요.' },
    { id: 'bottle', habit: 'personalItems', box: [64, 45, 24, 25], germs: [[73, 52], [77, 60], [80, 51]], name: '물병 하나를 같이 마셔요.', ask: '물병은 몸의 어디에 닿을까요?', seen: '내 물병만 쓰면 병균이 입에서 입으로 덜 옮아요.' },
  ] },
  { id: 'camp', name: '캠핑장', image: 'place-camp-20261224', alt: '캠핑장에서 한 친구가 흙 묻은 손으로 딸기를 집고, 친구들이 찌개 하나를 같이 떠먹는 모습', spots: [
    { id: 'berry', habit: 'washHands', box: [13, 54, 26, 32], germs: [[20, 63], [30, 61], [27, 76]], name: '흙 묻은 손으로 딸기를 집어요.', ask: '딸기를 집는 손은 지금 깨끗할까요?', seen: '먹기 전에 손을 씻으면 병균이 입으로 덜 들어가요.' },
    { id: 'stew', habit: 'portionFood', box: [57, 49, 31, 37], germs: [[67, 69], [73, 63], [79, 70]], name: '찌개 하나를 같이 떠먹어요.', ask: '입에 넣은 숟가락이 다시 어디로 들어갈까요?', seen: '덜어 먹으면 내 숟가락이 같이 먹는 음식에 닿지 않아요.' },
  ] },
];
export const SPOTS = NEW_PLACES.flatMap(p => p.spots);
/** 저장 값: 점검한 곳 → 1(처음 고른 습관이 맞음) · 2(다시 골라 맞힘). */
export type Checked = Record<string, number>;
export const placeDone = (p: NewPlace, got: Checked) => p.spots.every(x => got[x.id]);
/** 지금 점검할 장소. 다 끝냈으면 없다. */
export const nextPlace = (got: Checked) => NEW_PLACES.find(p => !placeDone(p, got));
