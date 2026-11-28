import Phaser from 'phaser';
import { playMusic } from '../audio/bgm.js';
import { BAL } from '../data/balance.js';
import { Game, clampMood } from '../state/GameState.js';
import { W, H, txt, homeButton, clampToRect, panelRect, showTutorialOnce } from '../ui/common.js';
import { SFX } from '../audio/sfx.js';
import { PX, makeWalker, makeNpc, heartsFloat, goTo, fadeIn } from '../ui/sprites.js';

// y 為腳底；地板從 y≈144 開始（bg_ball）
const GUESTS = [
  { x: 220, y: 250, id: 'guest_lily', name: '莉莉', lines: ['今晚的音樂真好聽！', '你的禮服好好看～', '要不要一起去拿點心？'] },
  { x: 740, y: 250, id: 'guest_zhe', name: '阿哲', lines: ['第一次參加舞會嗎？', '我剛剛差點踩到別人的腳…', '燈光好漂亮啊！'] },
  { x: 250, y: 460, id: 'guest_kai', name: '小凱', lines: ['聽說等等有抽獎！', '你跳舞跳得好嗎？'] },
  { x: 710, y: 460, id: 'guest_qing', name: '小晴', lines: ['好久不見！', '這首歌我最喜歡了～', '你今天看起來好有精神！'] },
];

const TUTORIAL = [
  {
    title: '舞會',
    start: '進入舞會！',
    rows: [
      ['ic_star', '用方向鍵在舞會裡走動'],
      ['ic_heart', '靠近賓客按空白鍵聊天，心情 +4'],
      ['ic_check', '聊過天再按一次空白鍵，邀請對方跳舞'],
      ['ic_home', '右上角「回家」隨時可以離開'],
    ],
  },
];

export class BallScene extends Phaser.Scene {
  constructor() {
    super('Ball');
  }

  create() {
    const s = Game.state;
    fadeIn(this);
    playMusic('ball'); // 背景音樂
    this.add.image(0, 0, 'bg_ball').setOrigin(0).setScale(PX);
    panelRect(this, W / 2, 36, 470, 44);
    txt(this, W / 2, 36, '方向鍵移動，靠近賓客按空白鍵', 20);
    homeButton(this, () => this.leave());

    this.guests = GUESTS.map((g) => {
      const body = makeNpc(this, g.x, g.y, g.id, s.ageMonths);
      txt(this, g.x, g.y + 14, g.name, 15, '#ffffff', { stroke: '#6a4a3a', strokeThickness: 4 }).setDepth(g.y + 1);
      return { ...g, body, top: g.y - body.npcHeight, chatted: false };
    });

    // 舞會一律穿禮服
    this.player = makeWalker(this, W / 2, 360, { gender: s.gender, outfit: 'formal', ageMonths: s.ageMonths });

    this.prompt = txt(this, 0, 0, '', 16, '#ffffff', { backgroundColor: '#6a4a3acc', padding: { x: 6, y: 3 } }).setDepth(2000).setVisible(false);
    this.bubble = txt(this, 0, 0, '', 18, '#6a4a3a', { backgroundColor: '#fffaf2', padding: { x: 10, y: 6 } }).setDepth(2000).setVisible(false);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.space = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.events.on('resume', () => {
      playMusic('ball'); // 跳完舞回到舞會音樂
      this.cursors.left.reset();
      this.cursors.right.reset();
      this.cursors.up.reset();
      this.cursors.down.reset();
      this.space.reset();
    });
    showTutorialOnce(this, s, 'ball', TUTORIAL, () => Game.save());
  }

  update(_t, delta) {
    if (this.introOpen) {
      this.player.move(0, 0);
      Phaser.Input.Keyboard.JustDown(this.space); // 關閉介紹的空白鍵不算聊天
      return;
    }
    const v = (BAL.moveSpeed * delta) / 1000;
    const dx = (this.cursors.right.isDown ? 1 : 0) - (this.cursors.left.isDown ? 1 : 0);
    const dy = (this.cursors.down.isDown ? 1 : 0) - (this.cursors.up.isDown ? 1 : 0);
    this.player.x += dx * v;
    this.player.y += dy * v;
    clampToRect(this.player, 90, 200, W - 90, H - 20);
    this.player.move(dx, dy);

    const near = this.guests.find((g) => Phaser.Math.Distance.Between(this.player.x, this.player.y, g.x, g.y) < 100);
    if (!near) {
      this.prompt.setVisible(false);
      this.bubble.setVisible(false);
      return;
    }
    this.prompt.setText(near.chatted ? '空白鍵：邀請跳舞' : '空白鍵：聊天').setPosition(near.x, near.top - 18).setVisible(true);

    if (Phaser.Input.Keyboard.JustDown(this.space)) {
      if (!near.chatted) {
        near.chatted = true;
        clampMood(Game.state, BAL.mood.chatGain);
        this.bubble.setText(`${near.name}：${Phaser.Utils.Array.GetRandom(near.lines)}`).setPosition(near.x, near.top - 56).setVisible(true);
        heartsFloat(this, this.player.x, this.player.y - 100, 3);
        SFX.talk();
      } else {
        this.bubble.setVisible(false);
        this.scene.pause();
        SFX.page();
        this.scene.launch('Dance', { partner: near.name });
      }
    }
  }

  leave() {
    Game.save();
    this.scene.stop('Dance');
    goTo(this, 'Home');
  }
}
