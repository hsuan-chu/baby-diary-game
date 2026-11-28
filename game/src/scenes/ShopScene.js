import Phaser from 'phaser';
import { playMusic } from '../audio/bgm.js';
import { BAL } from '../data/balance.js';
import { FOODS, SHOP_OUTFITS, OUTFITS, outfitName } from '../data/items.js';
import { Game } from '../state/GameState.js';
import { W, H, txt, floatText, homeButton, openGridPanel, clampToRect, panelRect, showTutorialOnce } from '../ui/common.js';
import { SFX } from '../audio/sfx.js';
import { PX, makeWalker, playFx, goTo, fadeIn } from '../ui/sprites.js';

// 對應 bg_shop：店門中心 x（像素格 93、227 ×3），門下緣 y=261，街道從 y=264 開始
const SHOPS = [
  { id: 'clothes', name: '衣服店', x: 279 },
  { id: 'food', name: '食物店', x: 681 },
];
const DOOR_Y = 261;

const TUTORIAL = [
  {
    title: '逛街',
    start: '開始逛街！',
    rows: [
      ['ic_star', '用方向鍵走到店門口，按空白鍵進店'],
      ['ic_shirt', '衣服店：買特別款衣服，會放進衣櫃'],
      ['food_cake', '食物店：買好吃的，回家用「其他食物」吃'],
      ['ic_check', '店裡用方向鍵選、空白鍵買、Esc 離開'],
    ],
  },
];

export class ShopScene extends Phaser.Scene {
  constructor() {
    super('Shop');
  }

  create() {
    const s = Game.state;
    this.panelOpen = false;
    fadeIn(this);
    playMusic('activity'); // 背景音樂
    this.add.image(0, 0, 'bg_shop').setOrigin(0).setScale(PX);
    SHOPS.forEach((sh) => txt(this, sh.x, 93, sh.name, 20));
    panelRect(this, W / 2, 36, 470, 44).forEach((o) => o.setDepth(1000));
    txt(this, W / 2, 36, '方向鍵移動，走到店門口按空白鍵', 20).setDepth(1000);
    homeButton(this, () => this.leave()).setDepth(1000);

    panelRect(this, W - 110, H - 36, 190, 50).forEach((o) => o.setDepth(1000));
    this.add.image(W - 178, H - 36, 'ic_coin').setScale(PX).setDepth(1000);
    this.moneyText = txt(this, W - 150, H - 36, '', 24).setOrigin(0, 0.5).setDepth(1000);
    this.refreshMoney();

    this.player = makeWalker(this, W / 2, 440, { gender: s.gender, outfit: s.outfit, ageMonths: s.ageMonths });
    this.prompt = txt(this, 0, 0, '', 16, '#ffffff', { backgroundColor: '#6a4a3acc', padding: { x: 6, y: 3 } }).setDepth(2000).setVisible(false);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.space = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // 第一次逛街：介紹頁（期間不能走動）
    if (showTutorialOnce(this, s, 'shop', TUTORIAL, () => {
      this.panelOpen = false;
      Game.save();
    })) {
      this.panelOpen = true;
    }
  }

  refreshMoney() {
    this.moneyText.setText(`${Game.state.money.toLocaleString()} 元`);
  }

  update(_t, delta) {
    if (this.panelOpen) {
      this.player.move(0, 0);
      this.prompt.setVisible(false);
      // 面板開著時的空白鍵由面板處理；這裡把「剛按下」狀態消掉，避免關閉面板後立刻又開店
      Phaser.Input.Keyboard.JustDown(this.space);
      return;
    }
    const v = (BAL.moveSpeed * delta) / 1000;
    const dx = (this.cursors.right.isDown ? 1 : 0) - (this.cursors.left.isDown ? 1 : 0);
    const dy = (this.cursors.down.isDown ? 1 : 0) - (this.cursors.up.isDown ? 1 : 0);
    this.player.x += dx * v;
    this.player.y += dy * v;
    clampToRect(this.player, 50, DOOR_Y + 40, W - 50, H - 70);
    this.player.move(dx, dy);

    const shop = SHOPS.find((sh) => Math.abs(this.player.x - sh.x) < 60 && this.player.y < DOOR_Y + 90);
    this.prompt.setVisible(!!shop);
    if (!shop) return;
    this.prompt.setText(`空白鍵：進入${shop.name}`).setPosition(shop.x, DOOR_Y - 20);
    if (Phaser.Input.Keyboard.JustDown(this.space)) {
      SFX.door();
      this.openShop(shop.id);
    }
  }

  openShop(id, startIndex) {
    const s = Game.state;
    const entries =
      id === 'clothes'
        ? SHOP_OUTFITS.map((oid) => ({
            id: oid,
            icon: `thumb_${s.gender}_${oid}`,
            label: outfitName(oid, s.gender),
            sub: s.wardrobe.includes(oid) ? '已擁有' : `$${OUTFITS[oid].price.toLocaleString()}`,
            price: OUTFITS[oid].price,
            owned: s.wardrobe.includes(oid),
          }))
        : FOODS.map((f) => ({ id: f.id, icon: `food_${f.id}`, label: f.name, sub: `$${f.price.toLocaleString()}`, mood: BAL.foods[f.id].moodGain, price: f.price }));

    const panel = openGridPanel(this, {
      title: id === 'clothes' ? '衣服店' : '食物店',
      entries,
      startIndex,
      onPick: (e) => {
        if (e.owned) {
          SFX.wrong();
          floatText(this, W / 2, 120, '已經有這件了');
          return true;
        }
        if (s.money < e.price) {
          SFX.wrong();
          floatText(this, W / 2, 120, '錢不夠喔～');
          return true;
        }
        s.money -= e.price;
        s.stats.purchases += 1;
        playFx(this, 'collect', W / 2, H / 2 + 40, { depth: 1600 });
        SFX.buy();
        if (id === 'clothes') {
          s.wardrobe.push(e.id);
          floatText(this, W / 2, 120, `買了${e.label}！已放進衣櫃`, { duration: 1600 });
        } else {
          s.foods[e.id] = (s.foods[e.id] ?? 0) + 1;
          floatText(this, W / 2, 120, `買了${e.label}！（共 ${s.foods[e.id]} 個）`, { duration: 1600 });
        }
        Game.save();
        this.refreshMoney();
        if (id === 'clothes') {
          // 重開面板更新「已擁有」，選取框停在剛買的那件
          const at = panel.cursorIndex();
          panel.close();
          this.openShop(id, at);
        }
        return true; // 食物可連續購買，面板保持開啟
      },
    });
    panel.layer.setDepth(1500);
  }

  leave() {
    Game.save();
    goTo(this, 'Home');
  }
}
