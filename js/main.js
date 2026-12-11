// ============================================================
// 進入點（main.js）
// DOM 準備完成後初始化介面控制器。
// ============================================================
import { UIController } from './ui/UIController.js';

document.addEventListener('DOMContentLoaded', () => {
  const ui = new UIController();
  ui.init();

  // 暴露至 window，方便除錯與外部呼叫
  window.__xiangqi = { ui };
});
