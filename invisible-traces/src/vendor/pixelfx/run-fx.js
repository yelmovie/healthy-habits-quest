// pixelfx(MIT, LICENSE 참고) 효과를 달리기 놀이 캔버스에 올린다. 효과마다 제 크기의 작은 프레임에 그린 뒤 놀이 화면에 찍는다.
// core/와 fx/는 pixelfx 원본 그대로다(고치지 않는다). 쓰는 효과만 여기서 고른다.
import { createFrame, clearFrame, createFx, composite } from './core/fx.js';
import * as collect from './fx/pickups/collect-burst.js';
import * as poof from './fx/spawn/poof.js';
import * as spark from './fx/impacts/hit-spark.js';

const MODS = { collect, poof, spark };
const MAX = 8; // 별을 줄줄이 먹어도 한꺼번에 도는 효과 수를 묶는다(오래된 것부터 뺀다)

export function createRunFx() {
  const live = [];
  let last = 0, seed = 1;
  return {
    /** kind 효과를 놀이 좌표 (x, y)에 한 번 튼다. (x, y)는 효과의 기준점(바닥 효과는 발밑). */
    spawn(kind, x, y) {
      const mod = MODS[kind], [w, h] = mod.meta.size, [ox, oy] = mod.meta.origin;
      const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
      live.push({ fx: createFx(mod, { x: ox, y: oy, seed: seed++ }), frame: createFrame(w, h), canvas, pen: canvas.getContext('2d'), img: new ImageData(w, h), x: Math.round(x - ox), y: Math.round(y - oy) });
      if (live.length > MAX) live.shift();
    },
    /** 놀이 좌표로 옮겨 둔 ctx에 살아 있는 효과를 모두 그린다. now는 requestAnimationFrame 시각(ms). */
    draw(ctx, now) {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0); last = now;
      for (let i = live.length - 1; i >= 0; i--) {
        const e = live[i]; e.fx.update(dt);
        if (e.fx.done()) { live.splice(i, 1); continue; }
        clearFrame(e.frame); e.fx.draw(e.frame); composite(e.frame, e.img.data, null);
        e.pen.putImageData(e.img, 0, 0); ctx.drawImage(e.canvas, e.x, e.y);
      }
    },
  };
}
