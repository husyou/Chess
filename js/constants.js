// ============================================================
// 常數與型別定義（全專案共用）
// ============================================================

/** 方色 */
export const SIDE = { RED: 'red', BLACK: 'black' };

/** 棋子種類 */
export const PIECE_TYPE = {
  GENERAL: 'general',   // 將/帥
  ADVISOR: 'advisor',   // 士/仕
  ELEPHANT: 'elephant', // 象/相
  HORSE: 'horse',       // 馬
  ROOK: 'rook',         // 車
  CANNON: 'cannon',     // 炮
  PAWN: 'pawn',         // 卒/兵
};

/** 棋盤尺寸（格子交點）：9 列 (x) × 10 行 (y) */
export const BOARD_WIDTH = 9;
export const BOARD_HEIGHT = 10;

/** 河界位置：紅方 y>=5 為己方，y<=4 為過河；黑方相反 */
export const RIVER_LINE = 4; // y=4 與 y=5 之間為河流

/** 棋子中文標籤（含顏色）*/
export const PIECE_LABELS = {
  red: {
    general: '帥', advisor: '仕', elephant: '相',
    horse: '馬', rook: '車', cannon: '炮', pawn: '兵',
  },
  black: {
    general: '將', advisor: '士', elephant: '象',
    horse: '馬', rook: '車', cannon: '炮', pawn: '卒',
  },
};

/** 各棋子子力值（用於 AI 估值）*/
export const PIECE_VALUE = {
  general: 10000,
  rook: 900,
  cannon: 450,
  horse: 350,
  advisor: 200,
  elephant: 200,
  pawn: 100,
};

/** 紅方記譜用中文數字 */
export const CHINESE_NUMERALS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/** 棋子繪製顏色 */
export const COLORS = {
  boardBg: '#e9c683',
  line: '#6b4a2b',
  red: '#c0122b',
  black: '#1c1c1c',
  select: '#ffd23f',
  moveDot: '#2fb670',
  captureRing: '#e0453d',
  lastMove: 'rgba(30,120,220,0.28)',
  check: 'rgba(224,69,61,0.45)',
  redText: '#c0122b',
  blackText: '#1c1c1c',
};
