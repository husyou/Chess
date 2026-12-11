import { defineConfig } from 'vite';

// base 設為相对路徑 './'，使產出檔案在「個人頁 user.github.io/」與「專案頁 user.github.io/專案名/」
// 兩種情境下都能正確解析 js/ 資源，避免 404。
export default defineConfig({
  base: './',
  server: {
    port: 5173,
    open: false,
  },
  build: {
    outDir: 'dist',
  },
});
