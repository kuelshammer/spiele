// Rules and computer player for "k in a row" games. No DOM, so `node --test` can check it.
export const GAMES = {
  vier: { cols: 7, rows: 6, k: 4, drop: true, value: [0, 1, 10, 60], width: 7 },
  gobang: { cols: 15, rows: 15, k: 5, drop: false, value: [0, 1, 12, 110, 1100], width: 9 },
};
const WIN = 1e7;

export class Board {
  constructor(game, size = {}) { // size: { cols, rows } other than the usual ones
    Object.assign(this, GAMES[game], size, { game });
    this.top = this.left = 0; // lines added by grow() above and to the left
    const { cols, rows, k } = this;
    this.size = cols * rows;
    this.cells = new Int8Array(this.size); // 0 empty, 1 or 2 player
    this.moves = [];
    // A window is a run of k cells. The game is won when one player fills a window.
    this.windows = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
          const r2 = r + (k - 1) * dr, c2 = c + (k - 1) * dc;
          if (r2 < rows && c2 >= 0 && c2 < cols)
            this.windows.push(Array.from({ length: k }, (_, i) => (r + i * dr) * cols + c + i * dc));
        }
    this.at = Array.from({ length: this.size }, () => []);
    this.windows.forEach((w, n) => w.forEach((i) => this.at[i].push(n)));
    this.count = [null, new Int8Array(this.windows.length), new Int8Array(this.windows.length)];
    this.score = 0; // open windows of player 1 minus those of player 2
    this.winner = 0;
  }
  get turnCount() { return this.moves.length; }
  get full() { return this.moves.length === this.size; }

  // The cell a stone really takes: with gravity the lowest free cell of the column. -1: not possible.
  target(i) {
    if (!this.drop) return this.cells[i] ? -1 : i;
    for (let j = this.size - this.cols + (i % this.cols); j >= 0; j -= this.cols) if (!this.cells[j]) return j;
    return -1;
  }
  value1(n) { // value of window n from the view of player 1
    const a = this.count[1][n], b = this.count[2][n];
    return a && b ? 0 : a ? this.value[a] ?? 0 : -(this.value[b] ?? 0);
  }
  place(i, p) {
    this.cells[i] = p;
    this.moves.push(i);
    for (const n of this.at[i]) {
      this.score -= this.value1(n);
      if (++this.count[p][n] === this.k) this.winner = p;
      this.score += this.value1(n);
    }
  }
  undo() {
    const i = this.moves.pop(), p = this.cells[i];
    this.cells[i] = 0;
    this.winner = 0; // nobody can move after a win
    for (const n of this.at[i]) {
      this.score -= this.value1(n);
      this.count[p][n]--;
      this.score += this.value1(n);
    }
    return i;
  }
  winningCells() {
    if (!this.winner) return [];
    return [...new Set(this.windows.filter((_, n) => this.count[this.winner][n] === this.k).flat())];
  }

  // Cells worth a look, best first: { i, gain, wins, blocks }
  candidates(p) {
    const { cells, cols, rows, k, count, value } = this, list = [];
    const add = (i) => {
      let gain = 0, wins = false, blocks = false;
      for (const n of this.at[i]) {
        const own = count[p][n], other = count[3 - p][n];
        if (!other) { gain += value[own] * 1.2 + 1; if (own === k - 1) wins = true; }
        if (!own) { gain += value[other]; if (other === k - 1) blocks = true; }
      }
      list.push({ i, gain, wins, blocks });
    };
    if (this.drop) {
      for (let c = 0; c < cols; c++) { const i = this.target(c); if (i >= 0) add(i); }
    } else if (!this.moves.length) {
      add((rows >> 1) * cols + (cols >> 1));
    } else {
      const seen = new Uint8Array(this.size); // only cells at most two steps from a stone
      for (const m of this.moves) {
        const r = Math.floor(m / cols), c = m % cols;
        for (let y = Math.max(0, r - 2); y <= Math.min(rows - 1, r + 2); y++)
          for (let x = Math.max(0, c - 2); x <= Math.min(cols - 1, c + 2); x++) {
            const i = y * cols + x;
            if (!cells[i] && !seen[i]) { seen[i] = 1; add(i); }
          }
      }
      if (!list.length) cells.forEach((v, i) => { if (!v) add(i); });
    }
    return list.sort((a, b) => b.gain - a.gain);
  }
}

