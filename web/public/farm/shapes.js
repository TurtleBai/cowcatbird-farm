/* Faster stand-ins for some three.js helpers. The farm makes thousands of shapes before it can show,
   and these were most of the wait. They all give the same points as the originals. */
import { BoxGeometry, BufferAttribute, BufferGeometry, SphereGeometry } from "three";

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

/* which way every point faces: three's computeVertexNormals */
const slow = BufferGeometry.prototype.computeVertexNormals;
export function facing(g) {
  const { position, normal } = g.attributes,
    p = position?.array,
    count = position?.count;
  if (
    !(p instanceof Float32Array) ||
    position.itemSize != 3 ||
    (normal && !(normal.array instanceof Float32Array && normal.itemSize == 3))
  )
    return slow.call(g);
  const n = normal ? normal.array.fill(0) : new Float32Array(count * 3),
    ix = g.index?.array,
    used = ix ? ix.length : count;
  for (let i = 0; i < used; i += 3) {
    const a = (ix ? ix[i] : i) * 3,
      b = (ix ? ix[i + 1] : i + 1) * 3,
      c = (ix ? ix[i + 2] : i + 2) * 3,
      ux = p[c] - p[b],
      uy = p[c + 1] - p[b + 1],
      uz = p[c + 2] - p[b + 2],
      vx = p[a] - p[b],
      vy = p[a + 1] - p[b + 1],
      vz = p[a + 2] - p[b + 2],
      x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    n[a] += x;
    n[a + 1] += y;
    n[a + 2] += z;
    n[b] += x;
    n[b + 1] += y;
    n[b + 2] += z;
    n[c] += x;
    n[c + 1] += y;
    n[c + 2] += z;
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1;
    n[i] /= l;
    n[i + 1] /= l;
    n[i + 2] /= l;
  }
  if (normal) normal.needsUpdate = true;
  else g.setAttribute("normal", new BufferAttribute(n, 3));
}
BufferGeometry.prototype.computeVertexNormals = function () {
  facing(this);
};

/* A round bar along a smooth line through pts, like three's TubeGeometry on a CatmullRomCurve3. `thick`
   gives the radius from 0 at the start to 1 at the end, `balls` closes the ends it lists as
   [point, radius], and `div` is how finely the line is measured. */
