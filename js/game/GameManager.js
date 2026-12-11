// ============================================================
// 遊戲總控（GameManager）——整合所有模組的中樞
//   · 串接 board / renderer / ai / moveList / storage / sound
//   · 處理玩家點擊、AI 回合、悔棋、勝負判定、棋譜導入/重播
//
// 依賴注入：建構時傳入 renderer、moveList、storage、ui（回呼）
// ============================================================
import { SIDE } from '../constants.js';
import { Board } from '../core/Board.js';
import { Rules } from '../core/Rules.js';
import { GameStatus } from '../core/GameStatus.js';
import { AIEngine } from '../ai/AIEngine.js';
import { Sound } from '../utils/Sound.js';
import { toXiangqiNotation, findMoveByNotation } from '../ui/Notation.js';

export class GameManager {
  /**
   * @param {import('../render/BoardRenderer.js').BoardRenderer} renderer
   * @param {import('../ui/MoveList.js').MoveList} moveList
   * @param {import('../store/StorageManager.js').StorageManager} storage
   * @param {object} ui 提供回呼：setStatus、setAiThinking、showResult
   */
  constructor(renderer, moveList, storage, ui) {
    this.board = new Board();
    this.renderer = renderer;
    this.moveList = moveList;
    this.storage = storage;
    this.ui = ui;

    this.mode = 'single';          // 'single' | 'double'
    this.difficulty = 'medium';    // 'easy'|'medium'|'hard'
    this.playerColor = 'red';      // 單人時玩家方色
    this.aiSide = 'black';         // AI 操控方（與玩家相反）
    this.ai = null;

    this.selectedCell = null;
    this.legalTargets = [];
    this.lastRecord = null;
    this.aiThinking = false;
    this.soundEnabled = true;

    this.renderer.setGrid(this.board.grid);
  }

  /* ---------------- 設定 AI 與模式 ---------------- */
  get aiSideComputed() {
    return this.playerColor === SIDE.RED ? SIDE.BLACK : SIDE.RED;
  }

  applySettings(settings) {
    this.mode = settings.mode || 'single';
    this.difficulty = settings.difficulty || 'medium';
    this.playerColor = settings.playerColor || 'red';
    this.soundEnabled = settings.sound !== false;
    Sound.setEnabled(this.soundEnabled);
    this.aiSide = this.aiSideComputed;
    this.ai = AIEngine.create(this.difficulty);
  }

  /** 開始一場新遊戲 */
  newGame(settings) {
    if (settings) this.applySettings(settings);
    this.board.reset();
    this.selectedCell = null;
    this.legalTargets = [];
    this.lastRecord = null;
    this.aiThinking = false;
    this.renderer.state.selectedCell = null;
    this.renderer.state.legalTargets = [];
    this.renderer.state.lastRecord = null;
    this.renderer.state.checkSide = null;
    this.renderer.draw();
    this.moveList.clear();
    this.ui.setStatus(`紅方回合`, false);
    this.ui.setAiThinking(false);
    this.ui.showResult(null);
  }

  /* ---------------- 玩家互動 ---------------- */

  /** 點擊棋盤格子 (x,y) */
  handleCellClick(x, y) {
    if (this.aiThinking || this.board.winner) return;
    // 單人模式：輪到 AI 時（含等待 AI 思考的空檔）禁止玩家操作
    if (this.mode === 'single' && this.board.turn === this.aiSide) return;
    if (x < 0 || x > 8 || y < 0 || y > 9) return;

    const clicked = this.board.getPiece(y, x);

    // 已選中棋子時，嘗試走到點擊格（若為合法目的地）
    if (this.selectedCell) {
      const target = this.legalTargets.find((t) => t.x === x && t.y === y);
      if (target) {
        this.attemptMove(this.selectedCell.x, this.selectedCell.y, x, y);
        return;
      }
    }

    // 否則：點擊己方棋子則選中，否则取消選中
    if (clicked && clicked.side === this.board.turn) {
      this.selectPiece(x, y);
    } else {
      this.deselect();
    }
  }

  selectPiece(x, y) {
    const legal = Rules.getLegalMoves(this.board, this.board.turn);
    this.selectedCell = { x, y };
    this.legalTargets = legal.filter((m) => m.from.x === x && m.from.y === y).map((m) => m.to);
    this.renderer.state.selectedCell = this.selectedCell;
    this.renderer.state.legalTargets = this.legalTargets;
    this.renderer.draw();
  }

  deselect() {
    this.selectedCell = null;
    this.legalTargets = [];
    this.renderer.state.selectedCell = null;
    this.renderer.state.legalTargets = [];
    this.renderer.draw();
  }

  /** 嘗試執行一次走棋（回傳是否成功）*/
  attemptMove(fromX, fromY, toX, toY) {
    const legal = Rules.getLegalMoves(this.board, this.board.turn);
    const move = legal.find((m) =>
      m.from.x === fromX && m.from.y === fromY && m.to.x === toX && m.to.y === toY);
    if (!move) {
      this.deselect();
      return false;
    }
    this.executeRecord(move);
    return true;
  }

