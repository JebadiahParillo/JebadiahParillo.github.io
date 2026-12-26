(() => {
  const LEVELS = { beginner: { w: 9, h: 9, mines: 10 }, intermediate: { w: 16, h: 16, mines: 40 }, expert: { w: 30, h: 16, mines: 99 } };

  const create = ({ w, h, mines, rng = Math.random }) => ({
    w, h, mines, rng, status: 'ready',
    cells: Array.from({ length: w * h }, () => ({ mine: false, n: 0, open: false, flag: false })),
  });
  function near(g, i) {
    const x = i % g.w, y = Math.floor(i / g.w), out = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const a = x + dx, b = y + dy;
      if ((dx || dy) && a >= 0 && b >= 0 && a < g.w && b < g.h) out.push(b * g.w + a);
    }
    return out;
  }
  // Mines are placed on the first click, away from it, so the first click is always safe.
  function place(g, first) {
    const keep = new Set([first, ...near(g, first)]);
    const free = GameKit.shuffle(g.cells.map((_, i) => i).filter(i => !keep.has(i)), g.rng);
    free.slice(0, g.mines).forEach(i => { g.cells[i].mine = true; near(g, i).forEach(j => g.cells[j].n++); });
    g.status = 'playing';
  }
  function open(g, i) {
    if (g.status === 'won' || g.status === 'lost' || g.cells[i].flag || g.cells[i].open) return;
    if (g.status === 'ready') place(g, i);
    if (g.cells[i].mine) { g.cells[i].hit = true; g.status = 'lost'; return; }
    const todo = [i];
    while (todo.length) {
      const k = todo.pop(), c = g.cells[k];
      if (c.open || c.flag) continue;
      c.open = true;
      if (!c.n) todo.push(...near(g, k));
    }
    if (g.cells.every(c => c.open || c.mine)) g.status = 'won';
  }
  function flag(g, i) {
    const c = g.cells[i];
    if (!c.open && (g.status === 'ready' || g.status === 'playing')) c.flag = !c.flag;
  }
  // Clicking an open number whose mines are all flagged opens the rest around it.
  function chord(g, i) {
    const c = g.cells[i], around = near(g, i);
    if (c.open && c.n && around.filter(j => g.cells[j].flag).length === c.n) around.forEach(j => open(g, j));
  }

  function mount(root) {
    const ui = GameKit.bar(root, [['left', 'mines'], ['time', 'time'], ['best', 'best']],
      [...Object.keys(LEVELS).map(l => [l, l]), ['mode', 'flag mode: off'], ['new', 'new game']]);
    ui.stage.innerHTML = '<div class="overflow-x-auto pb-2"><div class="mines" role="group" aria-label="Minefield"></div></div>';
    const grid = ui.stage.querySelector('.mines');
    let level = 'beginner', g, secs, timer, flagMode = false, focus = 0, press;

    const run = () => { clearInterval(timer); timer = setInterval(() => { secs++; ui.stat('time', secs + 's'); }, 1000); };
    const showBest = () => { const b = GameKit.best('mines.' + level); ui.stat('best', b === null ? '–' : b + 's'); };
    function start() {
      clearInterval(timer);
      g = create(LEVELS[level]); secs = 0; focus = 0;
      Object.keys(LEVELS).forEach(l => ui.button(l).setAttribute('aria-pressed', l === level));
      grid.style.gridTemplateColumns = `repeat(${g.w}, var(--cell))`;
      grid.innerHTML = g.cells.map((_, i) => `<button class="mine" data-i="${i}" tabindex="${i ? -1 : 0}"></button>`).join('');
      ui.stat('time', '0s'); showBest(); draw();
      ui.msg('Click to open. Right-click, long-press or F to flag.');
    }
    function draw() {
      const over = g.status === 'won' || g.status === 'lost';
      g.cells.forEach((c, i) => {
        const el = grid.children[i], bomb = c.mine && (c.hit || (over && !c.flag)), wrong = over && c.flag && !c.mine;
        el.className = 'mine' + (c.open ? ' open n' + c.n : '') + (c.hit ? ' hit' : '') + (c.flag ? ' flag' : '');
        el.textContent = wrong ? '✕' : c.flag ? '⚑' : bomb ? '●' : c.open && c.n ? c.n : '';
        const what = wrong ? 'wrong flag' : c.flag ? 'flag' : bomb ? 'mine' : c.open ? (c.n || 'empty') : 'covered';
        el.setAttribute('aria-label', `row ${Math.floor(i / g.w) + 1}, column ${i % g.w + 1}, ${what}`);
      });
      ui.stat('left', g.mines - g.cells.filter(c => c.flag).length);
    }
    function act(i, asFlag) {
      const before = g.status;
      if (before === 'won' || before === 'lost') return;
      if (g.cells[i].open) chord(g, i); else if (asFlag) flag(g, i); else open(g, i);
      if (before === 'ready' && g.status === 'playing') { run(); ui.msg(''); }
      if (g.status === 'won' || g.status === 'lost') {
        clearInterval(timer);
        if (g.status === 'won') { GameKit.best('mines.' + level, secs, (a, b) => a < b); showBest(); }
        ui.msg(g.status === 'won' ? `Cleared in ${secs}s.` : 'Boom. That was a mine.');
      }
      draw();
    }
    const cellOf = e => { const b = e.target.closest('.mine'); return b ? +b.dataset.i : -1; };
    // Touch: a long press flags. The click that follows it is swallowed.
    grid.addEventListener('pointerdown', e => {
      const i = cellOf(e);
      clearTimeout(press?.t); // a second finger means a pinch, not a long press
      press = { long: !e.isPrimary, touch: e.pointerType !== 'mouse' };
      if (i < 0 || !press.touch || !e.isPrimary) return;
      const p = press;
      p.t = setTimeout(() => { p.long = true; act(i, true); }, 400);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => grid.addEventListener(n, () => clearTimeout(press?.t)));
    grid.addEventListener('click', e => { const i = cellOf(e); if (i >= 0 && !(press?.long && e.detail)) act(i, flagMode); });
    grid.addEventListener('contextmenu', e => { e.preventDefault(); const i = cellOf(e); if (i >= 0 && !press?.touch) act(i, true); });
    grid.addEventListener('focusin', e => { const i = cellOf(e); if (i >= 0) { grid.children[focus].tabIndex = -1; focus = i; grid.children[i].tabIndex = 0; } });

    Object.keys(LEVELS).forEach(l => ui.button(l).addEventListener('click', () => { level = l; start(); }));
    ui.button('new').addEventListener('click', start);
    ui.button('mode').setAttribute('aria-pressed', false);
    ui.button('mode').addEventListener('click', e => {
      flagMode = !flagMode;
      e.currentTarget.setAttribute('aria-pressed', flagMode); e.currentTarget.textContent = 'flag mode: ' + (flagMode ? 'on' : 'off');
    });
    start();
    return {
      key(e) {
        if (!grid.contains(document.activeElement)) return false;
        const x = focus % g.w, y = Math.floor(focus / g.w);
        const to = { ArrowLeft: [x - 1, y], ArrowRight: [x + 1, y], ArrowUp: [x, y - 1], ArrowDown: [x, y + 1] }[e.key];
        if (to) { if (to[0] >= 0 && to[0] < g.w && to[1] >= 0 && to[1] < g.h) grid.children[to[1] * g.w + to[0]].focus(); return true; }
        if (e.key.toLowerCase() === 'f') { act(focus, true); return true; }
        return false;
      },
      pause() { clearInterval(timer); clearTimeout(press?.t); },
      resume() { if (g.status === 'playing') run(); },
    };
  }
  Games.minesweeper = { create, near, open, flag, chord, mount };
})();
