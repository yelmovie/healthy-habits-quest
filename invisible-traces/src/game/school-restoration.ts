import {MAP_SIZE,type Point} from './school-map';

type XY=[number,number];
// Coordinate masks are traced against school-map.webp; sky, trees and roads
// stay visible while the actual affected building or field is muted.
const campus: {outline:XY[];door:XY;tone:string}[]=[
 {outline:[[348,220],[397,205],[436,209],[487,232],[483,249],[450,272],[411,274],[375,262],[347,246]],door:[455,247],tone:'#8ee8ef'},
 {outline:[[81,166],[105,152],[142,133],[183,119],[215,110],[259,108],[292,116],[324,138],[329,164],[311,189],[306,215],[267,243],[212,251],[162,265],[116,265],[95,249]],door:[119,232],tone:'#e6a7ee'},
 {outline:[[357,60],[384,51],[405,44],[435,38],[475,39],[490,45],[513,29],[538,18],[587,22],[620,28],[636,40],[642,62],[659,73],[647,86],[624,94],[612,115],[605,149],[572,171],[515,170],[472,173],[430,152],[384,145],[362,123]],door:[528,163],tone:'#92e7ed'},
 {outline:[[616,89],[634,76],[668,77],[700,84],[737,86],[770,92],[778,104],[764,133],[760,165],[742,190],[702,200],[665,185],[627,175],[610,158]],door:[718,173],tone:'#ffc98a'},
 {outline:[[451,299],[484,265],[522,248],[567,239],[655,246],[720,263],[770,286],[786,312],[788,349],[760,379],[717,388],[662,380],[608,365],[555,354],[503,338],[468,324]],door:[673,333],tone:'#b6edb0'},
];
const scale=MAP_SIZE.width/900;
/** 아직 조사하지 않은 건물·운동장만 색을 빼서 덮는 조각. 안개 밑에 비치는 실루엣이 된다. */
export function schoolBuildingPatch(source:HTMLImageElement,index:number){
 const {outline}=campus[index],min=(axis:number)=>Math.min(...outline.map(p=>p[axis])),max=(axis:number)=>Math.max(...outline.map(p=>p[axis]));
 const x=Math.floor(min(0)*scale)-8,y=Math.floor(min(1)*scale)-8;
 const canvas=document.createElement('canvas');canvas.width=Math.ceil(max(0)*scale-x)+8;canvas.height=Math.ceil(max(1)*scale-y)+8;
 const c=canvas.getContext('2d')!;c.translate(-x,-y);c.scale(scale,scale);
 c.beginPath();outline.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.clip();
 c.filter='saturate(30%) brightness(76%)';c.drawImage(source,0,0,900,MAP_SIZE.height/scale);
 return {canvas,x,y};
}
/** 안개 그림을 놓을 자리: 구역 한가운데와 윤곽을 따라 안쪽으로 당긴 점들. 같은 장소는 늘 같은 모양이다. */
export function schoolFogSpots(index:number):(Point&{size:number;art:number;center:Point})[]{
 const pts=campus[index].outline.map(([a,b])=>({x:a*scale,y:b*scale}));
 const center={x:pts.reduce((n,p)=>n+p.x,0)/pts.length,y:pts.reduce((n,p)=>n+p.y,0)/pts.length};
 const reach=Math.max(...pts.map(p=>Math.hypot(p.x-center.x,p.y-center.y)));
 const every=Math.max(2,Math.round(pts.length/6));
 return [{...center,size:reach*1.25,art:index%4,center},...pts.filter((_,i)=>i%every===0).map((p,i)=>({x:center.x+(p.x-center.x)*.68,y:center.y+(p.y-center.y)*.68,size:reach*(.78+(i%3)*.1),art:(index+i+1)%4,center}))];
}
/** 조사를 마친 장소에 놓이는 건강한 학교 소품 자리(발밑 좌표, 미션 순서). 길 위쪽에 둬서 주인공을 가리지 않는다. */
export const SCHOOL_PROPS:Point[]=[{x:512,y:282},{x:318,y:312},{x:690,y:236},{x:822,y:262},{x:748,y:352}];
/** 학교 대응안까지 마치면 교문에 걸리는 축하 장식 자리. */
export const SCHOOL_PARTY:Point={x:392,y:416};
