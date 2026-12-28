(() => {
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

  function create({ w = 20, h = 20, rng = Math.random } = {}) {
    const x = Math.floor(w / 2), y = Math.floor(h / 2);
    const g = { w, h, rng, body: [[x, y], [x - 1, y], [x - 2, y]], dir: 'right', queue: [], score: 0, over: false, won: false };
    feed(g);
    return g;
  }
  function feed(g) {
    const free = [];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (!g.body.some(([a, b]) => a === x && b === y)) free.push([x, y]);
    if (free.length) g.food = free[Math.floor(g.rng() * free.length)];
    else { g.food = null; g.over = g.won = true; }
  }
  // Two turns can wait, so a quick up-then-left works and never folds the snake onto itself.
  function turn(g, dir) {
    const last = g.queue[g.queue.length - 1] ?? g.dir;
    if (g.queue.length < 2 && dir !== last && dir !== OPPOSITE[last]) g.queue.push(dir);
  }
  function step(g) {
    if (g.over) return;
    g.dir = g.queue.shift() ?? g.dir;
    const x = g.body[0][0] + DIRS[g.dir][0], y = g.body[0][1] + DIRS[g.dir][1];
    const eats = g.food && g.food[0] === x && g.food[1] === y;
    const solid = eats ? g.body : g.body.slice(0, -1); // the tail moves away unless it eats
    if (x < 0 || y < 0 || x >= g.w || y >= g.h || solid.some(([a, b]) => a === x && b === y)) { g.over = true; return; }
    g.body.unshift([x, y]);
    if (eats) { g.score++; feed(g); } else g.body.pop();
  }

  const KEYS = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
  function mount(root) {
    const ui = GameKit.bar(root, [['score', 'score'], ['best', 'best']], [['pause', 'pause'], ['new', 'new game']]);
    ui.stage.innerHTML = `<canvas class="board board-square mx-auto" width="480" height="480" role="img" aria-label="Snake board"></canvas>
      <div class="pad md:hidden" aria-label="Direction buttons">
        <button class="gbtn" data-d="left" aria-label="left">◀</button><button class="gbtn" data-d="up" aria-label="up">▲</button><button class="gbtn" data-d="down" aria-label="down">▼</button><button class="gbtn" data-d="right" aria-label="right">▶</button></div>`;
    const cv = ui.stage.querySelector('canvas'), c = cv.getContext('2d');
    let g, timer, state, from;
    const showBest = () => ui.stat('best', GameKit.best('snake') ?? '–');
    function reset() { clearTimeout(timer); g = create(); state = 'ready'; draw(); showBest(); ui.msg('Arrow keys, WASD or a swipe to start.'); ui.button('pause').textContent = 'pause'; }
    function loop() { clearTimeout(timer); timer = setTimeout(tick, Math.max(60, 140 - g.score * 2)); }
    function tick() {
      step(g); draw();
      if (!g.over) return loop();
      state = 'over';
      GameKit.best('snake', g.score, (a, b) => a > b); showBest();
      ui.msg(g.won ? 'The board is full. You win.' : `Game over at ${g.score}. Press Enter or new game.`);
    }
    function go(dir) {
      if (state === 'over') return;
      turn(g, dir);
      if (state !== 'running') { state = 'running'; ui.msg(''); ui.button('pause').textContent = 'pause'; loop(); }
    }
    function pause() { if (state === 'running') { clearTimeout(timer); state = 'paused'; ui.msg('Paused.'); ui.button('pause').textContent = 'resume'; } }
    function toggle() { if (state === 'running') pause(); else if (state === 'paused') { state = 'running'; ui.msg(''); ui.button('pause').textContent = 'pause'; loop(); } }
    function draw() {
      const s = cv.width / g.w;
      c.fillStyle = '#0f1b1f'; c.fillRect(0, 0, cv.width, cv.height);
      if (g.food) { c.fillStyle = '#e0b34c'; c.beginPath(); c.arc((g.food[0] + .5) * s, (g.food[1] + .5) * s, s * .36, 0, 7); c.fill(); }
      g.body.forEach(([x, y], i) => { c.fillStyle = i ? '#00b3b3' : '#97C459'; c.fillRect(x * s + 1, y * s + 1, s - 2, s - 2); });
      ui.stat('score', g.score);
    }
    cv.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; });
    cv.addEventListener('pointermove', e => {
      if (!from) return;
      const dx = e.clientX - from[0], dy = e.clientY - from[1];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      from = [e.clientX, e.clientY];
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => cv.addEventListener(n, () => { from = null; }));
    ui.stage.querySelectorAll('[data-d]').forEach(b => GameKit.hold(b, () => go(b.dataset.d)));
    ui.button('new').addEventListener('click', reset);
    ui.button('pause').addEventListener('click', toggle);
    reset();
    return {
      key(e) {
        const k = e.key.toLowerCase();
        if (KEYS[k]) { go(KEYS[k]); return true; }
        if (k === 'p') { toggle(); return true; }
        if (k === 'enter' && state === 'over') { reset(); return true; }
        return false;
      },
      pause, resume() {},
    };
  }
  Games.snake = { create, turn, step, mount };
})();
