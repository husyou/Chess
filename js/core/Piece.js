// ============================================================
// 棋子實體（Piece）
// 屬性：種類、方色、座標
// ============================================================
import { PIECE_LABELS } from '../constants.js';

export class Piece {
  /**
   * @param {'general'|'advisor'|'elephant'|'horse'|'rook'|'cannon'|'pawn'} type
   * @param {'red'|'black'} side
   * @param {number} x  0-8
   * @param {number} y  0-9
   */
  constructor(type, side, x, y) {
    this.type = type;
    this.side = side;
    this.x = x;
    this.y = y;
  }

  /** 中文字符（帥/將…）*/
  get label() {
    return PIECE_LABELS[this.side][this.type];
  }

  isRed() { return this.side === 'red'; }
  isBlack() { return this.side === 'black'; }

  /** 深複製，供 AI 搜尋時使用 */
  clone() {
    return new Piece(this.type, this.side, this.x, this.y);
  }

  toString() {
    return `${this.label}@${this.x},${this.y}`;
  }
}
