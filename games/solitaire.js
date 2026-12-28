// Klondike, one card at a time. Piles are named stock, waste, f0-f3 (foundations) and t0-t6 (table).
(() => {
  const SUITS = ['♠', '♥', '♣', '♦'], NAMES = ['spades', 'hearts', 'clubs', 'diamonds'];
  const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const red = c => c.s % 2 === 1;

  function create(rng = Math.random) {
    const deck = [];
    for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ s, r, up: false });
    GameKit.shuffle(deck, rng);
    const tab = Array.from({ length: 7 }, (_, i) => deck.splice(0, i + 1));
    tab.forEach(p => { p[p.length - 1].up = true; });
    return { stock: deck, waste: [], found: [[], [], [], []], tab, moves: 0, history: [] };
  }
  const pile = (g, id) => id === 'waste' ? g.waste : id === 'stock' ? g.stock : id[0] === 'f' ? g.found[+id[1]] : g.tab[+id[1]];
  const save = g => { g.history.push(JSON.stringify([g.stock, g.waste, g.found, g.tab])); g.moves++; };
  function undo(g) {
    if (!g.history.length) return false;
    [g.stock, g.waste, g.found, g.tab] = JSON.parse(g.history.pop()); g.moves++;
    return true;
  }
  function draw(g) {
    if (!g.stock.length && !g.waste.length) return false;
    save(g);
    if (g.stock.length) g.waste.push({ ...g.stock.pop(), up: true });
    else g.stock = g.waste.splice(0).reverse().map(c => ({ ...c, up: false }));
    return true;
  }
  // Can the cards from `index` to the end of pile `from` be picked up?
  function canTake(g, from, index) {
    const p = pile(g, from);
    if (from === 'stock' || !p[index]?.up) return false;
    return from[0] === 't' || index === p.length - 1;
  }
  function canMove(g, from, index, to) {
    if (from === to || to === 'stock' || to === 'waste' || !canTake(g, from, index)) return false;
    const src = pile(g, from), c = src[index], dst = pile(g, to), top = dst[dst.length - 1];
    if (to[0] === 'f') return index === src.length - 1 && (top ? top.s === c.s && c.r === top.r + 1 : c.r === 1);
    return top ? top.up && red(top) !== red(c) && c.r === top.r - 1 : c.r === 13;
  }
  function move(g, from, index, to) {
    if (!canMove(g, from, index, to)) return false;
    save(g);
    const src = pile(g, from);
    pile(g, to).push(...src.splice(index));
    if (src.length) src[src.length - 1].up = true;
    return true;
  }
  const toFoundation = (g, from) => [0, 1, 2, 3].some(i => move(g, from, pile(g, from).length - 1, 'f' + i));
  const won = g => g.found.every(p => p.length === 13);

  function mount(root) {
    const ui = GameKit.bar(root, [['moves', 'moves'], ['wins', 'wins']], [['undo', 'undo'], ['auto', 'send up'], ['new', 'new game']]);
    ui.stage.innerHTML = '<div class="cards"></div>';
    const table = ui.stage.firstChild;
    const help = 'Drag cards, or click a card and then where it goes. Double-click sends it up.';
    let g, sel = null, drag = null, counted, last = null;

    const label = c => c.up ? `${{ 1: 'ace', 11: 'jack', 12: 'queen', 13: 'king' }[c.r] ?? c.r} of ${NAMES[c.s]}` : 'face-down card';
    const face = (c, id, i, top) => {
      const on = sel && sel.from === id && i >= sel.index;
      return `<button class="card ${c.up ? (red(c) ? 'red' : 'black') : 'back'}${on ? ' sel' : ''}" data-p="${id}" data-i="${i}" style="top:${top}" aria-label="${label(c)}"${c.up || id === 'stock' ? '' : ' tabindex="-1"'}>${c.up ? `<span>${RANKS[c.r]}${SUITS[c.s]}</span><b aria-hidden="true">${SUITS[c.s]}</b>` : ''}</button>`;
    };
    const slot = (id, name, mark, cards) => `<div class="slot" data-p="${id}"><button class="gap" data-p="${id}" data-i="0" aria-label="${name}">${mark}</button>${cards}</div>`;
    const topOnly = (p, id) => p.slice(-2).map((c, k, a) => face(c, id, p.length - a.length + k, '0')).join('');
    function render() {
      const focused = table.contains(document.activeElement) ? document.activeElement.dataset : null;
      const most = Math.max(...g.tab.map(p => p.reduce((n, c) => n + (c.up ? 1 : .45), 0)));
      table.innerHTML = slot('stock', g.waste.length ? 'turn the waste over' : 'empty stock', g.waste.length ? '↺' : '', topOnly(g.stock, 'stock'))
        + slot('waste', 'empty waste', '', topOnly(g.waste, 'waste')) + '<div></div>'
        + g.found.map((p, i) => slot('f' + i, 'empty foundation', 'A', topOnly(p, 'f' + i))).join('')
        + g.tab.map((p, i) => {
          let y = 0;
          return slot('t' + i, 'empty column', '', p.map((c, k) => { const s = face(c, 't' + i, k, `calc(var(--fan) * ${y.toFixed(2)})`); y += c.up ? 1 : .45; return s; }).join(''));
        }).join('');
      table.style.setProperty('--rows', most.toFixed(2));
      ui.stat('moves', g.moves); ui.stat('wins', GameKit.best('solitaire.wins') ?? 0);
      if (focused?.p) (table.querySelector(`.card[data-p="${focused.p}"][data-i="${focused.i}"]`) ?? [...table.querySelectorAll(`button[data-p="${focused.p}"]`)].pop())?.focus({ preventScroll: true });
      if (won(g)) {
        if (!counted) { counted = true; GameKit.best('solitaire.wins', (GameKit.best('solitaire.wins') ?? 0) + 1, () => true); ui.stat('wins', GameKit.best('solitaire.wins') ?? 1); }
        ui.msg(`Solved in ${g.moves} moves.`);
      }
    }
    function reset() { g = create(); sel = null; counted = false; ui.msg(help); render(); }
    function tap(id, i) {
      const now = Date.now(), twice = last && last.id === id && last.i === i && now - last.t < 400;
      last = { id, i, t: now };
      if (id === 'stock') { sel = null; last = null; draw(g); }
      else if (twice && i === pile(g, id).length - 1 && id[0] !== 'f' && toFoundation(g, id)) { sel = null; last = null; }
      else if (sel && move(g, sel.from, sel.index, id)) { sel = null; last = null; }
      else sel = sel && sel.from === id && sel.index === i ? null : canTake(g, id, i) ? { from: id, index: i } : null;
      render();
    }
    // Pointer drags and clicks share one path: a press that never moves is a click.
    table.addEventListener('pointerdown', e => {
      const b = e.target.closest('button');
      if (!b || e.button) return;
      drag = { id: b.dataset.p, i: +b.dataset.i, x: e.clientX, y: e.clientY, pointer: e.pointerId, els: null };
    });
    const moved = e => {
      if (!drag || e.pointerId !== drag.pointer) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.els) {
        if (Math.hypot(dx, dy) < 6 || !canTake(g, drag.id, drag.i)) return;
        drag.els = [...table.querySelectorAll(`.card[data-p="${drag.id}"]`)].filter(c => +c.dataset.i >= drag.i);
        drag.els.forEach(c => c.classList.add('drag'));
      }
      drag.els.forEach(c => { c.style.transform = `translate(${dx}px, ${dy}px)`; });
    };
    const dropped = e => {
      if (!drag || e.pointerId !== drag.pointer) return;
      const d = drag; drag = null;
      if (!d.els) { if (e.type === 'pointerup' && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) tap(d.id, d.i); return; }
      if (e.type === 'pointerup') {
        // The pile the card covers most, counting the whole fanned column. Mostly over its own pile: it stays.
        const r = d.els[0].getBoundingClientRect();
        const over = [...table.querySelectorAll('.slot')].map(el => {
          const id = el.dataset.p, b = el.getBoundingClientRect(), end = id === d.id ? { bottom: r.bottom - (e.clientY - d.y) } : el.lastElementChild.getBoundingClientRect();
          const wide = Math.min(r.right, b.right) - Math.max(r.left, b.left), high = Math.min(r.bottom, Math.max(b.bottom, end.bottom)) - Math.max(r.top, b.top);
          return [id, wide > 0 && high > 0 ? wide * high : 0];
        }).filter(o => o[1]).sort((x, y) => y[1] - x[1]);
        if (over[0]?.[0] !== d.id) over.some(([id]) => move(g, d.id, d.i, id));
      }
      sel = null; last = null; render();
    };
    // On window, so a drag that leaves the table still ends. Stops when the game's page part is gone.
    addEventListener('pointermove', moved); addEventListener('pointerup', dropped); addEventListener('pointercancel', dropped);
    table.addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) tap(b.dataset.p, +b.dataset.i); }); // keyboard press
    ui.button('undo').addEventListener('click', () => { if (!won(g) && undo(g)) { sel = null; ui.msg(help); render(); } });
    ui.button('auto').addEventListener('click', () => {
      while (['waste', 't0', 't1', 't2', 't3', 't4', 't5', 't6'].some(id => pile(g, id).length && toFoundation(g, id)));
      sel = null; render();
    });
    ui.button('new').addEventListener('click', reset);
    reset();
    return {
      key(e) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { ui.button('undo').click(); return true; }
        if (e.key === 'Escape' && sel) { sel = null; render(); return true; }
        return false;
      },
      pause() {}, resume() {},
    };
  }
  Games.solitaire = { create, draw, undo, canMove, move, toFoundation, won, mount };
})();
