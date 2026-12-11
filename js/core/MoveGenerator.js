// ============================================================
// 走法生成（MoveGenerator）——各棋子的「原始走法」
// 注意：這裡只產生幾何合法的走法，不含「不得讓己方將軍暴露」等全局規則，
//       全局合法性由 Rules.getLegalMoves 過濾。
// ============================================================
import { SIDE, RIVER_LINE } from '../constants.js';

export class MoveGenerator {
  static inBoard(x, y) {
    return x >= 0 && x < 9 && y >= 0 && y < 10;
  }

  /** 九宮範圍：紅方 y∈[7,9]、黑方 y∈[0,2]；列 x∈[3,5] */
  static inPalace(x, y, side) {
    return x >= 3 && x <= 5 && (
      (side === 'red' && y >= 7) ||
      (side === 'black' && y <= 2)
    );
  }

  /** 加入一筆走法（目的地不能是己方棋子）*/
  static addMove(moves, fromX, fromY, toX, toY, board, side) {
    const t = board.getPiece(toX, toY);
    if (t && t.side === side) return; // 不能吃己方
    moves.push({ from: { x: fromX, y: fromY }, to: { x: toX, y: toY } });
  }

  /** 直線滑行（車）：沿 dx,dy 方向直到遇到棋子 */
  static slide(board, x, y, dx, dy, side, moves) {
    let nx = x + dx, ny = y + dy;
    while (MoveGenerator.inBoard(nx, ny)) {
      const t = board.getPiece(nx, ny);
      if (!t) {
        moves.push({ from: { x: x, y: y }, to: { x: nx, y: ny } });
      } else {
        if (t.side !== side) moves.push({ from: { x: x, y: y }, to: { x: nx, y: ny } });
        break; // 撞到棋子停止
      }
      nx += dx; ny += dy;
    }
  }

  /* ---------------- 各棋子走法 ---------------- */

  static generalMoves(board, piece) {
    const moves = [];
    const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    for (const [dx, dy] of dirs) {
      const nx = piece.x + dx, ny = piece.y + dy;
      if (MoveGenerator.inBoard(nx, ny) && MoveGenerator.inPalace(nx, ny, piece.side)) {
        MoveGenerator.addMove(moves, piece.x, piece.y, nx, ny, board, piece.side);
      }
    }
    return moves;
  }

