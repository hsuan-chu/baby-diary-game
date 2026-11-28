# 寶寶成長日記

> 📖 **遊戲介紹（玩法與特色）請看 [GAME_INTRO.md](GAME_INTRO.md)**；本文件是開發與技術說明。
>
> 🎮 **線上遊玩：https://hsuan-chu.github.io/baby-diary-game/**（每次 push 到 main 會由 `.github/workflows/deploy.yml` 自動打包發佈）

一款可愛像素風的成長養成遊戲。從 3 個月大的寶寶開始，陪主角依真實時間一路長大到 20 歲：照顧日常需求、幫他換衣服、存零用錢，10 歲後一起去野餐、逛街，15 歲參加舞會。沒有失敗，只有不同的回憶結算。

- **遊戲類型**：養成模擬（休閒、療癒）
- **平台**：桌面瀏覽器（鍵盤＋滑鼠）
- **遊玩時間**：完整一輪約 15 分鐘（現實 3.75 秒 = 遊戲 1 個月；活動中時間暫停）

## 操作方式

| 場景 | 操作 |
|---|---|
| 標題 | 滑鼠選性別、輸入名字、點「開始養育！」 |
| 主畫面 | 滑鼠點左側按鈕：吃東西、其他食物（有買食物時出現）、換衣服、參與活動、換尿布；衣櫃、食物欄位也可用方向鍵＋空白鍵選擇、Esc 關閉 |
| 野餐 | 滑鼠把下方食物拖給朋友（餵對想吃的）或拖給主角自己吃 |
| 舞會 | 方向鍵移動；靠近賓客按空白鍵聊天，再按一次邀請跳舞 |
| 跳舞 | 箭頭到達框裡時按對應方向鍵；結束後按空白鍵回舞會 |
| 逛街 | 方向鍵移動；走到店門口按空白鍵開店；商店裡用方向鍵選商品、空白鍵購買、Esc 關閉（也可以用滑鼠點） |
| 所有活動 | 右上「回家」按鈕回主畫面 |

## 安裝與啟動

需要 Node.js（建議 v22 以上）。

```powershell
cd game
```

```powershell
npm install
```

```powershell
npm run dev
```

開啟 http://localhost:5173 即可遊玩。

開發模式左下角有 DEV 工具：時間 ×1／×10／×60 加速、跳到指定年齡、+5000 元、清除存檔，方便測試；正式建置不包含。

## 建置

```powershell
npm run build
```

輸出在 `game/dist/`。`vite.config.js` 的 `base: './'` 讓建置結果可以直接部署到 GitHub Pages 等靜態空間。本機預覽正式版：

```powershell
npm run preview
```

## 使用技術

- Phaser 3.90（2D 遊戲框架，`pixelArt: true` 最近鄰縮放）
- 碰撞與互動：本遊戲只有慢速走路、靠近 NPC／店門、拖曳食物，沒有需要物理的動作，因此未啟用 Arcade Physics，改用距離判定與移動範圍限制（依 AGENTS.md「必要時依玩法調整」）
- JavaScript（ES Modules）、HTML、CSS
- Vite 6（開發伺服器與建置）
- 存檔：瀏覽器 localStorage（鍵名 `pixel-baby-save-v1`）

## 已完成的功能

- 開局選性別、幫寶寶取名字，第一次進主畫面有 3 頁遊戲介紹
- 即時成長：5 個年齡階段（嬰兒、幼兒、兒童、少年、成人），外觀逐步長大
- 哭鬧與心情值：0–5 歲因肚子餓或尿布哭（約 20 秒一次），5 歲後只因肚子餓（約 40 秒一次）；心情愛心條，心情高時零用錢 +10%
- 吃東西：免費基本食物（奶瓶／三明治）＋買來的食物（「其他食物」按鈕），食物旁標示心情回升值
- 換衣服：13 套服裝（寶寶裝 2 套、8–20 歲每兩年解鎖 1 套、商店 4 套），衣櫃格子依數量增加
- 零用錢：7 歲起每月 300 元、每年 +100 元，金額浮字與數字滾動
- 活動（野餐、逛街 10 歲解鎖，舞會 15 歲解鎖；每個活動第一次進入有介紹頁）：
  - 野餐：60 秒限時餵朋友，獎金 500 + 剩餘秒數 × 50 元
  - 舞會：和 4 位賓客聊天，邀請跳舞（節奏方向鍵小遊戲，記錄最高分）
  - 逛街：衣服店、食物店購買
