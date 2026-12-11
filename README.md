# 中國象棋 · Xiangqi Web Game

一個**純前端**的中國象棋網頁遊戲，使用 HTML5 Canvas 繪製、JavaScript（ES Modules）實作規則與 AI，可直接部署至 **GitHub Pages**，無需任何後端伺服器。

## ✨ 功能特色

| 功能 | 說明 |
|------|------|
| 🤖 單人對戰 | 對抗 AI，三種難度：簡單 / 普通 / 困難（Minimax + Alpha-Beta 剪枝） |
| 👥 單機雙人 | 同一台設備轮流對弈（紅黑交替） |
| ↩ 悔棋 | 單人可一次悔兩步回到自己的回合；雙人悔一步 |
| 📖 棋譜記錄 | 自動記錄每步，以「回合對照」顯示 |
| 💾 導出 / 📥 導入 | 棋譜匯出為 `.txt`；亦可貼入記譜字符串還原棋局並重播 |
| 🎯 合法走法高亮 | 選中棋子後顯示可移動格、吃子紅圈、將軍提示 |
| 🔊 音效 | Web Audio 產生落子/吃子音，可開關 |
| 📱 響應式 | 手機、桌面自適應棋盤大小 |

## 🧩 技術選型

- **語言**：JavaScript（ES Modules）＋ JSDoc 註解，零建置即可運行
- **繪製**：HTML5 Canvas
- **AI**：Minimax 搜尋 + Alpha-Beta 剪枝 + 子力/位置估值
- **儲存**：`localStorage`（設定與棋譜）
- **部署**：GitHub Pages（靜態釋出，自動 HTTPS）

> 若偏好 TypeScript + Vite 建置體驗，本專案已附上 `package.json` 與 `vite.config.ts`，可執行 `npm install && npm run dev` 本地開發。但**核心邏輯不依賴任何框架或 build 步驟**。

## 📁 專案架構

```
Atomic35B/
├── index.html                 # 主頁面（Canvas + UI 容器）
├── styles.css                 # 樣式（木質主題、響應式）
├── package.json / vite.config.ts
├── .github/workflows/deploy.yml  # GitHub Pages 自動部署
└── js/
    ├── main.js                # 進入點
    ├── constants.js           # 常數與型別（方色、棋子、顏色）
    ├── core/                  # 核心邏輯（與畫面無關，易測試）
    │   ├── Piece.js           # 棋子實體（type / side / x / y）
    │   ├── Board.js           # 棋盤模型（grid / turn / history / undo）
    │   ├── MoveGenerator.js   # 各棋子幾何走法生成
    │   ├── Rules.js           # 全局規則（將軍、飛將、合法走法過濾）
    │   └── GameStatus.js      # 勝負/和局判定
    ├── ai/                    # AI 模組
    │   ├── Evaluation.js      # 估值函數（子力 + 位置加成）
    │   └── AIEngine.js        # Minimax + Alpha-Beta，三種難度
    ├── render/                # 繪製層
    │   ├── Assets.js          # 繪製常數
    │   └── BoardRenderer.js   # Canvas 畫棋盤、棋子、高亮
    ├── ui/                    # 互動層
    │   ├── Notation.js        # 中國象棋記譜法（含解析還原）
    │   ├── MoveList.js        # 棋譜列表顯示與導出
    │   └── UIController.js    # DOM 事件與元件串接
    ├── store/
    │   └── StorageManager.js  # localStorage 讀寫
    ├── game/
    │   └── GameManager.js     # 遊戲流程總控（整合者）
    └── utils/
        └── Sound.js           # Web Audio 音效
```

## 🚀 部署到 GitHub Pages（兩種方式）

### 方式 A：自動部署（推薦，使用 Actions）
1. 將專案推上 GitHub 新 Repo（例如 `Atomic35B`）。
2. 進入 **Settings → Pages**。
3. **Source** 設為 **「GitHub Actions」**。
4. 本專案已含 `.github/workflows/deploy.yml`，每次 push 到 `main` 會自動釋出。
5. 約 1–2 分鐘後即可透過 `https://<你的使用者>.github.io/Atomic35B/` 存取。

### 方式 B：手動部署（純靜態）
1. 在 GitHub 開啟該 Repo，選擇 **Actions → "Static HTML" → Create deploy workflow**（或自行建立 gh-pages）。
2. 或直接於本地用任意靜檔伺服器預覽：
   ```bash
   npx vite dev      # 或使用任一静态服务器
   ```

> ⚠️ 因為使用相對路徑載入模組，無論部署在個人頁或專案頁都不會出現資源 404。

## 🧪 本地測試（選用）

```bash
npm install     # 安裝 Vite
npm run dev     # 啟動開發伺服器（http://localhost:5173）
npm run build   # 產出 dist/ 靜態檔案
```

> 若不想安裝 Node，也可直接用瀏覽器開啟任一靜檔服務（如 VS Code Live Server）。注意：**直接以 `file://` 開啟 `index.html` 會因 ES Module 的 CORS 限制無法運作**，必須透過 HTTP 伺服器。

## 🎮 操作說明

- **點擊棋子**：選中該方棋子並高亮合法走法。
- **點擊目的地**：移動（吃子時顯示紅圈）。
- **新遊戲**：依所选模式與設定重置。
- **悔棋**：單人模式回退到玩家回合前。
- **導入/導出棋譜**：使用標準記譜，如 `炮二平五 馬八進七`。

## 🔮 未來可擴充方向

- 線上實時對戰（需引入 WebSocket 後端）
- AI 開局庫 / 殘局解題模式
- 棋譜圖片卡生成、分享連結
- 多語言介面

## 📄 License

MIT