  static advisorMoves(board, piece) {
    const moves = [];
    const dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dx, dy] of dirs) {
      const nx = piece.x + dx, ny = piece.y + dy;
      if (MoveGenerator.inBoard(nx, ny) && MoveGenerator.inPalace(nx, ny, piece.side)) {
        MoveGenerator.addMove(moves, piece.x, piece.y, nx, ny, board, piece.side);
      }
    }
    return moves;
  }

  static elephantMoves(board, piece) {
    const moves = [];
    const dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dx, dy] of dirs) {
      const ex = piece.x + dx, ey = piece.y + dy;      // 象眼
      const nx = piece.x + dx * 2, ny = piece.y + dy * 2; // 目的地
      if (!MoveGenerator.inBoard(nx, ny)) continue;
      if (MoveGenerator.crossedRiver(nx, ny, piece.side)) continue; // 象不能過河
      if (board.getPiece(ex, ey)) continue;             // 塞象眼
      MoveGenerator.addMove(moves, piece.x, piece.y, nx, ny, board, piece.side);
    }
    return moves;
  }

  /** 判斷目的地是否已過河 */
  static crossedRiver(y, side) {
    if (side === 'red') return y <= RIVER_LINE;   // 紅方往 y 減小方向過河
    return y >= RIVER_LINE + 1;                    // 黑方往 y 增大方向過河
  }

  static horseMoves(board, piece) {
    const moves = [];
    // 八個方向：先走一步（判斷蹚馬腳）再跳日字
    const steps = [
      [0, -1, 1, 0], [0, 1, 1, 0], [-1, 0, 0, -1], [1, 0, 0, 1],
      [0, -1, -1, 0], [0, 1, -1, 0], [-1, 0, 0, -1], [1, 0, 0, 1],
    ];
    // 簡化：直接列 8 個落點與對應馬腳格
    const jumps = [
      { fx: 0, fy: -1, tx: 1, ty: -2 }, { fx: 0, fy: -1, tx: -1, ty: -2 },
      { fx: 0, fy: 1, tx: 1, ty: 2 }, { fx: 0, fy: 1, tx: -1, ty: 2 },
      { fx: -1, fy: 0, tx: -2, ty: -1 }, { fx: 1, fy: 0, tx: 2, ty: -1 },
      { fx: -1, fy: 0, tx: -2, ty: 1 }, { fx: 1, fy: 0, tx: 2, ty: 1 },
    ];
    for (const j of jumps) {
      const fx = piece.x + j.fx, fy = piece.y + j.fy; // 馬腳
      const tx = piece.x + j.tx, ty = piece.y + j.ty; // 落點
      if (!MoveGenerator.inBoard(tx, ty)) continue;
      if (board.getPiece(fx, fy)) continue;           // 蹚馬腳
      MoveGenerator.addMove(moves, piece.x, piece.y, tx, ty, board, piece.side);
    }
    return moves;
  }

  static rookMoves(board, piece) {
    const moves = [];
    MoveGenerator.slide(board, piece.x, piece.y, 0, -1, piece.side, moves);
    MoveGenerator.slide(board, piece.x, piece.y, 0, 1, piece.side, moves);
    MoveGenerator.slide(board, piece.x, piece.y, -1, 0, piece.side, moves);
    MoveGenerator.slide(board, piece.x, piece.y, 1, 0, piece.side, moves);
    return moves;
  }

  static cannonMoves(board, piece) {
    const moves = [];
    // 不吃子：與車相同（滑行直到遇到棋子，但不能落在其上）
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      let nx = piece.x + dx, ny = piece.y + dy;
      while (MoveGenerator.inBoard(nx, ny)) {
        const t = board.getPiece(nx, ny);
        if (!t) moves.push({ from: { x: piece.x, y: piece.y }, to: { x: nx, y: ny } });
        else break; // 遇到第一顆棋子即停止（不吃時不能越過）
        nx += dx; ny += dy;
      }
    }
    // 吃子：沿四方向跳過恰好一顆棋子（「炮台」），落在其後的敵子上
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      let nx = piece.x + dx, ny = piece.y + dy;
      while (MoveGenerator.inBoard(nx, ny)) {
        const t = board.getPiece(nx, ny);
        if (!t) { nx += dx; ny += dy; continue; } // 尋找炮台
        // 遇到第一顆棋子，再往前一格檢查是否為敵子
        const bx = nx + dx, by = ny + dy;
        if (!MoveGenerator.inBoard(bx, by)) break;
        const target = board.getPiece(bx, by);
        if (target && target.side !== piece.side) {
          moves.push({ from: { x: piece.x, y: piece.y }, to: { x: bx, y: by } });
        }
        break; // 炮只能跳一個
      }
    }
    return moves;
  }

  static pawnMoves(board, piece) {
    const moves = [];
    const crossed = MoveGenerator.crossedRiver(piece.y, piece.side);
    const forward = piece.side === 'red' ? -1 : 1; // 紅方前進 y-1，黑方 y+1
    // 前進
    MoveGenerator.addMove(moves, piece.x, piece.y, piece.x, piece.y + forward, board, piece.side);
    // 過河後可左右
    if (crossed) {
      MoveGenerator.addMove(moves, piece.x, piece.y, piece.x - 1, piece.y, board, piece.side);
      MoveGenerator.addMove(moves, piece.x, piece.y, piece.x + 1, piece.y, board, piece.side);
    }
    return moves;
  }

  /** 依棋子種類產生原始走法 */
  static getRawMoves(board, piece) {
    switch (piece.type) {
      case 'general': return MoveGenerator.generalMoves(board, piece);
      case 'advisor': return MoveGenerator.advisorMoves(board, piece);
      case 'elephant': return MoveGenerator.elephantMoves(board, piece);
      case 'horse': return MoveGenerator.horseMoves(board, piece);
      case 'rook': return MoveGenerator.rookMoves(board, piece);
      case 'cannon': return MoveGenerator.cannonMoves(board, piece);
      case 'pawn': return MoveGenerator.pawnMoves(board, piece);
      default: return [];
    }
  }

  /** 某一方所有棋子的原始走法 */
  static getAllRawMoves(board, side) {
    const moves = [];
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 9; x++) {
        const p = board.grid[y][x];
        if (p && p.side === side) {
          moves.push(...MoveGenerator.getRawMoves(board, p));
        }
      }
    }
    return moves;
  }
}
