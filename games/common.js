// Helpers shared by the games. Each game adds itself to window.Games as
// { rules..., mount(root) }, where mount draws it and returns
// { key(event), pause() }. The rules never touch the page, so tests/ can run them in Node.
globalThis.Games = {};
globalThis.GameKit = {
  shuffle(a, rng = Math.random) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  },
  // Best results live in this browser only. Storage can be blocked, so failures are ignored.
  best(key, value, better) {
    try {
      const old = localStorage.getItem('games.' + key);
      if (value === undefined || (old !== null && !better(value, +old))) return old === null ? null : +old;
      localStorage.setItem('games.' + key, value);
      return value;
    } catch { return value ?? null; }
  },
  // The shared bar above a game: labels on the left, buttons on the right.
  bar(root, stats, buttons) {
    root.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-3 mb-4 font-mono text-xs">
      <div class="flex flex-wrap gap-x-5 gap-y-1 text-ink-500">${stats.map(([id, label]) => `<span>${label} <span class="text-ink-100" data-s="${id}"></span></span>`).join('')}</div>
      <div class="flex flex-wrap gap-2">${buttons.map(([id, label]) => `<button class="gbtn" data-b="${id}">${label}</button>`).join('')}</div>
    </div><p class="mb-3 font-mono text-xs text-petrol-soft min-h-[1rem]" role="status" data-msg></p><div data-stage></div>`;
    // A clicked button must not keep the keyboard, or Space would press it again mid-game.
    root.addEventListener('click', e => { if (e.detail) e.target.closest('.gbtn')?.blur(); });
    const at = (k, v) => root.querySelector(`[data-${k}${v ? `="${v}"` : ''}]`);
    return {
      stage: at('stage'), button: id => at('b', id),
      stat: (id, v) => { at('s', id).textContent = v; },
      msg: t => { const m = at('msg'); if (m.textContent !== t) m.textContent = t; },
    };
  },
  // Calls fn once per press, then repeats while the button is held.
  hold(button, fn, repeat) {
    let t;
    const stop = () => { clearTimeout(t); };
    const again = () => { fn(); t = setTimeout(again, 70); };
    button.addEventListener('pointerdown', e => { e.preventDefault(); stop(); fn(); if (repeat) t = setTimeout(again, 220); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => button.addEventListener(n, stop));
    button.addEventListener('click', e => { if (e.detail === 0) fn(); }); // keyboard press
    button.addEventListener('contextmenu', e => e.preventDefault());
    return stop;
  },
};
