# 中國象棋網頁遊戲 — GitHub Pages 部署完整計畫

以下是完整的規劃方案，包含技術選型、程式碼架構、功能設計與執行步驟。採用**純前端 + TypeScript + Vite**的組合，因為 GitHub Pages 只服務靜態檔案，不需要後端伺服器。

---

## 一、技術選型（語言與套件）

| 層級 | 選擇 | 說明 |
|------|------|------|
| 核心語言 | **TypeScript** | 強型別，易維護、易擴充，編譯時檢查錯誤 |
| 建構工具 | **Vite** | 快速、零配置，輸出純靜態檔案（`dist/`）適合 GitHub Pages |
| 繪製方式 | **HTML5 Canvas** | 流暢繪製棋盤與棋子，無需額外圖形套件 |
| 狀態儲存 | **localStorage** | 儲存設定、棋譜記錄，無後端 |
| 版本控制 | **GitHub + Pages** | 純靜態部署，免費自動 HTTPS |

**依賴套件（極簡，避免臃腫）：**
- `vite` — 建構工具
- `typescript` — 型別檢查
- （可選）`vitest` — 單元測試，專門測規則與 AI 正確性
- **不引入框架**（React/Vue）：象棋邏輯純前端即可，Vanilla TS + Canvas 最輕量、最好擴充。若日後要加多人線上對戰再考慮引入。

> 備選方案：若想完全零建置，可直接用「純 JavaScript + 原生 HTML」，把 JS 檔放根目錄即可部署。但可維護性與擴充性不如 TypeScript。

---

## 二、程式碼架構

採用**分層設計**：遊戲邏輯與畫面分離，方便測試與擴充。

```
Atomic35B/
├── index.html                 # 主頁面（Canvas + UI 面板容器）
├── vite.config.ts             # base 路徑等設定（部署關鍵）
├── tsconfig.json
├── package.json
└── src/
    ├── main.ts                 # 進入點：串接各模組
    ├── types.ts                # 共用型別定義
    │
    ├── core/                   # 【核心邏輯】與畫面無關，可單獨測試
    │   ├── Piece.ts            # 棋子實體
    │   ├── Board.ts            # 棋盤狀態模型
    │   ├── Rules.ts            # 規則：走法生成、將軍/將殺判定
    │   ├── MoveGenerator.ts    # 各棋子合法走法
    │   └── GameStatus.ts       # 勝負/和局狀態機
    │
    ├── ai/                     # 【AI 模組】
    │   ├── AIEngine.ts         # Minimax + Alpha-Beta 搜尋
    │   └── Evaluation.ts       # 估值函數（子力+位置）
    │
    ├── render/                 # 【繪製層】
    │   ├── BoardRenderer.ts    # Canvas 畫棋盤、棋子、高亮
    │   └── Assets.ts           # 圖案/顏色資源
    │
    ├── ui/                     # 【互動層】
    │   ├── UIController.ts     # 按鈕、選單、事件處理
    │   ├── MoveList.ts         # 棋譜列表顯示
    │   └── Notation.ts         # 中國象棋記譜法 (如 炮二平五)
    │
    ├── store/                  # 【儲存層】
    │   └── StorageManager.ts   # localStorage 讀寫設定與棋譜
    │
    └── game/                   # 【控制層】整合所有模組
        └── GameManager.ts      # 遊戲流程總控
```

---

## 三、類別設計（屬性與方法）

### `core/Piece.ts` — 棋子
| 屬性 | 型別 | 說明 |
|------|------|------|
| `type` | `'將'/'士'/'象'/'馬'/'車'/'炮'/'卒'` | 棋種類 |
| `side` | `'red'/'black'` | 紅/黑方 |
| `x, y` | `number` | 座標（0–8 / 0–9） |

**方法：** `getX()`, `getY()`, `isRed()`

---

### `core/Board.ts` — 棋盤模型
| 屬性 | 型別 | 說明 |
|------|------|------|
| `grid` | `(Piece|null)[][]` (9×10) | 棋盤格子 |
| `turn` | `'red'/'black'` | 目前回合 |
| `history` | `Move[]` | 走棋歷史 |
| `winner` | `'red'/'black'|null` | 勝負結果 |

**方法：**
- `getPiece(x,y): Piece|null` — 取得格子棋子
- `place(piece)`, `remove(x,y)` — 放置/移除
- `makeMove(move)` — 執行走棋（含吃子、換將）
- `undo(): Move` — 悔一步
- `isInCheck(side)` — 是否被將軍
- `getExposedGeneralSide()` — 兩將是否對面

