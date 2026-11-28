# CONCEPT_PROMPT.md — 概念藝術說明

狀態：✅ 開發者已確認（2026-11-28）
生成方式：**code-drawn, no image model**（codeart2d PixelSpec；本專案不使用任何圖片生成模型或付費 API）

## 設計目的
在大量製作素材前，確認主角造型、年齡成長比例與整體暖色調是否符合「可愛像素成長日記」的感覺。

## 遊戲畫面構圖
960 × 540（美術像素格 320 × 180，×3 顯示）。主畫面主角站在中央偏下；左側直排 4 個功能按鈕；右上哭鬧雲朵；右下金錢；上方年齡與心情愛心條。概念圖以示意房間（牆、窗、木地板、地毯）呈現主角站在場景裡的比例。

## 美術風格、色彩與光影
依 ART_BIBLE.md：B 暖陽木質色盤；光源左上，亮／暗兩階；1 px 深可可外框（#6a4a3a），禁止純黑。

## 玩家造型
- 男：棕色短髮、額頭翹毛；預設淺藍上衣、可可色長褲。
- 女：棕色長髮、玫瑰紅蝴蝶結；預設粉色洋裝、腰間緞帶。
- 5 階段可見高度 20 / 26 / 32 / 38 / 44 px；嬰兒約 1.5 頭身 → 成人 3 頭身。
- 臉：點狀眼睛＋高光、腮紅、小嘴；哭鬧為淚眼。

## 敵人造型
本遊戲沒有敵人。NPC（野餐朋友、舞會賓客）依 ART_BIBLE §2：髮色非棕色，與主角區別。

## 場景環境與 UI
依 ART_BIBLE §2（家、野餐、舞會、逛街；奶油色面板、木頭邊框）。

## 生成「提示詞」（程式繪製規格）
- 規格產生器：`art/specs/gen_player.py` → `art/specs/player.pixelspec.json`
- 渲染：`python .claude/skills/codeart2d/scripts/render_pixelspec.py --spec art/specs/player.pixelspec.json --output-dir art/out/player-v1 --preview-scale 6 --strict-qc`
- QA：`pixel_qa.py`，結果 pass（0 fail、0 warn）

## 參考圖片（輸出）
- `references/concept.png`：男女 5 階段排列於示意房間。
- `references/player_master.png`：兒童期男女標準設定圖（×8）。

概念圖只用於確認方向，不直接切割成遊戲素材；正式素材由 PixelSpec 另行輸出。

## 需要避免的元素
寫實陰影、平滑漸層、純黑外框、圖片內嵌文字、恐怖或暗黑元素、非整數縮放。
