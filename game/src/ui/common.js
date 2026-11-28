import Phaser from 'phaser';
import { SFX } from '../audio/sfx.js';
import { getLevel, setLevel } from '../audio/core.js';

export const W = 960;
export const H = 540;
export const FONT = '"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif';
export const INK = '#6a4a3a'; // 深可可（ART_BIBLE，文字用）

// UI 色彩：奶油色底、深可可文字。
// 邊框採開發者 2026-11-28 選定的「A 柔和圓角」：圓角＋淡色邊，不用深色外框，以淡淡的陰影和背景區分。
export const UI = {
  cream: 0xfffaf2, creamDark: 0xf3d9b1, wood: 0xe2a86b, cocoa: 0x6a4a3a, rose: 0xe0607e, roseLight: 0xffe3e8, locked: 0xeee5da,
  softBorder: 0xf0cfb4, // 一般按鈕、面板的淡杏色邊
  sideBorder: 0xf4b8c4, // 主畫面左側按鈕的淡粉色邊（和木地板區分）
  slot: 0xfdf3e7, slotBorder: 0xf3dfc8,
};

/**
 * 圓角柔和框（Graphics）。保留 setFillStyle(color)，讓原本用 Rectangle 的程式不用改；
 * hit() 讓它可以被點擊（點擊範圍＝整個框）。
 */
export function roundBox(scene, x, y, w, h, { fill = UI.cream, border = UI.softBorder, radius = 12, lineWidth = 3, shadow = true } = {}) {
  const g = scene.add.graphics({ x, y });
  const cur = { fill, border };
  g.redraw = () => {
    g.clear();
    if (shadow) {
      g.fillStyle(UI.cocoa, 0.12);
      g.fillRoundedRect(-w / 2 + 1, -h / 2 + 4, w, h, radius);
    }
    g.fillStyle(cur.fill, 1);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, radius);
    if (lineWidth > 0) {
      g.lineStyle(lineWidth, cur.border, 1);
      g.strokeRoundedRect(-w / 2 + lineWidth / 2, -h / 2 + lineWidth / 2, w - lineWidth, h - lineWidth, Math.max(0, radius - lineWidth / 2));
    }
    return g;
  };
  g.setFillStyle = (c) => {
    cur.fill = c;
    return g.redraw();
  };
  g.setBorderColor = (c) => {
    cur.border = c;
    return g.redraw();
  };
  g.hit = (cursor = true) =>
    g.setInteractive({ hitArea: new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: cursor });
  return g.redraw();
}

/** 面板（相容舊呼叫方式：回傳陣列，可 forEach／layer.add） */
export function panelRect(scene, x, y, w, h, fill = UI.cream) {
  return [roundBox(scene, x, y, w, h, { fill })];
}

// 遊戲內所有文字一律粗體（開發者 2026-11-28 要求）
export function txt(scene, x, y, s, size = 20, color = INK, extra = {}) {
  return scene.add
    .text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: 'bold', color, resolution: 2, ...extra })
    .setOrigin(0.5);
}

/** 文字按鈕 */
export function button(scene, x, y, w, h, label, onClick, { fill = UI.cream, stroke = UI.softBorder, size = 20 } = {}) {
  const c = scene.add.container(x, y);
  const bg = roundBox(scene, 0, 0, w, h, { fill, border: stroke }).hit();
  const t = txt(scene, 0, 0, label, size);
  c.add([bg, t]);
  c.bg = bg;
  c.label = t;
  bg.on('pointerdown', () => {
    if (c.disabled) return;
    scene.tweens.add({ targets: c, scale: 0.92, duration: 60, yoyo: true });
    SFX.click();
    onClick();
  });
  return c;
}

/** 心情回升標籤，例如「♥+8」 */
export function moodTag(scene, x, y, amount, size = 13) {
  return txt(scene, x, y, `♥+${amount}`, size, '#e0607e', { stroke: '#ffffff', strokeThickness: 3 });
}