let ball = null;
export function pipe(pts, n, thick, rs, balls = [], div = 50) {
  const L = pts.length,
    /* the line's four numbers for x, y and z in every stretch between two points */
    K = new Float64Array((L - 1) * 12);
  for (let s = 0; s < L - 1; s++) {
    const p1 = pts[s],
      p2 = pts[s + 1],
      p0 = s ? pts[s - 1] : [0, 1, 2].map((k) => p1[k] - p2[k] + p1[k]),
      p3 = s + 2 < L ? pts[s + 2] : [0, 1, 2].map((k) => p2[k] - p1[k] + p2[k]),
      gap = (a, b) => ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) ** 0.25;
    let d0 = gap(p0, p1),
      d1 = gap(p1, p2),
      d2 = gap(p2, p3);
    if (d1 < 1e-4) d1 = 1;
    if (d0 < 1e-4) d0 = d1;
    if (d2 < 1e-4) d2 = d1;
    for (let k = 0; k < 3; k++) {
      const a = p1[k],
        b = p2[k],
        t1 = ((a - p0[k]) / d0 - (b - p0[k]) / (d0 + d1) + (b - a) / d1) * d1,
        t2 = ((b - a) / d1 - (p3[k] - a) / (d1 + d2) + (p3[k] - b) / d2) * d1,
        o = s * 12 + k * 4;
      K[o] = a;
      K[o + 1] = t1;
      K[o + 2] = -3 * a + 3 * b - 2 * t1 - t2;
      K[o + 3] = 2 * a - 2 * b + t1 + t2;
    }
  }
  const q = new Float64Array(3),
    r = new Float64Array(3),
    at = (t, to) => {
      const p = (L - 1) * t,
        s = Math.min(L - 2, Math.floor(p)),
        w = p - s;
      for (let k = 0; k < 3; k++) {
        const o = s * 12 + k * 4;
        to[k] = K[o] + K[o + 1] * w + K[o + 2] * w * w + K[o + 3] * w * w * w;
      }
    },
    far = new Float64Array(div + 1);
  at(0, r);
  for (let i = 1; i <= div; i++) {
    at(i / div, q);
    far[i] = far[i - 1] + Math.sqrt((q[0] - r[0]) ** 2 + (q[1] - r[1]) ** 2 + (q[2] - r[2]) ** 2);
    r.set(q);
  }
  const extra = balls.length
      ? (ball ??= (({ attributes: a, index }) => ({
          p: Float64Array.from(a.position.array),
          n: a.normal.array,
          u: a.uv.array,
          x: index.array,
        }))(new SphereGeometry(1, 10, 7)))
      : null,
    ring = rs + 1,
    own = (n + 1) * ring,
    count = own + (extra ? balls.length * (extra.p.length / 3) : 0),
    P = new Float32Array(count * 3),
    N = new Float32Array(count * 3),
    U = new Float32Array(count * 2),
    ni = n * rs * 6,
    X = new (count > 65535 ? Uint32Array : Uint16Array)(
      ni + (extra ? balls.length * extra.x.length : 0),
    ),
    turn = Array.from({ length: ring }, (_, j) => (j / rs) * Math.PI * 2),
    S = turn.map(Math.sin),
    C = turn.map((v) => -Math.cos(v));
  let seg = 0,
    tx = 0,
    ty = 0,
    tz = 0,
    nx = 0,
    ny = 0,
    nz = 0;
  for (let i = 0; i <= n; i++) {
    /* even steps along the line */
    const want = (i / n) * far[div];
    while (seg < div - 1 && far[seg + 1] < want) seg++;
    const t = i == n ? 1 : i ? (seg + (want - far[seg]) / (far[seg + 1] - far[seg])) / div : 0,
      ox = tx,
      oy = ty,
      oz = tz;
    at(Math.max(0, t - 1e-4), r);
    at(Math.min(1, t + 1e-4), q);
    tx = q[0] - r[0];
    ty = q[1] - r[1];
    tz = q[2] - r[2];
    let l = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
    tx /= l;
    ty /= l;
    tz /= l;
    if (!i) {
      /* start across the direction the line goes in least */
      const a = Math.abs(tx),
        b = Math.abs(ty),
        c = Math.abs(tz),
        k = c <= Math.min(a, b) ? 2 : b <= a ? 1 : 0,
        e = [+(k == 0), +(k == 1), +(k == 2)];
      let x = ty * e[2] - tz * e[1],
        y = tz * e[0] - tx * e[2],
        z = tx * e[1] - ty * e[0];
      l = Math.sqrt(x * x + y * y + z * z) || 1;
      x /= l;
      y /= l;
      z /= l;
      nx = ty * z - tz * y;
      ny = tz * x - tx * z;
      nz = tx * y - ty * x;
    } else {
      /* and turn along with it */
      let x = oy * tz - oz * ty,
        y = oz * tx - ox * tz,
        z = ox * ty - oy * tx;
      l = Math.sqrt(x * x + y * y + z * z);
      if (l > Number.EPSILON) {
        x /= l;
        y /= l;
        z /= l;
        const h = Math.acos(Math.max(-1, Math.min(1, ox * tx + oy * ty + oz * tz))),
          c = Math.cos(h),
          s = Math.sin(h),
          d = (x * nx + y * ny + z * nz) * (1 - c),
          X1 = nx * c + (y * nz - z * ny) * s + x * d,
          Y1 = ny * c + (z * nx - x * nz) * s + y * d;
        nz = nz * c + (x * ny - y * nx) * s + z * d;
        nx = X1;
        ny = Y1;
      }
    }
    const bx = ty * nz - tz * ny,
      by = tz * nx - tx * nz,
      bz = tx * ny - ty * nx,
      k = typeof thick == "number" ? thick : thick(i / n);
    at(t, q);
    for (let j = 0; j < ring; j++) {
      const v = i * ring + j,
        x = C[j] * nx + S[j] * bx,
        y = C[j] * ny + S[j] * by,
        z = C[j] * nz + S[j] * bz,
        m = Math.sqrt(x * x + y * y + z * z) || 1;
      N[v * 3] = x / m;
      N[v * 3 + 1] = y / m;
      N[v * 3 + 2] = z / m;
      P[v * 3] = q[0] + (k * x) / m;
      P[v * 3 + 1] = q[1] + (k * y) / m;
      P[v * 3 + 2] = q[2] + (k * z) / m;
      U[v * 2] = i / n;
      U[v * 2 + 1] = j / rs;
    }
  }
  for (let j = 0, o = 0; j < n; j++)
    for (let i = 0; i < rs; i++) {
      const a = ring * j + i,
        b = a + ring;
      X[o++] = a;
      X[o++] = b;
      X[o++] = a + 1;
      X[o++] = b;
      X[o++] = b + 1;
      X[o++] = a + 1;
    }
  balls.forEach(([c, k], e) => {
    const v0 = own + (e * extra.p.length) / 3;
    for (let i = 0; i < extra.p.length; i++) P[v0 * 3 + i] = c[i % 3] + k * extra.p[i];
    N.set(extra.n, v0 * 3);
    U.set(extra.u, v0 * 2);
    for (let i = 0; i < extra.x.length; i++) X[ni + e * extra.x.length + i] = extra.x[i] + v0;
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(P, 3));
  g.setAttribute("normal", new BufferAttribute(N, 3));
  g.setAttribute("uv", new BufferAttribute(U, 2));
  g.setIndex(new BufferAttribute(X, 1));
  return g;
}

/* puts one shape's triangles into a bigger shape, where its points start at v0 */
export function renumber(X, i0, ix, v0) {
  for (let i = 0; i < ix.length; i++) X[i0 + i] = ix[i] + v0;
}

/* writes one shape's points, moved into place by a (4x4) and b (3x3), into a bigger shape from v0 on */
export function moveIn(P, N, v0, p, ps, n, ns, count, a, b) {
  const [a0, a1, a2, , a4, a5, a6, , a8, a9, a10, , a12, a13, a14] = a,
    [b0, b1, b2, b3, b4, b5, b6, b7, b8] = b;
  for (let i = 0; i < count; i++) {
    const j = v0 + i,
      x = p[i * ps],
      y = p[i * ps + 1],
      z = p[i * ps + 2],
      u = n[i * ns],
      v = n[i * ns + 1],
      t = n[i * ns + 2],
      e = b0 * u + b3 * v + b6 * t,
      f = b1 * u + b4 * v + b7 * t,
      h = b2 * u + b5 * v + b8 * t,
      l = 127 / (Math.sqrt(e * e + f * f + h * h) || 1);
    P[j * 3] = a0 * x + a4 * y + a8 * z + a12;
    P[j * 3 + 1] = a1 * x + a5 * y + a9 * z + a13;
    P[j * 3 + 2] = a2 * x + a6 * y + a10 * z + a14;
    /* + 128.5 | 0 - 128: rounds like Math.round, without the call */
    N[j * 4] = ((e * l + 128.5) | 0) - 128;
    N[j * 4 + 1] = ((f * l + 128.5) | 0) - 128;
    N[j * 4 + 2] = ((h * l + 128.5) | 0) - 128;
  }
}
