import { START, maskOf, cellsOf, isL, movesL, after, computerMove } from './logic.js';
import { nextFirst } from '../shared/next.js';

const T = {
  de: {
    title: 'L-Spiel', other: 'English', all: 'Alle Spiele', two: 'Zu zweit', computer: 'Gegen den Computer', level: 'Computer', easy: 'Leicht', medium: 'Mittel', hard: 'Schwer',
    intro: 'Legt abwechselnd euer L auf andere Felder. Drehen und Umdrehen ist erlaubt. Danach dürft ihr einen runden Stein versetzen. Wer sein L nicht mehr bewegen kann, verliert.',
    how: 'So geht’s: die vier neuen Felder antippen oder darüberziehen, dann bestätigen.', colors: ['Rot', 'Blau'],
    start: 'Neues Spiel', resume: 'Spiel fortsetzen', next: 'Nächste Runde', undo: 'Zurück', quit: 'Zum Menü', draw: 'Unentschieden', you: 'Du', pc: 'Computer',
    setL: 'L umlegen', endTurn: 'Zug beenden', name: (c) => `Name für ${c}`,
    turn: (n) => `${n}: Wohin kommt dein L?`, count: (n) => `Noch ${n} ${n === 1 ? 'Feld' : 'Felder'} für dein L.`, ready: 'Passt! Jetzt bestätigen.', noL: 'Das ist kein L. Tippe neue Felder an.', same: 'Das L muss sich bewegen. Tippe andere Felder an.', taken: 'Dieses Feld ist besetzt.',
    stone: 'Du darfst einen runden Stein versetzen. Oder beende den Zug.', where: 'Wohin mit dem Stein?', moved: 'Stein versetzt. Jetzt den Zug beenden.',
    think: 'Der Computer überlegt …', stuck: (n) => `${n} kann das L nicht mehr bewegen.`, youStuck: 'Du kannst dein L nicht mehr bewegen.', wins: (n) => `${n} gewinnt!`, youWin: 'Du gewinnst!', drawn: 'Unentschieden!',
    board: 'Spielbrett', cell: (r, c, s) => `Reihe ${r}, Spalte ${c}: ${s}`, empty: 'frei', round: 'runder Stein',
    privacy: 'Keine Werbung, kein Tracking. Namen und Punkte bleiben auf diesem Gerät.', source: 'Quellcode', idea: 'Spielidee: Edward de Bono.',
  },
  en: {
    title: 'L Game', other: 'Deutsch', all: 'All games', two: 'Two players', computer: 'Against the computer', level: 'Computer', easy: 'Easy', medium: 'Medium', hard: 'Hard',
    intro: 'Take turns to put your L on different squares. You may turn it and flip it. Then you may move one round stone. If you cannot move your L, you lose.',
    how: 'How to: tap the four new squares or drag across them, then confirm.', colors: ['Red', 'Blue'],
    start: 'New game', resume: 'Continue game', next: 'Next round', undo: 'Back', quit: 'Menu', draw: 'Call it a draw', you: 'You', pc: 'Computer',
    setL: 'Move the L', endTurn: 'End turn', name: (c) => `Name for ${c}`,
    turn: (n) => `${n}: where does your L go?`, count: (n) => `${n} more ${n === 1 ? 'square' : 'squares'} for your L.`, ready: 'It fits! Now confirm.', noL: 'That is not an L. Tap new squares.', same: 'The L has to move. Tap other squares.', taken: 'This square is taken.',
    stone: 'You may move one round stone. Or end your turn.', where: 'Where does the stone go?', moved: 'Stone moved. Now end your turn.',
    think: 'The computer is thinking …', stuck: (n) => `${n} cannot move the L.`, youStuck: 'You cannot move your L.', wins: (n) => `${n} wins!`, youWin: 'You win!', drawn: 'A draw!',
    board: 'Board', cell: (r, c, s) => `Row ${r}, column ${c}: ${s}`, empty: 'free', round: 'round stone',
    privacy: 'No ads, no tracking. Names and scores stay on this device.', source: 'Source code', idea: 'Game idea: Edward de Bono.',
  },
};
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const KEY = 'spiele-l';
const cfg = { lang: navigator.language?.startsWith('de') ? 'de' : 'en', mode: 'two', level: 'easy', names: ['', ''], game: null };
try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY))); } catch { /* storage blocked or damaged: use defaults */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* play on without saving */ } };

