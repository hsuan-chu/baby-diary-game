import { BAL } from '../data/balance.js';

const KEY = 'pixel-baby-save-v1';

function freshState(gender, name) {
  return {
    version: 1,
    gender,
    name,
    ageMonths: BAL.startAgeMonths,
    monthMs: 0,
    money: 0,
    mood: BAL.mood.start,
    outfit: 'baby_a',
    wardrobe: ['baby_a', 'baby_b'],
    foods: {},
    cry: null, // 'hunger' | 'diaper' | null
    nextCryMs: BAL.cry.babyIntervalMs,
    ended: false,
    continued: false,
    weather: 'sunny', // 主畫面窗外天氣：sunny／cloudy／rainy
    introSeen: false, // 新遊戲第一次進主畫面顯示遊戲介紹（舊存檔沒有此欄位，不顯示）
    stats: {
      feeds: 0,
      diapers: 0,
      outfitChanges: 0,
      soothes: 0,
      picnic: 0,
      ball: 0,
      shop: 0,
      picnicCorrect: 0,
      danceBest: 0,
      allowanceTotal: 0,
      purchases: 0,
      moodSum: 0,
      moodSamples: 0,
    },
  };
}

export const Game = {
  state: null,
  timeScale: 1, // 開發工具加速用

  hasSave() {
    try {
      return !!localStorage.getItem(KEY);
    } catch {
      return false;
    }
  },
  load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.version === 1) {
        this.state = s;
        return true;
      }
    } catch {
      /* 無存檔或存檔損毀 */
    }
    return false;
  },
  save() {
    if (!this.state) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(this.state));
    } catch {
      /* 無法存檔時遊戲仍可繼續 */
    }
  },
  clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    this.state = null;
  },
  newGame(gender, name) {
    this.state = freshState(gender, name);
    this.save();
  },
};

export const yearsOf = (m) => Math.floor(m / 12);

export function ageLabel(m) {
  const y = Math.floor(m / 12);
  const mo = m % 12;
  if (y === 0) return `${mo} 個月`;
  return mo ? `${y} 歲 ${mo} 個月` : `${y} 歲`;
}

export const isBaby = (s) => s.ageMonths < BAL.babyUntilMonths;

export function clampMood(s, delta) {
  s.mood = Math.max(0, Math.min(100, s.mood + delta));
}

/** 依年齡補齊應解鎖的衣服，回傳新加入的 id */
export function syncUnlocks(s) {
  const added = [];
  for (const a of BAL.clothesUnlockAges) {
    const id = `age${a}`;
    if (s.ageMonths >= a * 12 && !s.wardrobe.includes(id)) {
      s.wardrobe.push(id);
      added.push(id);
    }
  }
  return added;
}

export function allowanceFor(s) {
  const base = BAL.allowance.base + BAL.allowance.perYear * (yearsOf(s.ageMonths) - 7);
  return s.mood >= BAL.mood.bonusThreshold ? Math.round(base * (1 + BAL.mood.bonusRate)) : base;
}

export function nextCryDelay(s) {
  const base = isBaby(s) ? BAL.cry.babyIntervalMs : BAL.cry.olderIntervalMs;
  return base + (Math.random() * 2 - 1) * BAL.cry.jitterMs;
}
