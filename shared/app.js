import { Board, computerMove, grow } from './engine.js';
import { nextFirst } from './next.js';

const GAME = document.body.dataset.game;
const T = {
  de: {
    vier: { title: 'Vier in einer Reihe', intro: 'Werft abwechselnd Steine ein: Spalte antippen, dann noch einmal tippen (oder Tasten 1 bis 7). Wer zuerst vier in einer Reihe hat, gewinnt: waagrecht, senkrecht oder diagonal.', colors: ['Gelb', 'Rot'] },
    gobang: { title: 'Gobang', intro: 'Setzt abwechselnd Steine auf die Kreuzungen: antippen, dann zum Setzen noch einmal tippen. Wer zuerst fünf in einer Reihe hat, gewinnt: waagrecht, senkrecht oder diagonal.', colors: ['Schwarz', 'Weiß'] },
    other: 'English', all: 'Alle Spiele', two: 'Zu zweit', computer: 'Gegen den Computer', level: 'Computer', easy: 'Leicht', medium: 'Mittel', hard: 'Schwer',
    start: 'Neues Spiel', resume: 'Spiel fortsetzen', next: 'Nächste Runde', undo: 'Zug zurück', quit: 'Zum Menü', you: 'Du', pc: 'Computer',
    turn: (n) => `${n} ist am Zug.`, yours: 'Du bist am Zug.', think: 'Der Computer überlegt …', wins: (n) => `${n} gewinnt!`, youWin: 'Du gewinnst!', draw: 'Unentschieden!', again: 'Zum Setzen noch einmal tippen.', column: (n) => `Spalte ${n} gewählt. Zum Einwerfen noch einmal tippen.`, full: 'Diese Spalte ist voll.',
    settings: 'Einstellungen', boardSize: 'Brett', fixed: '15 × 15', growing: 'Wächst mit', done: 'Fertig', changed: 'Eingestellt: Das Brett wächst mit.',
    info: { fixed: 'Das normale Brett mit festem Rand.', growing: 'Liegt ein Stein nahe am Rand, kommen dort neue Linien dazu, bis höchstens 25 × 25.' },
    name: (c) => `Name für ${c}`, board: 'Spielbrett', cell: (r, c, s) => `Reihe ${r}, Spalte ${c}: ${s}`, empty: 'frei',
    privacy: 'Keine Werbung, kein Tracking. Namen und Punkte bleiben auf diesem Gerät.', source: 'Quellcode',
  },
  en: {
    vier: { title: 'Four in a Row', intro: 'Take turns to drop discs: tap a column, then tap it again (or use keys 1 to 7). The first to get four in a row wins: across, down or diagonal.', colors: ['Yellow', 'Red'] },
    gobang: { title: 'Gobang', intro: 'Take turns to put stones on the crossings: tap one, then tap it again to place the stone. The first to get five in a row wins: across, down or diagonal.', colors: ['Black', 'White'] },
    other: 'Deutsch', all: 'All games', two: 'Two players', computer: 'Against the computer', level: 'Computer', easy: 'Easy', medium: 'Medium', hard: 'Hard',
    start: 'New game', resume: 'Continue game', next: 'Next round', undo: 'Undo', quit: 'Menu', you: 'You', pc: 'Computer',
    turn: (n) => `${n} to move.`, yours: 'Your move.', think: 'The computer is thinking …', wins: (n) => `${n} wins!`, youWin: 'You win!', draw: 'A draw!', again: 'Tap again to place the stone.', column: (n) => `Column ${n} selected. Tap again to drop the disc.`, full: 'This column is full.',
    settings: 'Settings', boardSize: 'Board', fixed: '15 × 15', growing: 'Growing', done: 'Done', changed: 'Settings: the board grows.',
    info: { fixed: 'The normal board with a fixed edge.', growing: 'A stone near the edge adds new lines on that side, up to 25 × 25.' },
    name: (c) => `Name for ${c}`, board: 'Board', cell: (r, c, s) => `Row ${r}, column ${c}: ${s}`, empty: 'free',
    privacy: 'No ads, no tracking. Names and scores stay on this device.', source: 'Source code',
  },
};
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const KEY = 'spiele-' + GAME;
const cfg = { lang: navigator.language?.startsWith('de') ? 'de' : 'en', mode: 'two', level: 'easy', names: ['', ''], game: null };
try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY))); } catch { /* storage blocked or damaged: use defaults */ }
cfg.board = 'fixed'; // every page load starts with the normal game
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* play on without saving */ } };

