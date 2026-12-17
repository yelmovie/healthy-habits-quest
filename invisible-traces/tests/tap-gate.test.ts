import test from 'node:test';
import assert from 'node:assert/strict';
import {tooFast,enterGate,closeGate,gateShut,sweep,wipe,rewindTo,scanStep,scanHeld} from '../src/ui/tap-gate';
import {miss,clearMisses,HINT_KEYS} from '../src/ui/hint-ladder';

test('짧은 간격 연타: 1.6초 안 네 번째 누름부터 무시하고, 쉬면 다시 받는다',()=>{
 const t=1_000_000;
 assert.deepEqual([0,40,80,120,160].map(d=>tooFast(t+d)),[false,false,false,true,true]);
 assert.equal(tooFast(t+1000),true,'계속 두드리는 동안은 계속 무시');
 assert.equal(tooFast(t+2700),false,'1.6초 쉬면 다시 받는다');
});

test('고르기만 하면 넘어가는 화면은 처음부터 닫혀 있고, 나머지는 틀렸을 때만 닫힌다',()=>{
 for(const [key,shut] of [['P04',true],['P07',true],['P08',true],['P10',true],['P05:c',true],['P03',false],['P05',false],['P06',false],['P09',false]] as const){enterGate('');enterGate(key);assert.equal(gateShut(),shut,key);}
 enterGate('');enterGate('P03');miss(HINT_KEYS.relation('CL01'));assert.equal(gateShut(),true,'P03 틀리면 닫힘');
 enterGate('');enterGate('P05');miss(HINT_KEYS.wash);assert.equal(gateShut(),false,'손 씻는 때 눌러 보기는 실험이라 닫지 않는다');
 miss(HINT_KEYS.source);assert.equal(gateShut(),false,'시작한 곳은 시간을 「처음」까지 되감은 동안에만 골라, 따로 닫지 않는다');
 enterGate('');enterGate('P09');miss(HINT_KEYS.plan);miss(HINT_KEYS.site('washHands'));assert.equal(gateShut(),false,'이미 막힌 활동은 건드리지 않는다');
 clearMisses();
});

test('P05 시간 되감기: 멀리 눌러도 한 사건씩만 움직이고, 처음 가까이에서는 끝에 붙는다',()=>{
 assert.equal(rewindTo(5,0),4,'왼쪽 끝을 한 번 눌러도 한 걸음');
 let at=5;for(let i=0;i<4;i++){at=rewindTo(at,0);assert.ok(at>0);}assert.equal(rewindTo(at,0),0,'다섯 걸음이면 처음');
 assert.equal(rewindTo(3,2.7),2.7,'끌 때는 손을 그대로 따라간다');assert.equal(rewindTo(.8,.4),0);assert.equal(rewindTo(0,5),1);
 for(let i=0,v=5;i<100;i++){v=rewindTo(v,2.5);assert.ok(v>0,'막대 가운데만 두드려서는 처음에 닿지 않는다');}
});

test('직접 끝에서 끝까지 움직여야 열린다: 한 번 눌러 건너뛴 자리로는 열리지 않는다',()=>{
 enterGate('');enterGate('P08');
 assert.equal(sweep(.5),false,'가운데 한 번');
 for(let i=0;i<20;i++)assert.equal(sweep(.5),false);
 for(let i=0;i<5;i++)for(const v of [0,1,.3,.7,.5])assert.equal(sweep(v),false,'여기저기 눌러 건너뛰면 세지 않는다');
 for(const v of [0,.3,.6,.9,1,.7,.4,.1,0,.3,.6,.9])assert.equal(sweep(v),false,'구간마다 톡톡 눌러도 이어지지 않으면 처음부터');
 for(let v=0;v<=1.0001;v+=.05)sweep(v);
 assert.equal(gateShut(),false,'끌어서 끝에서 끝까지 지나가면 열림');
 closeGate('P08:zone');assert.equal(gateShut(),true,'틀리면 다시 닫히고 처음부터');
 for(let v=.3;v<=.7001;v+=.05)assert.equal(sweep(v),false,'가운데만 오가면 안 열림');
 for(let v=1;v>=-.0001;v-=.05)sweep(v);
 assert.equal(gateShut(),false,'반대쪽으로 끌어도 열림');
});

