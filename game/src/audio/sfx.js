// 音效（開發者 2026-11-28 追加）：Web Audio 即時合成的可愛 8-bit 音效，走「音效」音量通道。
// 瀏覽器規定要使用者先點擊／按鍵後才能出聲，所以第一次操作前的音效會被略過。
import { audio, running, note, noiseAt, now, getLevel } from './core.js';

function tone(freq, { type = 'square', dur = 0.1, vol = 0.25, slide = 0, delay = 0 } = {}) {
  audio();
  if (!running() || getLevel('sfx') === 0) return;
  note('sfx', freq, now() + delay, { type, dur, vol, slide });
}

function seq(notes, { type = 'square', vol = 0.22, gap = 0 } = {}) {
  let t = 0;
  for (const [f, d] of notes) {
    if (f) tone(f, { type, dur: d, vol, delay: t });
    t += d + gap;
  }
}

function noise(dur = 0.12, vol = 0.12) {
  audio();
  if (!running() || getLevel('sfx') === 0) return;
  noiseAt('sfx', now(), { dur, vol });
}

// 音名頻率
const N = { C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, A5: 880, C6: 1047 };

export const SFX = {
  click: () => tone(N.A5, { type: 'square', dur: 0.05, vol: 0.12 }),
  tick: () => tone(N.E5, { type: 'triangle', dur: 0.03, vol: 0.12 }),
  page: () => seq([[N.E5, 0.05], [N.A5, 0.07]], { type: 'triangle', vol: 0.18 }),
  eat: () => seq([[N.G4, 0.06], [null, 0.04], [N.E4, 0.06], [null, 0.04], [N.G4, 0.06]], { type: 'square', vol: 0.14 }),
  diaper: () => {
    noise(0.14, 0.16);
    tone(N.C5, { type: 'triangle', dur: 0.12, vol: 0.14, slide: 400, delay: 0.08 });
  },
  cry: () => tone(N.A4, { type: 'triangle', dur: 0.45, vol: 0.16, slide: -180 }),
  soothe: () => seq([[N.C5, 0.08], [N.E5, 0.08], [N.G5, 0.14]], { type: 'triangle', vol: 0.22 }),
  happy: () => seq([[N.E5, 0.06], [N.G5, 0.1]], { type: 'triangle', vol: 0.18 }),
  clothes: () => seq([[N.G5, 0.05], [N.C6, 0.05], [N.G5, 0.05], [N.C6, 0.09]], { type: 'triangle', vol: 0.16 }),
  coin: () => seq([[N.B4 * 2, 0.06], [N.E5 * 2, 0.16]], { type: 'square', vol: 0.12 }),
  grow: () => seq([[N.C5, 0.08], [N.E5, 0.08], [N.G5, 0.08], [N.C6, 0.22]], { type: 'square', vol: 0.15 }),
  unlock: () => seq([[N.G5, 0.07], [N.A5, 0.07], [N.C6, 0.16]], { type: 'triangle', vol: 0.2 }),
  bonk: () => tone(N.C4, { type: 'square', dur: 0.12, vol: 0.13, slide: -80 }),
  wrong: () => seq([[N.E4, 0.09], [N.C4, 0.14]], { type: 'square', vol: 0.13 }),
  correct: () => seq([[N.C5, 0.07], [N.G5, 0.15]], { type: 'square', vol: 0.15 }),
  buy: () => seq([[N.E5, 0.05], [N.G5, 0.05], [N.C6, 0.14]], { type: 'square', vol: 0.14 }),
  talk: () => seq([[N.D5, 0.04], [N.F5, 0.04], [N.E5, 0.05]], { type: 'triangle', vol: 0.14, gap: 0.02 }),
  perfect: () => tone(N.C6, { type: 'square', dur: 0.08, vol: 0.12 }),
  good: () => tone(N.G5, { type: 'square', dur: 0.07, vol: 0.11 }),
  miss: () => tone(N.C4, { type: 'triangle', dur: 0.09, vol: 0.12, slide: -60 }),
  timer: () => tone(N.A5, { type: 'square', dur: 0.04, vol: 0.09 }),
  fanfare: () =>
    seq([[N.C5, 0.1], [N.E5, 0.1], [N.G5, 0.1], [N.C6, 0.18], [null, 0.05], [N.G5, 0.1], [N.C6, 0.3]], { type: 'square', vol: 0.15 }),
  door: () => seq([[N.C5, 0.06], [N.E5, 0.08]], { type: 'triangle', vol: 0.16 }),
};