// g: { mode, level, board, names, points, first, moves }. moves: [row, column] counted from the
// top left corner of the board at the start, so negative after it has grown up or left. Player 1 always has the first colour;
// `first` says who begins the round. In computer mode player 2 is the computer.
let g = null, board = new Board(GAME), ghost = -1, note = '', timer = 0, settingsOpen = false;
const t = () => T[cfg.lang];
const colors = () => t()[GAME].colors;
const turn = () => (board.turnCount % 2 ? 3 - g.first : g.first);
const over = () => board.winner > 0 || board.full;
const pcTurn = () => g.mode === 'computer' && turn() === 2 && !over();
const name = (p) => (g.mode === 'computer' ? [t().you, t().pc][p - 1] : g.names[p - 1].trim() || colors()[p - 1]);

/* ---------- board ---------- */
let cols = 0, rows = 0, cells = [];
function drawGrid() { // new buttons when the size of the board has changed
  if (board.cols === cols && board.rows === rows) return;
  const focused = cells.includes(document.activeElement);
  ({ cols, rows } = board);
  $('board').style.setProperty('--cols', cols);
  if (!board.drop) $('board').style.setProperty('--ratio', cols / rows);
  cells = Array.from({ length: board.size }, (_, i) => makeCell(i));
  $('board').replaceChildren(...cells);
  const at = focused ? board.moves.at(-1) ?? 0 : 0;
  cells[at].tabIndex = 0;
  if (focused) cells[at].focus({ preventScroll: true });
}
function makeCell(i) {
  const b = el('button', { type: 'button', tabIndex: -1 }), r = Math.floor(i / cols), c = i % cols;
  if (GAME === 'gobang') { // the lines end at the outer crossings
    if (c === 0 || c === cols - 1) { b.style.setProperty('--bw', '50%'); b.style.setProperty('--x', c ? '0%' : '100%'); }
    if (r === 0 || r === rows - 1) { b.style.setProperty('--bh', '50%'); b.style.setProperty('--y', r ? '0%' : '100%'); }
  }
  b.style.setProperty('--fall', r + 1);
  return b;
}
const star = (i) => GAME === 'gobang' && [3, 7, 11].includes((i % cols) - board.left) && [3, 7, 11].includes(Math.floor(i / cols) - board.top);
function drawBoard(fresh = -1) {
  drawGrid();
  const active = g && !over() && !pcTurn(), won = board.winningCells(), last = board.moves.at(-1);
  $('board').className = active ? 't' + turn() : 'idle';
  $('board').setAttribute('aria-label', t().board);
  cells.forEach((b, i) => {
    const p = board.cells[i];
    b.className = 'cell' + (star(i) ? ' star' : '') + (p ? ' p' + p : i === ghost ? ' g' + turn() : '')
      + (board.drop && ghost >= 0 && i % cols === ghost % cols ? ' col' : '') + (i === last ? ' last' : '') + (won.includes(i) ? ' won' : '') + (i === fresh && board.drop ? ' new' : '');
    b.setAttribute('aria-label', t().cell(Math.floor(i / cols) + 1, (i % cols) + 1, p ? colors()[p - 1] : t().empty));
  });
}
function tap(i) {
  if (!g || over() || pcTurn()) return;
  const to = board.target(i);
  if (to < 0) {
    if (board.drop) { ghost = -1; note = t().full; draw(); }
    return;
  }
  // Two steps against wrong touches on a whiteboard or phone:
  // the first tap shows the stone, the second one places it.
  if (ghost !== to) {
    ghost = to;
    note = board.drop ? t().column((i % cols) + 1) : t().again;
    return draw();
  }
  move(to);
}
$('board').addEventListener('click', (e) => { const i = cells.indexOf(e.target); if (i >= 0) tap(i); });
$('board').addEventListener('keydown', (e) => {
  const i = cells.indexOf(e.target), c = i % cols;
  const to = { ArrowLeft: c ? i - 1 : i, ArrowRight: c < cols - 1 ? i + 1 : i, ArrowUp: i - cols, ArrowDown: i + cols }[e.key];
  if (to === undefined || i < 0) return;
  e.preventDefault();
  if (cells[to]) { cells[i].tabIndex = -1; cells[to].tabIndex = 0; cells[to].focus(); }
});
addEventListener('keydown', (e) => {
  if (GAME === 'vier' && /^[1-7]$/.test(e.key) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.target.tagName !== 'INPUT') tap(+e.key - 1);
});

