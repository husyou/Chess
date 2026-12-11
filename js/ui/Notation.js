// ============================================================
// 記譜法（Notation）——中國象棋標準記譜
//   · toXiangqiNotation(record) → 「炮二平五」此類字符串
//   · findMoveByNotation(board, notation) → 還原出對應走法（供棋譜導入/重播）
//
// 規則：
//   - 每步皆含「棋子 + 源列號」
//   - 平動：源列 + 平 + 目標列
//   - 進/退且改變列：源列 + 進/退 + 目標列
//   - 進/退且直進（不改變列）：源列 + 進/退 + 步數
// ============================================================
import { SIDE, PIECE_LABELS, CHINESE_NUMERALS } from '../constants.js';
import { Rules } from '../core/Rules.js';

const RED_ONLY = new Set(['帥', '仕', '相', '兵']);
const BLACK_ONLY = new Set(['將', '士', '象', '卒']);
// 共用棋子（馬、車、炮）需兩方都嘗試

/** 中文數字轉阿拉伯數字（1-9）*/
function numeralToDigit(str) {
  for (let i = 1; i <= 9; i++) {
    if (str === CHINESE_NUMERALS[i]) return i;
  }
  const d = parseInt(str, 10);
  return isNaN(d) ? null : d;
}

/** 記譜标准化：把中文數字統一轉成阿拉伯數字以便比較 */
function normalizeNotation(notation) {
  let s = notation.trim();
  for (let i = 1; i <= 9; i++) {
    s = s.split(CHINESE_NUMERALS[i]).join(String(i));
  }
  return s;
}

/**
 * @param {{pieceType:string, pieceSide:string, from:{x,y}, to:{x,y}}} record
 */
export function toXiangqiNotation(record) {
  const side = record.pieceSide;
  const label = PIECE_LABELS[side][record.pieceType];
  const srcFile = side === SIDE.RED ? 9 - record.from.x : record.from.x + 1;
  const destFile = side === SIDE.RED ? 9 - record.to.x : record.to.x + 1;

  const dy = record.to.y - record.from.y;
  const straight = record.to.x === record.from.x; // 未改變列
  const dir = (side === SIDE.RED) ? (dy < 0 ? '進' : '退') : (dy > 0 ? '進' : '退');

  const srcStr = side === SIDE.RED ? CHINESE_NUMERALS[srcFile] : String(srcFile);

  if (straight) {
    return `${label}${srcStr}${dir}${Math.abs(dy)}`;
  }
  const destStr = side === SIDE.RED ? CHINESE_NUMERALS[destFile] : String(destFile);
  return `${label}${srcStr}${dir}${destStr}`;
}

/**
 * 依記譜字符串尋找合法走法。
 * @param {import('../core/Board.js').Board} board
 * @param {string} notation 例如「炮二平五」
 * @returns {{from:{x,y}, to:{x,y}}|null}
 */
export function findMoveByNotation(board, notation) {
  const target = normalizeNotation(notation);
  if (!target) return null;

  // 1. 判定方色
  const firstChar = notation.trim()[0];
  let sides = [];
  if (RED_ONLY.has(firstChar)) sides = [SIDE.RED];
  else if (BLACK_ONLY.has(firstChar)) sides = [SIDE.BLACK];
  else sides = [SIDE.RED, SIDE.BLACK]; // 共用棋子，兩方都試

  const normTarget = normalizeNotation(notation);

  for (const side of sides) {
    const legal = Rules.getLegalMoves(board, side);
    for (const m of legal) {
      const piece = board.getPiece(m.from.y, m.from.x);
      if (!piece || piece.side !== side) continue;
      const rec = { pieceType: piece.type, pieceSide: piece.side, from: m.from, to: m.to };
      if (normalizeNotation(toXiangqiNotation(rec)) === normTarget) {
        return { from: m.from, to: m.to };
      }
    }
  }
  return null;
}
