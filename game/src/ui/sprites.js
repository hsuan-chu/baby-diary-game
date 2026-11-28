// 正式像素素材：角色、NPC、特效（STEP 12）。素材清單見 config/asset-manifest.json。
// 所有像素素材以 PX（×3）整數倍顯示；角色錨點在腳底中央（32×48 畫布的 [16,47]）。
import Phaser from 'phaser';

export const PX = 3;

export const STAGES = [
  { key: 'baby', maxMonths: 36, name: '嬰兒', heightPx: 20 },
  { key: 'toddler', maxMonths: 84, name: '幼兒', heightPx: 26 },
  { key: 'child', maxMonths: 156, name: '兒童', heightPx: 32 },
  { key: 'teen', maxMonths: 216, name: '少年', heightPx: 38 },
  { key: 'adult', maxMonths: Infinity, name: '成人', heightPx: 44 },
];
export const stageIndex = (months) => STAGES.findIndex((s) => months < s.maxMonths);
/** 角色在畫面上的可見高度（px） */
export const stageHeight = (months) => STAGES[stageIndex(months)].heightPx * PX;

// 與 art/specs/gen_player.py 相同的身體尺寸，用來算眼睛位置（淚滴）
const DIMS = [
  [12, 5, 2],
  [12, 6, 6],
  [12, 8, 10],
  [12, 10, 14],
  [14, 12, 16],
];
/** 眼睛相對腳底的位移（左眼、右眼） */
export function eyeOffsets(months) {
  const [hh, th, lh] = DIMS[stageIndex(months)];
  const top = 45 - (hh + th + lh) + 1;
  const row = top + Math.floor((hh * 3) / 5) + 2;
  const dy = -(47 - row) * PX;
  return [
    { x: (12 - 16) * PX, y: dy },
    { x: (19 - 16 + 1) * PX, y: dy },
  ];
}

export const OUTFIT_IDS = [
  'baby_a', 'baby_b', 'age8', 'age10', 'age12', 'age14', 'age16', 'age18', 'age20',
  'shop_sailor', 'shop_pajama', 'shop_yukata', 'shop_special', 'formal',
];
const ACC_NAMES = ['bear_hood', 'dino_hood', 'detective_hat', 'sailor_collar', 'idol_star'];
const accFor = (outfit, gender) =>
  ({ baby_b: 'bear_hood', shop_pajama: 'dino_hood', shop_sailor: 'sailor_collar' })[outfit] ??
  (outfit === 'shop_special' ? (gender === 'boy' ? 'detective_hat' : 'idol_star') : null);

const ACTIONS = { idle: [0, 1], cry: [2, 3], eat: [4, 5] };
const ACTION_RATE = { idle: 2, cry: 4, eat: 5 };
const BOB = { idle: [0, 3], cry: [0, 3], eat: [0, 0] }; // 第 2 格頭與身體下移 1px（×3）
const VIEWS = ['down', 'up', 'side'];

function ensureAnim(scene, key, texture, frames, frameRate) {
  if (!scene.anims.exists(key)) {
    scene.anims.create({ key, frames: frames.map((f) => ({ key: texture, frame: f })), frameRate, repeat: -1 });
  }
  return key;
}

/**
 * 主角（主畫面、野餐、結局、標題）：待機／哭鬧／吃東西，附服裝配件疊圖。
 * 回傳 container，可用 setAction('idle'|'cry'|'eat') 與 setLook({ outfit, ageMonths })。
 */
