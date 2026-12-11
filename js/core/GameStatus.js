// ============================================================
// 勝負與局態判定（GameStatus）
//   · checkMate     被將軍且無合法走法 => 輸
//   · stalemate (欠行) 未被將軍但無合法走法 => 和/判負（依規則多判負）
//   · continue       遊戲進行中
// ============================================================
import { SIDE } from '../constants.js';
import { Rules } from './Rules.js';

export class GameStatus {
  /**
   * @param {import('./Board.js').Board} board
   * @returns {{over:boolean, result:string|null, winner:string|null}}
   */
  static evaluate(board) {
    // 若任一將軍已被吃掉 => 遊戲立即結束
    const rg = board.findGeneral('red');
    const bg = board.findGeneral('black');
    if (!rg || !bg) {
      const winner = !rg ? SIDE.BLACK : SIDE.RED;
      return { over: true, result: 'checkmate', winner };
    }
    if (board.winner) {
      return { over: true, result: 'checkmate', winner: board.winner };
    }
    const side = board.turn;
    const legal = Rules.getLegalMoves(board, side);
    if (legal.length === 0) {
      if (Rules.isInCheck(board, side)) {
        // 被將軍且無路可走 => 殺將，另一方獲勝
        const winner = side === SIDE.RED ? SIDE.BLACK : SIDE.RED;
        return { over: true, result: 'checkmate', winner };
      }
      // 未被將軍但无任何合法走法 => 欠行（Xiangqi 中判為負）
      const loser = side;
      const winner = loser === SIDE.RED ? SIDE.BLACK : SIDE.RED;
      return { over: true, result: 'stalemate', winner };
    }
    return { over: false, result: null, winner: null };
  }

  /** 簡易文字描述 */
  static describe(result) {
    if (result === 'checkmate') return '將軍落敗';
    if (result === 'stalemate') return '欠行判負';
    return '';
  }
}
