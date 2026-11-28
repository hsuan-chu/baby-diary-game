import Phaser from 'phaser';
import { playMusic } from '../audio/bgm.js';
import { Game } from '../state/GameState.js';
import { W, UI, txt, button, floatText, panelRect, soundToggle } from '../ui/common.js';
import { PX, makePlayer, goTo, fadeIn } from '../ui/sprites.js';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(data = {}) {
    fadeIn(this);
    playMusic('home'); // 背景音樂
    this.add.image(0, 0, 'bg_title').setOrigin(0).setScale(PX);
    txt(this, W / 2, 100, '寶寶成長日記', 46, '#c0566e', { stroke: '#ffffff', strokeThickness: 8 });

    soundToggle(this, 70, 36);

    if (!data.fresh && Game.load()) {
      const s = Game.state;
      panelRect(this, W / 2, 300, 340, 250);
      txt(this, W / 2, 210, `${s.name} 正在等你回來！`, 22);
      // 預覽目前的樣子：嬰兒～兒童原尺寸（×3），少年、成人縮成 ×2，腳底站在按鈕上方
      const preview = makePlayer(this, W / 2, 345, { gender: s.gender, outfit: s.outfit, ageMonths: s.ageMonths });
      preview.setScale(preview.height_() <= 100 ? 1 : 2 / 3);
      button(this, W / 2 - 80, 380, 140, 52, '繼續遊戲', () => goTo(this, s.ended ? 'Ending' : 'Home'), { size: 20, fill: UI.roseLight });
      button(this, W / 2 + 80, 380, 140, 52, '重新開始', () => {
        Game.clear();
        this.scene.restart({ fresh: true });
      }, { size: 20 });
    } else {
      this.showNewGame();
    }
  }

  showNewGame() {
    this.gender = null;

    panelRect(this, W / 2, 330, 460, 330);
    txt(this, W / 2, 186, '請選擇寶寶的性別', 22);
    // 預覽用兒童期模樣（腳底在 y=320）
    const boy = makePlayer(this, W / 2 - 110, 320, { gender: 'boy', outfit: 'age8', ageMonths: 100 });
    const girl = makePlayer(this, W / 2 + 110, 320, { gender: 'girl', outfit: 'age8', ageMonths: 100 });
    const boyBtn = button(this, W / 2 - 110, 352, 120, 42, '男孩', () => pick('boy'));
    const girlBtn = button(this, W / 2 + 110, 352, 120, 42, '女孩', () => pick('girl'));
    const pick = (g) => {
      this.gender = g;
      boyBtn.bg.setFillStyle(g === 'boy' ? 0xd6e8fb : UI.cream);
      girlBtn.bg.setFillStyle(g === 'girl' ? UI.roseLight : UI.cream);
      this.tweens.add({ targets: g === 'boy' ? boy : girl, y: '-=12', duration: 120, yoyo: true });
    };

    txt(this, W / 2 - 150, 412, '名字：', 22);
    const input = this.add.dom(W / 2 + 10, 412, 'input', 'width:220px;height:34px;font-size:20px;padding:0 8px;border:3px solid #e2a86b;border-radius:4px;background:#fffaf2;color:#6a4a3a;font-weight:bold;font-family:"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif;');
    input.node.maxLength = 8;
    input.node.placeholder = '幫寶寶取名字';

    button(this, W / 2, 466, 200, 48, '開始養育！', () => {
      const name = input.node.value.trim();
      // 名字輸入框是 HTML 元素、永遠蓋在畫布上面，所以提示文字放在按鈕下方，不往上飄進輸入框
      const hint = { rise: 14, duration: 1600, size: 20 };
      if (!this.gender) return floatText(this, W / 2, 520, '請先選擇性別', hint);
      if (!name) return floatText(this, W / 2, 520, '請輸入名字', hint);
      Game.newGame(this.gender, name);
      goTo(this, 'Home');
    }, { size: 22, fill: UI.roseLight });
  }
}