  /** 執行走棋並更新所有狀態 */
  executeRecord(move) {
    const piece = this.board.getPiece(move.from.y, move.from.x);
    const record = this.board.makeMove(piece, move.from.x, move.from.y, move.to.x, move.to.y);
    this.lastRecord = { from: record.from, to: record.to };

    // 音效
    Sound.play(record.captured ? 'capture' : 'move');

    // 更新畫面高亮
    this.renderer.state.lastRecord = this.lastRecord;
    this.selectedCell = null;
    this.legalTargets = [];
    this.renderer.state.selectedCell = null;
    this.renderer.state.legalTargets = [];
    this.renderer.state.checkSide = Rules.isInCheck(this.board, this.board.turn) ? this.board.turn : null;
    this.renderer.draw();

    // 更新棋譜列表
    this.updateMoveList();

    // 勝負判定
    const result = GameStatus.evaluate(this.board);
    if (result.over) {
      this.board.winner = result.winner;
      this.onGameOver(result);
      return;
    }

    // 單人模式：輪到 AI 時觸發 AI
    if (this.mode === 'single' && this.board.turn === this.aiSide) {
      setTimeout(() => this.aiMove(), 220);
    } else {
      this.ui.setStatus(this._turnText(), false);
    }
  }

  /* ---------------- AI ---------------- */
  aiMove() {
    if (this.board.winner) return;
    this.aiThinking = true;
    this.ui.setAiThinking(true);

    setTimeout(() => {
      const move = this.ai.getBestMove(this.board, this.board.turn);
      this.aiThinking = false;
      this.ui.setAiThinking(false);

      if (!move) {
        const result = GameStatus.evaluate(this.board);
        if (result.over) this.onGameOver(result);
        return;
      }
      this.executeRecord(move);
    }, 40);
  }

  /* ---------------- 悔棋 ---------------- */
  undo() {
    if (this.aiThinking || !this.board.history.length) return;
    // 單人：悔兩步（回到玩家回合）；雙人：悔一步
    const steps = this.mode === 'single' ? 2 : 1;
    this.board.undoSteps(steps);

    this.selectedCell = null;
    this.legalTargets = [];
    this.renderer.state.selectedCell = null;
    this.renderer.state.legalTargets = [];
    // 重繪「最後一步」高亮
    const last = this.board.history[this.board.history.length - 1];
    this.renderer.state.lastRecord = last ? { from: last.from, to: last.to } : null;
    this.renderer.state.checkSide = null;
    this.renderer.draw();

    // 還原勝負狀態
    const result = GameStatus.evaluate(this.board);
    if (!result.over) this.board.winner = null;

    this.updateMoveList();
    this.ui.setStatus(this._turnText(), false);
    this.ui.showResult(null);
  }

  /* ---------------- 棋譜導入 / 重播 ---------------- */

  /** 從記譜字符串還原棋局（空白或多個空格分隔）*/
  replayFromNotation(notationStr) {
    const tokens = String(notationStr).split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return false;

    // 重置棋盤但保留模式設定
    this.board.reset();
    this.selectedCell = null;
    this.legalTargets = [];
    this.aiThinking = false;
    this.renderer.state.selectedCell = null;
    this.renderer.state.legalTargets = [];
    this.renderer.state.checkSide = null;
    this.board.winner = null;

    let count = 0;
    for (const tok of tokens) {
      const move = findMoveByNotation(this.board, tok);
      if (!move) break;
      const piece = this.board.getPiece(move.from.y, move.from.x);
      this.board.makeMove(piece, move.from.x, move.from.y, move.to.x, move.to.y);
      this.lastRecord = { from: move.from, to: move.to };
      count++;
    }

    this.renderer.state.lastRecord = this.lastRecord;
    this.renderer.draw();
    this.updateMoveList();
    this.ui.setStatus(this._turnText(), false);
    return count > 0;
  }

  /** 儲存並導出當前棋譜 */
  exportCurrentRecord(resultLabel) {
    const name = `象棋棋譜_${new Date().toLocaleDateString('zh-TW')}`;
    const notation = this.moveList.getNotationString();
    this.storage.saveRecord(name, notation, resultLabel || '完成');
    this.moveList.exportTxt(name);
  }

  /* ---------------- 輔助方法 ---------------- */
  _turnText() {
    return this.board.turn === SIDE.RED ? '紅方回合' : '黑方回合';
  }

  updateMoveList() {
    const records = this.board.history.map((rec) => ({ record: rec }));
    this.moveList.setMoves(records);
  }

  onGameOver(result) {
    const winnerText = result.winner === SIDE.RED ? '紅方' : '黑方';
    const label = `${winnerText}獲勝（${GameStatus.describe(result.result)}）`;
    this.ui.setStatus(label, true);
    this.ui.showResult(label);
    Sound.play(result.winner === this.playerColor && this.mode === 'single' ? 'win' : 'lose');
    // 記錄並導出棋譜
    try {
      this.exportCurrentRecord(GameStatus.describe(result.result));
    } catch (e) { /* 忽略导出失敗 */ }
  }
}

// 供外部取得記譜轉換（重播等場景可能需要）
export { toXiangqiNotation };
