// iPad Safari ignores HTMLMediaElement.volume, so music and voices are sized through one shared AudioContext:
// element → MediaElementSource → GainNode → speakers. An element is routed the first time its level is set while that
// context is running (a tap resumes it). Without Web Audio, before the first tap, or for a file from another origin
// (it would play silent without CORS), el.volume stays in charge as before.
type Route={src:MediaElementAudioSourceNode;gain:GainNode};
let ctx:AudioContext|null|undefined;
const routes=new WeakMap<HTMLMediaElement,Route>();
const skip=new WeakSet<HTMLMediaElement>();
function context():AudioContext|null{
 if(ctx!==undefined)return ctx;
 const C=(globalThis as {AudioContext?:typeof AudioContext}).AudioContext;
 try{ctx=typeof C==='function'&&typeof C.prototype.createMediaElementSource==='function'?new C():null;}catch{ctx=null;}
 const wake=()=>{if(ctx&&ctx.state!=='running')void ctx.resume().catch(()=>{});};
 if(ctx)for(const type of ['pointerdown','keydown','touchend'])document.addEventListener(type,wake,{capture:true});
 return ctx;
}
function sameOrigin(el:HTMLMediaElement){try{return new URL(el.currentSrc||el.src,location.href).origin===location.origin;}catch{return false;}}
function route(el:HTMLMediaElement):Route|null{
 const known=routes.get(el);if(known)return known;
 if(skip.has(el)||typeof location==='undefined'||!sameOrigin(el))return null;
 const c=context();if(!c)return null;
 if(c.state!=='running'){void c.resume().catch(()=>{});return null;}
 try{const src=c.createMediaElementSource(el),gain=c.createGain();gain.gain.value=el.volume;src.connect(gain);gain.connect(c.destination);
  el.volume=1;const r={src,gain};routes.set(el,r);return r;}
 catch{skip.add(el);return null;}
}
/** Set an element's size (0..1). Callers step it themselves for fades, so each step is a short glide, not a jump. */
export function setMediaLevel(el:HTMLMediaElement,level:number){
 const v=Math.max(0,Math.min(1,level)),r=route(el);
 if(!r){el.volume=v;return;}
 // A paused element takes the size at once, so a track never starts loud and glides down.
 const t=r.gain.context.currentTime,g=r.gain.gain;g.cancelScheduledValues(t);if(el.paused)g.value=v;else g.setTargetAtTime(v,t,.01);
}
/** The size last asked for, whichever path carries it. */
export function mediaLevel(el:HTMLMediaElement){const r=routes.get(el);return r?r.gain.gain.value:el.volume;}
/** Drop a finished one-off element (a voice line) from the graph so it can be collected. */
export function releaseMedia(el:HTMLMediaElement){const r=routes.get(el);if(r){r.src.disconnect();r.gain.disconnect();routes.delete(el);}}
