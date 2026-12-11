// ============================================================
// 棋盤模型（Board）
// 屬性：grid(9×10)、回合 turn、歷史 history、勝負 winner
// 方法：重置、取子、落子、悔棋、複製、尋找將/帥
// ============================================================
import { SIDE, BOARD_WIDTH, BOARD_HEIGHT } from '../constants.js';
import { Piece } from './Piece.js';

/** 初始擺盤設定（相對座標）*/
function buildInitialGrid() {
  const grid = Array.from({ length: BOARD_HEIGHT }, () => Array(BOARD_WIDTH).fill(null));

  const back = ['rook', 'horse', 'elephant', 'advisor', 'general', 'advisor', 'elephant', 'horse', 'rook'];

  // 黑方（上方，y=0）
  for (let x = 0; x < BOARD_WIDTH; x++) grid[0][x] = new Piece(back[x], SIDE.BLACK, x, 0);
  grid[2][1] = new Piece('cannon', SIDE.BLACK, 1, 2);
  grid[2][7] = new Piece('cannon', SIDE.BLACK, 7, 2);
  for (const x of [0, 2, 4, 6, 8]) grid[3][x] = new Piece('pawn', SIDE.BLACK, x, 3);

  // 紅方（下方，y=9）
  for (let x = 0; x < BOARD_WIDTH; x++) grid[9][x] = new Piece(back[x], SIDE.RED, x, 9);
  grid[7][1] = new Piece('cannon', SIDE.RED, 1, 7);
  grid[7][7] = new Piece('cannon', SIDE.RED, 7, 7);
  for (const x of [0, 2, 4, 6, 8]) grid[6][x] = new Piece('pawn', SIDE.RED, x, 6);

  return grid;
}

export class Board {
  constructor() {
    this.grid = buildInitialGrid();
    this.turn = SIDE.RED;
    this.history = [];   // Move[]，供悔棋使用
    this.winner = null;  // 'red' | 'black' | null
    this.moveCount = 0;
  }

  /** 重置為初始狀態（原地重建 grid，保留陣列引用供 renderer 使用）*/
  reset() {
    const g = buildInitialGrid();
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      for (let x = 0; x < BOARD_WIDTH; x++) {
        this.grid[y][x] = g[y][x];
      }
    }
    this.turn = SIDE.RED;
    this.history = [];
    this.winner = null;
    this.moveCount = 0;
  }

  /* ---------------- 座標輔助 ---------------- */
  inBoard(x, y) {
    return x >= 0 && x < BOARD_WIDTH && y >= 0 && y < BOARD_HEIGHT;
  }

  getPiece(x, y) {
    return this.inBoard(x, y) ? this.grid[y][x] : null;
  }

  /* ---------------- 尋找將/帥 ---------------- */
  findGeneral(side) {
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      for (let x = 0; x < BOARD_WIDTH; x++) {
        const p = this.grid[y][x];
        if (p && p.type === 'general' && p.side === side) return p;
      }
    }
    return null;
  }

  /* ---------------- 落子 / 悔棋 ---------------- */

  /**
   * 執行一次走棋（僅移動棋子與吃子，不更新 history）
   * 預設翻轉回合；makeMove 自行管理回合，故傳入 false。
   * 供 AI 搜尋使用。回傳被吃掉的棋子。
   */
  applyMoveRaw(move, flipTurn = true) {
    const { from, to } = move;
    const piece = this.grid[from.y][from.x];
    if (!piece) return null;
    const captured = this.grid[to.y][to.x];
    this.grid[to.y][to.x] = piece;
    piece.x = to.x;
    piece.y = to.y;
    this.grid[from.y][from.x] = null;
    if (flipTurn) {
      this.turn = this.turn === SIDE.RED ? SIDE.BLACK : SIDE.RED;
    }
    return captured;
  }

  /**
   * 合法落子：更新 history、回合，回傳記錄 Move。
   * @param {number} x2,y2 目的地
   */
  makeMove(piece, fromX, fromY, toX, toY) {
    const captured = this.applyMoveRaw({ from: { x: fromX, y: fromY }, to: { x: toX, y: toY } }, false);
    const record = {
      pieceType: piece.type,
      pieceSide: piece.side,
      from: { x: fromX, y: fromY },
      to: { x: toX, y: toY },
      captured: captured ? { type: captured.type, side: captured.side } : null,
    };
    this.history.push(record);
    this.turn = this.turn === SIDE.RED ? SIDE.BLACK : SIDE.RED;
    this.moveCount++;
    return record;
  }

  /** 悔一步：回推最近一次走棋。回傳被回推的記錄，無則 null。*/
  undo() {
    const m = this.history.pop();
    if (!m) return null;
    const piece = this.grid[m.to.y][m.to.x];
    // 把移動的棋子放回原位
    piece.x = m.from.x;
    piece.y = m.from.y;
    this.grid[m.from.y][m.from.x] = piece;
    // 還原被吃子（若有的話，原本就在目的地）
    if (m.captured) {
      this.grid[m.to.y][m.to.x] = new Piece(m.captured.type, m.captured.side, m.to.x, m.to.y);
    } else {
      this.grid[m.to.y][m.to.x] = null;
    }
    // 還原回合：回到「該棋子移動之前」的回合（即移動方自己）
    this.turn = m.pieceSide;
    return m;
  }

  /** 悔 n 步 */
  undoSteps(n) {
    const undone = [];
    for (let i = 0; i < n; i++) {
      const m = this.undo();
      if (!m) break;
      undone.push(m);
    }
    return undone;
  }

  /* ---------------- 複製（AI 用）---------------- */
  clone() {
    const b = new Board();
    b.grid = this.grid.map((row) => row.map((p) => (p ? p.clone() : null)));
    b.turn = this.turn;
    b.moveCount = this.moveCount;
    b.winner = this.winner;
    return b;
  }

  toString() {
    const rows = [];
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      rows.push(this.grid[y].map((p) => (p ? p.label : '.')).join(' '));
    }
    return rows.join('\n');
  }
}
