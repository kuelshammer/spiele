// Rules, computer player and layout. No DOM, so `node --test` can check it.
export const MAX_HEAPS = 8, MAX_COUNT = 99;

// "3,5,7" or "19, 12.5 31": every group of digits is one heap. null if it is not a valid start.
export function parseStart(text) {
  const heaps = (String(text).match(/\d+/g) ?? []).map(Number);
  return heaps.length >= 2 && heaps.length <= MAX_HEAPS && heaps.every((n) => n >= 1 && n <= MAX_COUNT) ? heaps : null;
}
// More than this is too small to tap as figures.
export const fitsFigures = (heaps) => heaps.length <= 6 && Math.max(...heaps) <= 12 && heaps.reduce((a, b) => a + b) <= 40;

const between = (a, b, rng) => a + Math.floor(rng() * (b - a + 1));
export const randomStart = (numbers, rng = Math.random) =>
  Array.from({ length: numbers ? between(3, 5, rng) : between(3, 4, rng) }, () => (numbers ? between(3, 35, rng) : between(2, 8, rng)));

// The move { h, n } (take n from heap h) that wins against every defence, or null.
// lastLoses: whoever takes the last item loses.
export function bestMove(heaps, lastLoses) {
  const big = heaps.filter((n) => n > 1).length, ones = heaps.filter((n) => n === 1).length;
  if (lastLoses && big <= 1) { // endgame: leave an odd number of single items
    if (big) {
      const h = heaps.findIndex((n) => n > 1);
      return { h, n: heaps[h] - (ones % 2 ? 0 : 1) };
    }
    return ones && ones % 2 === 0 ? { h: heaps.indexOf(1), n: 1 } : null;
  }
  const sum = heaps.reduce((a, b) => a ^ b, 0); // all counts combined with xor
  const h = heaps.findIndex((n) => (n ^ sum) < n);
  return h < 0 ? null : { h, n: heaps[h] - (heaps[h] ^ sum) };
}
export function computerMove(heaps, lastLoses, level, rng = Math.random) {
  const best = bestMove(heaps, lastLoses);
  if (best && (level === 'hard' || (level === 'medium' && rng() < 0.5))) return best;
  const left = heaps.flatMap((n, h) => (n ? [h] : [])), h = left[Math.floor(rng() * left.length)];
  // Without a winning move, hard takes little: that keeps the game long and mistakes possible.
  return { h, n: level === 'hard' ? 1 : between(1, heaps[h], rng) };
}

// Layouts on a field WIDTH wide and 1 high: item size s and one { h, x, y, a } per item (a: angle).
export const WIDTH = 1.25;
export function mixedLayout(heaps, rng = Math.random) {
  const all = heaps.flatMap((n, h) => Array(n).fill(h));
  for (let s = Math.min(0.2, Math.sqrt(WIDTH / all.length) * 0.72); ; s *= 0.95) {
    const items = [], edge = s * 0.65;
    for (const h of all) {
      for (let tries = 0; tries < 300; tries++) {
        const x = edge + rng() * (WIDTH - 2 * edge), y = edge + rng() * (1 - 2 * edge);
        if (items.every((o) => Math.hypot(o.x - x, o.y - y) >= s * 1.2)) { items.push({ h, x, y, a: between(-14, 14, rng) }); break; }
      }
    }
    if (items.length === all.length) return { s, items };
  }
}
export function rowLayout(heaps) {
  const s = Math.min(0.2, 0.8 / heaps.length, (WIDTH * 0.94) / (Math.max(...heaps) * 1.18));
  return { s, items: heaps.flatMap((n, h) => Array.from({ length: n }, (_, i) =>
    ({ h, x: WIDTH / 2 + (i - (n - 1) / 2) * s * 1.18, y: (h + 0.5) / heaps.length, a: 0 }))) };
}
