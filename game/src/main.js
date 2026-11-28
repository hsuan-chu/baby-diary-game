import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { HomeScene } from './scenes/HomeScene.js';
import { PicnicScene } from './scenes/PicnicScene.js';
import { BallScene } from './scenes/BallScene.js';
import { DanceScene } from './scenes/DanceScene.js';
import { ShopScene } from './scenes/ShopScene.js';
import { EndingScene } from './scenes/EndingScene.js';
import { W, H } from './ui/common.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#fdf0e2',
  pixelArt: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  dom: { createContainer: true },
  scene: [BootScene, TitleScene, HomeScene, PicnicScene, BallScene, DanceScene, ShopScene, EndingScene],
});

// 開發工具只在 vite dev 模式載入，正式建置不包含
if (import.meta.env.DEV) {
  import('./dev/devTools.js').then((m) => m.installDevTools(game));
}
