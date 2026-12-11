// ============================================================
// 估值函數（Evaluation）
// 回正值 favors RED，負值 favors BLACK。
// 考量：子力值 + 簡單位置加成（過河卒、中路控點等）
// ============================================================
import { SIDE, PIECE_VALUE } from '../constants.js';

// 馬的中心性加分（3×3 權重表，相對於該方視角對稱放置較複雜，此處用簡化中央加成）
const HORSE_CENTER = 40;
const ROOK_OPEN = 20;      // 車在中路稍加分
const PAWN_ADVANCED = 30;  // 過河卒加分（越靠近九宮越多）
const CENTRAL_BONUS = 15;  // 控中路的將/士加分

/**
 * @param {import('../core/Board.js').Board} board
 * @returns {number} 紅方優勢程度（正=紅佳，負=黑佳）
 */
export function evaluate(board) {
  let score = 0;
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 9; x++) {
      const p = board.grid[y][x];
      if (!p) continue;
      const value = PIECE_VALUE[p.type] + positionBonus(p, x, y);
      score += p.side === SIDE.RED ? value : -value;
    }
  }
  return score;
}

/** 單棋子位置加成（對雙方以對稱方式計算，保持子力比較公平）*/
function positionBonus(piece, x, y) {
  switch (piece.type) {
    case 'pawn': {
      // 過河後越接近敵方九宮越有价值
      if (piece.side === SIDE.RED) {
        if (y <= 4) return 30 + (9 - y) * 8; // 紅方往下（y增大）逼近黑宮
      } else {
        if (y >= 5) return 30 + y * 8;       // 黑方往上逼近紅宮
      }
      return 0;
    }
    case 'horse': {
      const central = 4 - x;
      return Math.abs(central) <= 1 ? HORSE_CENTER : 0;
    }
    case 'rook':
      return x === 4 ? ROOK_OPEN : 0;
    case 'general':
      return x === 4 ? CENTRAL_BONUS : 0;
    default:
      return 0;
  }
}
