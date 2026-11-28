# SKILLS_REGISTRY.md

本文件記錄 game-skills.txt 所列 Skills 的實際安裝與驗證狀態。最後更新：2026-11-27（STEP 01）。

## 環境

| 項目 | 狀態 |
|---|---|
| Node | v22.15.0（skills 安裝器建議 ≥22.20，顯示警告但安裝成功） |
| npm | 10.9.2 |
| git | 2.56.1（僅用於下載 pixelfx 工具庫，不作為教學流程） |
| Python | 3.11，已安裝 Pillow 13.0.0、numpy 2.4.6（agent-sprite-forge 必要相依） |
| ffmpeg | 未安裝（只影響影片轉 sprite，本專案不需要） |
| AI 工具 | Claude Code（取代 AGENTS.md 中的 Codex） |

安裝方式：`npx skills@latest add <來源> --skill <名稱> -a claude-code --copy -y`，安裝位置為專案 `.claude/skills/`（專案層級，不影響其他專案）。

## Skills 清單

| Skill | 來源 | 用途 | 驗證結果 | 適用階段 | 費用 |
|---|---|---|---|---|---|
| game-feel | gamedev-skills/awesome-gamedev-agent-skills | 操作回饋（縮放彈跳、震動、tween） | SKILL.md 已讀，純知識型，可用 | 05、12 | 無 |
| game-ui-ux | 同上 | HUD、選單、衣櫃/欄位介面設計原則 | SKILL.md 已讀，純知識型，可用 | 06、12 | 無 |
| level-design | 同上 | 場景配置（野餐、舞會、逛街地圖） | SKILL.md 已讀，純知識型；檢查範例偏 Godot，需轉換為 Phaser | 04、12 | 無 |
| procedural-gen | 同上 | 隨機事件、哭鬧原因、NPC 配置 | SKILL.md 已讀，範例為 Python，需轉為 JS | 11 | 無 |
| shader-programming | 同上 | 著色器原理 | SKILL.md 已讀；本專案預期少用 | 12（選用） | 無 |
| pixelfx | patch-gg/pixelfx | 像素特效（244 種，可直接用於 Phaser 或匯出 spritesheet） | **已實測**：clone 至 `tools/pixelfx`，`node tools/render.mjs fire/torch` 成功輸出 contact.png | 09、10 | 無 |
| generate2dmedia | 0x0funky/agent-sprite-forge | 圖片生成路由層 | forge_doctor 通過（WARN）。唯一圖片路線為 **OpenAI API（付費）**；無 Codex/Grok CLI；無影片路線 | 07、10 | **付費，需授權** |
| generate2dsprite | 同上 | 角色/道具/圖示 sprite 生成與處理 | SKILL.md 存在；生成依賴上方付費路線，處理功能（去背、切格）可用 | 10 | 生成付費 |
| generate2dmap | 同上 | 場景/背景生成 | 同上 | 10 | 生成付費 |
| video2dsprite | 同上 | 影片轉角色動畫 | **不可用**：無影片生成路線、無 ffmpeg | — | — |
| codeart2d | 同上 | 程式繪製像素圖（無需圖片模型） | 相依 Pillow/numpy 已就緒，PixelSpec 可用；SVG 需 resvg-py（未裝） | 10（替代方案） | 無 |
| setup-matt-pocock-skills | mattpocock/skills | 設定 issue tracker 與文件結構 | SKILL.md 已讀；限使用者以指令手動觸發 | 02（選用） | 無 |
| grill-with-docs | 同上 | 需求訪談並產生文件 | 已補裝配套 grilling、domain-modeling；限手動觸發 | 04（選用） | 無 |
| improve-codebase-architecture | 同上 | 程式架構檢查 | 已補裝配套 codebase-design；限手動觸發 | 12（選用） | 無 |
| grilling / domain-modeling / codebase-design | 同上 | 上列三者的配套技能 | 已安裝 | 同上 | 無 |

## 待確認 / 阻礙

- **圖片生成路線（2026-11-27 開發者已決定）**：採用 **codeart2d 程式繪製像素圖（免費）**。**不授權**使用 OpenAI 或其他付費圖片 API；即使環境中存在 OPENAI_API_KEY，也不得呼叫 route_media.py 的付費路線。
- generate2dsprite / generate2dmap 僅使用其不涉及付費生成的處理功能（如切格、QA）。
- 所有正式素材須在 README 中揭露為程式繪製（codeart2d 規定）。
