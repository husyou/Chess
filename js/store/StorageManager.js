// ============================================================
// 儲存管理（StorageManager）——使用 localStorage
//   · 設定：模式、難度、玩家方色、音效開關
//   · 棋譜記錄：多筆歷史棋譜
// ============================================================
const KEY_SETTINGS = 'xiangqi.settings';
const KEY_RECORDS = 'xiangqi.records';

export class StorageManager {
  /* ---------------- 設定 ---------------- */
  getDefaultSettings() {
    return {
      mode: 'single',          // 'single' | 'double'
      difficulty: 'medium',    // 'easy' | 'medium' | 'hard'
      playerColor: 'red',      // 單人時玩家方色
      sound: true,
    };
  }

  getSettings() {
    try {
      const raw = localStorage.getItem(KEY_SETTINGS);
      return Object.assign(this.getDefaultSettings(), raw ? JSON.parse(raw) : {});
    } catch (e) {
      return this.getDefaultSettings();
    }
  }

  saveSettings(settings) {
    try {
      localStorage.setItem(KEY_SETTINGS, JSON.stringify(settings));
    } catch (e) { /* 忽略儲存失敗 */ }
  }

  /* ---------------- 棋譜記錄 ---------------- */
  getRecords() {
    try {
      const raw = localStorage.getItem(KEY_RECORDS);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  saveRecord(name, notation, result) {
    const records = this.getRecords();
    records.unshift({
      name,
      notation,
      result: result || '完成',
      date: new Date().toISOString(),
    });
    // 只保留最近 20 筆
    if (records.length > 20) records.length = 20;
    try {
      localStorage.setItem(KEY_RECORDS, JSON.stringify(records));
    } catch (e) { /* 忽略 */ }
    return records;
  }

  clearRecords() {
    try { localStorage.removeItem(KEY_RECORDS); } catch (e) {}
  }
}
