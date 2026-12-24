import { parseStart, fitsFigures, randomStart, bestMove, computerMove, mixedLayout, rowLayout, WIDTH } from './logic.js';

const FIGURES = [ // one per heap
  { color: ['#dd7a62', '#b8452f', '#7f2a19'], path: 'M50 9 94 88H6Z' },
  { color: ['#83a9d6', '#3f6fa8', '#25476f'], path: 'M50 7a43 43 0 1 0 .01 0Z' },
  { color: ['#97b87c', '#5a8040', '#395426'], path: 'M12 12H88V88H12Z' },
  { color: ['#f2d184', '#d29a2e', '#94680f'], path: 'M50 5 62 37 96 39 69 60 79 94 50 74 21 94 31 60 4 39 38 37Z' },
  { color: ['#b88cc6', '#8a4f9d', '#5c306b'], path: 'M50 4 86 50 50 96 14 50Z' },
  { color: ['#a3abb8', '#6c7380', '#444b57'], path: 'M27 10H73L96 50 73 90H27L4 50Z' },
];
const T = {
  de: {
    title: 'Das letzte Stück', other: 'English', all: 'Alle Spiele', two: 'Zu zweit', computer: 'Gegen den Computer', level: 'Computer', easy: 'Leicht', medium: 'Mittel', hard: 'Schwer',
    intro: 'Nehmt abwechselnd Stücke weg: so viele ihr wollt, aber immer nur von einer Sorte. Antippen, dann „Wegnehmen“ drücken.',
    introNumbers: 'Macht abwechselnd eine Zahl kleiner, um so viel ihr wollt, aber immer nur eine Zahl. Zahl antippen, verkleinern, dann „Wegnehmen“ drücken.',
    rule: { wins: 'Wer das letzte Stück nimmt, gewinnt.', loses: 'Wer das letzte Stück nehmen muss, verliert.' },
    start: 'Neues Spiel', resume: 'Spiel fortsetzen', next: 'Nächste Runde', undo: 'Zug zurück', quit: 'Zum Menü', take: 'Wegnehmen', you: 'Du', pc: 'Computer',
    player: (n) => `Spieler ${n}`, name: (n) => `Name für Spieler ${n}`,
    turn: (n) => `${n} ist am Zug.`, yours: 'Du bist am Zug.', think: 'Der Computer überlegt …', took: (n) => `Der Computer hat ${n} weggenommen. Du bist am Zug.`, wins: (n) => `${n} gewinnt!`, youWin: 'Du gewinnst!',
    chosen: (what) => `${what} gewählt.`, chosenNumber: (a, b) => (a === b ? `${a} gewählt. Mach die Zahl kleiner.` : `Aus ${a} wird ${b}.`),
    figures: [['rotes Dreieck', 'rote Dreiecke'], ['blauer Kreis', 'blaue Kreise'], ['grünes Quadrat', 'grüne Quadrate'], ['gelber Stern', 'gelbe Sterne'], ['violette Raute', 'violette Rauten'], ['graues Sechseck', 'graue Sechsecke']],
    settings: 'Einstellungen', view: 'Darstellung', mixed: 'Durcheinander', rows: 'In Reihen', numbers: 'Zahlen',
    begin: 'Start', standard: '3, 5, 7', random: 'Zufall', own: 'Eigener Start', ownLabel: 'Anzahlen, mit Komma getrennt', ownHint: '2 bis 8 Anzahlen von 1 bis 99, zum Beispiel 19, 12, 5, 31.', asNumbers: 'Das sind zu viele Figuren. Das Spiel zeigt sie als Zahlen.', randomHint: 'Jede Runde beginnt mit neuen zufälligen Anzahlen.',
    last: 'Das letzte Stück', winsRule: 'gewinnt', losesRule: 'verliert', done: 'Fertig', normal: 'Normales Spiel', changed: 'Eingestellt:',
    field: 'Spielfeld', less: 'Eins weniger', more: 'Eins mehr', remaining: 'So viel bleibt übrig', was: (a, b) => `${b}, vorher ${a}`,
    privacy: 'Keine Werbung, kein Tracking. Namen und Punkte bleiben auf diesem Gerät.', source: 'Quellcode',
  },
  en: {
    title: 'The Last Piece', other: 'Deutsch', all: 'All games', two: 'Two players', computer: 'Against the computer', level: 'Computer', easy: 'Easy', medium: 'Medium', hard: 'Hard',
    intro: 'Take turns to remove pieces: as many as you like, but only of one kind. Tap them, then press “Remove”.',
    introNumbers: 'Take turns to make one number smaller, by as much as you like, but only one number. Tap it, reduce it, then press “Remove”.',
    rule: { wins: 'Whoever takes the last piece wins.', loses: 'Whoever has to take the last piece loses.' },
    start: 'New game', resume: 'Continue game', next: 'Next round', undo: 'Undo', quit: 'Menu', take: 'Remove', you: 'You', pc: 'Computer',
    player: (n) => `Player ${n}`, name: (n) => `Name for player ${n}`,
    turn: (n) => `${n} to move.`, yours: 'Your move.', think: 'The computer is thinking …', took: (n) => `The computer took ${n}. Your move.`, wins: (n) => `${n} wins!`, youWin: 'You win!',
    chosen: (what) => `${what} selected.`, chosenNumber: (a, b) => (a === b ? `${a} selected. Make it smaller.` : `${a} becomes ${b}.`),
    figures: [['red triangle', 'red triangles'], ['blue circle', 'blue circles'], ['green square', 'green squares'], ['yellow star', 'yellow stars'], ['purple diamond', 'purple diamonds'], ['grey hexagon', 'grey hexagons']],
    settings: 'Settings', view: 'View', mixed: 'Mixed up', rows: 'In rows', numbers: 'Numbers',
    begin: 'Start', standard: '3, 5, 7', random: 'Random', own: 'Your own', ownLabel: 'Counts, separated by commas', ownHint: '2 to 8 counts from 1 to 99, for example 19, 12, 5, 31.', asNumbers: 'These are too many figures. The game shows them as numbers.', randomHint: 'Every round starts with new random counts.',
    last: 'The last piece', winsRule: 'wins', losesRule: 'loses', done: 'Done', normal: 'Normal game', changed: 'Settings:',
    field: 'Field', less: 'One less', more: 'One more', remaining: 'How much is left', was: (a, b) => `${b}, was ${a}`,
    privacy: 'No ads, no tracking. Names and scores stay on this device.', source: 'Source code',
  },
};
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const KEY = 'spiele-letztes-stueck';
// The normal game. Every page load starts with it, or with the start from a link: ?start=19,12,5,31
const NORMAL = { view: 'mixed', begin: 'standard', last: 'winsRule' };
const cfg = { lang: navigator.language?.startsWith('de') ? 'de' : 'en', mode: 'two', level: 'easy', names: ['', ''], own: '3, 5, 7', ...NORMAL, game: null };
try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY))); } catch { /* storage blocked or damaged: use defaults */ }
Object.assign(cfg, NORMAL);
const link = parseStart(new URLSearchParams(location.search).get('start'));
if (link) Object.assign(cfg, { begin: 'own', own: link.join(', ') });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* play on without saving */ } };

