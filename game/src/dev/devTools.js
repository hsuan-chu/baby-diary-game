import { Game, syncUnlocks, isBaby } from '../state/GameState.js';

// 僅開發模式：加速時間、跳至指定年齡、加錢、清除存檔
export function installDevTools(game) {
  const box = document.createElement('div');
  box.id = 'dev-tools';
  box.innerHTML = '<span>DEV</span>';
  document.body.appendChild(box);

  const add = (label, fn) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = fn;
    box.appendChild(b);
    return b;
  };

  const restartHome = () => {
    if (game.scene.isActive('Home')) game.scene.getScene('Home').scene.restart();
  };

  const speeds = [1, 10, 60];
  speeds.forEach((x) =>
    add(`×${x}`, () => {
      Game.timeScale = x;
    }),
  );

  const jumps = [
    ['4歲11月', 59],
    ['6歲11月', 83],
    ['7歲11月', 95],
    ['9歲11月', 119],
    ['14歲11月', 179],
    ['19歲11月', 239],
  ];
  jumps.forEach(([label, m]) =>
    add(label, () => {
      const s = Game.state;
      if (!s) return;
      s.ageMonths = m;
      s.monthMs = 0;
      syncUnlocks(s);
      if (!isBaby(s) && s.cry === 'diaper') s.cry = 'hunger';
      Game.save();
      restartHome();
    }),
  );

  add('+5000元', () => {
    if (!Game.state) return;
    Game.state.money += 5000;
    Game.save();
    restartHome();
  });
  add('清除存檔', () => {
    Game.clear();
    location.reload();
  });

  window.__game = game;
  window.__Game = Game;
  // 測試輔助：手動推進遊戲幀（預覽面板隱藏時 requestAnimationFrame 不會執行）
  let simT = 0;
  window.__sim = (ms) => {
    simT = Math.max(simT, game.loop.now); // 時間必須持續往前，Tween 才會前進
    for (let i = 0; i < ms / 16.67; i++) {
      simT += 16.67;
      game.step(simT, 16.67);
    }
  };
  // 測試輔助：把目前畫面存成 art/review/shots/<name>.png（vite.config.js 的 dev-shot-saver）
  window.__shot = (name) =>
    new Promise((resolve) => {
      game.renderer.snapshot((img) => {
        fetch(`/__shot?name=${encodeURIComponent(name)}`, { method: 'POST', body: img.src }).then(() => resolve(name));
      });
      window.__sim(20);
    });
}