/** 由下往上浮出並淡出的文字 */
export function floatText(scene, x, y, s, { color = '#e0607e', size = 22, alpha = 1, rise = 50, duration = 1200 } = {}) {
  const t = txt(scene, x, y, s, size, color, { stroke: '#ffffff', strokeThickness: 4 }).setAlpha(alpha).setDepth(3000);
  scene.tweens.add({ targets: t, y: y - rise, alpha: 0, duration, ease: 'Sine.easeOut', onComplete: () => t.destroy() });
  return t;
}

/**
 * 5 欄格狀面板（衣櫃／食物欄位／商店）。
 * entries: [{ icon, tint, label, sub, mood, selected }]，數量超過 10 時自動增加列數。
 * mood：心情回升值，顯示在格子右上角（有心情值時格子加寬，避免和價格重疊）。
 * 操作：滑鼠點擊；或方向鍵移動選取框、空白鍵／Enter 確定、Esc 關閉（開發者 2026-11-28 要求）。
 * startIndex：選取框起始位置（例如買完衣服重開面板時停在同一格）。
 */
export function openGridPanel(scene, { title, entries, onPick, cols = 5, minRows = 2, startIndex }) {
  const rows = Math.max(minRows, Math.ceil(entries.length / cols));
  const hasMood = entries.some((e) => e.mood !== undefined);
  const slot = hasMood ? 100 : 84;
  const gap = 10;
  const w = cols * slot + (cols - 1) * gap + 40;
  const h = rows * slot + (rows - 1) * gap + 112;
  const layer = scene.add.container(0, 0).setDepth(1000); // 高於「♪ 音量」「回家」等按鈕（150），面板打開時它們會一起變暗
  const kb = scene.input.keyboard;
  const keyHandlers = [];
  const onKey = (name, fn) => {
    kb.on(`keydown-${name}`, fn);
    keyHandlers.push([name, fn]);
  };
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    keyHandlers.forEach(([name, fn]) => kb.off(`keydown-${name}`, fn));
    layer.destroy();
    scene.panelOpen = false;
  };
  layer.once('destroy', () => {
    // 被外部直接銷毀時也要移除鍵盤監聽
    if (!closed) {
      closed = true;
      keyHandlers.forEach(([name, fn]) => kb.off(`keydown-${name}`, fn));
      scene.panelOpen = false;
    }
  });
  scene.panelOpen = true;

  const shade = scene.add.rectangle(W / 2, H / 2, W, H, 0x3a2018, 0.4).setInteractive();
  shade.on('pointerdown', close);
  const [panel] = panelRect(scene, W / 2, H / 2, w, h);
  panel.hit(false);
  layer.add([shade, panel, txt(scene, W / 2, H / 2 - h / 2 + 26, title, 22)]);
  layer.add(txt(scene, W / 2, H / 2 + h / 2 - 20, '方向鍵選擇　空白鍵確定　Esc 關閉', 14, '#a08878'));

  const closeBtn = txt(scene, W / 2 + w / 2 - 24, H / 2 - h / 2 + 24, '✕', 22).setInteractive({ useHandCursor: true });
  closeBtn.on('pointerdown', close);
  layer.add(closeBtn);

  const pick = (e) => {
    if (!e || closed) return;
    const keep = onPick(e);
    if (!keep) close();
  };

  const slotPos = (i) => ({
    x: W / 2 - w / 2 + 20 + slot / 2 + (i % cols) * (slot + gap),
    y: H / 2 - h / 2 + 60 + slot / 2 + Math.floor(i / cols) * (slot + gap),
  });

  for (let i = 0; i < rows * cols; i++) {
    const { x, y } = slotPos(i);
    const e = entries[i];
    const bg = roundBox(scene, x, y, slot, slot, {
      fill: e?.selected ? UI.roseLight : UI.slot,
      border: e?.selected ? UI.rose : UI.slotBorder,
      radius: 10,
      shadow: false,
    });
    layer.add(bg);
    if (!e) continue;
    const topY = y - slot / 2 + 9;
    const edgeX = slot / 2 - 6;
    const icon = scene.add.image(x, y - 6, e.icon).setScale(3);
    if (e.tint !== undefined) icon.setTint(e.tint);
    layer.add([icon, txt(scene, x, y + slot / 2 - 13, e.label, 14)]);
    // 上排：價格／數量（左）、心情回升（右）；沒有心情值時價格置中
    if (e.mood !== undefined) {
      if (e.sub) layer.add(txt(scene, x - edgeX, topY, e.sub, 13, '#a05050').setOrigin(0, 0.5));
      layer.add(moodTag(scene, x + edgeX, topY, e.mood).setOrigin(1, 0.5));
    } else if (e.sub) {
      layer.add(txt(scene, x, topY, e.sub, 13, '#a05050'));
    }
    bg.hit();
    bg.on('pointerover', () => moveCursor(i));
    bg.on('pointerdown', () => pick(e));
  }

  // 鍵盤選取框
  const cursorBox = scene.add.graphics();
  cursorBox.lineStyle(4, UI.rose, 1).strokeRoundedRect(-slot / 2 - 4, -slot / 2 - 4, slot + 8, slot + 8, 13);
  layer.add(cursorBox);
  scene.tweens.add({ targets: cursorBox, alpha: 0.45, duration: 500, yoyo: true, repeat: -1 });
  let cursor = 0;
  const moveCursor = (i) => {
    if (!entries.length) return;
    cursor = Phaser.Math.Clamp(i, 0, entries.length - 1);
    const p = slotPos(cursor);
    cursorBox.setPosition(p.x, p.y);
  };
  const first = startIndex ?? Math.max(0, entries.findIndex((e) => e.selected));
  moveCursor(first);
  cursorBox.setVisible(entries.length > 0);

  const keyMove = (i) => {
    SFX.tick();
    moveCursor(i);
  };
  onKey('LEFT', () => keyMove(cursor - 1));
  onKey('RIGHT', () => keyMove(cursor + 1));
  onKey('UP', () => keyMove(cursor - cols >= 0 ? cursor - cols : cursor));
  onKey('DOWN', () => keyMove(cursor + cols < entries.length ? cursor + cols : cursor));
  // 按住不放的自動重複不算，避免一次買到好幾個
  onKey('SPACE', (ev) => !ev?.repeat && pick(entries[cursor]));
  onKey('ENTER', (ev) => !ev?.repeat && pick(entries[cursor]));
  onKey('ESC', close);

  return { close, layer, cursorIndex: () => cursor };
}

