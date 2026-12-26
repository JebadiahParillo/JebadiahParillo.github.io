// Rules of each game, tested without a browser. Run: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import '../games/common.js';
import '../games/minesweeper.js';
import '../games/solitaire.js';
import '../games/snake.js';
import '../games/blocks.js';

const { minesweeper: M, solitaire: K, snake: S, blocks: B } = globalThis.Games;
// Small seeded generator, so every run sees the same boards.
const seeded = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

test('minesweeper: the first click never hits a mine and opens an area', () => {
  for (let seed = 0; seed < 200; seed++) {
    const g = M.create({ w: 9, h: 9, mines: 10, rng: seeded(seed) });
    M.open(g, seed % 81);
    assert.notEqual(g.status, 'lost');
    assert.equal(g.cells[seed % 81].n, 0);
    assert.equal(g.cells.filter(c => c.mine).length, 10);
    assert.ok(g.cells.filter(c => c.open).length > 1);
  }
});

test('minesweeper: opening every safe cell wins, opening a mine loses', () => {
  const win = M.create({ w: 9, h: 9, mines: 10, rng: seeded(1) });
  M.open(win, 0);
  win.cells.forEach((c, i) => { if (!c.mine) M.open(win, i); });
  assert.equal(win.status, 'won');
  const lose = M.create({ w: 9, h: 9, mines: 10, rng: seeded(1) });
  M.open(lose, 0);
  M.open(lose, lose.cells.findIndex(c => c.mine));
  assert.equal(lose.status, 'lost');
});

test('minesweeper: a flag blocks opening, and a chord opens the other neighbours', () => {
  const g = M.create({ w: 9, h: 9, mines: 10, rng: seeded(3) });
  M.open(g, 40);
  const mine = g.cells.findIndex(c => c.mine);
  M.flag(g, mine); M.open(g, mine);
  assert.equal(g.status, 'playing');
  g.cells.forEach((c, i) => { if (c.mine && !c.flag) M.flag(g, i); });
  const i = g.cells.findIndex((c, k) => c.open && c.n && M.near(g, k).some(j => !g.cells[j].open && !g.cells[j].mine));
  M.chord(g, i);
  assert.ok(M.near(g, i).every(j => g.cells[j].open || g.cells[j].mine));
  assert.notEqual(g.status, 'lost');
});

const count = g => g.stock.length + g.waste.length + [...g.found, ...g.tab].reduce((n, p) => n + p.length, 0);
const card = (s, r, up = true) => ({ s, r, up });
const table = o => ({ stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []], moves: 0, history: [], ...o });

test('solitaire: the deal has 52 different cards in the usual layout', () => {
  const g = K.create(seeded(5));
  assert.equal(count(g), 52);
  assert.equal(new Set([...g.stock, ...g.tab.flat()].map(c => c.s + '-' + c.r)).size, 52);
  g.tab.forEach((p, i) => { assert.equal(p.length, i + 1); assert.deepEqual(p.map(c => c.up), p.map((_, k) => k === i)); });
});

test('solitaire: only legal moves are accepted', () => {
  // suits: 0 spades, 1 hearts, 2 clubs, 3 diamonds. 1 and 3 are red.
  const g = table({ tab: [[card(0, 9, false), card(1, 6)], [card(0, 7)], [card(3, 7)], [], [card(2, 13)], [card(0, 1)], [card(0, 2)]] });
  assert.equal(K.move(g, 't0', 1, 't2'), false, 'red on red');
  assert.equal(K.move(g, 't0', 1, 't3'), false, 'only a king fills a gap');
  assert.equal(K.move(g, 't0', 0, 't3'), false, 'face-down cards stay put');
  assert.equal(K.move(g, 't0', 1, 't1'), true);
  assert.equal(g.tab[0][0].up, true, 'the card underneath turns over');
  assert.equal(K.move(g, 't4', 0, 't3'), true);
  assert.equal(K.move(g, 't6', 0, 'f0'), false, 'foundations start at the ace');
  assert.equal(K.move(g, 't5', 0, 'f0'), true);
  assert.equal(K.move(g, 't6', 0, 'f0'), true);
  assert.equal(K.move(g, 't1', 0, 'f1'), false, 'a stack cannot go to a foundation');
});

