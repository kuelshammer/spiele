import { Field, computerMove } from './logic.js';
import { nextFirst } from '../shared/next.js';

const T = {
  de: {
    title: 'Käsekästchen', other: 'English', all: 'Alle Spiele', two: 'Zu zweit', computer: 'Gegen den Computer', level: 'Computer', easy: 'Leicht', medium: 'Mittel', hard: 'Schwer',
    intro: 'Zieht abwechselnd einen Strich zwischen zwei Punkten: antippen, dann zum Zeichnen noch einmal tippen. Wer ein Kästchen schließt, bekommt es und ist noch einmal dran. Wer am Ende mehr Kästchen hat, gewinnt.',
    colors: ['Rot', 'Blau'], start: 'Neues Spiel', resume: 'Spiel fortsetzen', next: 'Nächste Runde', undo: 'Zurück', quit: 'Zum Menü', you: 'Du', pc: 'Computer', name: (c) => `Name für ${c}`,
    turn: (n) => `${n} ist am Zug.`, yours: 'Du bist am Zug.', think: 'Der Computer überlegt …', again: 'Noch einmal tippen zum Zeichnen.',
    more: (n, k) => `${k === 1 ? 'Kästchen' : 'Zwei Kästchen'} für ${n}! Noch ein Strich.`, youMore: (k) => `${k === 1 ? 'Kästchen' : 'Zwei Kästchen'} für dich! Noch ein Strich.`,
    wins: (n, a, b) => `${n} gewinnt ${a} zu ${b}!`, youWin: (a, b) => `Du gewinnst ${a} zu ${b}!`, won: (n) => `Gewonnene Runden: ${n}`,
    settings: 'Einstellungen', boardSize: 'Kästchen', small: '3 × 3', normal: '5 × 5', large: '7 × 7', done: 'Fertig', changed: (s) => `Eingestellt: ${s} Kästchen.`,
    board: 'Spielfeld', line: (h, r, c, on) => `${h ? 'Waagrechter' : 'Senkrechter'} Strich, Reihe ${r}, Spalte ${c}: ${on ? 'gezogen' : 'frei'}`,
    privacy: 'Keine Werbung, kein Tracking. Namen und Punkte bleiben auf diesem Gerät.', source: 'Quellcode',
  },
  en: {
    title: 'Dots and Boxes', other: 'Deutsch', all: 'All games', two: 'Two players', computer: 'Against the computer', level: 'Computer', easy: 'Easy', medium: 'Medium', hard: 'Hard',
    intro: 'Take turns to draw a line between two dots: tap it, then tap it again to draw. Whoever closes a box gets it and draws again. The player with more boxes at the end wins.',
    colors: ['Red', 'Blue'], start: 'New game', resume: 'Continue game', next: 'Next round', undo: 'Undo', quit: 'Menu', you: 'You', pc: 'Computer', name: (c) => `Name for ${c}`,
    turn: (n) => `${n} to move.`, yours: 'Your move.', think: 'The computer is thinking …', again: 'Tap again to draw.',
    more: (n, k) => `${k === 1 ? 'A box' : 'Two boxes'} for ${n}! Draw again.`, youMore: (k) => `${k === 1 ? 'A box' : 'Two boxes'} for you! Draw again.`,
    wins: (n, a, b) => `${n} wins ${a} to ${b}!`, youWin: (a, b) => `You win ${a} to ${b}!`, won: (n) => `Rounds won: ${n}`,
    settings: 'Settings', boardSize: 'Boxes', small: '3 × 3', normal: '5 × 5', large: '7 × 7', done: 'Done', changed: (s) => `Settings: ${s} boxes.`,
    board: 'Field', line: (h, r, c, on) => `${h ? 'Horizontal' : 'Vertical'} line, row ${r}, column ${c}: ${on ? 'drawn' : 'free'}`,
    privacy: 'No ads, no tracking. Names and scores stay on this device.', source: 'Source code',
  },
};
const SIZES = { small: 3, normal: 5, large: 7 }; // odd, so there is never a draw
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const svg = (tag, attrs, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.append(...kids); return e; };
const KEY = 'spiele-kaesekaestchen';
const cfg = { lang: navigator.language?.startsWith('de') ? 'de' : 'en', mode: 'two', level: 'easy', names: ['', ''], game: null };
try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY))); } catch { /* storage blocked or damaged: use defaults */ }
cfg.size = 'normal'; // every page load starts with the normal game
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* play on without saving */ } };

