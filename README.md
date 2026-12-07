# 中國象棋

純前端（HTML / CSS / JavaScript）的中國象棋，支援人機對戰（三種難度）與單機雙人對戰。
可部署到 GitHub Pages，也可直接以瀏覽器開啟 `index.html`。

## 功能

- 人機對戰：初級、中級、高級，可選執紅或執黑
- 單機雙人：可選擇輪到黑方時翻轉棋盤
- 完整規則：蹩馬腳、塞象眼、將帥不得照面、被將軍需解除、無子可動即判負
- 走子提示與上一步標示，中文棋譜列表

## 專案結構

```
index.html        頁面
css/style.css     樣式
js/rules.js       棋規、走法產生、中文記譜
js/ai.js          電腦搜尋（Minimax + Alpha-Beta，迭代加深）
js/ui.js          棋盤繪製與互動
```

## 本機執行

直接用瀏覽器開啟 `index.html` 即可。

## 部署到 GitHub Pages

1. 將專案推送到 GitHub 公開儲存庫
2. 進入 Settings → Pages，Source 選擇 `Deploy from a branch`，分支選 `main`，資料夾選 `/ (root)`
3. 儲存後即可透過 `https://<帳號>.github.io/<儲存庫>/` 存取

## 手機與電腦

- Windows：Edge 或 Chrome 開啟網址，可選擇「安裝為應用程式」
- Android：Chrome 開啟網址，選擇「加到主畫面」