test('P01 돋보기: 다가가면 찾고, 신호 위를 처음 짚으면 밝히기만 하며, 다른 그림·먼 자리에서 건너뛰면 잡히지 않는다',()=>{
 let t=5_000_000;
 // 먼 자리 → 신호 위: 앞 읽기가 가깝지 않아 잡지 않고(틀린 안내도 없음) 밝히기만 한다
 assert.equal(scanStep('gym',90,10,80,t+=500),false);
 assert.equal(scanStep('gym',40,50,5,t+=500),false);assert.equal(scanHeld(),true);
 assert.equal(scanStep('gym',40,50,5,t+=20),false,'같은 자리 0.3초 안(마우스 이동 + 클릭)은 한 번으로 센다');
 assert.equal(scanStep('gym',41,50,4,t+=400),true,'한 번 더 짚으면 찾는다');
 // 다른 그림에서 가까웠어도 이 그림의 신호는 잡히지 않는다
 assert.equal(scanStep('classroom',30,50,20,t+=500),false);
 assert.equal(scanStep('cafeteria',50,80,3,t+=500),false);
 // 마우스로 쓸어 다가가기: 가까워진 뒤 신호에 닿으면 찾는다
 for(const d of [60,45,30,22])assert.equal(scanStep('classroom',30-d/3,52,d,t+=16),false);
 assert.equal(scanStep('classroom',30,52,10,t+=16),true);
});

test('P01 돋보기: 화면 아무 데나 빠르게 120번 눌러도 세 곳을 다 찾지 못한다(씨앗 3개)',()=>{
 for(const seed of [1,2,3]){
  let x=seed*9301+49297;const rnd=()=>(x=(x*9301+49297)%233280)/233280;
  const spots:Record<string,[number,number]>={classroom:[30,52],cafeteria:[50,80],gym:[46,72]};
  const found=new Set<string>();let t=7_000_000*seed;
  for(let i=0;i<120;i++){
   // 누를 수 있는 것 여섯(장소 탭 셋은 돋보기를 읽지 않는다)
   const pick=Math.floor(rnd()*6);t+=60;if(pick>2)continue;
   const id=Object.keys(spots)[pick],[hx,hy]=spots[id],px=rnd()*100,py=rnd()*100,d=Math.hypot(px-hx,(py-hy)*.6);
   if(scanStep(id,px,py,d,t))found.add(id);
  }
  assert.ok(found.size<3,`씨앗 ${seed}: ${[...found]}`);
 }
});

test('그림을 직접 문질러 살펴보기: 누르기만 해서는 안개가 걷히지 않고, 다섯 칸을 모두 문질러야 열린다(손을 떼었다 이어도 된다)',()=>{
 enterGate('');enterGate('P04');
 for(let i=0;i<40;i++)for(const v of [.1,.3,.5,.7,.9])assert.equal(wipe(v,0),false,'움직이지 않은 누름은 세지 않는다');
 for(const v of [.1,.3,.5,.7,.9])assert.equal(wipe(v,12),false,'조금 떨린 누름도 세지 않는다');
 assert.equal(gateShut(),true);
 // 한 획: 왼쪽 세 칸만 문지르고 손을 뗀다
 for(const v of [.05,.25,.45])assert.equal(wipe(v,60),false);
 assert.equal(gateShut(),true,'세 칸만으로는 안 열림');
 // 새 획: 오른쪽 두 칸을 이어 문지르면 열린다
 assert.equal(wipe(.7,30),false);
 assert.equal(wipe(.95,80),true);
 assert.equal(gateShut(),false);
 closeGate('P04');assert.equal(gateShut(),true,'틀리면 안개가 다시 끼고 처음부터');
 assert.equal(wipe(.95,80),false);
});
