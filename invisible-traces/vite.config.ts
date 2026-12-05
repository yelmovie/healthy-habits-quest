import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';

// Phaser 소스의 `typeof 기능` 검사를 빌드 때 상수로 바꿔(공식 webpack 설정과 같은 방식) 지도에서 쓰지 않는 코드를 뺀다.
// 지도는 Canvas 렌더러만 쓴다: 그림·스프라이트·도형·트윈·카메라 확대뿐이라 WebGL 전용 기능이 없고, WebGL을 빼야 Phaser 청크가 500KB 아래(1.2MB → 458KB)로 내려간다.
const PHASER_FLAGS: Record<string, string> = { WEBGL_RENDERER: 'false', CANVAS_RENDERER: 'true', FEATURE_SOUND: 'false', PLUGIN_CAMERA3D: 'false', PLUGIN_FBINSTANT: 'false', WEBGL_DEBUG: 'false', PLUGIN_3D: 'false' };
const PHASER_SRC = /[\\/]node_modules[\\/]phaser[\\/]src[\\/].*\.js$/;
const setFlags = (code: string) => code.replace(/typeof (WEBGL_RENDERER|CANVAS_RENDERER|FEATURE_SOUND|PLUGIN_CAMERA3D|PLUGIN_FBINSTANT|WEBGL_DEBUG|PLUGIN_3D)\b/g, (_, flag: string) => PHASER_FLAGS[flag]);
const phaserFlags = { name: 'phaser-flags', enforce: 'pre' as const, transform: (code: string, id: string) => PHASER_SRC.test(id) ? setFlags(code) : null };
// 개발 서버는 Phaser를 esbuild로 미리 묶으므로 같은 치환을 거기에도 건다(빠지면 WebGL 디버그용 phaser3spectorjs를 찾다 멈춘다).
const phaserFlagsDev = { name: 'phaser-flags', setup(build: { onLoad: (o: { filter: RegExp }, f: (a: { path: string }) => Promise<{ contents: string; loader: 'js' }>) => void }) {
  build.onLoad({ filter: PHASER_SRC }, async ({ path }) => ({ contents: setFlags(await readFile(path, 'utf8')), loader: 'js' }));
} };

export default defineConfig({
  base: './',
  plugins: [phaserFlags],
  optimizeDeps: { esbuildOptions: { plugins: [phaserFlagsDev] } },
  resolve: { alias: [{ find: /^phaser$/, replacement: fileURLToPath(new URL('./src/game/phaser-lite.js', import.meta.url)) }] },
  build: { rollupOptions: { output: { manualChunks: { phaser: ['phaser'] } } } },
});
