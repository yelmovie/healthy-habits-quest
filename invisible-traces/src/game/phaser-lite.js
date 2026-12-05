// 지도(pixel-map.ts)가 쓰는 Phaser 3.90 기능만 묶는다. vite.config.ts 가 'phaser'를 이 파일로 바꿔 끼운다(타입은 그대로 phaser 패키지).
// 지도에 새 Phaser 기능(새 게임 오브젝트·로더 파일 종류·장면 플러그인)을 쓰면 여기에도 불러와야 한다. 빠진 장면 플러그인은 Phaser가 조용히 건너뛴다.
import CONST from 'phaser/src/const.js';
import Game from 'phaser/src/core/Game.js';
import Scene from 'phaser/src/scene/Scene.js';
import Scale from 'phaser/src/scale/index.js';
import Textures from 'phaser/src/textures/index.js';
import LoaderEvents from 'phaser/src/loader/events/index.js';
import CoreEvents from 'phaser/src/core/events/index.js';
import Clamp from 'phaser/src/math/Clamp.js';
// 아래는 불러오기만 해도 장면 플러그인·게임 오브젝트·로더 파일 종류로 등록된다.
import 'phaser/src/events/EventEmitter.js'; // 없으면 Game.boot()가 'Core Plugins missing'으로 멈춘다.
import 'phaser/src/gameobjects/GameObjectCreator.js';
import 'phaser/src/gameobjects/DisplayList.js';
import 'phaser/src/gameobjects/UpdateList.js';
import 'phaser/src/gameobjects/GameObjectFactory.js';
import 'phaser/src/scene/ScenePlugin.js';
import 'phaser/src/cameras/2d/CameraManager.js';
import 'phaser/src/tweens/TweenManager.js';
import 'phaser/src/time/Clock.js';
import 'phaser/src/input/InputPlugin.js';
import 'phaser/src/loader/LoaderPlugin.js';
import 'phaser/src/loader/filetypes/ImageFile.js';
import 'phaser/src/loader/filetypes/SpriteSheetFile.js';
import 'phaser/src/gameobjects/image/ImageFactory.js';
import 'phaser/src/gameobjects/sprite/SpriteFactory.js';
import 'phaser/src/gameobjects/shape/ellipse/EllipseFactory.js';
import 'phaser/src/gameobjects/shape/rectangle/RectangleFactory.js';

export default { ...CONST, Game, Scene, Scale, Textures, Math: { Clamp }, Loader: { Events: LoaderEvents }, Core: { Events: CoreEvents } };
