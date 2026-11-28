import Phaser from 'phaser';
import { playMusic } from '../audio/bgm.js';
import { BAL } from '../data/balance.js';
import { FOODS, foodById, outfitName } from '../data/items.js';
import { Game, ageLabel, isBaby, clampMood, syncUnlocks, allowanceFor, nextCryDelay } from '../state/GameState.js';
import { W, H, UI, txt, button, floatText, openGridPanel, panelRect, roundBox, showIntro, soundToggle } from '../ui/common.js';
import { SFX } from '../audio/sfx.js';
import { PX, STAGES, stageIndex, eyeOffsets, makePlayer, playFx, heartsFloat, sparkle, shake, goTo, fadeIn } from '../ui/sprites.js';

const PLAYER_X = 480;
const FEET_Y = 456; // 腳底（地毯中央）
const WEATHER_BG = { sunny: 'bg_home', cloudy: 'bg_home_cloudy', rainy: 'bg_home_rainy' };
const BG_DEPTH = -2;
// 窗戶玻璃範圍（bg_home 像素格 x96–150、y36–86，×3）；右下角是盆栽
const GLASS = { x0: 288, x1: 450, y0: 108, y1: 258, plantX: 418, plantY: 226 };

export class HomeScene extends Phaser.Scene {
  constructor() {
    super('Home');
  }

  create() {
    const s = Game.state;
    this.leaving = false;
    this.panelOpen = false;
    this.saveAcc = 0;
    this.sampleAcc = 0;
    syncUnlocks(s);
    s.monthMs = Math.min(s.monthMs, BAL.msPerMonth - 1); // 舊存檔（15 秒 1 個月）的月內進度不超過新的一個月
    fadeIn(this);
    playMusic('home'); // 背景音樂

    // 背景依窗外天氣切換（晴：bg_home、陰：bg_home_cloudy、雨：bg_home_rainy）
    // 背景固定在最底層（depth -2），換天氣時新背景放 -1 淡入，避免蓋住上方面板等 depth 0 的介面
    this.bg = this.add.image(0, 0, WEATHER_BG[s.weather ?? 'sunny']).setOrigin(0).setScale(PX).setDepth(BG_DEPTH);
    this.rainTimer = null;
    this.updateRain();

    // 上方：名字、年齡、心情
    panelRect(this, W / 2, 52, 330, 80);
    this.ageText = txt(this, W / 2, 32, '', 22);
    this.add.image(W / 2 - 130, 72, 'ic_heart').setScale(2);
    roundBox(this, W / 2 + 12, 72, 220, 22, { fill: 0xfdf0e2, border: UI.sideBorder, radius: 11, shadow: false });
    this.moodFill = this.add.rectangle(W / 2 - 93, 72, 210, 12, UI.rose).setOrigin(0, 0.5);

    // 左側按鈕
    this.buttons = {
      eat: this.makeSideButton(150, 'ic_bottle', '吃東西', () => this.onEat()),
      clothes: this.makeSideButton(250, 'ic_shirt', '換衣服', () => this.onClothes()),
      activity: this.makeSideButton(350, 'ic_star', '參與活動', () => this.onActivity()),
      diaper: this.makeSideButton(450, 'ic_diaper', '換尿布', () => this.onDiaper()),
    };
    this.otherFood = this.makeOtherFoodButton();

    // 右下：金錢
    panelRect(this, W - 110, H - 36, 190, 50);
    this.coin = this.add.image(W - 178, H - 36, 'ic_coin').setScale(PX);
    this.moneyText = txt(this, W - 150, H - 36, '', 24).setOrigin(0, 0.5);
    this.shownMoney = s.money;
    this.moneyText.setText(`${s.money.toLocaleString()} 元`);

    // 主角與哭鬧雲朵
    this.player = makePlayer(this, PLAYER_X, FEET_Y, { gender: s.gender, outfit: s.outfit, ageMonths: s.ageMonths }).setDepth(10);
    this.cloud = this.add.container(0, 0).setVisible(false).setDepth(20);
    this.cloudIcon = this.add.image(6, -6, 'ic_bottle').setScale(PX);
    this.cloud.add([this.add.image(0, 0, 'cloud').setScale(PX), this.cloudIcon]);
    this.cryText = txt(this, 0, 0, '哇～', 26, '#5f9cc8', { stroke: '#ffffff', strokeThickness: 5 }).setVisible(false).setDepth(20);
    this.placeCloud();

    this.toastText = txt(this, W / 2, 118, '', 22, '#c0566e', { stroke: '#ffffff', strokeThickness: 5 }).setAlpha(0).setDepth(50);

    // 20 歲結局後選「繼續玩」才出現
    soundToggle(this, 70, 36);

    if (s.continued) {
      button(this, W - 84, 36, 140, 46, '重新開始', () => this.confirmRestart(), { size: 18 });
    }

    if (s.cry) this.showCry(false);
    this.refreshUi();
    this.events.once('shutdown', () => Game.save());

    // 新遊戲第一次進主畫面：遊戲介紹（開發者 2026-11-28 要求）
    if (s.introSeen === false) this.showIntro();
  }

