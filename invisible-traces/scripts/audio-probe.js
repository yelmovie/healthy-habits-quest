// 페이지 안에서 소리 재생을 기록한다(읽기 전용 계측). window.__audioLog = [{t, ev, kind, name, vol}]
(() => {
  const log = JSON.parse(sessionStorage.getItem('__al') || '[]'); window.__audioLog = log; const now = () => Date.now();
  log.push({ t: now(), ev: 'mark', kind: 'step', name: 'page-load' });
  const save = () => { try { sessionStorage.setItem('__al', JSON.stringify(log)); } catch {} }; setInterval(save, 300); addEventListener('pagehide', save);
  const short = s => (s || '').split('/').pop().split('?')[0];
  const byLen = new Map(), bufName = new WeakMap();
  const of = window.fetch;
  window.fetch = async (...a) => { const r = await of(...a); const url = String(a[0] && a[0].url || a[0]);
    if (/\.(mp3|m4a|ogg|wav)/.test(url)) { const ab = r.arrayBuffer.bind(r); r.arrayBuffer = async () => { const b = await ab(); byLen.set(b.byteLength, short(url)); return b; }; } return r; };
  const dec = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = function (buf, ...rest) { const name = byLen.get(buf.byteLength) || '?'; const p = dec.call(this, buf, ...rest); return p.then(b => { if (b) bufName.set(b, name); return b; }); };
  const st = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { const name = this.buffer ? (bufName.get(this.buffer) || 'synth') : 'synth'; const id = Math.random().toString(36).slice(2, 7);
    log.push({ t: now(), ev: 'start', kind: 'sfx', name, id, dur: this.buffer ? Math.round(this.buffer.duration * 1000 / (this.playbackRate?.value || 1)) : 0 });
    this.addEventListener('ended', () => log.push({ t: now(), ev: 'end', kind: 'sfx', name, id })); return st.apply(this, a); };
  const ost = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...a) { log.push({ t: now(), ev: 'start', kind: 'sfx', name: 'synth-osc', id: 'o' }); return ost.apply(this, a); };
  const kindOf = el => el.tagName === 'VIDEO' ? 'video' : /\/bgm\//.test(el.src) ? 'bgm' : /\/voices\//.test(el.src) ? 'voice' : 'media';
  const mp = HTMLMediaElement.prototype.play, mpa = HTMLMediaElement.prototype.pause;
  HTMLMediaElement.prototype.play = function () { const el = this; if (!el.__probe) { el.__probe = 1;
      el.addEventListener('ended', () => log.push({ t: now(), ev: 'end', kind: kindOf(el), name: short(el.currentSrc || el.src) }));
      el.addEventListener('playing', () => log.push({ t: now(), ev: 'playing', kind: kindOf(el), name: short(el.currentSrc || el.src), vol: el.muted ? 0 : +(el.volume * (el.__gain ? el.__gain.gain.value : 1)).toFixed(3) })); }
    log.push({ t: now(), ev: 'play', kind: kindOf(el), name: short(el.currentSrc || el.src), vol: el.muted ? 0 : +el.volume.toFixed(3) }); return mp.call(this); };
  HTMLMediaElement.prototype.pause = function () { if (!this.paused) log.push({ t: now(), ev: 'pause', kind: kindOf(this), name: short(this.currentSrc || this.src) }); return mpa.call(this); };
  const vd = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'volume');
  Object.defineProperty(HTMLMediaElement.prototype, 'volume', { get() { return vd.get.call(this); }, set(v) { const old = vd.get.call(this); vd.set.call(this, v); if (this.__routed) return;
    if (Math.abs(old - v) > 0.0005 && (v === 0 || Math.abs(v - Math.round(v * 100) / 100) < 1e-9 || !this.__fading)) log.push({ t: now(), ev: 'vol', kind: kindOf(this), name: short(this.src), vol: +(+v).toFixed(3) }); } });
  const md = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'muted');
  Object.defineProperty(HTMLMediaElement.prototype, 'muted', { get() { return md.get.call(this); }, set(v) { md.set.call(this, v); log.push({ t: now(), ev: 'muted', kind: kindOf(this), name: short(this.src), vol: v ? 0 : 1 }); } });
  // media-gain: element -> MediaElementSource -> GainNode. Log the settled effective size (el.volume x gain) as 'vol'.
  const P = (window.AudioContext || BaseAudioContext).prototype, cmes = P.createMediaElementSource, routed = [];
  P.createMediaElementSource = function (el) { const n = cmes.call(this, el); n.__el = el; return n; };
  const conn = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...r) { if (this.__el && dest instanceof GainNode) { const el = this.__el; el.__routed = 1; el.__gain = dest;
      routed.push({ el, g: dest, last: -1, stable: 1 }); log.push({ t: now(), ev: 'route', kind: kindOf(el), name: short(el.src) }); } return conn.call(this, dest, ...r); };
  setInterval(() => { for (const r of routed) { const v = +(r.el.volume * r.g.gain.value).toFixed(3);
      if (Math.abs(v - r.last) > 0.0005) { r.last = v; r.stable = 0; } else if (!r.stable) { r.stable = 1; log.push({ t: now(), ev: 'vol', kind: kindOf(r.el), name: short(r.el.src), vol: v, via: 'gain' }); } } }, 40);
})();
