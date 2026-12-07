const AI = (() => {
  const VAL = { k: 10000, a: 200, e: 200, h: 420, r: 900, c: 460, p: 100 };
  const MATE = 100000;
  const LEVELS = {
    easy: { depth: 2, ms: 1500, noise: 60 },
    medium: { depth: 3, ms: 2500, noise: 0 },
    hard: { depth: 5, ms: 5000, noise: 0 },
  };

  function evaluate(b, side) {
    let score = 0;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = b[r][c];
        if (!p) continue;
        let v = VAL[p.t];
        if (p.t === 'p' && Rules.crossed(p.s, r)) v += 100;
        if (p.t === 'h' || p.t === 'c') v += (4 - Math.abs(c - 4)) * 6;
        score += p.s === side ? v : -v;
      }
    }
    return score;
  }

  function orderMoves(b, moves) {
    for (const m of moves) {
      const t = b[m.tr][m.tc];
      m.v = t ? VAL[t.t] : 0;
    }
    moves.sort((x, y) => y.v - x.v);
  }

  function negamax(b, side, depth, alpha, beta, ply, ctx) {
    if (ctx.abort) return 0;
    if (ctx.canAbort && (++ctx.nodes & 255) === 0 && Date.now() > ctx.deadline) {
      ctx.abort = true;
      return 0;
    }
    if (depth === 0) return evaluate(b, side);
    const moves = Rules.legalMoves(b, side);
    if (moves.length === 0) return -(MATE - ply);
    orderMoves(b, moves);
    let best = -Infinity;
    for (const m of moves) {
      const cap = Rules.doMove(b, m);
      const score = -negamax(b, Rules.opp(side), depth - 1, -beta, -alpha, ply + 1, ctx);
      Rules.undoMove(b, m, cap);
      if (score > best) best = score;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }

  function searchRoot(b, side, depth, ctx) {
    const moves = Rules.legalMoves(b, side);
    orderMoves(b, moves);
    const res = [];
    let alpha = -Infinity;
    for (const m of moves) {
      const cap = Rules.doMove(b, m);
      const score = -negamax(b, Rules.opp(side), depth - 1, -Infinity, -alpha, 1, ctx);
      Rules.undoMove(b, m, cap);
      if (ctx.abort) return null;
      res.push({ m, score });
      if (score > alpha) alpha = score;
    }
    res.sort((x, y) => y.score - x.score);
    ctx.canAbort = true;
    return res;
  }

  function chooseMove(board, side, level) {
    const cfg = LEVELS[level] || LEVELS.medium;
    const ctx = { nodes: 0, abort: false, canAbort: false, deadline: Date.now() + cfg.ms };
    let best = null;
    for (let d = 1; d <= cfg.depth; d++) {
      const res = searchRoot(board, side, d, ctx);
      if (!res) break;
      best = res;
    }
    if (!best) {
      const moves = Rules.legalMoves(board, side);
      return moves[0] || null;
    }
    const top = best[0].score;
    const pool = best.filter((x) => x.score >= top - cfg.noise);
    return pool[Math.floor(Math.random() * pool.length)].m;
  }

  return { chooseMove, evaluate };
})();