  /** 遊戲介紹（分頁）。介紹期間時間暫停、不會哭鬧。 */
  showIntro() {
    const s = Game.state;
    this.panelOpen = true;
    const pages = [
      {
        title: '歡迎來到寶寶成長日記！',
        rows: [
          ['ic_heart', `${s.name} 現在 3 個月大，就交給你照顧了`],
          ['ic_star', '現實每 3.75 秒，寶寶就長大 1 個月'],
          ['ic_check', '大約 15 分鐘會長到 20 歲，一起陪伴寶寶長大吧'],
        ],
      },
      {
        title: '寶寶哭了怎麼辦？',
        rows: [
          ['ic_bottle', '雲朵裡是奶瓶（三明治）→ 點「吃東西」'],
          ['ic_diaper', '雲朵裡是尿布 → 點「換尿布」（5 歲前）'],
          ['ic_heart', '越快安撫，上方的愛心條（心情）越高'],
          ['ic_shirt', '也可以幫寶寶換衣服；不會失敗，放輕鬆～'],
        ],
      },
      {
        title: '長大後的驚喜',
        rows: [
          ['ic_coin', '7 歲起每個月有零用錢，心情好再多 10%'],
          ['ic_shirt', '8 歲起每兩年解鎖一套新衣服'],
          ['ic_star', '10 歲可以去野餐、逛街，15 歲可以參加舞會'],
          ['ic_heart', '20 歲迎接「恭喜成年！」結局'],
        ],
      },
    ];
    pages[pages.length - 1].start = '開始照顧！';
    showIntro(this, pages, () => {
      s.introSeen = true;
      Game.save();
      this.panelOpen = false;
    });
  }

  /** 換天氣：從其他兩種天氣依權重挑一種，背景淡入切換 */
  changeWeather() {
    const s = Game.state;
    const cur = s.weather ?? 'sunny';
    const options = Object.entries(BAL.weather.weights).filter(([k]) => k !== cur);
    let r = Math.random() * options.reduce((a, [, w]) => a + w, 0);
    let next = options[0][0];
    for (const [k, w] of options) {
      if ((r -= w) <= 0) {
        next = k;
        break;
      }
    }
    s.weather = next;
    const old = this.bg;
    const fresh = this.add.image(0, 0, WEATHER_BG[next]).setOrigin(0).setScale(PX).setAlpha(0).setDepth(BG_DEPTH + 1);
    this.bg = fresh;
    this.tweens.add({
      targets: fresh,
      alpha: 1,
      duration: BAL.weather.fadeMs,
      onComplete: () => {
        old.destroy();
        fresh.setDepth(BG_DEPTH);
      },
    });
    this.updateRain();
  }

  /** 雨天：窗外落下雨滴（只在玻璃範圍內，避開盆栽） */
  updateRain() {
    const rainy = Game.state.weather === 'rainy';
    if (rainy && !this.rainTimer) {
      this.rainTimer = this.time.addEvent({
        delay: BAL.weather.rainDropIntervalMs,
        loop: true,
        callback: () => {
          const x = Phaser.Math.Between(GLASS.x0 + 3, GLASS.x1 - 3);
          const yEnd = x > GLASS.plantX ? GLASS.plantY : GLASS.y1 - 6;
          const y0 = Phaser.Math.Between(GLASS.y0 + 30, GLASS.y0 + 60);
          if (y0 >= yEnd - 12) return;
          const d = this.add.rectangle(x, y0, 3, 9, 0xe3ecf3, 0.9).setDepth(1);
          this.tweens.add({ targets: d, y: yEnd - 4, duration: (yEnd - y0) * 2.2, ease: 'Linear', onComplete: () => d.destroy() });
        },
      });
    } else if (!rainy && this.rainTimer) {
      this.rainTimer.remove();
      this.rainTimer = null;
    }
  }

