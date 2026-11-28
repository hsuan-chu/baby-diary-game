import Phaser from 'phaser';
import { playMusic } from '../audio/bgm.js';
import { BAL } from '../data/balance.js';
import { Game, clampMood } from '../state/GameState.js';
import { W, H, txt, floatText, panelRect, showTutorialOnce } from '../ui/common.js';
import { PX } from '../ui/sprites.js';
import { SFX } from '../audio/sfx.js';

const LANES = [
  { key: 'LEFT', tex: 'arrow_left', x: 330 },
  { key: 'DOWN', tex: 'arrow_down', x: 430 },
  { key: 'UP', tex: 'arrow_up', x: 530 },
  { key: 'RIGHT', tex: 'arrow_right', x: 630 },
];
const JUDGE_COLOR = { perfect: 0xffd34e, good: 0x8fbf7a, miss: 0xb5a79a };
const HIT_Y = 450;

const TUTORIAL = [
  {
    title: '跳舞小遊戲',
    start: '開始跳舞！',
    rows: [
      ['arrow_down', '箭頭會從上面往下掉'],
      ['target', '箭頭到達下方框框時，按對應的方向鍵'],
      ['ic_star', '剛好按到 Perfect 100 分，差一點 Good 50 分'],
      ['ic_heart', '分數越高心情越好，還會記錄最高分'],
    ],
  },
];

export class DanceScene extends Phaser.Scene {
  constructor() {
    super('Dance');
  }

  create(data) {
    const d = BAL.dance;
    this.score = 0;
    this.combo = 0;
    this.done = false;
    this.elapsed = -1500; // 開始前 1.5 秒準備時間

    this.add.rectangle(W / 2, H / 2, W, H, 0x3a2030, 0.9).setInteractive();
    txt(this, W / 2, 40, `和 ${data.partner} 跳舞！箭頭到達框裡時按方向鍵`, 20, '#ffe9a8');
    this.scoreText = txt(this, 820, 120, '0', 30, '#ffffff');
    txt(this, 820, 90, '分數', 16, '#bbb');
    this.comboText = txt(this, 820, 170, '', 18, '#ffe9a8');

    LANES.forEach((l) => {
      this.add.rectangle(l.x, H / 2 + 20, 80, 440, 0xffffff, 0.06);
      l.flash = this.add.rectangle(l.x, HIT_Y, 60, 60, 0xffffff).setAlpha(0);
      l.target = this.add.image(l.x, HIT_Y, 'target').setScale(PX).setAlpha(0.6);
    });
    this.add.rectangle(W / 2 - 20, HIT_Y, 420, 4, 0xffffff, 0.4);

    // 譜面：依 bpm 產生拍點，隨機略過部分拍子
    const beat = 60000 / d.bpm;
    this.notes = [];
    for (let t = 0; t < d.durationSec * 1000; t += beat / 2) {
      if (Math.random() >= BAL.dance.density) continue;
      const lane = Phaser.Math.Between(0, 3);
      this.notes.push({ time: t, lane, obj: null, judged: false });
    }

    LANES.forEach((l, i) => this.input.keyboard.on(`keydown-${l.key}`, () => this.press(i)));
    this.input.keyboard.on('keydown-SPACE', () => {
      if (this.done && !this.introOpen) this.close();
    });
    // 第一次跳舞：介紹頁，看完才開始（1.5 秒準備時間後第一個箭頭）
    // 跳舞音樂 100 BPM，和箭頭同拍；第一個箭頭在 1.5 秒準備時間後，所以音樂也延後 1.5 秒開始
    const startMusic = () => playMusic('dance', { delay: 1.5, restart: true });
    if (!showTutorialOnce(this, Game.state, 'dance', TUTORIAL, () => {
      Game.save();
      startMusic();
    })) {
      startMusic();
    }
  }

  now() {
    return this.elapsed;
  }

  update(_t, delta) {
    if (this.introOpen) return;
    const d = BAL.dance;
    this.elapsed += delta;
    const t = this.now();
    for (const n of this.notes) {
      if (n.judged) continue;
      const until = n.time - t;
      if (until <= d.travelMs && !n.obj) {
        const l = LANES[n.lane];
        n.obj = this.add.image(l.x, 0, l.tex).setScale(PX);
      }
      if (n.obj) n.obj.y = HIT_Y - (until / d.travelMs) * (HIT_Y - 60);
      if (until < -d.goodMs) this.judge(n, 'miss');
    }
    if (!this.done && t > d.durationSec * 1000 + 800) this.finish();
  }

  press(lane) {
    if (this.done || this.introOpen) return;
    const d = BAL.dance;
    const t = this.now();
    const l = LANES[lane];
    this.tweens.add({ targets: l.target, alpha: 1, duration: 60, yoyo: true, onComplete: () => l.target.setAlpha(0.6) });
    const cand = this.notes.find((n) => !n.judged && n.lane === lane && Math.abs(n.time - t) <= d.goodMs);
    if (!cand) return;
    this.judge(cand, Math.abs(cand.time - t) <= d.perfectMs ? 'perfect' : 'good');
  }

  judge(n, result) {
    const d = BAL.dance;
    n.judged = true;
    n.obj?.destroy();
    const l = LANES[n.lane];
    l.flash.setFillStyle(JUDGE_COLOR[result]).setAlpha(0.8);
    this.tweens.killTweensOf(l.flash);
    this.tweens.add({ targets: l.flash, alpha: 0, duration: 200 });
    if (result === 'miss') {
      SFX.miss();
      this.combo = 0;
      floatText(this, l.x, HIT_Y - 40, 'Miss', { color: '#888888', size: 18, rise: 20, duration: 500 });
    } else {
      this.combo += 1;
      this.score += result === 'perfect' ? d.perfectPts : d.goodPts;
      if (result === 'perfect') SFX.perfect();
      else SFX.good();
      floatText(this, l.x, HIT_Y - 40, result === 'perfect' ? 'Perfect!' : 'Good', { color: result === 'perfect' ? '#ffd34e' : '#8fbf7a', size: 20, rise: 30, duration: 500 });
    }
    this.scoreText.setText(String(this.score));
    this.comboText.setText(this.combo > 1 ? `${this.combo} Combo` : '');
  }

  finish() {
    SFX.fanfare();
    this.done = true;
    const s = Game.state;
    const mood = Math.floor(this.score / BAL.mood.dancePointsPerMood);
    clampMood(s, mood);
    const best = this.score > s.stats.danceBest;
    if (best) s.stats.danceBest = this.score;
    Game.save();
    panelRect(this, W / 2, H / 2, 440, 220);
    txt(this, W / 2, H / 2 - 60, best ? '新紀錄！' : '跳完了！', 28);
    txt(this, W / 2, H / 2 - 10, `分數 ${this.score}　心情 +${mood}`, 22);
    txt(this, W / 2, H / 2 + 60, '按空白鍵返回舞會', 18, '#9a8a80');
  }

  close() {
    this.scene.stop();
    this.scene.resume('Ball');
  }
}
