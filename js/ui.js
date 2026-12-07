(() => {
  const KAI = '"DFKai-SB","BiauKai","標楷體","Kaiti TC","KaiTi","STKaiti",serif';
  const COLOR = { r: '#c62828', b: '#1b1b1b' };
  const HUMAN_ANIM_MS = 400;
  const AI_DELAY_MS = 800;
  const AI_ANIM_MS = 900;
  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const radio = (name) => document.querySelector(`input[name="${name}"]:checked`).value;

  const state = {
    mode: 'ai',
    level: 'medium',
    humanSide: 'r',
    flipPvp: true,
    game: null,
    selected: null,
    targets: [],
    last: null,
    thinking: false,
    anim: null,
  };
  let geom = { s: 40, m: 24, W: 368, H: 408 };

  const isFlipped = () => {
    if (state.anim) return state.anim.flip;
    return state.mode === 'ai' ? state.humanSide === 'b' : state.flipPvp && state.game.turn === 'b';
  };

  const show = (id) =>
    document.querySelectorAll('.screen').forEach((el) => el.classList.toggle('active', el.id === id));

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const byWidth = canvas.parentElement.clientWidth;
    const byHeight = (window.innerHeight - 130) * (9.2 / 10.2);
    const W = Math.max(280, Math.floor(Math.min(byWidth, byHeight)));
    const s = W / 9.2;
    const m = s * 0.6;
    const H = s * 10.2;
    geom = { s, m, W, H };
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawPiece(x, y, p) {
    const { s } = geom;
    const color = COLOR[p.s];
    const rad = s * 0.44;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fillStyle = '#fbf3dc';
    ctx.fill();
    ctx.lineWidth = s * 0.06;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, rad * 0.82, 0, Math.PI * 2);
    ctx.lineWidth = s * 0.02;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = `bold ${s * 0.5}px ${KAI}`;
    ctx.fillText(Rules.NAMES[p.s][p.t], x, y + s * 0.03);
  }

  function drawBoard() {
    const { s, m, W, H } = geom;
    const flip = isFlipped();
    const X = (dc) => m + dc * s;
    const Y = (dr) => m + dr * s;
    const toDisp = (r, c) => (flip ? [9 - r, 8 - c] : [r, c]);

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#e9c77f';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#5b3a1a';
    ctx.lineWidth = Math.max(1, s / 32);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let dr = 0; dr < 10; dr++) {
      ctx.moveTo(X(0), Y(dr));
      ctx.lineTo(X(8), Y(dr));
    }
    for (let dc = 0; dc < 9; dc++) {
      if (dc === 0 || dc === 8) {
        ctx.moveTo(X(dc), Y(0));
        ctx.lineTo(X(dc), Y(9));
      } else {
        ctx.moveTo(X(dc), Y(0));
        ctx.lineTo(X(dc), Y(4));
        ctx.moveTo(X(dc), Y(5));
        ctx.lineTo(X(dc), Y(9));
      }
    }
    for (const top of [0, 7]) {
      ctx.moveTo(X(3), Y(top));
      ctx.lineTo(X(5), Y(top + 2));
      ctx.moveTo(X(5), Y(top));
      ctx.lineTo(X(3), Y(top + 2));
    }
    ctx.stroke();

    ctx.fillStyle = '#5b3a1a';
    ctx.font = `${s * 0.6}px ${KAI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('楚 河', X(2), Y(4.5));
    ctx.fillText('漢 界', X(6), Y(4.5));

    const fillCell = (r, c, color) => {
      const [dr, dc] = toDisp(r, c);
      ctx.fillStyle = color;
      ctx.fillRect(X(dc) - s / 2, Y(dr) - s / 2, s, s);
    };
    if (state.last) {
      fillCell(state.last[0], state.last[1], 'rgba(255,200,0,0.35)');
      fillCell(state.last[2], state.last[3], 'rgba(255,200,0,0.35)');
    }
    if (state.selected) fillCell(state.selected[0], state.selected[1], 'rgba(46,125,50,0.35)');

    const b = state.game.board;
    const anim = state.anim;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = b[r][c];
        if (!p) continue;
        if (anim && r === anim.m.tr && c === anim.m.tc) continue;
        const [dr, dc] = toDisp(r, c);
        drawPiece(X(dc), Y(dr), p);
      }
    }
    if (anim) {
      const t = Math.min(1, (performance.now() - anim.start) / anim.dur);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const [tdr, tdc] = toDisp(anim.m.tr, anim.m.tc);
      if (anim.cap) drawPiece(X(tdc), Y(tdr), anim.cap);
      const [fdr, fdc] = toDisp(anim.m.fr, anim.m.fc);
      const x = X(fdc + (tdc - fdc) * e);
      const y = Y(fdr + (tdr - fdr) * e);
      drawPiece(x, y, anim.piece);
    }

    for (const [tr, tc] of state.targets) {
      const [dr, dc] = toDisp(tr, tc);
      ctx.beginPath();
      if (b[tr][tc]) {
        ctx.arc(X(dc), Y(dr), s * 0.47, 0, Math.PI * 2);
        ctx.lineWidth = s * 0.07;
        ctx.strokeStyle = 'rgba(46,125,50,0.9)';
        ctx.stroke();
      } else {
        ctx.arc(X(dc), Y(dr), s * 0.14, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(46,125,50,0.8)';
        ctx.fill();
      }
    }
  }

  function statusText() {
    const g = state.game;
    if (g.result) {
      const winner = g.result.winner === 'r' ? '紅方' : '黑方';
      const why = g.result.reason === 'checkmate' ? '將死' : '無子可動（困斃）';
      return `${winner}獲勝（${why}）`;
    }
    if (state.thinking) return '電腦思考中…';
    const side = g.turn === 'r' ? '紅方' : '黑方';
    const check = Rules.inCheck(g.board, g.turn);
    return `${side}走棋${check ? '（被將軍！）' : ''}`;
  }

  function renderMoves() {
    const ol = $('moves');
    ol.innerHTML = '';
    const h = state.game.history;
    for (let i = 0; i < h.length; i += 2) {
      const li = document.createElement('li');
      const no = document.createElement('span');
      no.className = 'no';
      no.textContent = `${i / 2 + 1}.`;
      const red = document.createElement('span');
      red.textContent = h[i].notation;
      const black = document.createElement('span');
      black.textContent = h[i + 1] ? h[i + 1].notation : '';
      li.append(no, red, black);
      ol.append(li);
    }
    ol.scrollTop = ol.scrollHeight;
  }

  function update() {
    drawBoard();
    $('status').textContent = statusText();
    renderMoves();
  }

  function makeMove(m, dur) {
    const g = state.game;
    const flip = isFlipped();
    const piece = g.board[m.fr][m.fc];
    const cap = g.board[m.tr][m.tc];
    Rules.applyMove(g, m);
    state.last = [m.fr, m.fc, m.tr, m.tc];
    state.selected = null;
    state.targets = [];
    state.anim = { m, piece, cap, flip, start: performance.now(), dur };
    update();
    const step = () => {
      if (state.game !== g) return;
      if (performance.now() - state.anim.start < dur) {
        drawBoard();
        requestAnimationFrame(step);
        return;
      }
      state.anim = null;
      update();
      if (!g.result && state.mode === 'ai' && g.turn !== state.humanSide) aiTurn();
    };
    requestAnimationFrame(step);
  }

  function aiTurn() {
    const g = state.game;
    state.thinking = true;
    update();
    setTimeout(() => {
      if (state.game !== g || g.result) return;
      const m = AI.chooseMove(g.board, g.turn, state.level);
      state.thinking = false;
      if (m) makeMove(m, AI_ANIM_MS);
      else update();
    }, AI_DELAY_MS);
  }

  function onSquare(r, c) {
    const g = state.game;
    if (!g || g.result || state.thinking || state.anim) return;
    if (state.mode === 'ai' && g.turn !== state.humanSide) return;

    const target = state.targets.find(([tr, tc]) => tr === r && tc === c);
    if (state.selected && target) {
      makeMove({ fr: state.selected[0], fc: state.selected[1], tr: r, tc: c }, HUMAN_ANIM_MS);
      return;
    }
    const p = g.board[r][c];
    if (p && p.s === g.turn) {
      state.selected = [r, c];
      state.targets = Rules.legalMoves(g.board, g.turn)
        .filter((m) => m.fr === r && m.fc === c)
        .map((m) => [m.tr, m.tc]);
    } else {
      state.selected = null;
      state.targets = [];
    }
    update();
  }

  function start() {
    state.mode = radio('mode');
    state.level = radio('level');
    state.humanSide = radio('side');
    state.flipPvp = $('flip-pvp').checked;
    state.game = Rules.createGame();
    state.selected = null;
    state.targets = [];
    state.last = null;
    state.thinking = false;
    state.anim = null;
    show('game');
    resize();
    update();
    if (state.mode === 'ai' && state.humanSide === 'b') aiTurn();
  }

  function syncMenu() {
    const mode = radio('mode');
    $('ai-options').hidden = mode !== 'ai';
    $('side-options').hidden = mode !== 'ai';
    $('pvp-options').hidden = mode !== 'pvp';
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!state.game) return;
    const rect = canvas.getBoundingClientRect();
    const dc = Math.round((e.clientX - rect.left - geom.m) / geom.s);
    const dr = Math.round((e.clientY - rect.top - geom.m) / geom.s);
    if (dc < 0 || dc > 8 || dr < 0 || dr > 9) return;
    const f = isFlipped();
    onSquare(f ? 9 - dr : dr, f ? 8 - dc : dc);
  });

  document.querySelectorAll('input[name="mode"]').forEach((el) => el.addEventListener('change', syncMenu));
  $('start-btn').addEventListener('click', start);
  $('restart-btn').addEventListener('click', start);
  $('back-btn').addEventListener('click', () => {
    state.game = null;
    show('menu');
  });
  window.addEventListener('resize', () => {
    if ($('game').classList.contains('active')) {
      resize();
      drawBoard();
    }
  });

  syncMenu();
  show('menu');
})();