/**
 * 介紹頁（分頁）。主畫面第一次進入、各活動第一次進入時自動打開（開發者 2026-11-28 要求）。
 * pages: [{ title, rows: [[iconKey, text], ...] }]（每頁最多 4 行）
 * 打開期間 scene.introOpen = true，場景應暫停自己的計時與操作；關閉時呼叫 onClose。
 * 操作：滑鼠點按鈕，或空白鍵／Enter／→ 下一頁、← 上一頁。
 */
export function showIntro(scene, pages, onClose) {
  const pw = 640;
  const ph = 360;
  const kb = scene.input.keyboard;
  scene.introOpen = true;
  const layer = scene.add.container(0, 0).setDepth(5000);
  layer.add(scene.add.rectangle(W / 2, H / 2, W, H, 0x3a2018, 0.45).setInteractive());
  const [panel] = panelRect(scene, W / 2, H / 2, pw, ph);
  layer.add(panel);
  const content = scene.add.container(0, 0);
  layer.add(content);
  let page = 0;
  let done = false;

  const unbind = () => {
    kb.off('keydown-SPACE', onNext);
    kb.off('keydown-ENTER', onNext);
    kb.off('keydown-RIGHT', onNext);
    kb.off('keydown-LEFT', onPrev);
  };
  const finish = () => {
    if (done) return;
    done = true;
    unbind();
    layer.destroy();
    scene.introOpen = false;
    onClose?.();
  };
  function onNext(ev) {
    if (ev?.repeat || done) return;
    if (ev) SFX.page(); // 滑鼠點按鈕時 button() 已有點擊聲
    if (page === pages.length - 1) finish();
    else {
      page += 1;
      render();
    }
  }
  function onPrev() {
    if (done || page === 0) return;
    SFX.page();
    page -= 1;
    render();
  }
  function render() {
    content.removeAll(true);
    const p = pages[page];
    content.add(txt(scene, W / 2, H / 2 - ph / 2 + 38, p.title, 26, '#c0566e'));
    const top = H / 2 - ph / 2 + 96;
    const gapY = p.rows.length > 3 ? 48 : 58;
    p.rows.forEach(([icon, text], i) => {
      const y = top + i * gapY;
      const img = scene.add.image(W / 2 - 250, y, icon);
      img.setScale(img.width > 20 ? 1 : 2); // 16px 圖示放大 2 倍；雲朵等較大的圖原尺寸
      content.add(img);
      content.add(txt(scene, W / 2 - 220, y, text, 20).setOrigin(0, 0.5));
    });
    if (pages.length > 1) {
      pages.forEach((_p, i) => {
        content.add(scene.add.circle(W / 2 - (pages.length - 1) * 10 + i * 20, H / 2 + ph / 2 - 74, 5, i === page ? UI.rose : UI.softBorder));
      });
    }
    const last = page === pages.length - 1;
    if (page > 0) content.add(button(scene, W / 2 - 110, H / 2 + ph / 2 - 36, 150, 46, '上一頁', onPrev, { size: 18 }));
    content.add(
      button(scene, page > 0 ? W / 2 + 110 : W / 2, H / 2 + ph / 2 - 36, 170, 46, last ? (p.start ?? '開始！') : '下一頁', onNext, {
        size: 18,
        fill: UI.roseLight,
      }),
    );
    content.add(txt(scene, W / 2 + pw / 2 - 16, H / 2 + ph / 2 - 14, last ? '空白鍵：開始' : '空白鍵：下一頁', 12, '#b09a8a').setOrigin(1, 0.5));
  }

  kb.on('keydown-SPACE', onNext);
  kb.on('keydown-ENTER', onNext);
  kb.on('keydown-RIGHT', onNext);
  kb.on('keydown-LEFT', onPrev);
  scene.events.once('shutdown', () => {
    if (!done) {
      done = true;
      unbind();
      scene.introOpen = false;
    }
  });
  render();
  return { close: finish };
}