// Growing board: a stone on one of the two outer lines adds GROW lines on that side, up to
// LIMIT lines in each direction. Returns the bigger board, or the same one.
const GROW = 3;
export const LIMIT = 25;
export function grow(board) {
  const { cols, rows } = board, last = board.moves.at(-1);
  const r = Math.floor(last / cols), c = last % cols;
  const more = (near, now) => (near ? Math.min(GROW, LIMIT - now) : 0);
  const top = more(r < 2, rows), bottom = more(r > rows - 3, rows);
  const left = more(c < 2, cols), right = more(c > cols - 3, cols);
  if (!(top + bottom + left + right)) return board;
  const next = new Board(board.game, { cols: cols + left + right, rows: rows + top + bottom });
  next.top = board.top + top; next.left = board.left + left;
  for (const i of board.moves) next.place((Math.floor(i / cols) + top) * next.cols + (i % cols) + left, board.cells[i]);
  return next;
}

// Moves that matter: win at once, else stop a win, else the best few.
function useful(board, p) {
  const all = board.candidates(p);
  const win = all.find((m) => m.wins);
  if (win) return [win];
  const block = all.filter((m) => m.blocks);
  return block.length ? block : all.slice(0, board.width);
}

function search(board, p, depth, alpha, beta, ply, clock) {
  if (board.full) return 0;
  if ((++clock.nodes & 255) === 0 && performance.now() > clock.end) throw clock;
  const moves = useful(board, p);
  if (moves[0].wins) return WIN - ply;
  // At the horizon only forced replies are played on.
  if (depth <= 0 && (!moves[0].blocks || depth < -8)) return p === 1 ? board.score : -board.score;
  let best = -Infinity;
  for (const { i } of moves) {
    board.place(i, p);
    let v;
    try { v = -search(board, 3 - p, depth - 1, -beta, -alpha, ply + 1, clock); } finally { board.undo(); }
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

// level: easy | medium | hard. Returns the cell for player p.
export function computerMove(board, p, level, { ms = 600, rng = Math.random } = {}) {
  const all = board.candidates(p), moves = useful(board, p);
  if (level === 'easy') {
    // Sees its own win, but overlooks every third threat, and likes variety.
    if (moves[0].wins || (moves[0].blocks && rng() < 0.67)) return moves[0].i;
    const few = all.slice(0, board.drop ? 5 : 8);
    return few[Math.floor(rng() * few.length)].i;
  }
  if (moves.length === 1) return moves[0].i;
  const maxDepth = level === 'medium' ? 2 : 30, clock = { nodes: 0, end: performance.now() + ms };
  let order = moves.map((m) => ({ i: m.i, v: 0 }));
  try {
    for (let depth = 1; depth <= maxDepth; depth++) {
      const next = [];
      let alpha = -Infinity;
      for (const { i } of order) {
        board.place(i, p);
        let v;
        try { v = board.winner ? WIN : -search(board, 3 - p, depth - 1, -Infinity, -alpha, 1, clock); } finally { board.undo(); }
        next.push({ i, v });
        if (v > alpha) alpha = v;
      }
      order = next.sort((a, b) => b.v - a.v); // stable sort: the first best move stays first
      if (Math.abs(order[0].v) > WIN / 2 || depth > board.size - board.turnCount) break;
    }
  } catch (e) { if (e !== clock) throw e; /* time is up: use the last finished depth */ }
  return order[0].i;
}
