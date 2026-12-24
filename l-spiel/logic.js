// L game by Edward de Bono: rules, complete solution and computer player. No DOM, so it can be
// checked with `node --test`. Sets of squares are bit masks; square i is row i >> 2, column i & 3.
export const maskOf = (cells) => cells.reduce((m, i) => m | (1 << i), 0);
export const cellsOf = (mask) => Array.from({ length: 16 }, (_, i) => i).filter((i) => mask & (1 << i));

// The 48 places of an L: 3 long, 1 foot, in 8 directions.
export const PLACES = (() => {
  const found = new Set();
  let shape = [[0, 0], [1, 0], [2, 0], [2, 1]];
  for (let i = 0; i < 8; i++) {
    shape = shape.map(([r, c]) => (i === 4 ? [r, -c] : [c, -r])); // quarter turns, one flip
    for (let y = -3; y < 7; y++) for (let x = -3; x < 7; x++) {
      const at = shape.map(([r, c]) => [r + y, c + x]);
      if (at.every(([r, c]) => r >= 0 && r < 4 && c >= 0 && c < 4)) found.add(maskOf(at.map(([r, c]) => r * 4 + c)));
    }
  }
  return [...found].sort((a, b) => a - b);
})();
const isPlace = new Set(PLACES);
export const isL = (mask) => isPlace.has(mask);

// A position from the view of the player to move: { own, other, stones } (three masks).
// L places the player can move to; none means the game is lost.
export const movesL = ({ own, other, stones }) => PLACES.filter((p) => p !== own && !(p & (other | stones)));
// All ways to leave the stones: as they are, or one of them on another free square.
export function movesStones(stones, taken) {
  const list = [stones];
  for (let a = 0; a < 16; a++) if (stones & (1 << a))
    for (let b = 0; b < 16; b++) if (!((taken | stones) & (1 << b))) list.push((stones ^ (1 << a)) | (1 << b));
  return list;
}
// All complete moves { place, stones }
export const moves = (pos) => movesL(pos).flatMap((place) => movesStones(pos.stones, pos.other | place).map((stones) => ({ place, stones })));
export const after = (pos, m) => ({ own: pos.other, other: m.place, stones: m.stones });

/* ---------- solution ---------- */
const placeNo = new Map(PLACES.map((p, i) => [p, i]));
const PAIRS = [], pairNo = new Map();
for (let a = 0; a < 16; a++) for (let b = a + 1; b < 16; b++) { pairNo.set((1 << a) | (1 << b), PAIRS.length); PAIRS.push((1 << a) | (1 << b)); }
const key = (pos) => (placeNo.get(pos.own) * 48 + placeNo.get(pos.other)) * 120 + pairNo.get(pos.stones);

// For every position: 0 = nobody can force a win, n > 0 = the player to move wins with the n-th
// move from now (both sides counted), n < 0 = loses after -n - 1 more moves.
let table = null;
export function solve() {
  if (table) return table;
  const all = [];
  for (const own of PLACES) for (const other of PLACES) if (!(own & other))
    for (const stones of PAIRS) if (!(stones & (own | other))) all.push({ own, other, stones });
  const value = new Int8Array(48 * 48 * 120);
  let open = all.map((pos) => ({ k: key(pos), next: Int32Array.from(moves(pos), (m) => key(after(pos, m))) }));
  for (let round = 1; ; round++) {
    const done = [], rest = [];
    for (const s of open) {
      let lost = true, won = false;
      for (const n of s.next) { const v = value[n]; if (v < 0) { won = true; break; } if (v === 0) lost = false; }
      if (won) done.push([s.k, round - 1]); else if (lost) done.push([s.k, -round]); else rest.push(s);
    }
    if (!done.length) break;
    for (const [k, v] of done) value[k] = v; // after the round, so that every count is the shortest one
    open = rest;
  }
  table = { value, size: all.length };
  return table;
}
export const valueOf = (pos) => solve().value[key(pos)];

// level: easy | medium | hard
export function computerMove(pos, level, rng = Math.random) {
  const list = moves(pos), pick = (a) => a[Math.floor(rng() * a.length)];
  if (level === 'easy') return pick(list);
  const rated = list.map((m) => ({ m, v: valueOf(after(pos, m)) })); // v from the view of the other player
  if (level === 'medium') { // sees a win now, and mostly avoids losing at once
    const win = rated.filter((r) => r.v === -1), safe = rated.filter((r) => r.v !== 1);
    return pick(win.length ? win : safe.length && rng() < 0.8 ? safe : rated).m;
  }
  const lost = rated.filter((r) => r.v < 0);
  if (lost.length) { const best = Math.max(...lost.map((r) => r.v)); return pick(lost.filter((r) => r.v === best)).m; }
  const even = rated.filter((r) => r.v === 0);
  if (!even.length) { const best = Math.max(...rated.map((r) => r.v)); return pick(rated.filter((r) => r.v === best)).m; }
  // Nothing to force: choose the position where most answers of the other player are mistakes.
  const traps = even.map(({ m }) => {
    const next = after(pos, m), answers = moves(next);
    return { m, share: answers.filter((a) => valueOf(after(next, a)) > 0).length / answers.length };
  });
  const best = Math.max(...traps.map((x) => x.share));
  return pick(traps.filter((x) => x.share > best - 0.03)).m;
}
// Usual start: stones in two corners, the two Ls hooked together in the middle.
export const START = { ls: [maskOf([1, 2, 6, 10]), maskOf([5, 9, 13, 14])], stones: maskOf([0, 15]) };
