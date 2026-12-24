// Rules and computer player. No DOM, so `node --test` can check it.
// n × n boxes. Lines are numbers: first the horizontal ones, row by row, then the vertical ones.
const shapes = new Map();
function shape(n) { // the boxes beside each line, the lines around each box, random keys for the hash
  if (shapes.has(n)) return shapes.get(n);
  const H = n * (n + 1), boxes = [], beside = Array.from({ length: 2 * H }, () => []);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const v = H + r * (n + 1) + c, around = [r * n + c, (r + 1) * n + c, v, v + 1];
    around.forEach((l) => beside[l].push(boxes.length));
    boxes.push(around);
  }
  const keys = beside.map(() => Math.floor(Math.random() * 2 ** 52));
  shapes.set(n, { boxes, beside, keys });
  return shapes.get(n);
}
export class Field {
  constructor(n, lines = []) {
    Object.assign(this, { n, ...shape(n) });
    this.drawn = new Uint8Array(this.beside.length);
    this.sides = new Uint8Array(n * n);
    this.left = this.drawn.length;
    this.lo = 0; this.hi = 0;
    lines.forEach((l) => this.draw(l));
  }
  toggle(l) { const k = this.keys[l]; this.lo ^= k % 2 ** 26; this.hi ^= Math.floor(k / 2 ** 26); }
  get key() { return this.hi * 2 ** 26 + this.lo; }
  draw(l) { // returns the boxes that this line completes
    this.drawn[l] = 1; this.left--; this.toggle(l);
    return this.beside[l].filter((b) => ++this.sides[b] === 4);
  }
  undraw(l) {
    this.drawn[l] = 0; this.left++; this.toggle(l);
    for (const b of this.beside[l]) this.sides[b]--;
  }
  open(b, not = -1) { return this.boxes[b].find((l) => !this.drawn[l] && l !== not); }
  other(l, b) { return this.beside[l].find((x) => x !== b); }
}
const free = (f) => [...f.drawn.keys()].filter((l) => !f.drawn[l]);
const closing = (f) => free(f).filter((l) => f.beside[l].some((b) => f.sides[b] === 3));
const isSafe = (f, l) => f.beside[l].every((b) => f.sides[b] < 2); // gives no box away

// Chains: neighbouring boxes with two sides each. Whoever opens one gives all its boxes away.
function chains(f) {
  const seen = new Set(), found = [];
  for (let b = 0; b < f.sides.length; b++) {
    if (f.sides[b] !== 2 || seen.has(b)) continue;
    const boxes = [b], ends = []; let inner = -1;
    seen.add(b);
    for (const x of boxes) for (const l of f.boxes[x]) {
      if (f.drawn[l]) continue;
      const y = f.other(l, x);
      if (y !== undefined && f.sides[y] === 2) { inner = l; if (!seen.has(y)) { seen.add(y); boxes.push(y); } } else ends.push(l);
    }
    const loop = !ends.length;
    const length = boxes.length, alone = ends.every((l) => f.beside[l].length === 1);
    // Two boxes: the line between them is best, then the other side cannot hand them back.
    // A long chain that ends at an open box: it matters at which end it is opened.
    found.push({ length, loop, alone, lines: length === 2 || loop ? [inner] : length > 2 && !alone ? ends : [ends[0]] });
  }
  return found.sort((a, b) => a.length - b.length);
}
// All moves worth a look. A free box is always taken, with one exception: in a chain,
// the last two boxes can be handed back, and then the other side has to move.
function candidates(f) {
  const choice = [];
  for (let b = 0; b < f.sides.length; b++) {
    if (f.sides[b] !== 3) continue;
    const l = f.open(b), y = f.other(l, b);
    if (y === undefined || f.sides[y] !== 2) return { free: true, moves: [l] };
    choice.push(l, f.open(y, l));
  }
  if (choice.length) return { free: true, moves: [...new Set(choice)] };
  const safe = free(f).filter((l) => isSafe(f, l)), all = chains(f), seen = new Set();
  const opening = all.filter((c) => { // equal chains need only one look
    const k = c.length + (c.loop ? 'o' : '-');
    return !c.alone || (!seen.has(k) && seen.add(k));
  });
  return { free: false, safe, chains: all, moves: [...safe, ...opening.flatMap((c) => c.lines)] };
}
function estimate({ safe, chains: all }) { // for the player who has to open the next chain
  if (safe.length) return 0;
  let value = 0, sign = -1, control = 0, last = 0;
  for (const c of all) {
    if (c.length < 3) { value += sign * c.length; sign = -sign; continue; }
    control += c.length - (c.loop ? 8 : 4);
    last = c.loop ? last || 8 : 4;
  }
  return value + sign * Math.max(control + last, 0);
}
const STOP = Symbol('time');
// Boxes still to come: own minus other, with best play as far as the search looks.
function search(f, depth, alpha, beta, memo, end) {
  if (!f.left) return 0;
  const old = memo.get(f.key);
  if (old && old.depth >= depth) {
    if (old.kind === 0 || (old.kind > 0 && old.value >= beta) || (old.kind < 0 && old.value <= alpha)) return old.value;
  }
  if (performance.now() > end) throw STOP;
  const c = candidates(f);
  if (!c.free && depth <= 0) { memo.cut = true; return estimate(c); }
  const a0 = alpha; let best = -Infinity;
  for (const l of c.moves) {
    const got = f.draw(l).length;
    let v;
    try {
      v = got ? got + search(f, depth, alpha - got, beta - got, memo, end) : -search(f, depth - 1, -beta, -alpha, memo, end);
    } finally { f.undraw(l); }
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  memo.set(f.key, { depth, value: best, kind: best <= a0 ? -1 : best >= beta ? 1 : 0 });
  return best;
}
const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const shuffle = (list, rng) => list.map((x) => [rng(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

// The best move after a search with a time limit in ms: { line, value, exact }.
export function bestMove(field, ms = 600, rng = Math.random) {
  const f = new Field(field.n, field.drawn.reduce((a, d, l) => (d ? [...a, l] : a), [])), end = performance.now() + ms;
  const { moves } = candidates(f);
  let order = shuffle(moves, rng), result = { line: order[0], value: 0, exact: false };
  if (moves.length === 1) return result;
  for (let depth = 1; depth <= f.left; depth++) {
    const memo = new Map(); memo.cut = false;
    let best = -Infinity, line = order[0];
    try {
      for (const l of order) {
        const got = f.draw(l).length;
        let v;
        try {
          v = got ? got + search(f, depth, best - got, Infinity, memo, end) : -search(f, depth - 1, -Infinity, -best, memo, end);
        } finally { f.undraw(l); }
        if (v > best) { best = v; line = l; }
      }
    } catch (e) { if (e !== STOP) throw e; return result; }
    result = { line, value: best, exact: !memo.cut };
    if (result.exact) return result;
    order = [line, ...order.filter((l) => l !== line)];
  }
  return result;
}
export function computerMove(f, level, ms, rng = Math.random) {
  if (level === 'hard') return bestMove(f, ms, rng).line;
  const close = closing(f);
  if (close.length && (level === 'medium' || rng() < 0.6)) return pick(close, rng);
  if (level === 'easy') return pick(free(f), rng);
  const safe = free(f).filter((l) => isSafe(f, l));
  return safe.length ? pick(safe, rng) : chains(f)[0].lines[0];
}