- 20 歲「恭喜成年！」結局與 13 項統計；可選「繼續玩」（之後出現重新開始按鈕）或重新開始
- 女生 14 套服裝各有不同外形（襯衫百褶裙、運動外套長褲、T恤短褲、帽T牛仔褲、西裝外套、浴衣、偶像荷葉裙、長禮服等）
- 可愛 8-bit 音效與背景音樂（家、野餐／逛街、舞會華爾滋、跳舞節奏），音樂和音效可分別調整音量
- 主畫面窗外天氣變化（晴、陰、雨，雨天有雨滴動畫）
- 自動存檔、互動特效（愛心、淚滴、閃光圓環、拉炮、場景淡入淡出等）

## 素材來源與生成方式

- **角色、NPC、背景、圖示、食物：code-drawn, no image model**（程式繪製，未使用任何圖片生成模型或付費 API）。以 codeart2d 的 PixelSpec 格式撰寫規格，產生器在 `art/specs/*.py`，渲染輸出在 `art/raw/`，遊戲用素材在 `game/public/assets/`；清單見 `config/asset-manifest.json`。
- **三個特效（閃光圓環、愛心跳動、彩帶拉炮）**：由 pixelfx（MIT License）的現成效果換色輸出，授權聲明見 `THIRD_PARTY_NOTICES.md` 與 `game/public/assets/vfx/LICENSE-pixelfx.txt`。
- 其他特效（淚滴、飄浮愛心、星星等）以 Phaser Tween 即時產生。
- 文字使用系統字型（微軟正黑體等），未內嵌字型檔。
- **音效與背景音樂**：`game/src/audio/`（`core.js` 音量通道、`sfx.js` 音效、`bgm.js` 背景音樂）以瀏覽器內建 Web Audio 即時合成（8-bit 風格），沒有使用任何音檔或付費服務；背景音樂是本專案原創的簡單旋律。主畫面與標題左上角「♪ 音量」可分別調整音樂、音效（0–10，0 為靜音）。

重新產生素材（專案根目錄，需 Python 3.11＋Pillow＋numpy）：

```powershell
python art/specs/gen_player.py
```

女生服裝每套外形不同，另外由 `gen_girl.py` 產生、`render_girl.py` 一次渲染（會覆蓋 `art/raw/player_girl*`）：

```powershell
python art/specs/gen_girl.py
```

```powershell
python art/specs/render_girl.py
```

其他規格用 `.claude/skills/codeart2d/scripts/render_pixelspec.py --spec <規格> --output-dir art/raw/<名稱> --strict-qc` 渲染後，執行 `python art/specs/pack_assets.py` 打包到遊戲資料夾。

## 使用的 Skills

| Skill | 實際用途 |
|---|---|
| codeart2d | 全部像素素材的程式繪製、品質檢查（strict-qc、pixel_qa） |
| pixelfx | 三個互動特效的換色與 spritesheet 輸出 |

另外依 `game-skills.txt` 安裝了 game-feel、game-ui-ux、level-design、procedural-gen、shader-programming、generate2dmedia／generate2dsprite／generate2dmap／video2dsprite、mattpocock 系列等 Skills，驗證紀錄見 `SKILLS_REGISTRY.md`；這些沒有直接產出本遊戲的程式或素材。圖片生成類 Skills 因需要付費 API，開發者決定不使用。

## 主要規格文件

| 文件 | 內容 |
|---|---|
| `AGENTS.md` | 開發流程與規範（14 步驟） |
| `WORKFLOW.md` | 時程與階段規劃 |
| `GDD.md` | 遊戲設計文件（玩法、規則、範圍） |
| `ART_BIBLE.md` | 美術規範（色盤、比例、視覺一致性） |
| `CONCEPT_PROMPT.md` | 概念圖說明 |
| `IMAGE_GENERATION.md` ＋ `config/image-generation.json` | 素材製作計畫 |
| `VFX_DESIGN.md` ＋ `config/vfx-generation.json` | 特效設計 |
| `GAME_BALANCE.md` ＋ `config/game-balance.json` | 數值平衡（遊戲程式直接讀取） |
| `config/asset-manifest.json` | 素材清單 |
| `PLAYTEST.md` | 測試紀錄 |
| `PROGRESS.json` | 開發進度 |

## 已知限制

- 商店配件（帽子、兜帽、水手領）走路時沿用正面疊圖，側面不完全貼合。
- 關閉網頁期間時間不前進（離線不會長大）。
- 背景音樂是程式合成的簡單循環小曲，曲目不多（4 首）。
- 只支援鍵盤與滑鼠，不支援手機觸控；只有一個存檔欄位。
- 建置後的 JS 約 1.5 MB（大部分是 Phaser 本體）。

## 後續改善方向

- 增加更多背景音樂曲目
- 商店配件補畫背面、側面
- 觸控操作與手機版面
- 多存檔欄位、離線成長選項
- 程式碼分割，縮小首次載入檔案