/** 活動介紹：每個活動第一次進入時顯示一次（記在存檔 tutorials 裡） */
export function showTutorialOnce(scene, state, key, pages, onClose) {
  state.tutorials = state.tutorials ?? {};
  if (state.tutorials[key]) return false;
  showIntro(scene, pages, () => {
    state.tutorials[key] = true;
    onClose?.();
  });
  return true;
}

/** 「♪ 音量」按鈕（主畫面、標題），點了打開音量設定 */
export function soundToggle(scene, x, y) {
  return button(scene, x, y, 116, 38, '♪ 音量', () => openVolumePanel(scene), { size: 16 }).setDepth(150);
}

/**
 * 音量設定面板：音樂、音效分開調整（0–10 段，0＝靜音）。開發者 2026-11-28 要求。
 * 滑鼠點 −／＋，或鍵盤 ↑↓ 選項目、←→ 調整、Esc／空白鍵關閉。
 */
export function openVolumePanel(scene) {
  if (scene.panelOpen || scene.introOpen) return;
  scene.panelOpen = true;
  const kb = scene.input.keyboard;
  // HTML 元素（例如標題的名字輸入框）永遠疊在畫布上面，面板打開時先藏起來，關閉後再顯示
  const domEls = scene.children.list.filter((o) => o.type === 'DOMElement' && o.visible);
  domEls.forEach((d) => {
    d.node?.blur?.(); // 打字的焦點移開，鍵盤操作才會給面板
    d.setVisible(false);
  });
  const pw = 540;
  const ph = 270;
  const layer = scene.add.container(0, 0).setDepth(6000);
  const shade = scene.add.rectangle(W / 2, H / 2, W, H, 0x3a2018, 0.4).setInteractive();
  const [panel] = panelRect(scene, W / 2, H / 2, pw, ph);
  panel.hit(false);
  layer.add([shade, panel, txt(scene, W / 2, H / 2 - ph / 2 + 30, '音量設定', 24, '#c0566e')]);

  const rows = [
    { ch: 'music', label: '音樂' },
    { ch: 'sfx', label: '音效' },
  ];
  let sel = 0;
  const highlight = scene.add.graphics();
  layer.add(highlight);
  rows.forEach((r, i) => {
    const y = H / 2 - 40 + i * 70;
    r.y = y;
    layer.add(txt(scene, W / 2 - 205, y, r.label, 22).setOrigin(0, 0.5));
    layer.add(button(scene, W / 2 - 115, y, 44, 40, '−', () => change(i, -1), { size: 24 }));
    r.segs = [];
    for (let k = 0; k < 10; k++) {
      const seg = scene.add.rectangle(W / 2 - 80 + k * 22, y, 16, 26, UI.softBorder).setOrigin(0, 0.5);
      seg.setInteractive({ useHandCursor: true }).on('pointerdown', () => set(i, k + 1));
      r.segs.push(seg);
      layer.add(seg);
    }
    layer.add(button(scene, W / 2 + 175, y, 44, 40, '＋', () => change(i, 1), { size: 22 }));
    r.value = txt(scene, W / 2 + 225, y, '', 20).setOrigin(0, 0.5);
    layer.add(r.value);
  });
  layer.add(txt(scene, W / 2, H / 2 + ph / 2 - 62, '↑↓ 選擇　←→ 調整　Esc 關閉　（0 是靜音）', 13, '#a08878'));
  layer.add(button(scene, W / 2, H / 2 + ph / 2 - 30, 140, 40, '完成', () => close(), { size: 18, fill: UI.roseLight }));

  const redraw = () => {
    rows.forEach((r) => {
      const lv = getLevel(r.ch);
      r.segs.forEach((s, k) => s.setFillStyle(k < lv ? UI.rose : UI.softBorder));
      r.value.setText(lv === 0 ? '靜音' : String(lv));
    });
    highlight.clear().lineStyle(3, UI.rose, 0.6).strokeRoundedRect(W / 2 - 225, rows[sel].y - 28, 480, 56, 12);
  };
  function set(i, v) {
    sel = i;
    setLevel(rows[i].ch, v);
    if (rows[i].ch === 'sfx') SFX.coin(); // 試聽目前的音效大小
    redraw();
  }
  function change(i, d) {
    set(i, getLevel(rows[i].ch) + d);
  }
  const keys = {
    UP: () => ((sel = 0), redraw()),
    DOWN: () => ((sel = 1), redraw()),
    LEFT: () => change(sel, -1),
    RIGHT: () => change(sel, 1),
    ESC: () => close(),
    SPACE: (ev) => !ev?.repeat && close(),
    ENTER: (ev) => !ev?.repeat && close(),
  };
  Object.entries(keys).forEach(([k, fn]) => kb.on(`keydown-${k}`, fn));
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    Object.entries(keys).forEach(([k, fn]) => kb.off(`keydown-${k}`, fn));
    layer.destroy();
    domEls.forEach((d) => d.active && d.setVisible(true));
    scene.panelOpen = false;
  }
  shade.on('pointerdown', close);
  scene.events.once('shutdown', () => {
    if (!closed) {
      closed = true;
      Object.entries(keys).forEach(([k, fn]) => kb.off(`keydown-${k}`, fn));
    }
  });
  redraw();
  return { close };
}

/** 右上角「回家」按鈕 */
export function homeButton(scene, onLeave) {
  const b = button(scene, W - 74, 36, 120, 46, '　 回家', onLeave, { size: 18 }).setDepth(150);
  b.add(scene.add.image(-32, 0, 'ic_home').setScale(2));
  return b;
}

export function clampToRect(obj, x1, y1, x2, y2) {
  obj.x = Phaser.Math.Clamp(obj.x, x1, x2);
  obj.y = Phaser.Math.Clamp(obj.y, y1, y2);
}
