import test from 'node:test';
import assert from 'node:assert/strict';
import { Board, computerMove, grow, LIMIT } from './shared/engine.js';

const play = (b, moves) => { moves.forEach((m, n) => { const i = b.target(m); assert.ok(i >= 0); b.place(i, (n % 2) + 1); }); return b; };
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
// Independent win check: walk in every direction from every cell.
function slowWinner(b) {
  for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols; c++) {
    const p = b.cells[r * b.cols + c];
    if (p) for (const [y, x] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      let n = 0;
      while (r + n * y < b.rows && c + n * x < b.cols && c + n * x >= 0 && b.cells[(r + n * y) * b.cols + c + n * x] === p) n++;
      if (n >= b.k) return p;
    }
  }
  return 0;
}

test('number of windows', () => {
  assert.equal(new Board('vier').windows.length, 69);
  assert.equal(new Board('gobang').windows.length, 572);
});
test('stones drop to the lowest free cell; a full column is refused', () => {
  const b = play(new Board('vier'), [3, 3, 3, 3, 3, 3]);
  assert.deepEqual(b.moves, [38, 31, 24, 17, 10, 3]);
  assert.equal(b.target(3), -1);
});
for (const game of ['vier', 'gobang'])
  test(`${game}: random games agree with a slow win check, undo restores everything`, () => {
    const rng = seeded(7);
    for (let g = 0; g < (game === 'vier' ? 300 : 40); g++) {
      const b = new Board(game);
      while (!b.winner && !b.full) {
        const i = b.target(Math.floor(rng() * b.size));
        if (i < 0) continue;
        b.place(i, (b.turnCount % 2) + 1);
        assert.equal(b.winner, slowWinner(b));
      }
      if (b.winner) assert.ok(b.winningCells().length >= b.k && b.winningCells().every((i) => b.cells[i] === b.winner));
      while (b.moves.length) b.undo();
      assert.ok(b.score === 0 && b.count[1].every((x) => !x) && b.count[2].every((x) => !x) && b.cells.every((x) => !x));
    }
  });
test('six in a row also wins gobang', () => {
  const b = new Board('gobang');
  for (const i of [0, 1, 2, 4, 5]) b.place(i, 1);
  assert.equal(b.winner, 0);
  b.place(3, 1);
  assert.equal(b.winner, 1);
  assert.equal(b.winningCells().length, 6);
});
for (const level of ['medium', 'hard'])
  test(`${level}: wins at once and stops a threat`, () => {
    let b = play(new Board('vier'), [0, 6, 1, 6, 2, 5]);
    assert.equal(computerMove(b, 1, level, { ms: 60 }) % 7, 3);
    b = play(new Board('vier'), [0, 6, 1, 6, 2]);
    assert.equal(computerMove(b, 2, level, { ms: 60 }) % 7, 3);
    b = play(new Board('gobang'), [112, 0, 113, 1, 114, 2, 115]);
    assert.ok([111, 116].includes(computerMove(b, 2, level, { ms: 60 })));
    b.place(30, 2);
    assert.ok([111, 116].includes(computerMove(b, 1, level, { ms: 60 })));
    b = play(new Board('gobang'), [112, 0, 113, 30, 114]); // open three: must be stopped
    assert.ok([110, 111, 115, 116].includes(computerMove(b, 2, level, { ms: 100 })));
  });
test('the search leaves the board unchanged', () => {
  const b = play(new Board('gobang'), [112, 113, 98, 128, 97]), before = [String(b.cells), b.score, String(b.moves)];
  computerMove(b, 2, 'hard', { ms: 50 });
  assert.deepEqual([String(b.cells), b.score, String(b.moves)], before);
});
function match(game, one, two, seed) {
  const b = new Board(game), rng = seeded(seed);
  while (!b.winner && !b.full) {
    const p = (b.turnCount % 2) + 1, i = computerMove(b, p, p === 1 ? one : two, { ms: 15, rng });
    assert.equal(b.target(i), i, 'legal move');
    b.place(i, p);
  }
  return b.winner;
}
for (const game of ['vier', 'gobang'])
  test(`${game}: stronger levels beat easy`, () => {
    for (const level of ['medium', 'hard']) {
      let won = 0;
      for (let g = 0; g < 12; g++) won += g % 2 ? match(game, level, 'easy', g + 1) === 1 : match(game, 'easy', level, g + 1) === 2;
      assert.ok(won >= 10, `${level} won ${won} of 12`);
    }
  });
test('growing board: adds lines at the near side only and keeps all stones in place', () => {
  let b = new Board('gobang');
  b.place(112, 1);
  assert.equal(grow(b), b);
  b.place(2 * 15 + 2, 2); // third line: no growth
  assert.equal(grow(b), b);
  b.place(1 * 15 + 7, 1); // second line from the top
  const g = grow(b);
  assert.deepEqual([g.cols, g.rows, g.top, g.left], [15, 18, 3, 0]);
  b.moves.forEach((i, n) => {
    const j = g.moves[n];
    assert.deepEqual([Math.floor(j / g.cols) - g.top, (j % g.cols) - g.left, g.cells[j]], [Math.floor(i / 15), i % 15, b.cells[i]]);
  });
  g.place(g.size - 1, 2); // corner: grows down and right
  const h = grow(g);
  assert.deepEqual([h.cols, h.rows, h.top, h.left], [18, 21, 3, 0]);
});
test('growing board: stops at the limit; wins and the computer work on every size', () => {
  const rng = seeded(3);
  for (let n = 0; n < 8; n++) {
    let b = new Board('gobang');
    while (!b.winner && b.turnCount < 160) {
      const p = (b.turnCount % 2) + 1, free = [...b.cells.keys()].filter((i) => !b.cells[i]);
      const i = n % 2 && p === 2 ? computerMove(b, 2, 'medium') : free[Math.floor(rng() * free.length)];
      assert.equal(b.target(i), i);
      b.place(i, p);
      b = grow(b);
      assert.ok(b.cols <= LIMIT && b.rows <= LIMIT);
      assert.equal(b.winner, slowWinner(b));
    }
    if (n % 2) assert.equal(b.winner, 2); else assert.equal(b.cols * b.rows, LIMIT * LIMIT);
  }
});