export function makePlayer(scene, x, y, { gender, outfit, ageMonths }) {
  const c = scene.add.container(x, y);
  const body = scene.add.sprite(0, 0, `p_${gender}_${outfit}`).setOrigin(16 / 32, 47 / 48).setScale(PX);
  const acc = scene.add.image(0, 0, 'player_acc', 0).setOrigin(16 / 32, 47 / 48).setScale(PX).setVisible(false);
  c.add([body, acc]);
  c.body_ = body;
  c.look = { gender, outfit, ageMonths };
  c.action = 'idle';

  body.on('animationupdate', (_a, frame) => {
    const i = frame.index - 1;
    acc.y = BOB[c.action][i] ?? 0;
  });

  c.setLook = (look) => {
    Object.assign(c.look, look);
    const { gender: g, outfit: o, ageMonths: m } = c.look;
    const st = stageIndex(m);
    const a = accFor(o, g);
    acc.setVisible(!!a);
    if (a) acc.setFrame(st * ACC_NAMES.length + ACC_NAMES.indexOf(a));
    c.setAction(c.action, true);
    return c;
  };
  c.setAction = (action, force = false) => {
    if (c.action === action && !force) return c;
    c.action = action;
    const { gender: g, outfit: o, ageMonths: m } = c.look;
    const st = stageIndex(m);
    const tex = `p_${g}_${o}`;
    const frames = ACTIONS[action].map((i) => st * 6 + i);
    body.play(ensureAnim(scene, `${tex}_${st}_${action}`, tex, frames, ACTION_RATE[action]));
    acc.y = 0;
    return c;
  };
  c.height_ = () => stageHeight(c.look.ageMonths);
  c.setLook({});
  return c;
}

/**
 * 可走動的主角（舞會、逛街）：少年、成人，四方向走路。
 * walker.move(dx, dy) 每幀呼叫；dx/dy 為 -1/0/1。
 */
export function makeWalker(scene, x, y, { gender, outfit, ageMonths }) {
  const c = scene.add.container(x, y);
  const si = Math.max(2, stageIndex(ageMonths)); // 走路素材：兒童、少年、成人
  const st = si - 2; // 0 兒童、1 少年、2 成人
  const tex = `w_${gender}_${outfit}`;
  const body = scene.add.sprite(0, 0, tex, st * 12).setOrigin(16 / 32, 47 / 48).setScale(PX);
  const a = accFor(outfit, gender);
  const acc = scene.add.image(0, 0, 'player_acc', 0).setOrigin(16 / 32, 47 / 48).setScale(PX).setVisible(!!a);
  if (a) acc.setFrame(si * ACC_NAMES.length + ACC_NAMES.indexOf(a));
  // 開發者 2026-11-28 要求：舞會、逛街時主角頭上不顯示愛心標記
  c.add([body, acc]);
  let view = 0;
  let moving = false;
  body.on('animationupdate', (_a, frame) => {
    acc.y = frame.index % 2 === 0 ? -PX : 0; // 第 2、4 步身體上移 1px
  });
  c.move = (dx, dy) => {
    const now = dx !== 0 || dy !== 0;
    if (now) {
      const nv = dx !== 0 ? 2 : dy < 0 ? 1 : 0;
      body.setFlipX(dx < 0);
      acc.setFlipX(dx < 0);
      if (!moving || nv !== view) {
        view = nv;
        const frames = [0, 1, 2, 3].map((i) => st * 12 + view * 4 + i);
        body.play(ensureAnim(scene, `${tex}_${st}_walk_${VIEWS[view]}`, tex, frames, 8));
      }
    } else if (moving) {
      body.stop();
      body.setFrame(st * 12 + view * 4);
      acc.y = 0;
    }
    moving = now;
    c.setDepth(c.y);
  };
  return c;
}

const NPC_FRAMES = {
  friend: ['adult_happy', 'adult_idle0', 'adult_idle1', 'child_happy', 'child_idle0', 'child_idle1', 'teen_happy', 'teen_idle0', 'teen_idle1'],
  guest: ['adult_idle0', 'adult_idle1', 'teen_idle0', 'teen_idle1'],
};

