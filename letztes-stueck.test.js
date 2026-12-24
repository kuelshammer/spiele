import test from 'node:test';
import assert from 'node:assert/strict';
import { parseStart, fitsFigures, randomStart, bestMove, computerMove, mixedLayout, rowLayout, WIDTH } from './letztes-stueck/logic.js';

// Independent check of who wins, by trying every move.
const memo = new Map();
function wins(heaps, lastLoses) {
  const h = heaps.filter((n) => n).sort((a, b) => a - b), key = h + '|' + lastLoses;
  if (!h.length) return lastLoses; // the other player took the last item
  if (!memo.has(key)) memo.set(key, h.some((n, i) => Array.from({ length: n }, (_, k) => k + 1).some((k) => !wins(h.with(i, n - k), lastLoses))));
  return memo.get(key);
}
test('start text', () => {
  assert.deepEqual(parseStart('3,5,7'), [3, 5, 7]);
  assert.deepEqual(parseStart(' 19,12.5,31 '), [19, 12, 5, 31]);
  assert.deepEqual(parseStart('4 4'), [4, 4]);
  for (const bad of ['', 'abc', '5', '3,0,2', '3,100', '1,1,1,1,1,1,1,1,1', null]) assert.equal(parseStart(bad), null);
});
for (const lastLoses of [false, true])
  test(`best move is right in every position (last item ${lastLoses ? 'loses' : 'wins'})`, () => {
    for (let a = 0; a <= 6; a++) for (let b = 0; b <= 6; b++) for (let c = 0; c <= 6; c++) for (let d = 0; d <= 2; d++) {
      const heaps = [a, b, c, d];
      if (!(a + b + c + d)) continue;
      const m = bestMove(heaps, lastLoses);
      assert.equal(!!m, wins(heaps, lastLoses), String(heaps));
      if (m) {
        assert.ok(m.n >= 1 && m.n <= heaps[m.h]);
        assert.ok(!wins(heaps.with(m.h, heaps[m.h] - m.n), lastLoses), String(heaps));
      }
    }
  });
test('3, 5, 7: the first player can win; computer moves are legal; hard wins from there', () => {
  assert.ok(bestMove([3, 5, 7], false) && bestMove([3, 5, 7], true));
  for (const lastLoses of [false, true]) for (let g = 0; g < 200; g++) {
    let heaps = [3, 5, 7], p = 0;
    while (heaps.some((n) => n)) {
      const { h, n } = computerMove(heaps, lastLoses, p ? ['easy', 'medium'][g % 2] : 'hard');
      assert.ok(n >= 1 && n <= heaps[h]);
      heaps = heaps.with(h, heaps[h] - n); p = 1 - p;
    }
    assert.equal(1 - p, lastLoses ? 1 : 0); // 1 - p took the last item
  }
});
test('random starts are valid and suit the view', () => {
  for (let i = 0; i < 300; i++) {
    assert.ok(parseStart(randomStart(true).join()));
    assert.ok(fitsFigures(randomStart(false)));
  }
});
test('layouts: right number of items, inside the field, no overlap', () => {
  for (const heaps of [[3, 5, 7], [12, 12, 12], [1, 1], [7, 7, 7, 7, 6, 6], [12, 2]])
    for (const make of [mixedLayout, rowLayout]) for (let i = 0; i < 10; i++) {
      const { s, items } = make(heaps);
      assert.deepEqual(heaps.map((_, h) => items.filter((o) => o.h === h).length), heaps);
      assert.ok(s > 0.07);
      items.forEach((o, n) => {
        assert.ok(o.x >= s / 2 && o.x <= WIDTH - s / 2 && o.y >= s / 2 && o.y <= 1 - s / 2);
        for (const q of items.slice(0, n)) assert.ok(Math.hypot(o.x - q.x, o.y - q.y) >= s * 1.1);
      });
    }
});
