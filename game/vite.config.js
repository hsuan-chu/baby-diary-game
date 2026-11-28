import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

// 僅開發模式：POST /__shot?name=xxx（body 為 PNG dataURL）把畫面存到 art/review/shots/，供 AI 測試檢視。
// 正式建置（vite build）不包含此功能。
const shotSaver = {
  name: 'dev-shot-saver',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__shot', (req, res) => {
      if (req.method !== 'POST') return res.end('POST only');
      const name = (new URL(req.url, 'http://x').searchParams.get('name') || 'shot').replace(/[^\w-]/g, '');
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        const dir = path.resolve(__dirname, '../art/review/shots');
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, `${name}.png`), Buffer.from(body.split(',')[1] ?? '', 'base64'));
        res.end('ok');
      });
    });
  },
};

// base 使用相對路徑，部署到 GitHub Pages（/<repo>/）時素材路徑仍正確
export default defineConfig({
  base: './',
  plugins: [shotSaver],
  // 數值設定檔在專案根目錄 config/，允許開發伺服器讀取上一層
  server: { port: 5173, fs: { allow: ['..'] } },
});