// g: { mode, level, setup, names, points, first, view, start, layout, log }
// log: the moves { h, n, ids }; ids are the items taken (none in the numbers view).
let g = null, sel = null, note = '', timer = 0, settingsOpen = false; // sel: { h, n, ids }
const t = () => T[cfg.lang];
const heaps = () => g.start.map((n, h) => n - g.log.reduce((sum, m) => sum + (m.h === h ? m.n : 0), 0));
const turn = () => (g.log.length % 2 ? 3 - g.first : g.first);
const over = () => heaps().every((n) => !n);
const winner = () => (over() === (g.setup.last === 'winsRule') ? 3 - turn() : turn()); // only when over
const pcTurn = () => g.mode === 'computer' && turn() === 2 && !over();
const canPlay = () => g && !over() && !pcTurn();
const name = (p) => (g.mode === 'computer' ? [t().you, t().pc][p - 1] : g.names[p - 1].trim() || t().player(p));
const what = (h, n) => `${n} ${t().figures[h][n === 1 ? 0 : 1]}`;

/* ---------- game flow ---------- */
function firstHeaps({ begin, own, view }) {
  return begin === 'random' ? randomStart(view === 'numbers') : (begin === 'own' && parseStart(own)) || [3, 5, 7];
}
function start() {
  const { view, begin, own, last } = cfg;
  g = { mode: cfg.mode, level: cfg.level, setup: { view, begin, own, last }, names: [...cfg.names], points: [0, 0], first: 1 };
  round();
}
function round(loser = 0) {
  g.start = firstHeaps(g.setup);
  // The loser gets the better place: first if the first player can force a win, else second.
  if (loser) g.first = bestMove(g.start, g.setup.last === 'losesRule') ? loser : 3 - loser;
  g.view = fitsFigures(g.start) ? g.setup.view : 'numbers';
  g.layout = g.view === 'mixed' ? mixedLayout(g.start) : g.view === 'rows' ? rowLayout(g.start) : null;
  g.log = []; sel = null; note = '';
  cfg.game = g; save(); build(); draw(); scrollTo(0, 0); computer();
}
function next() { round(3 - winner()); }
function tapItem(id) {
  if (!canPlay()) return;
  const { h } = g.layout.items[id];
  // the same kind is added (or taken out again); another kind starts a new selection
  const ids = sel?.h !== h ? [id] : sel.ids.includes(id) ? sel.ids.filter((x) => x !== id) : [...sel.ids, id];
  sel = ids.length ? { h, ids, n: ids.length } : null;
  note = ''; draw();
}
function tapNumber(h) {
  if (!canPlay() || !heaps()[h]) return;
  if (sel?.h !== h) sel = { h, ids: [], n: 0 }; // only one number can change: the other one jumps back
  note = ''; draw();
}
function leave(rest) { // numbers view: how much stays
  if (!canPlay() || !sel) return;
  const now = heaps()[sel.h];
  sel.n = now - Math.max(0, Math.min(now, rest));
  draw();
}
function take() {
  if (!sel?.n || over()) return;
  const byPc = pcTurn();
  g.log.push(sel);
  note = byPc ? t().took(g.view === 'numbers' ? sel.n : what(sel.h, sel.n)) : '';
  sel = null;
  if (over()) g.points[winner() - 1]++;
  save(); draw();
  if (over()) $('next').focus({ preventScroll: true });
  computer();
}
function computer() {
  clearTimeout(timer);
  if (!pcTurn()) return;
  timer = setTimeout(() => { // first show the choice, then take it
    const { h, n } = computerMove(heaps(), g.setup.last === 'losesRule', g.level), gone = taken();
    const ids = g.layout ? g.layout.items.flatMap((o, id) => (o.h === h && !gone.has(id) ? [id] : [])) : [];
    while (ids.length > n) ids.splice(Math.floor(Math.random() * ids.length), 1);
    sel = { h, n, ids };
    draw();
    timer = setTimeout(take, 1100);
  }, 700);
}
function undo() {
  clearTimeout(timer);
  const back = () => { if (over()) g.points[winner() - 1]--; g.log.pop(); };
  back();
  if (pcTurn() && g.log.length) back(); // take back the computer's answer and your own move
  sel = null; note = ''; save(); draw(); computer();
}
function resume() {
  g = cfg.game; sel = null; note = '';
  Object.assign(cfg, g.setup);
  build(); draw(); scrollTo(0, 0); computer();
}
function menu() { clearTimeout(timer); g = null; sel = null; settingsOpen = false; draw(); }