test('solitaire: undo restores the table, the stock recycles in order, no card is lost', () => {
  const g = K.create(seeded(8));
  const order = JSON.stringify(g.stock);
  for (let i = 0; i < 24; i++) K.draw(g);
  assert.equal(g.stock.length, 0);
  K.draw(g);
  assert.equal(JSON.stringify(g.stock), order);
  for (let i = 0; i < 25; i++) K.undo(g);
  assert.equal(JSON.stringify(g.stock), order);
  assert.equal(count(g), 52);
  assert.equal(K.undo(g), false);
});

test('solitaire: finishing the foundations wins', () => {
  const full = s => Array.from({ length: 13 }, (_, i) => card(s, i + 1));
  const g = table({ found: [full(0), full(1), full(2), full(3).slice(0, 12)], waste: [card(3, 13)] });
  assert.equal(K.won(g), false);
  assert.equal(K.toFoundation(g, 'waste'), true);
  assert.equal(K.won(g), true);
});

test('snake: eats, grows and scores', () => {
  const g = S.create({ w: 10, h: 10, rng: seeded(1) });
  const [x, y] = g.body[0], n = g.body.length;
  g.food = [x + 1, y];
  S.step(g);
  assert.equal(g.body.length, n + 1);
  assert.equal(g.score, 1);
  assert.ok(!g.body.some(([a, b]) => a === g.food[0] && b === g.food[1]), 'new food is on a free cell');
});

test('snake: cannot reverse, even with two quick turns, and dies at the wall', () => {
  const g = S.create({ w: 10, h: 10, rng: seeded(1) });
  g.food = [0, 0];
  S.turn(g, 'left'); S.step(g);
  assert.equal(g.over, false);
  assert.equal(g.dir, 'right');
  S.turn(g, 'up'); S.turn(g, 'left'); S.step(g); S.step(g);
  assert.equal(g.over, false);
  assert.equal(g.dir, 'left');
  for (let i = 0; i < 12; i++) S.step(g);
  assert.equal(g.over, true);
});

test('snake: may move into the cell its tail is leaving', () => {
  const g = S.create({ w: 10, h: 10, rng: seeded(1) });
  g.body = [[4, 4], [4, 5], [5, 5], [5, 4]]; g.dir = 'right'; g.food = [0, 0];
  S.step(g);
  assert.equal(g.over, false);
});

test('blocks: a full row clears, scores and moves the rest down', () => {
  const g = B.create(seeded(2));
  g.board[19] = Array(10).fill('I'); g.board[19][0] = null;
  g.board[18][5] = 'T';
  g.piece = { type: 'I', cells: [[1], [1], [1], [1]], x: 0, y: 0 };
  B.drop(g);
  assert.equal(g.lines, 1);
  assert.ok(g.score >= 100);
  assert.equal(g.board[19][5], 'T');
  assert.equal(g.board[19][0], 'I');
  assert.equal(g.board.length, 20);
});

test('blocks: pieces stay inside the walls when moved and turned', () => {
  const g = B.create(seeded(4));
  for (const dx of [-1, 1]) for (let i = 0; i < 40; i++) {
    B.move(g, dx, 0); if (i % 3 === 0) B.rotate(g);
    assert.ok(B.fits(g, g.piece));
  }
});

test('blocks: each run of seven pieces has every shape, and stacking up ends the game', () => {
  const g = B.create(seeded(6)), seen = [g.piece.type];
  for (let i = 0; i < 6; i++) { g.board = B.empty(); B.drop(g); seen.push(g.piece.type); }
  assert.equal(new Set(seen).size, 7);
  for (let i = 0; i < 60 && !g.over; i++) B.drop(g);
  assert.equal(g.over, true);
});
