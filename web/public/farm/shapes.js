/* Faster stand-ins for two three.js helpers. The farm makes thousands of shapes before it can show,
   and these two were most of the wait. Both give the same points as the originals. */
import { BoxGeometry, BufferAttribute, BufferGeometry } from "three";

/* joins points that are the same in every one of the named attributes, like three's mergeVertices */
export function weld(g, names, tol) {
  const at = names.map((n) => g.attributes[n]),
    ix = g.index?.array,
    count = at[0].count,
    used = ix ? ix.length : count,
    wide = at.reduce((n, a) => n + a.itemSize, 0),
    mul = 10 ** Math.log10(1 / tol),
    add = tol * 0.5 * mul,
    keys = new Int32Array(count * wide);
  let off = 0;
  for (const a of at) {
    const { array, itemSize: n, normalized } = a;
    for (let i = 0; i < count; i++)
      for (let k = 0; k < n; k++)
        keys[i * wide + off + k] = ~~(
          (normalized ? a.getComponent(i, k) : array[i * n + k]) * mul +
          add
        );
    off += n;
  }
  let size = 16;
  while (size < count * 2) size *= 2;
  const mask = size - 1,
    /* both hold a point's number plus one, so that 0 means nothing there yet */
    table = new Int32Array(size),
    went = new Int32Array(count),
    from = new Int32Array(count),
    X = new Uint32Array(used);
  let next = 0;
  for (let i = 0; i < used; i++) {
    const v = ix ? ix[i] : i;
    if (!went[v]) {
      const o = v * wide;
      let h = 0;
      for (let k = 0; k < wide; k++) h = Math.imul(h ^ keys[o + k], 0x9e3779b1) ^ (h >>> 15);
      h = (h ^ (h >>> 13)) & mask;
      for (; ; h = (h + 1) & mask) {
        const t = table[h];
        if (!t) {
          from[next] = v;
          table[h] = went[v] = ++next;
          break;
        }
        const q = from[t - 1] * wide;
        let k = 0;
        while (k < wide && keys[q + k] == keys[o + k]) k++;
        if (k == wide) {
          went[v] = t;
          break;
        }
      }
    }
    X[i] = went[v] - 1;
  }
  const out = new BufferGeometry();
  at.forEach((a, j) => {
    const n = a.itemSize,
      A = new a.array.constructor(next * n);
    for (let i = 0; i < next; i++)
      for (let k = 0; k < n; k++) A[i * n + k] = a.array[from[i] * n + k];
    out.setAttribute(names[j], new BufferAttribute(A, n, a.normalized));
  });
  out.setIndex(new BufferAttribute(next > 65535 ? X : new Uint16Array(X), 1));
  out.userData = g.userData;
  return out;
}

/* a box with round edges, like three's RoundedBoxGeometry. No box here carries a picture, so the
   picture coordinates stay empty; they only have to exist for shapes that get joined */
const plain = {};
export function softBox(w, h, d, seg, r) {
  const { P, N } = (plain[seg] ??= (() => {
      const n = seg * 2 + 1,
        p = new BoxGeometry(1, 1, 1, n, n, n).toNonIndexed().attributes.position.array,
        N = new Float64Array(p.length);
      for (let i = 0; i < p.length; i += 3) {
        const q = [0, 1, 2].map((k) => p[i + k] - Math.sign(p[i + k]) * (0.5 / n)),
          l = Math.hypot(...q) || 1;
        for (let k = 0; k < 3; k++) N[i + k] = q[k] / l;
      }
      return { P: p.map(Math.sign), N };
    })()),
    c = Math.min(w / 2, h / 2, d / 2, r),
    half = [w / 2 - c, h / 2 - c, d / 2 - c],
    A = new Float32Array(P.length),
    g = new BufferGeometry();
  for (let i = 0; i < A.length; i++) A[i] = half[i % 3] * P[i] + N[i] * c;
  g.setAttribute("position", new BufferAttribute(A, 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(N), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  return g;
}