/* ---------- field ---------- */
const taken = () => new Set(g.log.flatMap((m) => m.ids));
const NS = 'http://www.w3.org/2000/svg';
function figure(h) {
  const svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
  svg.setAttribute('viewBox', '-8 -8 116 116'); svg.setAttribute('aria-hidden', true);
  path.setAttribute('d', FIGURES[h].path); path.setAttribute('fill', `url(#paint${h})`); path.style.setProperty('--edge', FIGURES[h].color[2]);
  svg.append(path);
  return svg;
}
// One gradient per colour, like paint: light in the middle, darker where it dried.
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${FIGURES.map(({ color: [light, mid, dark] }, h) =>
  `<radialGradient id="paint${h}" cx=".36" cy=".32" r=".75"><stop offset="0" stop-color="${light}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`).join('')}</svg>`);
let nodes = [];
function build() { // new buttons for a new round; draw() then only changes their state
  const f = $('field');
  f.className = g.view;
  if (g.layout) {
    nodes = g.layout.items.map((o, id) => {
      const b = el('button', { type: 'button', className: 'item', onclick: () => tapItem(id) }, figure(o.h));
      b.style.cssText = `left:${(o.x / WIDTH) * 100}%;top:${o.y * 100}%;width:${(g.layout.s / WIDTH) * 100}%;--a:${o.a}deg`;
      return b;
    });
    f.replaceChildren(...nodes);
  } else {
    nodes = g.start.map((_, h) => el('button', { type: 'button', className: 'number', onclick: () => tapNumber(h) }, el('s'), el('b')));
    f.replaceChildren(...nodes);
  }
}
function drawField() {
  $('field').setAttribute('aria-label', t().field);
  $('field').classList.toggle('idle', !canPlay());
  if (g.layout) {
    const gone = taken();
    nodes.forEach((b, id) => {
      const on = !!sel?.ids.includes(id);
      b.classList.toggle('sel', on); b.classList.toggle('gone', gone.has(id));
      b.disabled = gone.has(id);
      b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', t().figures[g.layout.items[id].h][0]);
    });
  } else {
    heaps().forEach((n, h) => {
      const on = sel?.h === h, rest = on ? n - sel.n : n, b = nodes[h];
      b.classList.toggle('sel', on); b.disabled = !n;
      b.firstChild.textContent = rest === n ? '' : n; b.lastChild.textContent = rest;
      b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', rest === n ? n : t().was(n, rest));
    });
  }
  const adjust = !g.layout && canPlay();
  $('adjust').hidden = !adjust;
  if (!adjust) return;
  const now = sel ? heaps()[sel.h] : 1, rest = sel ? now - sel.n : 1;
  $('slider').max = now; $('slider').value = rest;
  $('slider').disabled = !sel; $('less').disabled = !sel || !rest; $('more').disabled = !sel || rest === now;
  $('slider').setAttribute('aria-label', t().remaining); $('less').setAttribute('aria-label', t().less); $('more').setAttribute('aria-label', t().more);
}

/* ---------- drawing ---------- */
function seg(id, key, values, pick = () => {}) {
  $(id).replaceChildren(...values.map((v) => {
    const b = el('button', { type: 'button', textContent: t()[v], onclick: () => { cfg[key] = v; pick(v); save(); draw(); $(id).querySelector('[aria-pressed=true]').focus(); } });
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
    f.value = cfg.names[i]; f.placeholder = t().player(i + 1);
    f.setAttribute('aria-label', t().name(i + 1));
  });
  $('resume').hidden = !cfg.game;
  seg('views', 'view', ['mixed', 'rows', 'numbers'], (v) => {
    // numbers are made for random starts, figures for 3, 5, 7
    if (v === 'numbers' && cfg.begin === 'standard') cfg.begin = 'random';
  });
  seg('begins', 'begin', ['standard', 'random', 'own']);
  seg('lasts', 'last', ['winsRule', 'losesRule']);
  $('ownBox').hidden = cfg.begin !== 'own';
  if (document.activeElement !== $('own')) $('own').value = cfg.own;
  drawOwn();
}
function drawOwn() {
  const own = cfg.begin === 'own' ? parseStart(cfg.own) : [3, 5, 7], big = own && cfg.begin === 'own' && !fitsFigures(own);
  const numbers = cfg.view === 'numbers' || big;
  $('beginInfo').hidden = cfg.begin === 'standard';
  $('beginInfo').textContent = cfg.begin === 'random' ? t().randomHint : big && cfg.view !== 'numbers' ? t().asNumbers : t().ownHint;
  $('done').disabled = $('start').disabled = !own;
  $('intro').textContent = `${numbers ? t().introNumbers : t().intro} ${cfg.last === 'winsRule' ? t().rule.wins : t().rule.loses}`;
  const info = [cfg.view !== NORMAL.view && t()[cfg.view], cfg.begin === 'random' ? t().random : cfg.begin === 'own' && own?.join(', ')].filter(Boolean);
  $('changed').hidden = !info.length;
  $('changed').textContent = `${t().changed} ${info.join('; ')}`;
  preview(own ?? [3, 5, 7], numbers);
}
let shown = '';
function preview(own, numbers) { // the menu shows an example of the chosen game
  const key = [own, cfg.view, numbers].join('|');
  if (key === shown) return;
  shown = key;
  const real = g, first = numbers && cfg.begin !== 'own' ? [19, 12, 5, 31] : own;
  g = { start: first, log: [], view: numbers ? 'numbers' : cfg.view, layout: numbers ? null : cfg.view === 'rows' ? rowLayout(first) : mixedLayout(first) };
  build(); g = real;
  if (numbers) nodes.forEach((b, h) => { b.lastChild.textContent = first[h]; });
  $('field').classList.add('idle');
  for (const b of nodes) b.tabIndex = -1;
}
function drawPlay() {
  shown = '';
  const end = over(), win = end && winner(), pc = g.mode === 'computer';
  $('scores').replaceChildren(...[1, 2].map((p) => {
    const d = el('div', { className: !end && turn() === p ? 'turn' : '' }, el('span', { textContent: name(p) }), el('b', { textContent: g.points[p - 1] }));
    d.style.cssText = `--p:var(--p${p});--on:var(--on${p})`;
    return d;
  }));
  const chosen = () => (g.layout ? t().chosen(what(sel.h, sel.n)) : t().chosenNumber(heaps()[sel.h], heaps()[sel.h] - sel.n));
  $('msg').textContent = end ? (pc && win === 1 ? t().youWin : t().wins(name(win)))
    : pcTurn() ? t().think : sel ? chosen() : note || (pc ? t().yours : t().turn(name(turn())));
  $('take').hidden = end;
  $('take').disabled = !canPlay() || !sel?.n;
  $('take').textContent = sel?.n ? `${t().take} (${sel.n})` : t().take;
  $('next').hidden = !end;
  $('undo').disabled = !g.log.length || (pc && g.log.length === 1 && g.first === 2);
  drawField();
}
function draw() {
  document.title = t().title;
  document.documentElement.lang = cfg.lang;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t()[e.dataset.t];
  $('lang').textContent = t().other; $('lang').lang = cfg.lang === 'de' ? 'en' : 'de';
  $('menu').hidden = !!g || settingsOpen; $('settings').hidden = !!g || !settingsOpen; $('play').hidden = !g;
  $('gear').hidden = !!g; $('gear').setAttribute('aria-label', t().settings); $('gear').setAttribute('aria-expanded', settingsOpen);
  document.body.classList.toggle('playing', !!g);
  if (g) drawPlay(); else { $('adjust').hidden = true; drawMenu(); }
}
$('menu').onsubmit = (e) => { e.preventDefault(); start(); };
[0, 1].forEach((i) => { $('name' + i).oninput = (e) => { cfg.names[i] = e.target.value; save(); }; });
$('own').oninput = (e) => { cfg.own = e.target.value; save(); drawOwn(); };
$('own').onkeydown = (e) => { if (e.key === 'Enter') $('done').click(); };
$('gear').onclick = $('done').onclick = () => {
  if (settingsOpen && $('done').disabled) return;
  settingsOpen = !settingsOpen; draw(); scrollTo(0, 0); $('gear').focus();
};
$('normal').onclick = () => { Object.assign(cfg, NORMAL); save(); draw(); };
$('lang').onclick = () => { cfg.lang = cfg.lang === 'de' ? 'en' : 'de'; note = ''; save(); draw(); };
$('slider').oninput = (e) => leave(+e.target.value);
$('less').onclick = () => leave(heaps()[sel.h] - sel.n - 1);
$('more').onclick = () => leave(heaps()[sel.h] - sel.n + 1);
$('take').onclick = () => { if (canPlay()) take(); };
$('resume').onclick = resume; $('next').onclick = next; $('undo').onclick = undo; $('quit').onclick = menu;
addEventListener('keydown', (e) => {
  if ((e.key === 'Delete' || e.key === 'Backspace') && !e.repeat && canPlay()) { e.preventDefault(); take(); }
});
draw();
