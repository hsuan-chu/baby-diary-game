// 音訊核心：一個 AudioContext、兩條音量通道（音樂、音效），各自可調 0–10 段。
// 全部用 Web Audio 即時合成，沒有音檔、沒有付費服務。音量偏好記在 localStorage（個人偏好）。

const KEY = 'pixel-baby-audio';
const OLD_MUTE_KEY = 'pixel-baby-sfx-muted';
// 各通道音量 10 段時的最大增益（2026-11-28 開發者要求整體再大聲：音樂 0.55→1.1、音效 1.6→2.6，並加總輸出增益）
const MAX_GAIN = { music: 1.1, sfx: 2.6 };
const OUTPUT_GAIN = 1.5; // 壓縮器之後的總輸出增益
const DEFAULTS = { music: 5, sfx: 8 };

let ctx = null;
let bus = null; // { music: GainNode, sfx: GainNode }
const level = { ...DEFAULTS };

try {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (saved) {
    if (Number.isFinite(saved.music)) level.music = saved.music;
    if (Number.isFinite(saved.sfx)) level.sfx = saved.sfx;
  } else if (localStorage.getItem(OLD_MUTE_KEY) === '1') {
    level.sfx = 0; // 沿用舊版「音效：關」設定
  }
} catch {
  // 讀不到偏好就用預設值
}

const gainFor = (ch) => (level[ch] / 10) * MAX_GAIN[ch];

/** 取得（必要時建立）AudioContext；第一次要在使用者點擊／按鍵之後才會真的出聲 */
export function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); // 避免音效疊在一起時爆音
    comp.threshold.value = -10;
    comp.ratio.value = 4;
    const out = ctx.createGain();
    out.gain.value = OUTPUT_GAIN;
    comp.connect(out).connect(ctx.destination);
    bus = {};
    for (const ch of ['music', 'sfx']) {
      bus[ch] = ctx.createGain();
      bus[ch].gain.value = gainFor(ch);
      bus[ch].connect(comp);
    }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export const running = () => !!ctx && ctx.state === 'running';
export const busOf = (ch) => (audio(), bus?.[ch] ?? null);

// 第一次點擊或按鍵時啟動音訊
['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, () => audio(), { passive: true }));

export const getLevel = (ch) => level[ch];
export function setLevel(ch, v) {
  level[ch] = Math.max(0, Math.min(10, Math.round(v)));
  if (bus) bus[ch].gain.setTargetAtTime(gainFor(ch), ctx.currentTime, 0.02);
  try {
    localStorage.setItem(KEY, JSON.stringify(level));
  } catch {
    // 存不了偏好時照樣生效
  }
}

/** 排程一個音（time 為 AudioContext 時間） */
export function note(ch, freq, time, { type = 'square', dur = 0.12, vol = 0.2, slide = 0, out = null } = {}) {
  if (!ctx || !bus) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, time);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), time + dur);
  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(vol, time + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  osc.connect(g).connect(out ?? bus[ch]);
  osc.start(time);
  osc.stop(time + dur + 0.03);
}

/** 排程一段白噪音（鼓的小鈸、換尿布的「唰」） */
export function noiseAt(ch, time, { dur = 0.1, vol = 0.12, cutoff = 1800, out = null } = {}) {
  if (!ctx || !bus) return;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = buf;
  filter.type = 'highpass';
  filter.frequency.value = cutoff;
  g.gain.value = vol;
  src.connect(filter).connect(g).connect(out ?? bus[ch]);
  src.start(time);
}

export const now = () => (ctx ? ctx.currentTime : 0);
export const context = () => ctx;
