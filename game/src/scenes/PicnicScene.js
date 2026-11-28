import Phaser from 'phaser';
import { playMusic } from '../audio/bgm.js';
import { BAL } from '../data/balance.js';
import { FOODS, foodById } from '../data/items.js';
import { Game, clampMood } from '../state/GameState.js';
import { W, H, txt, button, floatText, homeButton, panelRect, showTutorialOnce } from '../ui/common.js';
import { SFX } from '../audio/sfx.js';
import { PX, makePlayer, makeNpc, playFx, heartsFloat, shake, goTo, fadeIn } from '../ui/sprites.js';

// 位置對應 bg_picnic（野餐墊 x210–750、y201–399；食物托盤 y450–516）；y 為腳底
const FRIEND_SPOTS = [
  { x: 250, y: 330, id: 'friend_mint' },
  { x: 480, y: 250, id: 'friend_orange' },
  { x: 710, y: 330, id: 'friend_lilac' },
];
const PLAYER_POS = { x: 480, y: 420 };

const TUTORIAL = [
  {
    title: '野餐小遊戲',
    start: '開始野餐！',
    rows: [
      ['cloud', '朋友頭上的雲朵，是他想吃的食物'],
      ['food_cake', '用滑鼠把下方的食物拖到朋友身上'],
      ['ic_coin', '全部餵對就過關，越快獎金越多（60 秒）'],
      ['ic_heart', '也可以拖給自己吃，心情會變好'],
    ],
  },
];

export class PicnicScene extends Phaser.Scene {
  constructor() {
    super('Picnic');
  }

