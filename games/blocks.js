(() => {
  const W = 10, H = 20;
  const SHAPES = {
    I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], O: [[1, 1], [1, 1]], T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]], Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]], J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]], L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
  };
  const COLORS = { I: '#5fd8d2', O: '#e0b34c', T: '#b58ae0', S: '#97C459', Z: '#e07a6a', J: '#6a9ee0', L: '#e0995a' };

  const empty = () => Array.from({ length: H }, () => Array(W).fill(null));
  function create(rng = Math.random) {
    const g = { rng, board: empty(), bag: [], score: 0, lines: 0, level: 1, over: false };
    g.next = pick(g); spawn(g);
    return g;
  }
  // All seven shapes come up once, in random order, before any repeats.
  function pick(g) { if (!g.bag.length) g.bag = GameKit.shuffle(Object.keys(SHAPES), g.rng); return g.bag.pop(); }
  function spawn(g) {
    const cells = SHAPES[g.next];
    g.piece = { type: g.next, cells, x: Math.floor((W - cells[0].length) / 2), y: g.next === 'I' ? -1 : 0 };
    g.next = pick(g);
    if (!fits(g, g.piece)) g.over = true;
  }
  const each = (p, fn) => p.cells.forEach((row, r) => row.forEach((v, c) => v && fn(p.x + c, p.y + r)));
  function fits(g, p) {
    let ok = true;
    each(p, (x, y) => { if (x < 0 || x >= W || y >= H || (y >= 0 && g.board[y][x])) ok = false; });
    return ok;
  }
  function move(g, dx, dy) {
    const p = { ...g.piece, x: g.piece.x + dx, y: g.piece.y + dy };
    if (g.over || !fits(g, p)) return false;
    g.piece = p;
    return true;
  }
  // Turns clockwise. Against a wall or the stack, it nudges the piece over if that makes room.
  function rotate(g) {
    if (g.over) return false;
    const old = g.piece.cells, cells = old[0].map((_, c) => old.map(row => row[c]).reverse());
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1]]) {
      const p = { ...g.piece, cells, x: g.piece.x + dx, y: g.piece.y + dy };
      if (fits(g, p)) { g.piece = p; return true; }
    }
    return false;
  }
  function lock(g) {
    let above = true; // the game ends when a whole piece locks above the board
    each(g.piece, (x, y) => { if (y >= 0) { above = false; g.board[y][x] = g.piece.type; } });
    const kept = g.board.filter(row => row.some(v => !v)), cleared = H - kept.length;
    g.board = [...empty().slice(0, cleared), ...kept];
    g.score += [0, 100, 300, 500, 800][cleared] * g.level;
    g.lines += cleared; g.level = 1 + Math.floor(g.lines / 10);
    if (above) g.over = true; else spawn(g);
  }
  function fall(g) { if (!g.over && !move(g, 0, 1)) lock(g); }
  function drop(g) { if (g.over) return; while (move(g, 0, 1)) g.score += 2; lock(g); }

  function mount(root) {
    const ui = GameKit.bar(root, [['score', 'score'], ['lines', 'lines'], ['level', 'level'], ['best', 'best']], [['pause', 'pause'], ['new', 'new game']]);
    ui.stage.innerHTML = `<div class="flex justify-center items-start gap-4">
        <canvas class="board board-tall" data-c="board" width="300" height="600" role="img" aria-label="Falling blocks board"></canvas>
        <div class="font-mono text-xs text-ink-500">next<canvas class="mt-2 block" data-c="next" width="96" height="96" style="width:72px" role="img" aria-label="Next piece"></canvas></div></div>
      <div class="pad md:hidden" aria-label="Move buttons">
        <button class="gbtn" data-a="left" aria-label="left">◀</button><button class="gbtn" data-a="turn" aria-label="rotate">↻</button><button class="gbtn" data-a="down" aria-label="down">▼</button><button class="gbtn" data-a="drop" aria-label="drop">⤓</button><button class="gbtn" data-a="right" aria-label="right">▶</button></div>`;
    const cv = ui.stage.querySelector('[data-c="board"]'), nx = ui.stage.querySelector('[data-c="next"]');
    const c = cv.getContext('2d'), n = nx.getContext('2d'), stops = [];
    let g, timer, state;
    const showBest = () => ui.stat('best', GameKit.best('blocks') ?? '–');
    function reset() { clearTimeout(timer); g = create(); state = 'ready'; draw(); showBest(); ui.msg('Any arrow key or button to start. Up turns, Space drops.'); ui.button('pause').textContent = 'pause'; }
    function loop() { clearTimeout(timer); timer = setTimeout(() => { fall(g); after(); }, Math.max(80, 800 - (g.level - 1) * 70)); }
    function after() {
      draw();
      if (!g.over) return loop();
      clearTimeout(timer); state = 'over'; stops.forEach(s => s());
      GameKit.best('blocks', g.score, (a, b) => a > b); showBest();
      ui.msg(`Game over at ${g.score}. Press Enter or new game.`);
    }
    const ACTS = {
      left: () => move(g, -1, 0), right: () => move(g, 1, 0), turn: () => rotate(g),
      down: () => { if (move(g, 0, 1)) { g.score++; loop(); } }, drop: () => { drop(g); after(); },
    };
    function act(a) {
      if (state === 'over' || state === 'paused') return;
      if (state === 'ready') { state = 'running'; ui.msg(''); loop(); }
      ACTS[a](); draw();
    }
    function pause() { if (state === 'running') { clearTimeout(timer); stops.forEach(s => s()); state = 'paused'; ui.msg('Paused.'); ui.button('pause').textContent = 'resume'; } }
    function toggle() { if (state === 'running') pause(); else if (state === 'paused') { state = 'running'; ui.msg(''); ui.button('pause').textContent = 'pause'; loop(); } }
    const square = (ctx, x, y, s, type) => { ctx.fillStyle = COLORS[type]; ctx.fillRect(x * s + 1, y * s + 1, s - 2, s - 2); };
    function draw() {
      const s = cv.width / W;
      c.fillStyle = '#0f1b1f'; c.fillRect(0, 0, cv.width, cv.height);
      c.fillStyle = '#142429'; for (let x = 1; x < W; x++) c.fillRect(x * s, 0, 1, cv.height);
      g.board.forEach((row, y) => row.forEach((v, x) => v && square(c, x, y, s, v)));
      if (!g.over) { // outline of where the piece will land
        const ghost = { ...g.piece }; while (fits(g, { ...ghost, y: ghost.y + 1 })) ghost.y++;
        c.strokeStyle = COLORS[ghost.type]; c.lineWidth = 2; c.globalAlpha = .6; each(ghost, (x, y) => c.strokeRect(x * s + 2, y * s + 2, s - 4, s - 4)); c.globalAlpha = 1;
      }
      each(g.piece, (x, y) => square(c, x, y, s, g.piece.type));
      n.clearRect(0, 0, 96, 96);
      each({ cells: SHAPES[g.next], x: 0, y: 0 }, (x, y) => square(n, x, y, 24, g.next));
      ['score', 'lines', 'level'].forEach(k => ui.stat(k, g[k]));
    }
    ui.stage.querySelectorAll('[data-a]').forEach(b => stops.push(GameKit.hold(b, () => act(b.dataset.a), !['turn', 'drop'].includes(b.dataset.a))));
    ui.button('new').addEventListener('click', reset);
    ui.button('pause').addEventListener('click', toggle);
    reset();
    const KEYS = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowdown: 'down', s: 'down', arrowup: 'turn', w: 'turn', ' ': 'drop' };
    return {
      key(e) {
        const k = e.key.toLowerCase();
        if (KEYS[k]) { if (!(e.repeat && ['turn', 'drop'].includes(KEYS[k]))) act(KEYS[k]); return true; }
        if (k === 'p') { toggle(); return true; }
        if (k === 'enter' && state === 'over') { reset(); return true; }
        return false;
      },
      pause, resume() {},
    };
  }
  Games.blocks = { create, empty, fits, move, rotate, fall, drop, mount };
})();
