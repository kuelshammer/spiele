import test from 'node:test';
import assert from 'node:assert/strict';
import { Field, bestMove, computerMove } from './kaesekaestchen/logic.js';

const shuffled = (n) => Array.from({ length: n }, (_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
// every line, no shortcuts: boxes to come, own minus other
function brute(f, memo = new Map(), bits = 0, open = [...f.drawn.keys()].filter((l) => !f.drawn[l])) {
  if (!f.left) return 0;
  if (memo.has(bits)) return memo.get(bits);
  let best = -Infinity;
  for (const [i, l] of open.entries()) if (!f.drawn[l]) {
    const got = f.draw(l).length, v = brute(f, memo, bits + 2 ** i, open);
    f.undraw(l);
    best = Math.max(best, got ? got + v : -v);
  }
  memo.set(bits, best);
  return best;
}
function play(n, a, b) { // returns the boxes of both players
  const f = new Field(n), got = [0, 0]; let p = 0;
  while (f.left) {
    const l = computerMove(f, [a, b][p], 40);
    assert.equal(f.drawn[l], 0);
    const k = f.draw(l).length;
    if (k) got[p] += k; else p = 1 - p;
  }
  assert.equal(got[0] + got[1], n * n);
  return got;
}
test('lines and boxes', () => {
  for (const n of [3, 5, 7]) {
    const f = new Field(n);
    assert.equal(f.left, 2 * n * (n + 1));
    assert.equal(f.beside.filter((b) => b.length === 1).length, 4 * n); // the edge
  }
  const f = new Field(3), [a, b, c, d] = f.boxes[4];
  for (const l of [a, b, c]) assert.deepEqual(f.draw(l), []);
  assert.deepEqual(f.draw(d), [4]);
  f.undraw(d); assert.equal(f.sides[4], 3);
});
test('one line can complete two boxes', () => {
  const f = new Field(3), mid = f.boxes[0].find((l) => f.boxes[1].includes(l));
  for (const l of new Set([...f.boxes[0], ...f.boxes[1]])) if (l !== mid) f.draw(l);
  assert.deepEqual(f.draw(mid), [0, 1]);
});
test('the search agrees with trying every line', () => {
  for (const [n, left, games] of [[2, 12, 1], [2, 9, 60], [3, 12, 60], [3, 14, 12], [4, 13, 60], [5, 13, 60]]) for (let g = 0; g < games; g++) {
    const all = 2 * n * (n + 1), f = new Field(n, shuffled(all).slice(0, all - left)), want = brute(f);
    const { line } = bestMove(f, 20000);
    const got = f.draw(line).length, v = brute(f);
    assert.equal(got ? got + v : -v, want, `${n}: ${f.drawn}`);
  }
});
test('games end; harder levels win more', () => {
  let medium = 0, hard = 0;
  for (let g = 0; g < 20; g++) {
    const flip = g % 2, [a, b] = flip ? play(5, 'easy', 'medium').reverse() : play(5, 'medium', 'easy');
    medium += a > b;
  }
  for (let g = 0; g < 10; g++) {
    const flip = g % 2, [a, b] = flip ? play(5, 'medium', 'hard').reverse() : play(5, 'hard', 'medium');
    hard += a > b;
  }
  assert.ok(medium >= 17); assert.ok(hard >= 8);
});
test('hard answers in time on the large field', () => {
  const f = new Field(7);
  while (f.left) {
    const t = performance.now(), l = f.left % 5 ? computerMove(f, 'medium') : bestMove(f, 100).line;
    assert.ok(performance.now() - t < 400);
    f.draw(l);
  }
});