  headY() {
    return FEET_Y - this.player.height_();
  }

  placeCloud() {
    const top = this.headY();
    this.cloudBaseY = top - 46;
    this.cloud.setPosition(PLAYER_X + 112, this.cloudBaseY);
    this.cryText.setPosition(PLAYER_X - 100, top + 10);
    this.tweens.killTweensOf(this.cloud);
    this.tweens.add({ targets: this.cloud, y: this.cloudBaseY - 6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  modal(w, h) {
    const layer = this.add.container(0, 0).setDepth(1000); // 高於「♪ 音量」按鈕
    this.panelOpen = true;
    const close = () => {
      layer.destroy();
      this.panelOpen = false;
    };
    const shade = this.add.rectangle(W / 2, H / 2, W, H, 0x3a2018, 0.4).setInteractive().on('pointerdown', close);
    const [panel] = panelRect(this, W / 2, H / 2, w, h);
    panel.hit(false);
    layer.add([shade, panel]);
    return { layer, close };
  }

  confirmRestart() {
    if (this.panelOpen) return;
    const { layer, close } = this.modal(460, 220);
    layer.add([txt(this, W / 2, H / 2 - 60, '確定要重新開始嗎？', 24), txt(this, W / 2, H / 2 - 20, '目前的存檔會被清除', 16, '#9a8a80')]);
    layer.add(
      button(this, W / 2 - 100, H / 2 + 50, 150, 50, '重新開始', () => {
        this.leaving = true;
        Game.clear();
        goTo(this, 'Title', { fresh: true });
      }, { fill: UI.roseLight }),
    );
    layer.add(button(this, W / 2 + 100, H / 2 + 50, 150, 50, '取消', close));
  }

  // ---------- 每幀 ----------
  update(_t, delta) {
    if (this.leaving || this.introOpen) return; // 介紹期間時間暫停
    const s = Game.state;
    const dt = delta * Game.timeScale;

    s.monthMs += dt;
    while (s.monthMs >= BAL.msPerMonth) {
      s.monthMs -= BAL.msPerMonth;
      this.advanceMonth();
      if (this.leaving) return;
    }

    if (!s.cry) {
      s.nextCryMs -= dt;
      if (s.nextCryMs <= 0) this.startCry();
    } else {
      clampMood(s, (-BAL.mood.drainPerSec * dt) / 1000);
    }

    this.sampleAcc += dt;
    while (this.sampleAcc >= 1000) {
      this.sampleAcc -= 1000;
      s.stats.moodSum += s.mood;
      s.stats.moodSamples += 1;
    }

    this.saveAcc += delta;
    if (this.saveAcc >= 3000) {
      this.saveAcc = 0;
      Game.save();
    }
    this.moodFill.width = 210 * (s.mood / 100);
  }

  advanceMonth() {
    const s = Game.state;
    const prevStage = stageIndex(s.ageMonths);
    const wasBaby = isBaby(s);
    s.ageMonths += 1;

    if (wasBaby && !isBaby(s)) {
      if (s.cry) s.cry = 'hunger';
      this.toast('長大了！不再需要尿布囉');
    }
    for (const id of syncUnlocks(s)) {
      this.toast(`解鎖新衣服：${outfitName(id, s.gender)}！`);
      playFx(this, 'collect', 86, 250);
      SFX.unlock();
    }
    if (s.ageMonths === BAL.activityUnlockMonths) this.toast('10 歲了！可以去野餐、逛街囉');
    if (s.ageMonths === BAL.ballUnlockMonths) this.toast('15 歲了！可以參加舞會囉');

    if (s.ageMonths >= BAL.allowance.startMonths) {
      const amt = allowanceFor(s);
      s.stats.allowanceTotal += amt;
      this.addMoney(amt, `零用錢+${amt}元`);
    }

    if (stageIndex(s.ageMonths) !== prevStage) this.grow();
    if (s.ageMonths % BAL.weather.changeEveryMonths === 0) this.changeWeather();
    if (s.cry) this.showCry(false);
    this.refreshUi();

    if (s.ageMonths >= BAL.endAgeMonths && !s.continued && !s.ended) {
      s.ended = true;
      this.leaving = true;
      Game.save();
      this.time.delayedCall(600, () => goTo(this, 'Ending'));
    }
  }

  /** 進入下一年齡階段：白閃＋伸縮＋閃光圓環 */
  grow() {
    SFX.grow();
    const s = Game.state;
    this.player.setLook({ ageMonths: s.ageMonths });
    this.placeCloud();
    this.toast(`進入${STAGES[stageIndex(s.ageMonths)].name}階段！`);
    const body = this.player.body_;
    body.setTintFill(0xffffff);
    this.time.delayedCall(80, () => body.clearTint());
    this.time.delayedCall(160, () => body.setTintFill(0xffffff));
    this.time.delayedCall(240, () => body.clearTint());
    this.tweens.add({ targets: this.player, scaleY: 1.08, scaleX: 0.94, duration: 120, yoyo: true });
    playFx(this, 'collect', PLAYER_X, FEET_Y - this.player.height_() / 2 + 40);
  }

  // ---------- UI ----------
  makeSideButton(y, icon, label, onClick) {
    const c = this.add.container(92, y).setDepth(30);
    const bg = roundBox(this, 0, 0, 148, 86, { border: UI.sideBorder, lineWidth: 4 }).hit();
    const ic = this.add.image(-40, 0, icon).setScale(PX);
    const t = txt(this, 22, 0, label, 18);
    const lock = this.add.image(58, -30, 'ic_lock').setScale(2).setVisible(false);
    const note = txt(this, 22, 26, '', 12, '#9a8a80');
    c.add([bg, ic, t, lock, note]);
    Object.assign(c, { bg, icon: ic, label: t, lock, note });
    bg.on('pointerdown', () => {
      if (this.panelOpen || this.leaving) return;
      if (c.locked) {
        shake(this, c, 5);
        SFX.bonk();
      } else {
        this.tweens.add({ targets: c, scale: 0.92, duration: 60, yoyo: true });
        SFX.click();
      }
      onClick();
    });
    return c;
  }

  setLocked(btn, locked, note = '') {
    btn.locked = locked;
    btn.lock.setVisible(locked);
    btn.note.setText(locked ? note : '');
    btn.bg.setFillStyle(locked ? UI.locked : UI.cream);
    btn.icon.setAlpha(locked ? 0.4 : 1);
    btn.label.setAlpha(locked ? 0.5 : 1);
  }

  refreshUi() {
    const s = Game.state;
    this.ageText.setText(`${s.name}　${ageLabel(s.ageMonths)}`);
    this.buttons.eat.icon.setTexture(isBaby(s) ? 'ic_bottle' : 'ic_sandwich');
    this.buttons.eat.note.setText(`♥+${BAL.mood.basicFoodGain}`).setColor('#e0607e');
    const bought = this.boughtFoods();
    this.otherFood.setVisible(bought.length > 0);
    if (bought.length) this.otherFood.icon.setTexture(`food_${bought[0].id}`);
    this.setLocked(this.buttons.diaper, !isBaby(s), '5 歲後不需要');
    this.setLocked(this.buttons.activity, s.ageMonths < BAL.activityUnlockMonths, '10 歲解鎖');
    this.moodFill.width = 210 * (s.mood / 100);
  }

  toast(msg) {
    this.toastText.setText(msg).setAlpha(1);
    this.tweens.killTweensOf(this.toastText);
    this.tweens.add({ targets: this.toastText, alpha: 0, delay: 2200, duration: 600 });
  }

  addMoney(amt, label) {
    const s = Game.state;
    const from = this.shownMoney;
    s.money += amt;
    this.shownMoney = s.money;
    floatText(this, W - 110, H - 80, label, { color: '#c98a00', alpha: 0.6, size: 20, rise: 40, duration: 1800 });
    // 先停掉上一次的彈跳並歸位，避免加速時連續發錢讓金幣越跳越偏
    this.tweens.killTweensOf(this.coin);
    this.coin.setScale(PX).setY(H - 36);
    this.tweens.add({ targets: this.coin, scaleY: PX * 0.7, scaleX: PX * 1.2, y: H - 46, duration: 120, yoyo: true, ease: 'Quad.easeOut' });
    sparkle(this, this.coin.x, this.coin.y, 3, 30, 1);
    SFX.coin();
    this.tweens.addCounter({
      from,
      to: s.money,
      duration: 900,
      onUpdate: (tw) => this.moneyText.setText(`${Math.round(tw.getValue()).toLocaleString()} 元`),
    });
  }

  happy(text) {
    heartsFloat(this, PLAYER_X, this.headY() + 30);
    if (text) floatText(this, PLAYER_X, this.headY() - 20, text);
  }

  // ---------- 哭鬧 ----------
  startCry() {
    const s = Game.state;
    s.cry = isBaby(s) && Math.random() < 0.5 ? 'diaper' : 'hunger';
    this.showCry(true);
    SFX.cry();
  }

  showCry(pop) {
    const s = Game.state;
    const icon = s.cry === 'diaper' ? 'ic_diaper' : isBaby(s) ? 'ic_bottle' : 'ic_sandwich';
    this.cloudIcon.setTexture(icon);
    if (!this.cloud.visible || pop) {
      this.cloud.setVisible(true).setScale(pop ? 0 : 1);
      if (pop) this.tweens.add({ targets: this.cloud, scale: 1, duration: 250, ease: 'Back.easeOut' });
    }
    this.cryText.setText(isBaby(s) ? '哇～' : '哼…').setVisible(true);
    if (this.player.action !== 'eat') this.player.setAction('cry');
    this.startShake();
    if (!this.tearTimer) {
      let side = 0;
      this.tearTimer = this.time.addEvent({ delay: 400, loop: true, callback: () => this.tear((side ^= 1)) });
    }
  }

  tear(side) {
    const e = eyeOffsets(Game.state.ageMonths)[side];
    const t = this.add.rectangle(this.player.x + e.x, FEET_Y + e.y + 6, 6, 9, 0x8ec5e8).setDepth(15);
    this.tweens.add({ targets: t, y: t.y + 30, alpha: 0, duration: 500, ease: 'Quad.easeIn', onComplete: () => t.destroy() });
  }

  startShake() {
    this.shakeTween?.stop();
    this.player.x = PLAYER_X;
    this.shakeTween = this.tweens.add({ targets: this.player, x: PLAYER_X + 3, duration: 70, yoyo: true, repeat: -1 });
  }

  resolveCry() {
    SFX.soothe();
    const s = Game.state;
    s.cry = null;
    s.stats.soothes += 1;
    s.nextCryMs = nextCryDelay(s);
    clampMood(s, BAL.mood.fixGain);
    this.tearTimer?.remove();
    this.tearTimer = null;
    this.tweens.add({
      targets: this.cloud,
      scale: 0,
      duration: 200,
      ease: 'Back.easeIn',
      onComplete: () => {
        this.cloud.setVisible(false).setScale(1);
        sparkle(this, this.cloud.x, this.cloud.y, 4, 40, 1);
      },
    });
    this.cryText.setVisible(false);
    this.shakeTween?.stop();
    this.player.x = PLAYER_X;
    if (this.player.action === 'cry') this.player.setAction('idle');
    playFx(this, 'heart_beat', PLAYER_X, this.headY() - 4, { scale: 2 });
    this.happy('♥ 開心！');
  }

  // ---------- 按鈕功能 ----------
  /** 「吃東西」：直接餵免費的基本食物（奶瓶／三明治） */
  onEat() {
    this.eat(null);
  }

  boughtFoods() {
    const s = Game.state;
    return FOODS.filter((f) => (s.foods[f.id] ?? 0) > 0);
  }

  /** 「其他食物」：有買來的食物時才出現，選擇要吃哪一種 */
  onOtherFood() {
    const s = Game.state;
    const bought = this.boughtFoods();
    if (bought.length === 0) return;
    openGridPanel(this, {
      title: '要吃哪個呢？',
      entries: bought.map((f) => ({ icon: `food_${f.id}`, label: f.name, sub: `×${s.foods[f.id]}`, mood: BAL.foods[f.id].moodGain, id: f.id })),
      onPick: (e) => this.eat(e.id),
    });
  }

  /** 吃東西按鈕右側的「其他食物」小按鈕 */
  makeOtherFoodButton() {
    const c = this.add.container(216, 150).setDepth(30);
    const bg = roundBox(this, 0, 0, 78, 86, { border: UI.sideBorder, lineWidth: 4 }).hit();
    const ic = this.add.image(0, -14, 'food_cake').setScale(2);
    const t = txt(this, 0, 22, '其他食物', 14);
    c.add([bg, ic, t]);
    c.icon = ic;
    bg.on('pointerdown', () => {
      if (this.panelOpen || this.leaving) return;
      this.tweens.add({ targets: c, scale: 0.92, duration: 60, yoyo: true });
      SFX.click();
      this.onOtherFood();
    });
    return c;
  }

  eat(foodId) {
    const s = Game.state;
    SFX.eat();
    s.stats.feeds += 1;
    const tex = foodId ? `food_${foodId}` : isBaby(s) ? 'ic_bottle' : 'ic_sandwich';
    const flying = this.add.image(this.buttons.eat.x, this.buttons.eat.y, tex).setScale(PX).setDepth(50);
    this.tweens.add({
      targets: flying,
      x: PLAYER_X,
      y: this.headY() + 30,
      scale: 1,
      duration: 450,
      ease: 'Quad.easeIn',
      onComplete: () => flying.destroy(),
    });
    // 吃東西動畫 1.2 秒
    this.player.setAction('eat');
    this.eatTimer?.remove();
    this.eatTimer = this.time.delayedCall(1200, () => this.player.setAction(Game.state.cry ? 'cry' : 'idle'));

    if (foodId) {
      s.foods[foodId] -= 1;
      clampMood(s, BAL.foods[foodId].moodGain);
      this.happy(`${foodById(foodId).name}好好吃！`);
    }
    if (s.cry === 'hunger') this.resolveCry();
    else if (!foodId) {
      clampMood(s, BAL.mood.basicFoodGain);
      this.happy('嗯嗯～');
    }
    this.refreshUi();
  }

  onClothes() {
    const s = Game.state;
    openGridPanel(this, {
      title: '衣櫃',
      entries: s.wardrobe.map((id) => ({
        id,
        icon: `thumb_${s.gender}_${id}`,
        label: outfitName(id, s.gender),
        selected: id === s.outfit,
      })),
      onPick: (e) => {
        if (e.id === s.outfit) return;
        s.outfit = e.id;
        s.stats.outfitChanges += 1;
        clampMood(s, BAL.mood.clothesGain);
        this.player.setLook({ outfit: s.outfit });
        sparkle(this, PLAYER_X, FEET_Y - this.player.height_() / 2, 6, 70, 2);
        SFX.clothes();
        this.happy('換好了！');
      },
    });
  }

  onDiaper() {
    const s = Game.state;
    if (this.buttons.diaper.locked) return floatText(this, 92, 410, '已經長大囉', { size: 16 });
    s.stats.diapers += 1;
    SFX.diaper();
    if (s.cry === 'diaper') this.resolveCry();
    else {
      clampMood(s, BAL.mood.diaperGain);
      this.happy('乾乾淨淨～');
    }
    this.refreshUi();
  }

  onActivity() {
    if (this.buttons.activity.locked) return floatText(this, 92, 310, '10 歲才能參加喔', { size: 16 });
    const { layer } = this.modal(540, 250);
    layer.add(txt(this, W / 2, H / 2 - 84, '要參加什麼活動？', 24));
    const go = (key, stat) => () => {
      Game.state.stats[stat] += 1;
      this.leaving = true;
      goTo(this, key);
    };
    layer.add(button(this, W / 2 - 170, H / 2 + 20, 150, 100, '野餐', go('Picnic', 'picnic'), { size: 24 }));
    const ballLocked = Game.state.ageMonths < BAL.ballUnlockMonths;
    const ballBtn = button(this, W / 2, H / 2 + 20, 150, 100, ballLocked ? '舞會\n15 歲解鎖' : '舞會', () => {
      if (ballLocked) return floatText(this, W / 2, H / 2 - 40, '15 歲才能參加舞會喔', { size: 18 });
      go('Ball', 'ball')();
    }, { size: ballLocked ? 18 : 24, fill: ballLocked ? UI.locked : UI.cream });
    if (ballLocked) {
      ballBtn.label.setAlpha(0.6).setAlign('center');
      ballBtn.add(this.add.image(58, -34, 'ic_lock').setScale(2));
    }
    layer.add(ballBtn);
    layer.add(button(this, W / 2 + 170, H / 2 + 20, 150, 100, '逛街', go('Shop', 'shop'), { size: 24 }));
  }
}