// g: { mode, level, names, points, first, log, drawn }. log: all positions of the round,
// each { own, other, stones } from the view of the player to move.
// The move in progress: sel = tapped squares, placed = the confirmed L (0 before that),
// stones = the round stones now, from = a stone picked up (-1: none).
let g = null, sel = [], placed = 0, stones = 0, from = -1, note = '', timer = 0;
const t = () => T[cfg.lang];
const pos = () => g.log.at(-1);
const turn = () => (g.log.length % 2 ? g.first : 3 - g.first);
const stuck = () => !movesL(pos()).length;
const over = () => g.drawn || stuck();
const pcTurn = () => g.mode === 'computer' && turn() === 2 && !over();
const canPlay = () => g && !over() && !pcTurn();
const name = (p) => (g.mode === 'computer' ? [t().you, t().pc][p - 1] : g.names[p - 1].trim() || t().colors[p - 1]);
const goodL = () => isL(maskOf(sel)) && maskOf(sel) !== pos().own;

/* ---------- game flow ---------- */
function clearMove() { sel = []; placed = 0; stones = pos().stones; from = -1; note = ''; }
function start() {
  g = { mode: cfg.mode, level: cfg.level, names: [...cfg.names], points: [0, 0], first: 1 };
  round();
}
function round() {
  const [a, b] = START.ls; // red begins from its own place, blue from the other one
  g.log = [g.first === 1 ? { own: a, other: b, stones: START.stones } : { own: b, other: a, stones: START.stones }];
  g.drawn = false;
  clearMove(); cfg.game = g; save(); draw(); scrollTo(0, 0); computer();
}
function next() { g.first = nextFirst(g.first, g.points, g.drawn ? 0 : 3 - turn()); round(); }
function tap(i) {
  if (!canPlay()) return;
  const bit = 1 << i;
  if (!placed) {
    if (bit & (pos().other | stones)) note = t().taken;
    else {
      note = '';
      if (sel.length === 4 && !goodL()) sel = [i]; // four wrong squares: start again
      else if (sel.includes(i)) sel = sel.filter((x) => x !== i);
      else sel = sel.length >= 4 ? [i] : [...sel, i];
      if (sel.length === 4 && !goodL()) note = isL(maskOf(sel)) ? t().same : t().noL;
    }
  } else if (stones & bit) from = from === i ? -1 : i;
  else if (from >= 0 && !(bit & (placed | pos().other))) {
    // only one stone may move: a second one starts again from the old places
    const other = stones & ~(1 << from), untouched = pos().stones & other;
    if (untouched) { stones = other | bit; from = -1; } else { stones = pos().stones; from = -1; note = ''; }
  }
  draw();
}
function confirm() {
  if (!placed) {
    if (sel.length !== 4 || !goodL()) return;
    placed = maskOf(sel); sel = []; note = '';
    return draw();
  }
  g.log.push(after(pos(), { place: placed, stones }));
  clearMove();
  if (stuck()) g.points[2 - turn()]++; // the player who has just moved wins
  save(); draw();
  if (over()) $('next').focus({ preventScroll: true });
  computer();
}
function computer() {
  clearTimeout(timer);
  if (!pcTurn()) return;
  timer = setTimeout(() => { // show the move step by step
    const m = computerMove(pos(), g.level);
    sel = cellsOf(m.place); draw();
    timer = setTimeout(() => {
      confirm();
      timer = setTimeout(() => {
        stones = m.stones; draw();
        timer = setTimeout(confirm, m.stones === pos().stones ? 0 : 900);
      }, 500);
    }, 1100);
  }, 600);
}
function undo() {
  clearTimeout(timer);
  if (g.drawn) g.drawn = false;
  else if (!pcTurn() && (placed || sel.length)) { /* only the move in progress goes back */ }
  else {
    const back = () => { if (stuck()) g.points[2 - turn()]--; g.log.pop(); };
    if (g.log.length > 1) back();
    if (pcTurn() && g.log.length > 1) back();
  }
  clearMove(); save(); draw(); computer();
}
function callDraw() { clearTimeout(timer); g.drawn = true; clearMove(); save(); draw(); $('next').focus({ preventScroll: true }); }
function resume() { g = cfg.game; clearMove(); draw(); scrollTo(0, 0); computer(); }
function menu() { clearTimeout(timer); g = null; draw(); }