---

### `core/Rules.ts` + `MoveGenerator.ts` — 規則與走法生成
**Rules（全局規則）：**
| 方法 | 說明 |
|------|------|
| `isValidMove(piece, from, to, board)` | 組合各棋子走法 + 不暴露己方將 |
| `isCheckmate(side, board)` | 將軍且無法解 |
| `isStalemate(side, board)` | 未被將軍但無合法走法 |
| `generalsFaceEachOther(board)` | 兩將不能對面（飛將規則） |

**MoveGenerator（各棋子局部走法）：**
| 方法 | 說明 |
|------|------|
| `getGeneralMoves()` | 九宮內一步，含不能對面 |
| `getAdvisorMoves()` | 九宮斜走一步 |
| `getElephantMoves()` | 田字、過河禁止、塞象眼 |
| `getHorseMoves()` | 日字、蹚馬腳 |
| `getRookMoves()` | 直橫任意格 |
| `getCannonMoves()` | 不走需攔子、走需跳一子 |
| `getSoldierMoves()` | 過河前只能前進，過河可左右 |

---

### `ai/AIEngine.ts` — AI 引擎
| 屬性 | 型別 | 說明 |
|------|------|------|
| `depth` | `number` | 搜尋深度（對應難度） |
| `side` | `'red'/'black'` | AI 操控方 |

**方法：**
- `getBestMove(board): Move` — 回最佳走法
- `minimax(depth, alpha, beta, maximizing)` — Alpha-Beta 剪枝搜尋
- `getAllLegalMoves(board)` — 生成所有合法走法（呼叫 Rules）

### `ai/Evaluation.ts` — 估值
| 說明 |
|------|
| 子力值（車9/炮4.5/馬3/士2/象2/卒1/將無價）+ 位置加分（過河卒、控中路等） |

**三種難度對應：**
| 難度 | 搜尋深度 | 策略 |
|------|------|------|
| 簡單 (Easy) | depth 1 | 加隨機性，偶犯錯 |
| 普通 (Medium) | depth 2–3 | 純 Alpha-Beta + 估值 |
| 困難 (Hard) | depth 3–4 | 加上靜止搜尋（quiescence）+ 更好估值 |

---

### `render/BoardRenderer.ts` — Canvas 繪製
| 屬性 | 型別 | 說明 |
|------|------|------|
| `canvas, ctx` | `HTMLCanvasElement/2DContext` | 畫布與上下文 |
| `highlightSquares` | `{x,y}[]` | 高亮格（可走位、將軍） |

**方法：** `drawBoard()`, `drawPieces()`, `highlightMoves(moves)`, `drawLastMove()`, `redraw()`

---

### `ui/UIController.ts` — 互動控制
| 屬性 | 說明 |
|------|------|
| `gameManager` | 參考遊戲總控 |
| `difficulty` | `'easy'/'medium'/'hard'` |
| `mode` | `'single'/'double'` |

**方法：** `onCellClick(x,y)`, `startNewGame()`, `toggleDifficulty()`, `showResult()`, `updateTurnIndicator()`

### `ui/MoveList.ts` — 棋譜列表
**方法：** `addMove(notation)`, `clear()`, `scrollToLast()`

### `ui/Notation.ts` — 記譜法
**方法：** `toXiangqiNotation(move)` → 如「炮二平五」「馬八進七」，並可 `parse()` 還原。

---

### `store/StorageManager.ts` — 儲存
| 方法 | 說明 |
|------|------|
| `saveSettings({difficulty, mode})` | 存設定 |
| `loadSettings()` | 讀設定 |
| `saveRecord(name, moves)` | 存棋譜 |
| `getRecords(): Record[]` | 列出歷史棋譜 |

---

### `game/GameManager.ts` — 總控（整合者）
| 屬性 | 說明 |
|------|------|
| `board`, `renderer`, `ai`, `ui` | 依賴各層物件 |
| `mode`, `difficulty` | 遊戲模式與難度 |

**方法：**
- `newGame(mode, difficulty)` — 開始新遊戲
- `playerMove(from, to)` — 玩家走棋（驗證規則）
- `triggerAiMove()` — 觸發 AI 思考並落子
- `undo(steps=1)` — 悔棋（單人可連悔兩步回到 AI 前）
- `isGameOver()`, `getMoveRecord()`

