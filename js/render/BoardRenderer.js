// ============================================================
// 棋盤繪製（BoardRenderer）——使用 HTML5 Canvas
// 方法：resize、draw（畫棋盤/棋子/高亮）、drawPiece
// 高亮狀態由 GameManager 在 redraw 前設定到 this.state
// ============================================================
import { COLORS, BOARD_WIDTH, BOARD_HEIGHT } from '../constants.js';
import { Assets } from './Assets.js';

export class BoardRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cell = 50;
    this.originX = 0;
    this.originY = 0;
    // 高亮狀態
    this.state = {
      selectedCell: null,       // {x,y} | null
      legalTargets: [],         // [{x,y}] 可走目的地
      lastRecord: null,         // {from,to} | null
      checkSide: null,          // 'red'|'black' 正被將軍
    };
  }

  /** 依容器大小重新計算棋盤尺寸 */
  resize(maxW, maxH) {
    const ratio = Assets.marginRatio;
    let cell = Math.min((maxW - 2 * ratio) / 8, (maxH - 2 * ratio) / 9);
    cell = Math.max(cell, 24);
    this.cell = cell;
    const m = cell * ratio;
    this.originX = m;
    this.originY = m;
    this.canvas.width = Math.round(8 * cell + 2 * m);
    this.canvas.height = Math.round(9 * cell + 2 * m);
    this.canvas.style.width = this.canvas.width + 'px';
    this.canvas.style.height = this.canvas.height + 'px';
    this.draw();
  }

  /** 座標轉換：格子交點 → 像素 */
  toPixel(x, y) {
    return { px: this.originX + x * this.cell, py: this.originY + y * this.cell };
  }

  /** 重畫整張棋盤 */
  draw() {
    const ctx = this.ctx;
    const cell = this.cell;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // 背景
    ctx.fillStyle = COLORS.boardBg;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.drawGrid(ctx, cell);
    this.drawPalaceDiagonals(ctx, cell);
    this.drawRiver(ctx, cell);
    this.drawPositionMarks(ctx, cell);

    // 最後一步高亮
    if (this.state.lastRecord) this.drawLastMove(ctx);
    // 合法走法底色（選中棋子的可移動格）
    if (this.state.selectedCell) this.drawTargetHighlights(ctx);
    // 將軍高亮
    if (this.state.checkSide) this.drawCheckHighlight(ctx);

    // 棋子
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      for (let x = 0; x < BOARD_WIDTH; x++) {
        const p = this._gridRef && this._gridRef[y] && this._gridRef[y][x];
        if (p) this.drawPiece(ctx, p, x, y);
      }
    }
    // 選中框
    if (this.state.selectedCell) this.drawSelectedBox(ctx, this.state.selectedCell);
  }

  /** 設定棋盤資料引用（避免每次傳入整張 board）*/
  setGrid(grid) {
    this._gridRef = grid;
  }

  drawGrid(ctx, cell) {
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 1;
    const m = this.originX;
    const W = 8 * cell, H = 9 * cell;

    // 橫線（10 條）
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      ctx.beginPath();
      ctx.moveTo(m, this.originY + y * cell);
      ctx.lineTo(m + W, this.originY + y * cell);
      ctx.stroke();
    }
    // 直線（9 條），但河界處的左右兩邊需補上外框
    for (let x = 0; x < BOARD_WIDTH; x++) {
      const px = m + x * cell;
      if (x === 0 || x === 8) {
        ctx.beginPath();
        ctx.moveTo(px, this.originY);
        ctx.lineTo(px, this.originY + H);
        ctx.stroke();
      } else {
        // 上半部
        ctx.beginPath();
        ctx.moveTo(px, this.originY);
        ctx.lineTo(px, this.originY + 4 * cell);
        ctx.stroke();
        // 下半部
        ctx.beginPath();
        ctx.moveTo(px, this.originY + 5 * cell);
        ctx.lineTo(px, this.originY + 9 * cell);
        ctx.stroke();
      }
    }
    // 外框加粗
    ctx.lineWidth = 2;
    ctx.strokeRect(m, this.originY, W, H);
  }

  drawPalaceDiagonals(ctx, cell) {
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 1;
    const blackTop = this.originY + 0 * cell;   // 黑宮左上
    const redTop = this.originY + 7 * cell;      // 紅宮左上
    const left = this.originX + 3 * cell;
    const right = this.originX + 5 * cell;
    // 黑宮（上）
    this.diagonal(ctx, left, blackTop, right, blackTop + cell);
    this.diagonal(ctx, right, blackTop, left, blackTop + cell);
    // 紅宮（下）
    this.diagonal(ctx, left, redTop, right, redTop + cell);
    this.diagonal(ctx, right, redTop, left, redTop + cell);
  }

  diagonal(ctx, x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  drawRiver(ctx, cell) {
    ctx.fillStyle = COLORS.line;
    ctx.font = `${cell * 0.55}px "Noto Serif TC", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cy = this.originY + 4.5 * cell;
    // 紅方在下，視角向上：左「楚河」右「漢界」
    ctx.fillText('楚河', this.originX + 2 * cell, cy);
    ctx.fillText('漢界', this.originX + 6 * cell, cy);
  }

  /** 兵/炮位置的角落標記 */
  drawPositionMarks(ctx, cell) {
    const m = this.originX;
    const markLen = cell * 0.12;
    const gap = cell * 0.06;
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 1;

    const markers = [
      // {x, y, skip}
      { x: 1, y: 2, skip: 'top' }, { x: 7, y: 2, skip: 'top' },       // 黑炮
      { x: 0, y: 3, skip: 'top' }, { x: 2, y: 3, skip: 'top' },
      { x: 4, y: 3, skip: 'top' }, { x: 6, y: 3, skip: 'top' },
      { x: 8, y: 3, skip: 'top' },
      { x: 1, y: 7, skip: 'bottom' }, { x: 7, y: 7, skip: 'bottom' }, // 紅炮
      { x: 0, y: 6, skip: 'bottom' }, { x: 2, y: 6, skip: 'bottom' },
      { x: 4, y: 6, skip: 'bottom' }, { x: 6, y: 6, skip: 'bottom' },
      { x: 8, y: 6, skip: 'bottom' },
    ];

    for (const mk of markers) {
      const base = this.toPixel(mk.x, mk.y);
      const px = base.px, py = base.py;
      const s = markLen, g = gap;
      const draw = (side) => {
        ctx.beginPath();
        if (side === 'left') {
          ctx.moveTo(px - g, py - g - s); ctx.lineTo(px - g, py - g); ctx.lineTo(px - g + s, py - g);
        } else if (side === 'right') {
          ctx.moveTo(px + g, py - g - s); ctx.lineTo(px + g, py - g); ctx.lineTo(px + g - s, py - g);
        } else if (side === 'top') {
          ctx.moveTo(px - g - s, py - g); ctx.lineTo(px - g, py - g); ctx.lineTo(px - g, py - g - s);
        } else { // bottom
          ctx.moveTo(px - g - s, py + g); ctx.lineTo(px - g, py + g); ctx.lineTo(px - g, py + g + s);
        }
        ctx.stroke();
      };
      if (mk.skip !== 'left') draw('left');
      if (mk.skip !== 'right') draw('right');
      if (mk.skip !== 'top') draw('top');
      if (mk.skip !== 'bottom') draw('bottom');
    }
  }

  drawLastMove(ctx) {
    const rec = this.state.lastRecord;
    for (const key of ['from', 'to']) {
      const c = rec[key];
      const { px, py } = this.toPixel(c.x, c.y);
      ctx.fillStyle = COLORS.lastMove;
      ctx.fillRect(px - this.cell / 2, py - this.cell / 2, this.cell, this.cell);
    }
  }

  drawTargetHighlights(ctx) {
    const r = this.cell * Assets.pieceRadiusRatio;
    for (const t of this.state.legalTargets) {
      const { px, py } = this.toPixel(t.x, t.y);
      const target = this._gridRef && this._gridRef[t.y] && this._gridRef[t.y][t.x];
      if (target) {
        // 吃子：紅圈
        ctx.beginPath();
        ctx.strokeStyle = COLORS.captureRing;
        ctx.lineWidth = 3;
        ctx.arc(px, py, r + 3, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // 空格：綠點
        ctx.beginPath();
        ctx.fillStyle = COLORS.moveDot;
        ctx.arc(px, py, r * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawCheckHighlight(ctx) {
    const gen = this._gridRef
      ? this._findGeneralOnGrid(this._gridRef, this.state.checkSide)
      : null;
    if (!gen) return;
    const { px, py } = this.toPixel(gen.x, gen.y);
    const r = this.cell * Assets.pieceRadiusRatio;
    ctx.beginPath();
    ctx.fillStyle = COLORS.check;
    ctx.arc(px, py, r + 6, 0, Math.PI * 2);
    ctx.fill();
  }

  _findGeneralOnGrid(grid, side) {
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      for (let x = 0; x < BOARD_WIDTH; x++) {
        const p = grid[y][x];
        if (p && p.type === 'general' && p.side === side) return p;
      }
    }
    return null;
  }

  drawSelectedBox(ctx, cell) {
    const { px, py } = this.toPixel(cell.x, cell.y);
    ctx.strokeStyle = COLORS.select;
    ctx.lineWidth = 3;
    ctx.strokeRect(px - this.cell / 2 + 2, py - this.cell / 2 + 2, this.cell - 4, this.cell - 4);
  }

  drawPiece(ctx, piece, gx, gy) {
    const { px, py } = this.toPixel(gx, gy);
    const r = this.cell * Assets.pieceRadiusRatio;
    const isRed = piece.side === 'red';

    // 棋子底色（微圓環質感）
    ctx.beginPath();
    ctx.fillStyle = '#f7ecd0';
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();

    // 外框
    ctx.lineWidth = 2;
    ctx.strokeStyle = isRed ? COLORS.red : COLORS.black;
    ctx.stroke();

    // 雙圈內框（傳統棋子效果）
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(px, py, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    // 文字
    ctx.fillStyle = isRed ? COLORS.red : COLORS.black;
    ctx.font = `bold ${r * Assets.fontRatio / 0.42}px "Noto Serif TC", "Songti SC", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(piece.label, px, py + r * 0.04);
  }
}