// g: { mode, level, size, names, points, first, log }. points: rounds won. log: the lines in order.
// field, owner, turn and closed (boxes of the last line) follow from the log, see build().
let g = null, field, owner, turn, closed, ghost = -1, timer = 0, settingsOpen = false;
const t = () => T[cfg.lang];
const over = () => !field.left;
const boxes = (p) => owner.filter((o) => o === p).length;
const winner = () => (boxes(1) > boxes(2) ? 1 : 2); // only when over
const pcTurn = () => g.mode === 'computer' && turn === 2 && !over();
const canPlay = () => g && !over() && !pcTurn();
const name = (p) => (g.mode === 'computer' ? [t().you, t().pc][p - 1] : g.names[p - 1].trim() || t().colors[p - 1]);

/* ---------- game flow ---------- */
function build() {
  field = new Field(SIZES[g?.size ?? cfg.size]);
  owner = Array(field.n ** 2).fill(0); turn = g?.first ?? 1; closed = 0; ghost = -1;
  g?.log.forEach(put);
}
function put(l) {
  const got = field.draw(l);
  got.forEach((b) => { owner[b] = turn; });
  closed = got.length;
  if (!closed) turn = 3 - turn; // whoever closes a box draws again
}
function start() {
  g = { mode: cfg.mode, level: cfg.level, size: cfg.size, names: [...cfg.names], points: [0, 0], first: 1 };
  round();
}
function round() { g.log = []; build(); cfg.game = g; save(); draw(); scrollTo(0, 0); computer(); }
function next() { g.first = nextFirst(g.first, g.points, winner()); round(); }
function tap(l) {
  if (!canPlay() || field.drawn[l]) return;
  // Two steps against wrong touches on a whiteboard or phone: first show the line, then draw it.
  if (ghost !== l) { ghost = l; return draw(); }
  move(l);
}
function move(l) {
  ghost = -1; g.log.push(l); put(l);
  if (over()) g.points[winner() - 1]++;
  save(); draw();
  if (over()) $('next').focus({ preventScroll: true });
  computer();
}
function computer() {
  clearTimeout(timer);
  if (pcTurn()) timer = setTimeout(() => move(computerMove(field, g.level)), closed ? 350 : 600);
}
function undo() { // one line back; against the computer, back to your own last line
  clearTimeout(timer);
  do {
    if (over()) g.points[winner() - 1]--;
    g.log.pop(); build();
  } while (pcTurn() && g.log.length);
  save(); draw(); computer();
}
function canUndo() {
  if (g.mode !== 'computer') return g.log.length > 0;
  const f = new Field(field.n); let who = g.first; // did you draw a line in this round?
  return g.log.some((l) => { if (who === 1) return true; if (!f.draw(l).length) who = 3 - who; return false; });
}
function resume() { g = cfg.game; cfg.size = g.size; build(); draw(); scrollTo(0, 0); computer(); }
function menu() { clearTimeout(timer); g = null; settingsOpen = false; draw(); }

