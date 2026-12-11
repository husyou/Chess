// ============================================================
// AI 引擎（AIEngine）—— Minimax + Alpha-Beta 剪枝
// 三種難度對應不同搜尋深度與隨機性：
//   easy   : depth 1，高隨機性（常犯錯）
//   medium : depth 2，純 Alpha-Beta
//   hard   : depth 3，Alpha-Beta + 取子優先排序（較穩）
// ============================================================
import { SIDE, PIECE_VALUE } from '../constants.js';
import { Rules } from '../core/Rules.js';
import { MoveGenerator } from '../core/MoveGenerator.js';
import { evaluate } from './Evaluation.js';

const DIFFICULTY = {
  easy: { depth: 1, noise: 0.5 },   // 50% 機率直接亂走
  medium: { depth: 2, noise: 0 },
  hard: { depth: 3, noise: 0 },
};

export class AIEngine {
  /**
   * @param {'easy'|'medium'|'hard'} difficulty
   */
  constructor(difficulty = 'medium') {
    this.difficulty = difficulty;
    const cfg = DIFFICULTY[difficulty] || DIFFICULTY.medium;
    this.depth = cfg.depth;
    this.noise = cfg.noise;
  }

  /** 依難度建立新引擎 */
  static create(difficulty) {
    return new AIEngine(difficulty);
  }

  /**
   * 計算最佳走法
   * @param {import('../core/Board.js').Board} board
   * @param {'red'|'black'} aiSide
   * @returns {object|null} {from,to}
   */
  getBestMove(board, aiSide) {
    const legal = Rules.getLegalMoves(board, aiSide);
    if (legal.length === 0) return null;

    // 簡單難度：有一定機率直接亂走（模擬新手）
    if (this.noise > 0 && Math.random() < this.noise) {
      return legal[Math.floor(Math.random() * legal.length)];
    }

    const wantMaximize = aiSide === SIDE.RED;
    let bestMove = legal[0];
    let bestScore = wantMaximize ? -Infinity : Infinity;
    const scored = [];

    for (const m of legal) {
      const snap = board.clone();
      snap.applyMoveRaw(m);
      const score = this.minimax(snap, this.depth - 1, -Infinity, Infinity, !wantMaximize);
      scored.push({ move: m, score });
      if (wantMaximize) {
        if (score > bestScore) { bestScore = score; bestMove = m; }
      } else {
        if (score < bestScore) { bestScore = score; bestMove = m; }
      }
    }

    // 中等難度：前兩名內隨機，避免過於機械化
    if (this.difficulty === 'medium' && scored.length > 1) {
      const top = scored
        .sort((a, b) => (wantMaximize ? b.score - a.score : a.score - b.score))
        .slice(0, 2);
      const pick = top[Math.floor(Math.random() * top.length)];
      if (pick.score === bestScore) bestMove = pick.move;
    }

    return bestMove;
  }

  /**
   * Alpha-Beta 搜尋。maximizeRed=true 時為紅方決策（欲最大化分數）。
   */
  minimax(board, depth, alpha, beta, maximizeRed) {
    // 終止：某一方將軍已消失（被殺）或深度耗盡
    const redGen = board.findGeneral('red');
    const blackGen = board.findGeneral('black');
    if (!redGen || !blackGen) {
      return redGen && !blackGen ? 1e7 : -1e7; // 一方無將 => 勝負已分
    }
    if (depth === 0) {
      return evaluate(board);
    }

    const side = board.turn;
    const maximize = side === SIDE.RED;
    const wantMaximizeThisNode = maximize === maximizeRed;

    // 取子優先排序，提升剪枝效率
    const moves = MoveGenerator.getAllRawMoves(board, side)
      .filter((m) => this.isLegal(board, m))
      .sort((a, b) => {
        const va = board.getPiece(a.to.y, a.to.x);
        const vb = board.getPiece(b.to.y, b.to.x);
        return (vb ? PIECE_VALUE[vb.type] : 0) - (va ? PIECE_VALUE[va.type] : 0);
      });

    if (moves.length === 0) {
      // 無合法走法且未被將軍 => 欠行；被將軍 => 判負
      return Rules.isInCheck(board, side)
        ? (side === SIDE.RED ? -1e7 : 1e7)
        : 0;
    }

    if (wantMaximizeThisNode) {
      let best = -Infinity;
      for (const m of moves) {
        const snap = board.clone();
        snap.applyMoveRaw(m);
        const v = this.minimax(snap, depth - 1, alpha, beta, maximizeRed);
        if (v > best) best = v;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const m of moves) {
        const snap = board.clone();
        snap.applyMoveRaw(m);
        const v = this.minimax(snap, depth - 1, alpha, beta, maximizeRed);
        if (v < best) best = v;
        if (best < beta) beta = best;
        if (beta <= alpha) break;
      }
      return best;
    }
  }

  /** 局部合法性檢查（避免搜尋進入自將/對面狀態）*/
  isLegal(board, move) {
    const piece = board.getPiece(move.from.y, move.from.x);
    if (!piece) return false;
    const snap = board.clone();
    snap.applyMoveRaw(move);
    if (Rules.isInCheck(snap, piece.side)) return false;
    if (Rules.generalsFaceEachOther(snap)) return false;
    return true;
  }
}
