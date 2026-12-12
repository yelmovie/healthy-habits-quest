import test from 'node:test';
import assert from 'node:assert/strict';
import {tooFast,enterGate,closeGate,gateShut,sweep} from '../src/ui/tap-gate';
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
 miss(HINT_KEYS.source);assert.equal(gateShut(),true);
 enterGate('');enterGate('P09');miss(HINT_KEYS.plan);miss(HINT_KEYS.site('washHands'));assert.equal(gateShut(),false,'이미 막힌 활동은 건드리지 않는다');
 clearMisses();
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