/* ---------- field ---------- */
let size = 0, lines = [], squares = [];
const place = (l) => { // the upper or left end of a line, in boxes
  const n = field.n, flat = l < n * (n + 1), k = flat ? l : l - n * (n + 1), w = flat ? n : n + 1;
  return { flat, x: k % w, y: Math.floor(k / w) };
};
function drawGrid() { // new elements when the size has changed
  if (size === field.n) return;
  size = field.n;
  const M = 26, W = size * 100, grid = [...Array(size + 1).keys()];
  squares = owner.map((_, b) => svg('g', {}, svg('rect', { x: (b % size) * 100, y: Math.floor(b / size) * 100, width: 100, height: 100 }),
    svg('text', { x: (b % size) * 100 + 50, y: Math.floor(b / size) * 100 + 52 })));
  lines = [...field.drawn.keys()].map((l) => {
    const { flat, x, y } = place(l), [a, b] = [x * 100, y * 100], [c, d] = flat ? [a + 100, b] : [a, b + 100];
    // every point of the field belongs to the nearest line, so that the lines are easy to touch
    const m = flat ? [[a + 50, b + 50], [a + 50, b - 50]] : [[a + 50, b + 50], [a - 50, b + 50]];
    const hit = svg('polygon', { class: 'hit', points: [[a, b], m[0], [c, d], m[1]].join(' ') });
    const e = svg('g', { role: 'button', tabindex: l ? -1 : 0 }, hit, svg('line', { class: 'ink', x1: a, y1: b, x2: c, y2: d }));
    e.addEventListener('click', () => tap(l));
    return e;
  });
  const dots = grid.flatMap((y) => grid.map((x) => svg('circle', { class: 'dot', cx: x * 100, cy: y * 100, r: 11 })));
  $('board').replaceChildren(svg('svg', { viewBox: `${-M} ${-M} ${W + 2 * M} ${W + 2 * M}`, role: 'group' }, ...squares, ...lines, ...dots));
}
function drawField() {
  drawGrid();
  $('board').className = canPlay() ? '' : 'idle';
  $('board').firstChild.setAttribute('aria-label', t().board);
  squares.forEach((e, b) => {
    e.setAttribute('class', owner[b] ? `box p${owner[b]}` : 'box'); e.style.display = owner[b] ? '' : 'none';
    e.lastChild.textContent = owner[b] ? [...name(owner[b])][0].toUpperCase() : '';
  });
  const last = g?.log.at(-1);
  lines.forEach((e, l) => {
    const { flat, x, y } = place(l), on = field.drawn[l];
    e.setAttribute('class', 'line' + (on ? ' on' : '') + (l === last && !over() ? ' last' : '') + (l === ghost ? ` ghost p${turn}` : ''));
    e.setAttribute('aria-label', t().line(flat, y + 1, x + 1, on)); e.setAttribute('aria-disabled', !!on);
  });
}
$('board').addEventListener('keydown', (e) => {
  const i = lines.indexOf(e.target.closest('.line')), dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (i < 0) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) tap(i); return; }
  if (!dir) return;
  e.preventDefault();
  const mid = (l) => { const { flat, x, y } = place(l); return flat ? [x + 0.5, y] : [x, y + 0.5]; }, [x, y] = mid(i);
  let to = i, best = Infinity;
  lines.forEach((_, l) => { // the nearest line in this direction
    const [a, b] = mid(l), ahead = (a - x) * dir[0] + (b - y) * dir[1], beside = Math.abs((a - x) * dir[1] + (b - y) * dir[0]);
    if (ahead > 0 && ahead + 1.5 * beside < best) { best = ahead + 1.5 * beside; to = l; }
  });
  lines[i].setAttribute('tabindex', -1); lines[to].setAttribute('tabindex', 0); lines[to].focus();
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
  seg('boards', 'size', Object.keys(SIZES));
  $('names').hidden = cfg.mode !== 'two';
  $('levelBox').hidden = cfg.mode !== 'computer';
  [0, 1].forEach((i) => {
    const f = $('name' + i);
    f.value = cfg.names[i]; f.placeholder = t().colors[i];
    f.setAttribute('aria-label', t().name(t().colors[i]));
  });
  $('resume').hidden = !cfg.game;
  $('changed').hidden = cfg.size === 'normal'; $('changed').textContent = t().changed(t()[cfg.size]);
}
function message() {
  const pc = g.mode === 'computer';
  if (over()) {
    const w = winner(), result = [boxes(w), boxes(3 - w)];
    return pc && w === 1 ? t().youWin(...result) : t().wins(name(w), ...result);
  }
  if (ghost >= 0) return t().again;
  if (closed) return pc && turn === 1 ? t().youMore(closed) : t().more(name(turn), closed);
  return pcTurn() ? t().think : pc ? t().yours : t().turn(name(turn));
}
function drawPlay() {
  $('scores').replaceChildren(...[1, 2].map((p) => {
    const d = el('div', { className: !over() && turn === p ? 'turn' : '' }, el('span', { textContent: name(p) }), el('b', { textContent: boxes(p) }), el('small', { textContent: t().won(g.points[p - 1]) }));
    d.style.cssText = `--p:var(--p${p});--on:var(--on${p})`;
    return d;
  }));
  $('msg').textContent = message();
  $('next').hidden = !over(); $('undo').disabled = !canUndo();
}
function draw() {
  document.documentElement.lang = cfg.lang;
  document.title = t().title;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t()[e.dataset.t];
  $('lang').textContent = t().other; $('lang').lang = cfg.lang === 'de' ? 'en' : 'de';
  $('menu').hidden = !!g || settingsOpen; $('settings').hidden = !!g || !settingsOpen; $('play').hidden = !g;
  $('gear').hidden = !!g; $('gear').setAttribute('aria-label', t().settings); $('gear').setAttribute('aria-expanded', settingsOpen);
  document.body.classList.toggle('playing', !!g);
  if (g) drawPlay(); else { drawMenu(); build(); }
  drawField();
}
$('menu').onsubmit = (e) => { e.preventDefault(); start(); };
[0, 1].forEach((i) => { $('name' + i).oninput = (e) => { cfg.names[i] = e.target.value; save(); }; });
$('lang').onclick = () => { cfg.lang = cfg.lang === 'de' ? 'en' : 'de'; save(); draw(); };
$('gear').onclick = $('done').onclick = () => { settingsOpen = !settingsOpen; draw(); scrollTo(0, 0); $('gear').focus(); };
$('resume').onclick = resume; $('next').onclick = next; $('undo').onclick = undo; $('quit').onclick = menu;
draw();
