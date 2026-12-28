/* Where the islands float. Everything here is plain maths, so it can be tested on its own.

   Slots sit on a staggered grid. A slot is [column, row]: row 0 is the campfire's row, closest to
   you, and higher rows lie further back. u runs right on the screen, w runs toward you. */

const COL = 21.5,
  ROW = 19,
  /* the ground is seen at an angle, so depth looks shorter than it is */
  SQUASH = 0.58;

export const HUB = "hub";

const hash = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const odd = (row) => ((row % 2) + 2) % 2;

export function place([col, row]) {
  const hub = col == 0 && row == 0;
  return {
    u: (col + odd(row) / 2) * COL + (hub ? 0 : (hash(col, row) - 0.5) * 2),
    w: -row * ROW + (hub ? 0 : (hash(row + 5, col) - 0.5) * 2),
    y: hub ? -1.2 : row * 0.45 + (hash(col + 9, row + 3) - 0.5) * 1.6,
  };
}

/* closest to the fire first, in a shape about as wide as a screen */
export const SLOTS = (() => {
  const L = [];
  for (let row = 0; row < 8; row++)
    for (let col = -6; col <= 6; col++) if (row || col) L.push([col, row]);
  const far = ([col, row]) =>
    Math.hypot(((col + odd(row) / 2) * COL) / 1, row * ROW * SQUASH) + (col < 0 ? 0 : 0.01);
  L.sort((a, b) => far(a) - far(b)).splice(40);
  /* in front of the fire: only by moving an island there yourself. The waterfall lands at [0, -1] */
  for (const row of [-1, -2])
    for (let col = -3; col <= 3; col++) if (row != -1 || col) L.push([col, row]);
  return L;
})();

const near = ([a, b], [c, d]) => {
  if (b == d) return Math.abs(a - c) == 1;
  if (Math.abs(b - d) != 1) return false;
  return Math.abs(a + odd(b) / 2 - (c + odd(d) / 2)) < 0.75;
};

/* the pond is on this side of the campfire, so no bridge lands there */
const pond = (a, b) =>
  (a[0] == 0 && a[1] == 0 && b[0] == 1 && b[1] == 0) ||
  (b[0] == 0 && b[1] == 0 && a[0] == 1 && a[1] == 0);

/* bridges: the shortest way from the fire to everyone, plus a few extra so there are loops */
export function bridges(at) {
  const keys = Object.keys(at),
    seen = new Set([HUB]),
    queue = [HUB],
    out = [],
    deg = {},
    add = (a, b) => {
      out.push([a, b]);
      deg[a] = (deg[a] || 0) + 1;
      deg[b] = (deg[b] || 0) + 1;
    };
  while (queue.length) {
    const k = queue.shift();
    for (const n of keys)
      if (!seen.has(n) && near(at[k], at[n]) && !pond(at[k], at[n])) {
        seen.add(n);
        add(k, n);
        queue.push(n);
      }
  }
  for (const a of keys)
    for (const b of keys)
      if (
        a < b &&
        near(at[a], at[b]) &&
        !pond(at[a], at[b]) &&
        (deg[a] || 0) < 3 &&
        (deg[b] || 0) < 3 &&
        !out.some((q) => q.includes(a) && q.includes(b)) &&
        hash(at[a][0] * 3 + at[b][0], at[a][1] + at[b][1] * 7) < 0.45
      )
        add(a, b);
  return { list: out, whole: seen.size == keys.length };
}

/* Everybody keeps their slot; newcomers take the free one closest to the fire. When someone left a
   hole that cuts the bridges, all move up. Islands you placed yourself (`mine`) stay where they are:
   then only the ones no bridge reaches move. */
export function settle(keys, old = {}, mine = false) {
  const at = { [HUB]: [0, 0] },
    used = new Set();
  if (mine) {
    let left = [...keys];
    for (let more = true; more;) {
      more = false;
      for (const k of left) {
        const cell = SLOTS[old[k]];
        if (!cell || used.has(old[k]) || !bridges({ ...at, [k]: cell }).whole) continue;
        used.add(old[k]);
        at[k] = cell;
        left = left.filter((q) => q != k);
        more = true;
      }
    }
    for (const k of left) {
      const i = SLOTS.findIndex((c, i) => !used.has(i) && bridges({ ...at, [k]: c }).whole);
      used.add(i);
      at[k] = SLOTS[i];
    }
    return at;
  }
  const fill = (from) => {
    for (const k of keys) {
      if (at[k]) continue;
      let i = from?.[k];
      if (!(i >= 0 && i < SLOTS.length) || used.has(i)) continue;
      used.add(i);
      at[k] = SLOTS[i];
    }
    for (const k of keys) {
      if (at[k]) continue;
      const i = SLOTS.findIndex((_, i) => !used.has(i));
      used.add(i);
      at[k] = SLOTS[i];
    }
  };
  fill(old);
  if (!bridges(at).whole || Math.max(0, ...used) > keys.length + 2) {
    for (const k of keys) delete at[k];
    used.clear();
    fill();
  }
  return at;
}

export const slotOf = (cell) => SLOTS.indexOf(cell);
