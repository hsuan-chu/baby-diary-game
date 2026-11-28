import Phaser from 'phaser';
import { OUTFIT_IDS } from '../ui/sprites.js';
import { W, H, txt } from '../ui/common.js';

// 正式素材載入（程式繪製像素素材＋ pixelfx 換色特效；清單見 config/asset-manifest.json）
const A = 'assets/';
const ICONS = ['ic_bottle', 'ic_check', 'ic_coin', 'ic_diaper', 'ic_heart', 'ic_home', 'ic_lock', 'ic_sandwich', 'ic_shirt', 'ic_star'];
const FOODS = ['food_apple', 'food_cake', 'food_donut', 'food_juice', 'food_onigiri', 'food_pudding'];
const ARROWS = ['arrow_left', 'arrow_down', 'arrow_up', 'arrow_right', 'target'];
const NPCS = ['friend_mint', 'friend_orange', 'friend_lilac', 'guest_lily', 'guest_zhe', 'guest_kai', 'guest_qing'];
const FX = ['collect', 'heart_beat', 'confetti'];

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    const bar = this.add.rectangle(W / 2 - 150, H / 2, 0, 16, 0xe0607e).setOrigin(0, 0.5);
    this.add.rectangle(W / 2, H / 2, 304, 22).setStrokeStyle(3, 0xf0cfb4);
    txt(this, W / 2, H / 2 - 40, '載入中…', 22);
    this.load.on('progress', (p) => (bar.width = 300 * p));

    for (const bg of ['bg_title', 'bg_home', 'bg_home_cloudy', 'bg_home_rainy', 'bg_picnic', 'bg_ball', 'bg_shop']) this.load.image(bg, `${A}backgrounds/${bg}.png`);
    const sheet = (key, path, fw, fh) => this.load.spritesheet(key, A + path, { frameWidth: fw, frameHeight: fh });
    for (const g of ['boy', 'girl']) {
      for (const o of OUTFIT_IDS) {
        sheet(`p_${g}_${o}`, `sprites/player_${g}_${o}.png`, 32, 48);
        sheet(`w_${g}_${o}`, `sprites/player_${g}_walk_${o}.png`, 32, 48);
      }
      sheet(`thumbs_${g}`, `ui/outfit_thumbs_${g}.png`, 16, 16);
    }
    sheet('player_acc', 'sprites/player_acc.png', 32, 48);
    for (const n of NPCS) sheet(`npc_${n}`, `sprites/npc_${n}.png`, 32, 48);
    sheet('icons', 'ui/icons.png', 16, 16);
    sheet('foods', 'items/foods.png', 16, 16);
    sheet('arrows', 'ui/arrows.png', 16, 16);
    this.load.image('cloud', `${A}ui/cloud.png`);
    this.load.image('marker', `${A}ui/marker.png`);
    for (const k of FX) this.load.atlas(`fx_${k}`, `${A}vfx/${k}.png`, `${A}vfx/${k}.json`);
  }

  create() {
    // 把圖示表切成具名貼圖，場景可直接用 'ic_bottle'、'food_apple'、'thumb_boy_age8'…
    const slice = (sheetKey, names) => {
      const src = this.textures.get(sheetKey);
      names.forEach((name, i) => {
        const f = src.get(i);
        const c = this.textures.createCanvas(name, f.width, f.height);
        c.context.drawImage(f.source.image, f.cutX, f.cutY, f.width, f.height, 0, 0, f.width, f.height);
        c.refresh();
      });
    };
    slice('icons', ICONS);
    slice('foods', FOODS);
    slice('arrows', ARROWS);
    for (const g of ['boy', 'girl']) slice(`thumbs_${g}`, OUTFIT_IDS.map((o) => `thumb_${g}_${o}`));

    for (const k of FX) {
      const names = this.textures
        .get(`fx_${k}`)
        .getFrameNames()
        .sort((a, b) => Number(a.split(' ').pop()) - Number(b.split(' ').pop()));
      this.anims.create({ key: `fx_${k}`, frames: names.map((frame) => ({ key: `fx_${k}`, frame })), frameRate: 30, repeat: 0 });
    }
    this.scene.start('Title');
  }
}