/* ---------- board ---------- */
const cells = Array.from({ length: 16 }, (_, i) => { const b = el('button', { type: 'button', tabIndex: i ? -1 : 0 }); $('board').append(b); return b; });
function drawBoard() {
  const p = g ? pos() : { own: START.ls[0], other: START.ls[1], stones: START.stones }, me = g ? turn() : 1;
  const own = placed || p.own, chosen = maskOf(sel), last = g && g.log.length > 1 && !placed && !sel.length ? g.log.at(-2) : null;
  $('board').className = canPlay() ? '' : 'idle';
  $('board').setAttribute('aria-label', t().board);
  cells.forEach((b, i) => {
    const bit = 1 << i, stone = (g ? stones : p.stones) & bit;
    // which piece lies here, and does it go on to the neighbour? (for one joined shape)
    const mask = chosen & bit ? chosen : p.other & bit ? p.other : own & bit ? own & ~chosen : 0;
    const who = mask ? (p.other & bit ? 3 - me : me) : 0;
    const joined = (on, d) => on && mask & (1 << (i + d));
    const old = own & bit && !(chosen & bit) && sel.length > 0;
    b.className = ['cell', who && 'p' + who, old && 'old', chosen & bit && 'chosen', stone && 'stone', i === from && 'up',
      stone && last && !(last.stones & bit) && 'fresh',
      joined(i > 3, -4) && 'jt', joined(i < 12, 4) && 'jb', joined(i % 4, -1) && 'jl', joined(i % 4 < 3, 1) && 'jr',
      canPlay() && from >= 0 && !stone && !(bit & (own | p.other)) && 'goal'].filter(Boolean).join(' ');
    b.setAttribute('aria-pressed', !!(chosen & bit) || i === from);
    b.setAttribute('aria-label', t().cell((i >> 2) + 1, (i & 3) + 1, stone ? t().round : who ? t().colors[who - 1] : t().empty));
  });
}
// Drag across squares to paint an L; a tap changes one square.
let path = null;
const cellAt = (e) => {
  const i = cells.indexOf(document.elementFromPoint(e.clientX, e.clientY));
  if (i < 0) return -1;
  const r = cells[i].getBoundingClientRect(), m = r.width * 0.16; // a touched edge does not count
  return e.clientX > r.left + m && e.clientX < r.right - m && e.clientY > r.top + m && e.clientY < r.bottom - m ? i : -1;
};
$('board').addEventListener('pointerdown', (e) => { path = canPlay() && !placed && e.isPrimary ? { cells: [cells.indexOf(e.target)], x: e.clientX, y: e.clientY } : null; });
addEventListener('pointermove', (e) => {
  if (!path || !e.isPrimary) return;
  const { x, y } = path;
  for (let k = 1; k <= 8; k++) { // fast moves skip squares, so look between the two points
    const i = cellAt({ clientX: x + (e.clientX - x) * k / 8, clientY: y + (e.clientY - y) * k / 8 });
    if (i >= 0 && !path.cells.includes(i) && !((1 << i) & (pos().other | stones))) path.cells.push(i);
  }
  path.x = e.clientX; path.y = e.clientY;
  const free = path.cells.filter((i) => i >= 0 && !((1 << i) & (pos().other | stones)));
  if (path.cells.length > 1) { path.drag = true; sel = free.slice(0, 4); note = ''; draw(); }
});
addEventListener('pointerup', () => {
  if (path?.drag) {
    if (sel.length === 4 && !goodL()) note = isL(maskOf(sel)) ? t().same : t().noL;
    draw();
  }
  path = null;
});
addEventListener('pointercancel', () => { path = null; });
$('board').addEventListener('click', (e) => { const i = cells.indexOf(e.target); if (i >= 0) tap(i); });
$('board').addEventListener('keydown', (e) => {
  const i = cells.indexOf(e.target), c = i & 3;
  const to = { ArrowLeft: c ? i - 1 : i, ArrowRight: c < 3 ? i + 1 : i, ArrowUp: i - 4, ArrowDown: i + 4 }[e.key];
  if (to === undefined || i < 0) return;
  e.preventDefault();
  if (cells[to]) { cells[i].tabIndex = -1; cells[to].tabIndex = 0; cells[to].focus(); }
});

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
    f.value = cfg.names[i]; f.placeholder = t().colors[i];
    f.setAttribute('aria-label', t().name(t().colors[i]));
  });
  $('resume').hidden = !cfg.game;
}
function message() {
  const pc = g.mode === 'computer';
  if (g.drawn) return t().drawn;
  if (stuck()) return `${pc && turn() === 1 ? t().youStuck : t().stuck(name(turn()))} ${pc && turn() === 2 ? t().youWin : t().wins(name(3 - turn()))}`;
  if (pcTurn()) return t().think;
  if (placed) return from >= 0 ? t().where : stones !== pos().stones ? t().moved : t().stone;
  return note || (sel.length === 4 ? t().ready : sel.length ? t().count(4 - sel.length) : t().turn(name(turn())));
}
function drawPlay() {
  const end = over();
  $('scores').replaceChildren(...[1, 2].map((p) => {
    const d = el('div', { className: !end && turn() === p ? 'turn' : '' }, el('span', { textContent: name(p) }), el('b', { textContent: g.points[p - 1] }));
    d.style.cssText = `--p:var(--p${p});--on:var(--on${p})`;
    return d;
  }));
  $('msg').textContent = message();
  $('ok').hidden = end; $('ok').textContent = placed ? t().endTurn : t().setL;
  $('ok').disabled = !canPlay() || from >= 0 || (!placed && (sel.length !== 4 || !goodL()));
  $('next').hidden = !end; $('draw').hidden = end;
  $('undo').disabled = !g.drawn && !(canPlay() && (placed || sel.length)) && (g.log.length === 1 || (g.mode === 'computer' && g.log.length === 2 && g.first === 2));
}
function draw() {
  document.documentElement.lang = cfg.lang;
  document.title = t().title;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t()[e.dataset.t];
  $('lang').textContent = t().other; $('lang').lang = cfg.lang === 'de' ? 'en' : 'de';
  $('menu').hidden = !!g; $('play').hidden = !g;
  document.body.classList.toggle('playing', !!g);
  if (g) drawPlay(); else { sel = []; placed = 0; from = -1; drawMenu(); }
  drawBoard();
}
$('menu').onsubmit = (e) => { e.preventDefault(); start(); };
[0, 1].forEach((i) => { $('name' + i).oninput = (e) => { cfg.names[i] = e.target.value; save(); }; });
$('lang').onclick = () => { cfg.lang = cfg.lang === 'de' ? 'en' : 'de'; note = ''; save(); draw(); };
$('ok').onclick = () => { if (canPlay()) confirm(); };
$('draw').onclick = callDraw; $('resume').onclick = resume; $('next').onclick = next; $('undo').onclick = undo; $('quit').onclick = menu;
draw();