  create() {
    const s = Game.state;
    this.finished = false;
    this.timeLeft = BAL.picnic.timeSec;

    fadeIn(this);
    playMusic('activity'); // 背景音樂
    this.add.image(0, 0, 'bg_picnic').setOrigin(0).setScale(PX);

    panelRect(this, W / 2, 36, 420, 44);
    txt(this, W / 2, 36, '把朋友想吃的食物拖給他們！', 20);
    panelRect(this, 74, 36, 104, 44);
    this.timerText = txt(this, 74, 36, '', 24, '#c0566e');
    homeButton(this, () => this.leave());

    this.player = makePlayer(this, PLAYER_POS.x, PLAYER_POS.y, { gender: s.gender, outfit: s.outfit, ageMonths: s.ageMonths });
    this.player.setDepth(PLAYER_POS.y);

    this.friends = FRIEND_SPOTS.slice(0, BAL.picnic.friends).map((spot) => {
      const body = makeNpc(this, spot.x, spot.y, spot.id, s.ageMonths);
      const want = Phaser.Utils.Array.GetRandom(FOODS).id;
      const cloud = this.add.container(spot.x + 64, spot.y - body.npcHeight - 30).setDepth(500);
      const icon = this.add.image(4, -4, `food_${want}`).setScale(2);
      cloud.add([this.add.image(0, 0, 'cloud').setScale(2), icon]);
      // 判定點：身體中央
      return { ...spot, body, want, cloud, icon, done: false, hitY: spot.y - body.npcHeight / 2 };
    });

    // 食物（6 個固定位置，被吃掉後補上同種食物）
    this.foodSlots = FOODS.map((f, i) => ({ id: f.id, x: 230 + i * 100, y: 480 }));
    this.foodSlots.forEach((slot) => {
      txt(this, slot.x, slot.y + 32, foodById(slot.id).name, 14, '#ffffff', { stroke: '#6a4a3a', strokeThickness: 4 }).setDepth(600);      this.spawnFood(slot);
    });

    this.input.on('drag', (_p, obj, x, y) => {
      obj.x = x;
      obj.y = y;
    });
    this.input.on('dragend', (_p, obj) => this.dropFood(obj));

    this.timer = this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        this.timeLeft -= 1;
        if (this.timeLeft > 0 && this.timeLeft <= 5) SFX.timer();
        this.updateTimer();
        if (this.timeLeft <= 0) this.finish(false);
      },
    });
    this.updateTimer();

    // 第一次野餐：介紹頁，看完才開始倒數
    if (showTutorialOnce(this, s, 'picnic', TUTORIAL, () => {
      this.timer.paused = false;
      Game.save();
    })) {
      this.timer.paused = true;
    }
  }

  updateTimer() {
    this.timerText.setText(`⏱ ${this.timeLeft}`);
  }

  spawnFood(slot) {
    const img = this.add.image(slot.x, slot.y, `food_${slot.id}`).setInteractive({ useHandCursor: true }).setDepth(700);
    this.input.setDraggable(img);
    img.slot = slot;
    img.setScale(0).setData('id', slot.id);
    this.tweens.add({ targets: img, scale: PX, duration: 200, ease: 'Back.easeOut' });
  }

  dropFood(img) {
    if (this.finished) return;
    const id = img.getData('id');
    const near = (x, y) => Phaser.Math.Distance.Between(img.x, img.y, x, y) < 75;
    const ph = this.player.height_();

    if (near(this.player.x, this.player.y - ph / 2)) {
      this.eatAnim(img, this.player.x, this.player.y - ph + 30);
      clampMood(Game.state, BAL.mood.picnicEatGain);
      this.player.setAction('eat');
      this.time.delayedCall(1000, () => this.player.setAction('idle'));
      heartsFloat(this, this.player.x, this.player.y - ph + 20, 3);
      SFX.eat();
      floatText(this, this.player.x, this.player.y - ph - 20, '好好吃！');
      return;
    }
    const friend = this.friends.find((f) => near(f.x, f.hitY));
    if (friend) {
      const top = friend.y - friend.body.npcHeight;
      this.eatAnim(img, friend.x, top + 30);
      if (!friend.done && friend.want === id) {
        friend.done = true;
        Game.state.stats.picnicCorrect += 1;
        clampMood(Game.state, BAL.mood.picnicCorrectGain);
        friend.icon.setTexture('ic_check');
        friend.body.happy();
        playFx(this, 'collect', friend.x, friend.hitY + 40, { scale: 2 });
        SFX.correct();
        floatText(this, friend.x, top - 20, '就是這個！');
        this.tweens.add({ targets: friend.body, y: friend.y - 12, duration: 150, yoyo: true, repeat: 1 });
        if (this.friends.every((f) => f.done)) this.time.delayedCall(500, () => this.finish(true));
      } else {
        if (!friend.done) shake(this, friend.body, 5);
        SFX.wrong();
        floatText(this, friend.x, top - 20, friend.done ? '吃飽了～' : '嗯…不是這個', { color: '#7a6a60' });
      }
      return;
    }
    this.tweens.add({ targets: img, x: img.slot.x, y: img.slot.y, duration: 200 });
  }

  eatAnim(img, x, y) {
    img.disableInteractive();
    this.tweens.add({
      targets: img,
      x,
      y: y - 20,
      scale: 0.6,
      alpha: 0,
      duration: 250,
      onComplete: () => {
        img.destroy();
        if (!this.finished) this.time.delayedCall(400, () => this.spawnFood(img.slot));
      },
    });
  }

  finish(allFed) {
    if (this.finished) return;
    this.finished = true;
    this.timer.remove();
    const p = BAL.picnic;
    const reward = allFed ? p.baseReward + this.timeLeft * p.perSecReward : p.timeoutReward;
    if (allFed) SFX.fanfare();
    else SFX.happy();
    Game.state.money += reward;
    Game.save();

    const layer = this.add.container(0, 0).setDepth(900);
    layer.add(this.add.rectangle(W / 2, H / 2, W, H, 0x3a2018, 0.4).setInteractive());
    layer.add(panelRect(this, W / 2, H / 2, 440, 260));
    layer.add(txt(this, W / 2, H / 2 - 80, allFed ? '大家都吃飽了！' : '時間到！', 28));
    layer.add(
      txt(this, W / 2, H / 2 - 20, allFed ? `獎金 ${p.baseReward} + 剩餘 ${this.timeLeft} 秒 × ${p.perSecReward}` : `保底獎金 ${p.timeoutReward} 元`, 18),
    );
    layer.add(txt(this, W / 2, H / 2 + 20, `獲得 ${reward.toLocaleString()} 元`, 26, '#c98a00'));
    if (allFed) playFx(this, 'collect', W / 2, H / 2 + 60).setDepth(950);
    layer.add(button(this, W / 2, H / 2 + 80, 160, 50, '回家', () => this.leave()));
  }

  leave() {
    Game.save();
    goTo(this, 'Home');
  }
}
