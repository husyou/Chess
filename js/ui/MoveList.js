// ============================================================
// 棋譜列表（MoveList）
// 以「回合對照」方式顯示記譜，並提供導出為文字檔功能。
// 方法：setMoves、clear、getNotationString、exportTxt
// ============================================================
import { toXiangqiNotation } from './Notation.js';

export class MoveList {
  /** @param {HTMLElement} container */
  constructor(container) {
    this.container = container;
    this.moves = []; // [{record, notation}]
  }

  /**
   * @param {Array<{record:object, notation?:string}>} records
   */
  setMoves(records) {
    this.moves = records.map((r) => ({
      record: r.record,
      notation: r.notation || toXiangqiNotation(r.record),
    }));
    this.render();
  }

  clear() {
    this.moves = [];
    this.container.innerHTML = '';
  }

  /** 取得完整記譜字符串（供導出）*/
  getNotationString() {
    return this.moves.map((m) => m.notation).join('  ');
  }

  render() {
    this.container.innerHTML = '';
    if (this.moves.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-hint';
      empty.textContent = '尚無走棋記錄';
      this.container.appendChild(empty);
      return;
    }
    // 每兩步（紅、黑）為一行
    for (let i = 0; i < this.moves.length; i += 2) {
      const row = document.createElement('div');
      row.className = 'move-row';
      const num = document.createElement('span');
      num.className = 'move-num';
      num.textContent = `${(i / 2) + 1}.`;
      row.appendChild(num);

      const red = document.createElement('span');
      red.className = 'move-cell move-red';
      red.textContent = this.moves[i].notation;
      row.appendChild(red);

      if (this.moves[i + 1]) {
        const black = document.createElement('span');
        black.className = 'move-cell move-black';
        black.textContent = this.moves[i + 1].notation;
        row.appendChild(black);
      }
      this.container.appendChild(row);
    }
    this.container.scrollTop = this.container.scrollHeight;
  }

  /** 下載為 .txt 檔案 */
  exportTxt(name = '棋譜') {
    const text = `${name}\n${this.getNotationString()}\n`;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
