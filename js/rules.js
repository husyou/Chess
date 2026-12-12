const Rules = (() => {
  const ROWS = 10;
  const COLS = 9;
  const NAMES = {
    r: { k: '帥', a: '仕', e: '相', h: '傌', r: '俥', c: '炮', p: '兵' },
    b: { k: '將', a: '士', e: '象', h: '馬', r: '車', c: '砲', p: '卒' },
  };
  const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const HORSE = [[-2, -1], [-2, 1], [2, -1], [2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2]];

  const opp = (s) => (s === 'r' ? 'b' : 'r');
  const inBoard = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;
  const inPalace = (s, r, c) => c >= 3 && c <= 5 && (s === 'r' ? r >= 7 : r <= 2);
  const ownHalf = (s, r) => (s === 'r' ? r >= 5 : r <= 4);
  const crossed = (s, r) => !ownHalf(s, r);
  const fwd = (s) => (s === 'r' ? -1 : 1);

  function initial() {
    const b = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    const back = ['r', 'h', 'e', 'a', 'k', 'a', 'e', 'h', 'r'];
    for (let c = 0; c < COLS; c++) {
      b[0][c] = { t: back[c], s: 'b' };
      b[9][c] = { t: back[c], s: 'r' };
      if (c % 2 === 0) {
        b[3][c] = { t: 'p', s: 'b' };
        b[6][c] = { t: 'p', s: 'r' };
      }
    }
    b[2][1] = { t: 'c', s: 'b' };
    b[2][7] = { t: 'c', s: 'b' };
    b[7][1] = { t: 'c', s: 'r' };
    b[7][7] = { t: 'c', s: 'r' };
    return b;
  }

  function pseudoMoves(b, r, c) {
    const p = b[r][c];
    if (!p) return [];
    const { t, s } = p;
    const out = [];
    const tryAdd = (tr, tc) => {
      if (!inBoard(tr, tc)) return;
      const q = b[tr][tc];
      if (!q || q.s !== s) out.push([tr, tc]);
    };
    switch (t) {
      case 'k':
        for (const [dr, dc] of ORTHO) if (inPalace(s, r + dr, c + dc)) tryAdd(r + dr, c + dc);
        break;
      case 'a':
        for (const [dr, dc] of DIAG) if (inPalace(s, r + dr, c + dc)) tryAdd(r + dr, c + dc);
        break;
      case 'e':
        for (const [dr, dc] of DIAG) {
          const tr = r + 2 * dr;
          const tc = c + 2 * dc;
          if (inBoard(tr, tc) && ownHalf(s, tr) && !b[r + dr][c + dc]) tryAdd(tr, tc);
        }
        break;
      case 'h':
        for (const [dr, dc] of HORSE) {
          const tr = r + dr;
          const tc = c + dc;
          if (!inBoard(tr, tc)) continue;
          const lr = Math.abs(dr) === 2 ? r + Math.sign(dr) : r;
          const lc = Math.abs(dc) === 2 ? c + Math.sign(dc) : c;
          if (!b[lr][lc]) tryAdd(tr, tc);
        }
        break;
      case 'r':
        for (const [dr, dc] of ORTHO) {
          let tr = r + dr;
          let tc = c + dc;
          while (inBoard(tr, tc)) {
            const q = b[tr][tc];
            if (!q) out.push([tr, tc]);
            else {
              if (q.s !== s) out.push([tr, tc]);
              break;
            }
            tr += dr;
            tc += dc;
          }
        }
        break;
      case 'c':
        for (const [dr, dc] of ORTHO) {
          let tr = r + dr;
          let tc = c + dc;
          while (inBoard(tr, tc) && !b[tr][tc]) {
            out.push([tr, tc]);
            tr += dr;
            tc += dc;
          }
          if (!inBoard(tr, tc)) continue;
          tr += dr;
          tc += dc;
          while (inBoard(tr, tc) && !b[tr][tc]) {
            tr += dr;
            tc += dc;
          }
          if (inBoard(tr, tc) && b[tr][tc].s !== s) out.push([tr, tc]);
        }
        break;
      case 'p':
        tryAdd(r + fwd(s), c);
        if (crossed(s, r)) {
          tryAdd(r, c - 1);
          tryAdd(r, c + 1);
        }
        break;
    }
    return out;
  }

  function isAttacked(b, r, c, by) {
    const at = (tr, tc, t) => inBoard(tr, tc) && !!b[tr][tc] && b[tr][tc].s === by && b[tr][tc].t === t;
    if (at(r - fwd(by), c, 'p')) return true;
    if (crossed(by, r) && (at(r, c - 1, 'p') || at(r, c + 1, 'p'))) return true;
    for (const [dr, dc] of HORSE) {
      const hr = r + dr;
      const hc = c + dc;
      if (!at(hr, hc, 'h')) continue;
      const lr = hr - (Math.abs(dr) === 2 ? Math.sign(dr) : 0);
      const lc = hc - (Math.abs(dc) === 2 ? Math.sign(dc) : 0);
      if (!b[lr][lc]) return true;
    }
    for (const [dr, dc] of DIAG) {
      if (at(r + 2 * dr, c + 2 * dc, 'e') && ownHalf(by, r) && !b[r + dr][c + dc]) return true;
      if (at(r + dr, c + dc, 'a') && inPalace(by, r, c)) return true;
    }
    for (const [dr, dc] of ORTHO) {
      if (at(r + dr, c + dc, 'k') && inPalace(by, r, c)) return true;
    }
    for (const [dr, dc] of ORTHO) {
      let screen = false;
      let tr = r + dr;
      let tc = c + dc;
      while (inBoard(tr, tc)) {
        const q = b[tr][tc];
        if (q) {
          if (screen) {
            if (q.s === by && q.t === 'c') return true;
            break;
          }
          if (q.s === by && (q.t === 'r' || (q.t === 'k' && dc === 0))) return true;
          screen = true;
        }
        tr += dr;
        tc += dc;
      }
    }
    return false;
  }

  function findKing(b, s) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const q = b[r][c];
        if (q && q.t === 'k' && q.s === s) return [r, c];
      }
    }
    return null;
  }

  function inCheck(b, s) {
    const k = findKing(b, s);
    return !!k && isAttacked(b, k[0], k[1], opp(s));
  }

  function doMove(b, m) {
    const cap = b[m.tr][m.tc];
    b[m.tr][m.tc] = b[m.fr][m.fc];
    b[m.fr][m.fc] = null;
    return cap;
  }

  function undoMove(b, m, cap) {
    b[m.fr][m.fc] = b[m.tr][m.tc];
    b[m.tr][m.tc] = cap;
  }

  function legalMoves(b, s) {
    const moves = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const q = b[r][c];
        if (!q || q.s !== s) continue;
        for (const [tr, tc] of pseudoMoves(b, r, c)) {
          const m = { fr: r, fc: c, tr, tc };
          const cap = doMove(b, m);
          if (!inCheck(b, s)) moves.push(m);
          undoMove(b, m, cap);
        }
      }
    }
    return moves;
  }

  const colNum = (s, c) => (s === 'r' ? 9 - c : c + 1);
  const numStr = (s, n) => (s === 'r' ? CN[n] : String(n));

  function notate(b, m) {
    const { fr, fc, tr, tc } = m;
    const p = b[fr][fc];
    const s = p.s;
    const name = NAMES[s][p.t];
    const same = [];
    for (let r = 0; r < ROWS; r++) {
      const q = b[r][fc];
      if (q && q.t === p.t && q.s === s) same.push(r);
    }
    same.sort((x, y) => (s === 'r' ? x - y : y - x));
    const idx = same.indexOf(fr);
    let head;
    if (same.length === 2) head = (idx === 0 ? '前' : '後') + name;
    else if (same.length === 3) head = ['前', '中', '後'][idx] + name;
    else head = name + numStr(s, colNum(s, fc));

    const dr = tr - fr;
    let dir;
    if (dr === 0) dir = '平';
    else dir = dr * fwd(s) > 0 ? '進' : '退';
    const jumpsByColumn = p.t === 'h' || p.t === 'a' || p.t === 'e' || dr === 0;
    const tail = jumpsByColumn ? numStr(s, colNum(s, tc)) : numStr(s, Math.abs(dr));
    return head + dir + tail;
  }

  function createGame() {
    return { board: initial(), turn: 'r', history: [], result: null };
  }

  function applyMove(game, m) {
    const b = game.board;
    const mover = game.turn;
    const notation = notate(b, m);
    doMove(b, m);
    game.history.push({ m, notation });
    game.turn = opp(mover);
    if (legalMoves(b, game.turn).length === 0) {
      game.result = { winner: mover, reason: inCheck(b, game.turn) ? 'checkmate' : 'stalemate' };
    }
    return notation;
  }

  return {
    NAMES,
    opp,
    crossed,
    createGame,
    legalMoves,
    applyMove,
    inCheck,
    doMove,
    undoMove,
    notate,
    pseudoMoves,
    isAttacked,
  };
})();