/** NPC：friend_mint / friend_orange / friend_lilac / guest_lily / guest_zhe / guest_kai / guest_qing */
export function makeNpc(scene, x, y, id, ageMonths) {
  const kind = id.startsWith('friend') ? 'friend' : 'guest';
  const names = NPC_FRAMES[kind];
  const si = stageIndex(ageMonths);
  const st = si >= 4 ? 'adult' : si >= 3 || kind === 'guest' ? 'teen' : 'child';
  const tex = `npc_${id}`;
  const idle = [names.indexOf(`${st}_idle0`), names.indexOf(`${st}_idle1`)];
  const s = scene.add.sprite(x, y, tex, idle[0]).setOrigin(16 / 32, 47 / 48).setScale(PX).setDepth(y);
  s.play(ensureAnim(scene, `${tex}_${st}_idle`, tex, idle, 2));
  s.happy = () => {
    if (kind !== 'friend') return;
    s.stop();
    s.setFrame(names.indexOf(`${st}_happy`));
  };
  s.npcHeight = stageHeight(ageMonths);
  return s;
}

// ---------------- 特效 ----------------
const FX_PIVOT = { collect: [56, 94, 112, 108], heart_beat: [28, 52, 56, 60], confetti: [100, 126, 200, 140] };

/** pixelfx 換色特效（spritesheet），播完自動銷毀 */
export function playFx(scene, key, x, y, { scale = PX, depth = 400 } = {}) {
  const [px, py, w, h] = FX_PIVOT[key];
  const s = scene.add.sprite(x, y, `fx_${key}`).setOrigin(px / w, py / h).setScale(scale).setDepth(depth);
  s.play(`fx_${key}`);
  s.once('animationcomplete', () => s.destroy());
  return s;
}

/** 小愛心往上飄（心情增加） */
export function heartsFloat(scene, x, y, n = 4) {
  for (let i = 0; i < n; i++) {
    const h = scene.add.image(x + Phaser.Math.Between(-30, 30), y, 'ic_heart').setScale(PX - 1).setDepth(300);
    scene.tweens.add({
      targets: h,
      y: y - Phaser.Math.Between(60, 100),
      x: h.x + Phaser.Math.Between(-16, 16),
      alpha: 0,
      delay: i * 90,
      duration: 900,
      ease: 'Sine.easeOut',
      onComplete: () => h.destroy(),
    });
  }
}

/** 小星星向外散開（換衣服、雲朵消失、零用錢） */
export function sparkle(scene, x, y, n = 6, radius = 60, scale = 1) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const s = scene.add.image(x, y, 'ic_star').setScale(scale).setDepth(300);
    scene.tweens.add({
      targets: s,
      x: x + Math.cos(a) * radius,
      y: y + Math.sin(a) * radius,
      alpha: 0,
      duration: 400,
      ease: 'Quad.easeOut',
      onComplete: () => s.destroy(),
    });
  }
}

/** 左右抖動（鎖住按鈕、野餐給錯） */
export function shake(scene, target, amount = 4) {
  // 記住第一次的原始位置；連點時先停掉上一次抖動並歸位，避免越點越偏（開發者 2026-11-28 回報）
  if (target._shakeBaseX === undefined) target._shakeBaseX = target.x;
  const x0 = target._shakeBaseX;
  if (target._shakeTween) target._shakeTween.stop();
  target.x = x0;
  target._shakeTween = scene.tweens.add({
    targets: target,
    x: x0 + amount,
    duration: 40,
    yoyo: true,
    repeat: 2,
    onComplete: () => (target.x = x0),
    onStop: () => (target.x = x0),
  });
}

/** 場景轉場：奶油色淡出後切換 */
export function goTo(scene, key, data) {
  if (scene._leavingFade) return;
  scene._leavingFade = true;
  scene.cameras.main.fadeOut(250, 253, 240, 226);
  scene.cameras.main.once('camerafadeoutcomplete', () => scene.scene.start(key, data));
}
export function fadeIn(scene) {
  scene._leavingFade = false;
  scene.cameras.main.fadeIn(250, 253, 240, 226);
}
