import Phaser from 'phaser';
import { playMusic } from '../audio/bgm.js';
import { Game } from '../state/GameState.js';
import { W, H, UI, txt, button, panelRect } from '../ui/common.js';
import { SFX } from '../audio/sfx.js';
import { PX, makePlayer, playFx, goTo, fadeIn } from '../ui/sprites.js';

const CONFETTI = [0xc0566e, 0xe2a86b, 0xffd34e, 0x8fbf7a, 0x8ec5e8, 0xf28fad];

export class EndingScene extends Phaser.Scene {
  constructor() {
    super('Ending');
  }

  create() {
    const s = Game.state;
    const st = s.stats;
    fadeIn(this);
    playMusic('ending'); // 背景音樂
    this.add.image(0, 0, 'bg_home').setOrigin(0).setScale(PX);
    this.add.rectangle(W / 2, H / 2, W, H, 0xfdf0e2, 0.55);

    // 持續飄落的像素彩紙（3×3 像素方塊）
    for (let i = 0; i < 40; i++) {
      const c = this.add.rectangle(Phaser.Math.Between(0, W), Phaser.Math.Between(-H, 0), 9, 9, Phaser.Utils.Array.GetRandom(CONFETTI)).setDepth(20);
      this.tweens.add({ targets: c, y: H + 20, duration: Phaser.Math.Between(4000, 7000), repeat: -1, delay: Phaser.Math.Between(0, 4000) });
    }
    // pixelfx 拉炮：開場一次，之後每 5 秒一次
    const pop = () => playFx(this, 'confetti', W / 2, 230, { depth: 20 });
    pop();
    SFX.fanfare();
    this.time.addEvent({ delay: 5000, loop: true, callback: pop });

    txt(this, W / 2, 46, '恭喜成年！', 42, '#c0566e', { stroke: '#ffffff', strokeThickness: 8 }).setDepth(10);
    txt(this, W / 2, 96, `${s.name} 已經 20 歲，長成了出色的大人！`, 22, undefined, { stroke: '#ffffff', strokeThickness: 5 }).setDepth(10);

    panelRect(this, 170, 330, 220, 300).forEach((o) => o.setDepth(8));
    makePlayer(this, 170, 440, { gender: s.gender, outfit: s.outfit, ageMonths: Math.max(240, s.ageMonths) }).setDepth(10);

    const avgMood = st.moodSamples ? Math.round(st.moodSum / st.moodSamples) : 0;
    const rows = [
      ['餵食次數', st.feeds],
      ['換尿布次數', st.diapers],
      ['換衣服次數', st.outfitChanges],
      ['安撫哭鬧次數', st.soothes],
      ['野餐次數', st.picnic],
      ['舞會次數', st.ball],
      ['逛街次數', st.shop],
      ['野餐餵對總數', st.picnicCorrect],
      ['跳舞最高分', st.danceBest],
      ['累計零用錢', `${st.allowanceTotal.toLocaleString()} 元`],
      ['購買商品數', st.purchases],
      ['衣服收集數', `${s.wardrobe.length} 件`],
      ['平均心情值', avgMood],
    ];
    panelRect(this, 590, 278, 600, 300).forEach((o) => o.setDepth(8));
    rows.forEach(([k, v], i) => {
      const col = i < 7 ? 0 : 1;
      const row = i < 7 ? i : i - 7;
      const x = 312 + col * 290;
      const y = 154 + row * 40;
      txt(this, x, y, k, 18, '#9a7a68').setOrigin(0, 0.5).setDepth(10);
      txt(this, x + 250, y, String(v), 20).setOrigin(1, 0.5).setDepth(10);
    });

    button(this, W / 2 + 40, 480, 180, 54, '繼續玩', () => {
      s.ended = false;
      s.continued = true;
      Game.save();
      goTo(this, 'Home');
    }, { fill: UI.roseLight }).setDepth(10);
    button(this, W / 2 + 260, 480, 180, 54, '重新開始', () => {
      Game.clear();
      goTo(this, 'Title', { fresh: true });
    }).setDepth(10);
  }
}
