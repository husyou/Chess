// ============================================================
// 規則（Rules）——全局合法性判定
//   · 將軍偵測 isInCheck
//   · 兩將對面 generalsFaceEachOther
//   · 合法走法過濾 getLegalMoves（不得讓己方將軍暴露 / 不得對面）
// ============================================================
import { SIDE } from '../constants.js';
import { MoveGenerator } from './MoveGenerator.js';

export class Rules {
  /** 偵測 side 的將軍是否正被攻擊（即對方能否吃將）*/
  static isInCheck(board, side) {
    const gen = board.findGeneral(side);
    if (!gen) return true; // 將軍已被吃掉 => 已輸
    const enemy = side === SIDE.RED ? SIDE.BLACK : SIDE.RED;
    // 生成對方所有原始走法，看是否有目的地是己方將軍所在格
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 9; x++) {
        const p = board.grid[y][x];
        if (!p || p.side !== enemy) continue;
        const moves = MoveGenerator.getRawMoves(board, p);
        for (const m of moves) {
          if (m.to.x === gen.x && m.to.y === gen.y) return true;
        }
      }
    }
    return false;
  }

  /** 兩將是否在相同列且中間無棋子（飛將規則）*/
  static generalsFaceEachOther(board) {
    const rg = board.findGeneral('red');
    const bg = board.findGeneral('black');
    if (!rg || !bg || rg.x !== bg.x) return false;
    const minY = Math.min(rg.y, bg.y);
    const maxY = Math.max(rg.y, bg.y);
    for (let y = minY + 1; y < maxY; y++) {
      if (board.getPiece(rg.x, y)) return false; // 中間有子，未對面
    }
    return true;
  }

  /**
   * 產生 side 的所有「合法」走法（含全局規則過濾）
   */
  static getLegalMoves(board, side) {
    const raw = MoveGenerator.getAllRawMoves(board, side);
    const legal = [];
    for (const m of raw) {
      const snap = board.clone();
      snap.applyMoveRaw(m);
      if (Rules.isInCheck(snap, side)) continue;        // 走後不能讓自己被將軍
      if (Rules.generalsFaceEachOther(snap)) continue;  // 走後不得與敵將對面
      legal.push(m);
    }
    return legal;
  }

  /** 是否處於將軍狀態 */
  static isCheck(board, side) {
    return Rules.isInCheck(board, side);
  }
}
