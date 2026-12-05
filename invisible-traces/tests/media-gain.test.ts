import test from 'node:test';
import assert from 'node:assert/strict';

// iPad Safari ignores el.volume: once the shared context runs, music and voices are sized by a GainNode instead.
class Param{value=0;target=-1;cancelScheduledValues(){}setTargetAtTime(v:number){this.target=v;this.value=v;}}
class Node{links=0;connect(){this.links++;}disconnect(){this.links=0;}}
class Ctx{state='suspended';currentTime=0;destination={};sources:{el:El;node:Node}[]=[];gains:(Node&{gain:Param;context:Ctx})[]=[];resumes=0;
 async resume(){this.resumes++;}
 createMediaElementSource(el:El){if(this.sources.some(s=>s.el===el))throw new Error('already routed');const node=new Node();this.sources.push({el,node});return node;}
 createGain(){const g=Object.assign(new Node(),{gain:new Param(),context:this});this.gains.push(g);return g;}}
class El{volume=1;paused=false;currentSrc='';constructor(public src:string){}}
const listeners:Record<string,(()=>void)[]>={};
const g=globalThis as Record<string,unknown>;
g.location={href:'https://healthy-habits-quest.example/',origin:'https://healthy-habits-quest.example'};
g.document={addEventListener(type:string,fn:()=>void){(listeners[type]??=[]).push(fn);}};
let ctx:Ctx;g.AudioContext=class extends Ctx{constructor(){super();ctx=this;}};
const {setMediaLevel,mediaLevel,releaseMedia}=await import('../src/media-gain');
const el=(path:string)=>new El(path) as unknown as HTMLMediaElement;

test('before the context runs el.volume carries the size; after a tap the element moves to a GainNode once',()=>{
 const music=el('./assets/audio/bgm/main-theme.mp3');
 setMediaLevel(music,.45);
 assert.equal(music.volume,.45,'suspended context: plain volume');assert.equal(ctx.sources.length,0);
 for(const fn of listeners.pointerdown??[])fn();assert.ok(ctx.resumes>0,'a tap resumes the shared context');
 ctx.state='running';
 setMediaLevel(music,.34);
 assert.equal(ctx.sources.length,1,'routed');assert.equal(music.volume,1,'the element itself stays at full size');
 const gain=ctx.gains[0];assert.equal(gain.gain.target,.34,'the gain carries the size');assert.equal(mediaLevel(music),.34);
 const fresh=new El('./assets/audio/bgm/final-theme.mp3');fresh.paused=true;setMediaLevel(fresh as unknown as HTMLMediaElement,0);
 assert.equal(ctx.gains.at(-1)!.gain.value,0,'a paused track is set to silence at once, not glided down from full');assert.equal(ctx.gains.at(-1)!.gain.target,-1);
 setMediaLevel(music,.2);setMediaLevel(music,1.4);
 assert.equal(ctx.sources.filter(s=>s.el===(music as unknown as El)).length,1,'one source per element');assert.equal(gain.gain.target,1,'clamped to 0..1');
});

test('a voice from another origin keeps plain volume (it would play silent without CORS); a finished voice is released',()=>{
 ctx.state='running';
 const foreign=el('https://cdn.example.net/voice.mp3');setMediaLevel(foreign,.7);
 assert.equal(foreign.volume,.7);assert.ok(!ctx.sources.some(s=>s.el===(foreign as unknown as El)));
 const voice=el('./assets/audio/voices/el-intro-1.mp3');setMediaLevel(voice,.7);
 const route=ctx.sources.at(-1)!;assert.equal(route.el,voice as unknown as El);assert.equal(mediaLevel(voice),.7);
 releaseMedia(voice);assert.equal(route.node.links,0,'disconnected from the graph');
});