---

## 四、完整功能規劃

| 功能 | 說明 |
|------|------|
| **單人對戰（AI）** | 三種難度：簡單/普通/困難，可選先手（紅）或後手（黑） |
| **雙人對戰** | 同一機本地輪流對弈（紅黑交替） |
| **悔棋** | 單人模式悔兩步（回到 AI 走之前）；雙人模式悔一步 |
| **棋譜記錄** | 自動記錄每步，右側列表顯示，支援滾動回顧 |
| **棋譜導出/導入** | 輸出為文字檔（XQF/簡易記譜），可匯入重播 |
| **合法走法高亮** | 選中棋子後顯示可移動格 |
| **將軍提示** | 被將軍時高亮將/帥 |
| **勝負判定** | 將殺、超時或無合法走法時顯示結果 |
| **重新開始** | 一鍵重置棋盤 |
| **響應式畫面** | 手機/桌面自適應棋盤大小 |
| **音效（可選）** | 落子、吃子、勝負音效 |

---

## 五、執行計畫與步驟

### 階段 1：環境建置（0.5 天）
1. `npm create vite@latest` 建立 TS 專案
2. 依上方架構建立資料夾與 `types.ts`
3. 設定 `vite.config.ts` 的 `base`（部署路徑關鍵，見下方注意）

### 階段 2：核心邏輯（1–2 天）★最重要
4. 實作 `Piece`、`Board`
5. 實作 `MoveGenerator`（各棋子走法）
6. 實作 `Rules`（將軍/將殺/無效規則、飛將、塞象眼、蹚馬腳）
7. **用 vitest 寫單元測試**，確保規則正確（此為成敗關鍵）

### 階段 3：繪製與互動（1 天）
8. `BoardRenderer` Canvas 畫棋盤線條、九宮、棋子
9. `UIController` 點擊選子、移動、高亮合法位

### 階段 4：AI 引擎（1–2 天）
10. `Evaluation` 估值函數
11. `AIEngine` Minimax + Alpha-Beta
12. 綁定三種深度與隨機性參數

### 階段 5：進階功能（1 天）
13. `GameManager` 整合單人/雙人流程
14. 悔棋邏輯、`Notation` 記譜、`MoveList` 列表
15. `StorageManager` 存設定與棋譜

### 階段 6：打磨與部署（0.5 天）
16. 響應式調整、勝負畫面、音效
17. 本地 `npm run build` 驗證 `dist/` 輸出正常
18. **部署到 GitHub Pages**（見下方）

---

## 六、GitHub Pages 部署重點

```ts
// vite.config.ts — 關鍵：base 取決於頁面類型
export default defineConfig({
  base: '/Atomic35B/',   // 若是「專案頁」 user.github.io/專案名/
  // 若為「個人首頁」 user.github.io/ 則用 '/'
})
```

**部署步驟：**
1. 將專案推上 GitHub 新 Repo（命名 `Atomic35B`）
2. `Settings → Pages → Source: Deploy from a branch`
3. 分支選 `main`，資料夾選 `/ (root)` 或 `docs/`
4. 於 `package.json` 加部署指令（可選自動部署 CI）：
   ```yaml
   # .github/workflows/pages.yml — 每次 push 自動 build 並部署 dist/
   ```
5. 等待約 1–2 分鐘，即可透過 `https://<使用者>.github.io/Atomic35B/` 存取

---

## 七、關鍵注意事項

- **`base` 路徑**：專案頁必須加 `/專案名/`，否則圖片/JS 404。這是 Pages 部署最常踩的坑。
- **規則測試優先**：象棋規則複雜（飛將、蹚馬腳、塞象眼），務必先寫測試再擴充。
- **AI 效能**：Canvas + JS 在手機上 depth 4 可能卡，需做搜尋優化或降深度。
- **純前端限制**：GitHub Pages 無法做「線上多人實時對戰」；若日後需要，須後端（WebSocket），届时再引入 Node.js。

---

## 附錄：預估總工時

| 階段 | 工時 |
|------|------|
| 環境建置 | 0.5 天 |
| 核心邏輯 + 測試 | 1–2 天 |
| 繪製與互動 | 1 天 |
| AI 引擎 | 1–2 天 |
| 進階功能 | 1 天 |
| 打磨與部署 | 0.5 天 |
| **合計** | **約 5–7 天** |
