import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, START, maskOf, cellsOf, isL, moves, movesL, movesStones, after, solve, valueOf, computerMove } from './l-spiel/logic.js';

const start = { own: START.ls[0], other: START.ls[1], stones: START.stones };
const bits = (m) => cellsOf(m).length;
function* positions() {
  for (const own of PLACES) for (const other of PLACES) if (!(own & other))
    for (let a = 0; a < 16; a++) for (let b = a + 1; b < 16; b++) { const stones = maskOf([a, b]); if (!(stones & (own | other))) yield { own, other, stones }; }
}
test('48 places of four squares; other shapes are refused', () => {
  assert.equal(PLACES.length, 48);
  assert.ok(PLACES.every((p) => bits(p) === 4));
  assert.ok(isL(maskOf([0, 1, 2, 4])) && isL(maskOf([0, 4, 8, 9])));
  for (const no of [[0, 1, 2, 3], [0, 1, 4, 5], [0, 1, 2, 5], [0, 1, 5, 6], [0, 1, 2], [2, 3, 4, 8]]) assert.ok(!isL(maskOf(no)));
});
test('moves from the start are legal and complete', () => {
  assert.ok(isL(start.own) && isL(start.other) && !(start.own & start.other) && !(start.stones & (start.own | start.other)));
  const list = moves(start);
  assert.equal(new Set(list.map((m) => m.place + '/' + m.stones)).size, list.length);
  assert.equal(list.length, movesL(start).length * 13); // stay, or 2 stones on 6 free squares
  for (const m of list) {
    assert.notEqual(m.place, start.own);
    assert.ok(isL(m.place) && !(m.place & (start.other | start.stones)) && !(m.stones & (m.place | start.other)));
    assert.ok(bits(m.stones) === 2 && bits(m.stones & start.stones) >= 1);
  }
  assert.equal(movesStones(start.stones, start.own | start.other).length, 13);
});
test('the solution covers all 18368 positions and nobody can force a win from the start', () => {
  assert.equal(solve().size, 18368); // 2296 without turned and mirrored ones, times 8
  assert.equal(valueOf(start), 0);
});
test('the solution fits the rules in every position', () => {
  for (const pos of positions()) {
    const v = valueOf(pos), next = moves(pos).map((m) => valueOf(after(pos, m)));
    if (!next.length) assert.equal(v, -1);
    else if (v > 0) assert.equal(v, -Math.max(...next.filter((x) => x < 0)));
    else if (v < 0) assert.ok(next.every((x) => x > 0) && -v - 2 === Math.max(...next));
    else assert.ok(next.includes(0) && !next.some((x) => x < 0));
  }
});
test('hard never loses and beats easy; every computer move is legal', () => {
  let s = 5; const rng = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const play = (one, two) => {
    let pos = start;
    for (let n = 0; n < 150; n++) {
      if (!movesL(pos).length) return n % 2 ? 1 : 2; // the player to move has lost
      const m = computerMove(pos, n % 2 ? two : one, rng);
      assert.ok(movesL(pos).includes(m.place) && movesStones(pos.stones, pos.other | m.place).includes(m.stones));
      pos = after(pos, m);
    }
    return 0;
  };
  let won = 0;
  for (let g = 0; g < 10; g++) { const w = g % 2 ? play('hard', 'easy') === 1 : play('easy', 'hard') === 2; won += w; }
  assert.ok(won >= 9, `hard won ${won} of 10`);
  for (let g = 0; g < 4; g++) assert.notEqual(g % 2 ? play('hard', 'medium') : 3 - (play('medium', 'hard') || 3), 2);
});