/* ---------- game flow ---------- */
function move(i) {
  board.place(i, turn());
  ghost = -1; note = '';
  if (board.winner) g.points[board.winner - 1]++;
  g.moves.push([Math.floor(i / cols) - board.top, (i % cols) - board.left]);
  if (g.board === 'growing' && !board.winner) board = grow(board);
  cfg.game = g; save();
  draw(i);
  if (over()) $('next').focus({ preventScroll: true });
  computer();
}
function build() { // the board from the list of moves, with every growth step
  board = new Board(GAME);
  for (const [r, c] of g.moves) {
    board.place((r + board.top) * board.cols + c + board.left, turn());
    if (g.board === 'growing' && !board.winner) board = grow(board);
  }
}
function computer() {
  clearTimeout(timer);
  if (pcTurn()) timer = setTimeout(() => move(computerMove(board, 2, g.level)), 550); // lets the last stone land first
}
function start() {
  g = { mode: cfg.mode, level: cfg.level, board: cfg.board, names: [...cfg.names], points: [0, 0], first: 1, moves: [] };
  round();
}
function round() {
  board = new Board(GAME); ghost = -1; note = ''; g.moves = [];
  cfg.game = g; save(); draw(); scrollTo(0, 0); computer();
}
function next() { g.first = nextFirst(g.first, g.points, board.winner); round(); }
function undo() {
  clearTimeout(timer);
  const back = () => { if (board.winner) g.points[board.winner - 1]--; g.moves.pop(); build(); };
  back();
  if (pcTurn() && board.turnCount) back(); // take back the computer's answer and your own move
  ghost = -1; note = ''; save(); draw(); computer();
}
function resume() {
  g = cfg.game; ghost = -1; note = '';
  cfg.board = g.board ??= 'fixed';
  // older versions saved cell numbers
  g.moves = g.moves.map((m) => (typeof m === 'number' ? [Math.floor(m / board.cols), m % board.cols] : m));
  build();
  draw(); scrollTo(0, 0); computer();
}
function menu() {
  clearTimeout(timer);
  g = null; board = new Board(GAME); ghost = -1; settingsOpen = false;
  draw();
}

/* ---------- drawing ---------- */
function seg(id, key, values) {
  $(id).replaceChildren(...values.map((v) => {
    const b = el('button', { type: 'button', textContent: t()[v], onclick: () => { cfg[key] = v; save(); draw(); $(id).querySelector('[aria-pressed=true]').focus(); } });
    b.setAttribute('aria-pressed', cfg[key] === v);
    return b;
  }));
}
function drawMenu() {
  seg('modes', 'mode', ['two', 'computer']);
  seg('levels', 'level', ['easy', 'medium', 'hard']);
  $('names').hidden = cfg.mode !== 'two';
  $('levelBox').hidden = cfg.mode !== 'computer';
  [0, 1].forEach((i) => {
    const f = $('name' + i);
    f.value = cfg.names[i]; f.placeholder = colors()[i];
    f.setAttribute('aria-label', t().name(colors()[i]));
  });
  $('resume').hidden = !cfg.game;
  if (!$('gear')) return; // only Gobang has settings
  seg('boards', 'board', ['fixed', 'growing']);
  $('boardInfo').textContent = t().info[cfg.board];
  $('changed').hidden = cfg.board === 'fixed';
}
function drawPlay() {
  $('scores').replaceChildren(...[1, 2].map((p) => {
    const d = el('div', { className: !over() && turn() === p ? 'turn' : '' }, el('span', { textContent: name(p) }), el('b', { textContent: g.points[p - 1] }));
    d.style.cssText = `--p:var(--p${p});--on:var(--on${p})`;
    return d;
  }));
  const pc = g.mode === 'computer';
  $('msg').textContent = board.winner ? (pc && board.winner === 1 ? t().youWin : t().wins(name(board.winner)))
    : board.full ? t().draw : note || (pcTurn() ? t().think : pc ? t().yours : t().turn(name(turn())));
  $('next').hidden = !over();
  $('undo').disabled = !board.turnCount || (pc && board.turnCount === 1 && g.first === 2);
}
function draw(fresh) {
  document.documentElement.lang = cfg.lang;
  document.title = t()[GAME].title;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t()[e.dataset.t] ?? t()[GAME][e.dataset.t];
  $('lang').textContent = t().other; $('lang').lang = cfg.lang === 'de' ? 'en' : 'de';
  $('menu').hidden = !!g || settingsOpen; $('play').hidden = !g;
  if ($('gear')) {
    $('settings').hidden = !!g || !settingsOpen; $('gear').hidden = !!g;
    $('gear').setAttribute('aria-label', t().settings); $('gear').setAttribute('aria-expanded', settingsOpen);
  }
  document.body.classList.toggle('playing', !!g);
  if (g) drawPlay(); else drawMenu();
  drawBoard(fresh);
}
$('menu').onsubmit = (e) => { e.preventDefault(); start(); };
[0, 1].forEach((i) => { $('name' + i).oninput = (e) => { cfg.names[i] = e.target.value; save(); }; });
$('lang').onclick = () => { cfg.lang = cfg.lang === 'de' ? 'en' : 'de'; note = ''; ghost = -1; save(); draw(); };
if ($('gear')) $('gear').onclick = $('done').onclick = () => { settingsOpen = !settingsOpen; draw(); scrollTo(0, 0); $('gear').focus(); };
$('resume').onclick = resume; $('next').onclick = next; $('undo').onclick = undo; $('quit').onclick = menu;
draw();
