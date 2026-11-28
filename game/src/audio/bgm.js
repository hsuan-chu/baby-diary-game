// 背景音樂（開發者 2026-11-28 追加）：Web Audio 即時合成的循環小曲，走「音樂」音量通道，和音效分開調整。
// 曲子都是本專案原創的簡單旋律（不是任何現有作品）。用「提前排程」方式播放：
// 每 0.2 秒把未來 1.2 秒內的音符排進 AudioContext，所以節拍穩定、不受畫面掉幀影響。
import { audio, running, note, noiseAt, context, busOf } from './core.js';

const NOTE_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'C5'、'F#4'、'Bb3' → 頻率 */
function hz(name) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  const semi = NOTE_INDEX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const midi = (Number(m[3]) + 1) * 12 + semi;
  return 440 * 2 ** ((midi - 69) / 12);
}
/** 用空白分隔的音符字串，'-' 代表休止或延長 */
const line = (s) => s.trim().split(/\s+/).map((t) => (t === '-' ? null : t));

const TRACKS = {
  // 家：溫柔的三角波旋律，90 BPM，每拍 2 格
  home: {
    bpm: 90,
    div: 2,
    lead: line(`
      E5 - G5 - A5 G5 E5 -   D5 - E5 - C5 - - -   E5 - G5 - C6 B5 A5 -   G5 - - - - - - -
      F5 - A5 - G5 F5 E5 -   D5 - E5 - F5 - D5 -  E5 - C5 - D5 - B4 -    C5 - - - - - - -`),
    bass: line(`
      C3 - - - G3 - - -   G2 - - - D3 - - -   A2 - - - E3 - - -   G2 - - - D3 - - -
      F2 - - - C3 - - -   D3 - - - A3 - - -   G2 - - - D3 - - -   C3 - - - G3 - - -`),
    leadType: 'triangle', leadVol: 0.2, leadDur: 0.5, bassType: 'triangle', bassVol: 0.18, bassDur: 0.6,
  },
  // 野餐、逛街：輕快的分解和弦，126 BPM
  activity: {
    bpm: 126,
    div: 2,
    lead: line(`
      C5 E5 G5 E5 C5 E5 G5 C6   B4 D5 G5 D5 B4 D5 G5 B5   A4 C5 E5 C5 A4 C5 E5 A5   G4 B4 D5 G5 - G5 F5 E5
      F4 A4 C5 F5 E5 C5 A4 C5   E4 G4 C5 E5 D5 C5 B4 C5   D5 - D5 E5 F5 - E5 D5     C5 - G4 - C5 - - -`),
    bass: line(`
      C3 - C3 - G2 - G2 -   G2 - G2 - D3 - D3 -   A2 - A2 - E3 - E3 -   G2 - G2 - B2 - B2 -
      F2 - F2 - C3 - C3 -   C3 - C3 - G2 - G2 -   G2 - G2 - D3 - B2 -   C3 - G2 - C3 - - -`),
    leadType: 'triangle', leadVol: 0.15, leadDur: 0.2, bassType: 'square', bassVol: 0.07, bassDur: 0.18, hat: true,
  },
  // 舞會、結局：三拍子華爾滋，108 BPM，每小節 6 格
  ball: {
    bpm: 108,
    div: 2,
    lead: line(`
      E5 - - - G5 -   C6 - B5 - A5 -   A5 - - - F5 -   E5 - - - - -
      D5 - - - F5 -   A5 - G5 - F5 -   E5 - D5 - B4 -  C5 - - - - -`),
    bass: line(`
      C3 - E3 - E3 -   E3 - G3 - G3 -   D3 - F3 - F3 -   C3 - E3 - E3 -
      D3 - F3 - F3 -   F2 - A3 - A3 -   G2 - B3 - B3 -   C3 - E3 - G3 -`),
    leadType: 'triangle', leadVol: 0.2, leadDur: 0.45, bassType: 'triangle', bassVol: 0.13, bassDur: 0.25,
  },
  // 跳舞小遊戲：100 BPM（和箭頭的節拍相同），每拍有鼓聲，方便抓節奏
  dance: {
    bpm: 100,
    div: 2,
    lead: line(`
      C5 - E5 - G5 - E5 -   A4 - C5 - E5 - C5 -   F4 - A4 - C5 - A4 -   G4 - B4 - D5 - G5 -`),
    bass: line(`
      C3 - C3 - C3 - C3 -   A2 - A2 - A2 - A2 -   F2 - F2 - F2 - F2 -   G2 - G2 - G2 - G2 -`),
    leadType: 'square', leadVol: 0.07, leadDur: 0.16, bassType: 'triangle', bassVol: 0.16, bassDur: 0.2, kick: true, hat: true,
  },
};
TRACKS.ending = TRACKS.ball;

let current = null; // { name, track, step, nextTime, timer, out }

function scheduleStep(cur, step, t) {
  const tr = cur.track;
  const beatLen = 60 / tr.bpm;
  const l = tr.lead[step % tr.lead.length];
  const b = tr.bass[step % tr.bass.length];
  if (l) note('music', hz(l), t, { type: tr.leadType, vol: tr.leadVol, dur: tr.leadDur * beatLen * 2, out: cur.out });
  if (b) note('music', hz(b), t, { type: tr.bassType, vol: tr.bassVol, dur: tr.bassDur * beatLen * 2, out: cur.out });
  const onBeat = step % tr.div === 0;
  if (tr.kick && onBeat) note('music', 130, t, { type: 'sine', vol: 0.35, dur: 0.14, slide: -85, out: cur.out });
  if (tr.hat && !onBeat) noiseAt('music', t, { dur: 0.04, vol: 0.05, cutoff: 6000, out: cur.out });
}

function tick() {
  const cur = current;
  if (!cur) return;
  audio();
  const c = context();
  if (!running()) {
    cur.nextTime = null; // 等使用者第一次點擊／按鍵
    return;
  }
  if (!cur.out) {
    cur.out = c.createGain();
    cur.out.gain.value = 1;
    cur.out.connect(busOf('music')); // 每首曲子一個小增益節點，換曲時可單獨淡出
  }
  if (cur.nextTime == null || cur.nextTime < c.currentTime) cur.nextTime = c.currentTime + 0.06 + (cur.delay ?? 0);
  cur.delay = 0;
  const stepLen = 60 / cur.track.bpm / cur.track.div;
  while (cur.nextTime < c.currentTime + 1.2) {
    scheduleStep(cur, cur.step, cur.nextTime);
    cur.step = (cur.step + 1) % cur.track.lead.length;
    cur.nextTime += stepLen;
  }
}

/**
 * 播放背景音樂（同一首正在播就不重來）。
 * delay：第一個音符延後幾秒（跳舞小遊戲用來對齊箭頭）。
 */
export function playMusic(name, { delay = 0, restart = false } = {}) {
  if (!restart && current?.name === name) return;
  stopMusic(0.5);
  current = { name, track: TRACKS[name], step: 0, nextTime: null, delay, out: null };
  current.timer = setInterval(tick, 200);
  tick();
}

/** 停止背景音樂（淡出秒數） */
export function stopMusic(fade = 0.4) {
  const cur = current;
  if (!cur) return;
  clearInterval(cur.timer);
  current = null;
  const c = context();
  if (cur.out && c) {
    cur.out.gain.setTargetAtTime(0, c.currentTime, fade / 3);
    setTimeout(() => cur.out.disconnect(), (fade + 1.5) * 1000);
  }
}

export const currentMusic = () => current?.name ?? null;
