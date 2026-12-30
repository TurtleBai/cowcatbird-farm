/* The buildings of the newer kinds. Every model is a list of pieces; one finished step of work puts down one piece.
   Fronts face the viewer: inside front(g), +z points at you and +x to the right. */
export function kit(K) {
  const { T, M, G, ell, cyl, cone, memo, pal, cap3, pick1, bake, glow, PI } = K,
    NO = new Set(),
    F = PI / 4,
    S2 = Math.SQRT1_2,
    front = (g, y = 0) => G(g, 0, y, 0, F),
    /* from front coordinates to the island's own */
    at = (x, y, z) => [(x + z) * S2, y, (z - x) * S2],
    /* a loose piece; return the parts that move on their own */
    piece = (f) => [
      {
        obj: (g) => {
          const more = f(front(g), g),
            live = Array.isArray(more) ? more : [];
          bake(g, new Set(live));
          live.forEach((l) => bake(l, NO));
        },
      },
    ],
    ring = (n, q, y, g, c, off = 0, a0 = 0, a1 = 1) =>
      [...Array(n)]
        .map((_, i) => {
          const a = ((i + off) / n) * PI * 2;
          return {
            g,
            c: typeof c == "function" ? c(i) : c,
            p: [Math.sin(a) * q, y, Math.cos(a) * q],
            r: [0, a, 0],
          };
        })
        .slice(Math.round(n * a0), Math.round(n * a1)),
    halves = (L) => [L.slice(0, L.length >> 1), L.slice(L.length >> 1)],
    lathe = (k, pts, n = 28) =>
      memo(
        k,
        () =>
          new T.LatheGeometry(
            new T.SplineCurve(pts.map((p) => new T.Vector2(...p))).getPoints(24),
            n,
          ),
      ),
    tor = (r, t, n = 40, arc = PI * 2) =>
      memo("tor" + [r, t, n, arc], () => new T.TorusGeometry(r, t, 8, n, arc)),
    flat = (k, pts, d, bev = 0.03) =>
      memo(k, () => {
        const s = new T.Shape();
        pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p)));
        return new T.ExtrudeGeometry(s, {
          depth: d,
          bevelEnabled: bev > 0,
          bevelSize: bev,
          bevelThickness: bev,
          bevelSegments: 1,
          curveSegments: 10,
        }).translate(0, 0, -d / 2);
      }),
    three = (g, cs, line) =>
      cap3(
        [
          [-0.32, -0.15, 0, cs[0], line],
          [0.32, -0.15, 0, cs[1], line],
          [0, 0.17, 0, cs[2], line],
        ],
        g,
      ),
    stock = (g, cs, line, [x, z], w = 0.62, h = 0.32, d = 0.42) => {
      const p = pal(x, z, 0.25);
      for (let y = 0; y < 3; y++)
        for (let i = 0; i < (y == 2 ? 2 : 4); i++)
          M(
            g,
            pick1(cs, i + y * 3),
            line,
            0.03,
            p,
            ((i % 2) - 0.5) * w,
            0.24 + h / 2 + y * h,
            (i >> 1) * d - d / 2 + (y == 2 ? d / 2 : 0),
          );
    },
    /* a roof whose corners bend up */
    bent = (w, t, h, up) =>
      memo("roof" + [w, t, h, up], () => {
        const P = [],
          X = [],
          n = 12,
          m = 7,
          half = (v) => t + (w - t) * (1 - v) ** 1.35,
          side = (r, low) => {
            const o = P.length / 3;
            for (let j = 0; j <= m; j++)
              for (let i = 0; i <= n; i++) {
                const s = (i / n) * 2 - 1,
                  v = j / m,
                  d = half(v) + (low ? -0.04 : 0),
                  y =
                    h * v ** 1.15 +
                    up * Math.abs(s) ** 3 * (1 - v) ** 2 -
                    (low ? 0.17 * (1 - v) : 0),
                  x = s * d,
                  c = Math.cos(r),
                  e = Math.sin(r);
                P.push(x * c + d * e, y, -x * e + d * c);
                if (i < n && j < m) {
                  const a = o + j * (n + 1) + i,
                    b = a + n + 1;
                  if (low) X.push(a, b, a + 1, a + 1, b, b + 1);
                  else X.push(a, a + 1, b, a + 1, b + 1, b);
                }
              }
            return o;
          };
        for (let r = 0; r < 4; r++) {
          const a = side((r * PI) / 2, 0),
            b = side((r * PI) / 2, 1);
          for (let i = 0; i < n; i++) X.push(b + i, b + i + 1, a + i, b + i + 1, a + i + 1, a + i);
        }
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
        g.setIndex(X);
        const k = g.toNonIndexed();
        k.computeVertexNormals();
        return k;
      }),
    WOOD = "#c99a6b",
    WDK = "#7d5636",
    PLANK = "#e9c493",
    spot = (deg, r) => [Math.cos((deg * PI) / 180) * r, Math.sin((deg * PI) / 180) * r],
    lamp = (g, x, y, z, s = 1, c = "#7d5636") => {
      M(cyl(0.05 * s, 0.05 * s, 0.24 * s, 8), c, null, 0, g, x, y + 0.3 * s, z);
      M(ell(0.17 * s, 0.2 * s, 0.17 * s), glow, c, 0.03, g, x, y, z);
      M(cone(0.2 * s, 0.16 * s), c, null, 0, g, x, y + 0.2 * s, z);
    };

  return {
    ...K,
    NO,
    F,
    S2,
    front,
    at,
    piece,
    ring,
    halves,
    lathe,
    tor,
    flat,
    three,
    stock,
    bent,
    WOOD,
    WDK,
    PLANK,
    spot,
    lamp,
  };
}
export function models(K) {
  const {
    T,
    M,
    G,
    box,
    ell,
    cyl,
    cone,
    cap,
    tube,
    taper,
    memo,
    site,
    scaf,
    pick1,
    bake,
    glow,
    cvs,
    now,
    dark,
    PI,
    NO,
    F,
    front,
    at,
    piece,
    ring,
    halves,
    lathe,
    tor,
    flat,
    three,
    stock,
    bent,
    WOOD,
    WDK,
    PLANK,
    spot,
    lamp,
  } = kit(K);
  function windmill(q) {
    const L = [],
      LINE = "#6b5748",
      br = box(0.66, 0.4, 0.26, 0.07),
      st = box(0.74, 0.42, 0.34, 0.11),
      W = ["#fffaf0", "#f8efdf", "#fff5e6", "#f2e6d2"],
      ST = ["#cfd6dc", "#b9c3cb", "#dde3e7", "#c4ccd4"],
      at0 = (y) => 1.86 - 0.115 * y;
    L.push(
      piece((g, w) => {
        M(cyl(2.35, 2.5, 0.22, 36), "#d8c3a0", LINE, 0.05, w, 0, 0.08, 0);
        M(cyl(2.1, 2.1, 0.05, 36), "#e8d7b8", null, 0, w, 0, 0.21, 0);
      }),
    );
    for (let k = 0; k < 15; k++) {
      const y = 0.42 + k * 0.4,
        r = at0(y),
        s = k < 3,
        n = Math.round((2 * PI * r) / (s ? 0.68 : 0.62)),
        B = ring(
          n,
          r,
          y,
          s ? st : br,
          (i) => (k == 8 ? "#00a2f2" : pick1(s ? ST : W, i + k * 4)),
          (k % 2) / 2,
        );
      B.push({
        g: memo("wmc" + k, () => new T.CylinderGeometry(r - 0.04, r, 0.4, 24)),
        c: s ? "#a3adb6" : "#e4d6bf",
        p: [0, y, 0],
      });
      L.push(...halves(B));
      if (k == 5)
        L.push(
          piece((g) => {
            const d = G(g, 0, 0.2, at0(1) + 0.24);
            d.rotation.x = -0.1;
            M(box(1.16, 1.9, 0.44, 0.3), "#8a5a34", LINE, 0.045, d, 0, 0.95, -0.12);
            M(box(0.92, 1.66, 0.12, 0.24), "#00a2f2", "#0072b5", 0.03, d, 0, 0.88, 0.1);
            for (const x of [-0.23, 0, 0.23])
              M(box(0.03, 1.4, 0.02, 0.005), "#0072b5", null, 0, d, x, 0.86, 0.17);
            M(ell(0.07, 0.07, 0.05), "#ffd23f", null, 0, d, 0.3, 0.86, 0.19);
            M(box(1.3, 0.16, 0.6, 0.05), "#b9c3cb", LINE, 0.035, d, 0, 0, 0.24);
          }),
        );
      if (k == 9)
        L.push(
          piece((g, w) => {
            /* a balcony all the way round */
            const y = 2.95,
              r = at0(2.9) + 0.85;
            M(cyl(r, r - 0.1, 0.14, 32), PLANK, WDK, 0.04, w, 0, y, 0);
            for (let i = 0; i < 12; i++) {
              const a = (i / 12) * PI * 2;
              M(
                cyl(0.05, 0.05, 0.62, 8),
                WOOD,
                WDK,
                0.025,
                w,
                Math.sin(a) * (r - 0.1),
                y + 0.36,
                Math.cos(a) * (r - 0.1),
              );
              if (i % 2)
                M(
                  cap(0.055, 0.8),
                  WOOD,
                  WDK,
                  0.025,
                  w,
                  Math.sin(a) * (r - 0.42),
                  y - 0.36,
                  Math.cos(a) * (r - 0.42),
                  0.75 * Math.cos(a),
                  0,
                  -0.75 * Math.sin(a),
                );
            }
            M(
              memo("wmr", () => new T.TorusGeometry(r - 0.1, 0.06, 8, 40).rotateX(PI / 2)),
              WOOD,
              WDK,
              0.025,
              w,
              0,
              y + 0.68,
              0,
            );
          }),
        );
      if (k == 12)
        L.push(
          piece((g) => {
            for (const [x, y] of [
              [-0.62, 3.95],
              [0.62, 3.95],
            ]) {
              const w = G(g, x, y, Math.sqrt(at0(y) ** 2 - x * x) + 0.1, x * 0.55);
              M(box(0.6, 0.78, 0.12, 0.2), "#fff", LINE, 0.035, w);
              M(box(0.42, 0.58, 0.14, 0.14), glow, null, 0, w, 0, 0, 0.02);
              M(box(0.05, 0.58, 0.16, 0.01), "#fff", null, 0, w, 0, 0, 0.03);
              M(box(0.42, 0.05, 0.16, 0.01), "#fff", null, 0, w, 0, 0, 0.03);
              M(box(0.7, 0.12, 0.26, 0.04), "#ff9cc8", "#b9507f", 0.025, w, 0, -0.44, 0.08);
              for (const i of [-0.2, 0, 0.2])
                M(ell(0.1, 0.09, 0.09), i ? "#fff" : "#ffd23f", null, 0, w, i, -0.35, 0.12);
            }
          }),
        );
    }
    L.push(piece((g, w) => M(cyl(1.4, 1.2, 0.22, 32), WOOD, WDK, 0.045, w, 0, 6.5, 0)));
    L.push(
      piece((g) => {
        M(
          lathe("wmcap", [
            [1.36, 0],
            [1.3, 0.35],
            [1.02, 0.95],
            [0.55, 1.42],
            [0.14, 1.66],
            [0.001, 1.7],
          ]),
          "#00a2f2",
          "#0072b5",
          0.055,
          g,
          0,
          6.6,
          0,
        );
        for (const y of [0.42, 0.9])
          M(
            memo("wmb" + y, () =>
              new T.TorusGeometry(y < 0.6 ? 1.29 : 1.07, 0.045, 8, 40).rotateX(PI / 2),
            ),
            "#8fd8ff",
            null,
            0,
            g,
            0,
            6.6 + y,
            0,
          );
        M(ell(0.16, 0.16, 0.16), "#ffd23f", "#c46a00", 0.035, g, 0, 8.36, 0);
      }),
    );
    const spin = [],
      sail = (from) =>
        piece((g) => {
          const h = G(g, 0, 6.95, 1.62);
          h.rotation.x = -0.08;
          const f = G(h);
          spin.push(f);
          for (const i of from) {
            const b = G(f);
            b.rotation.z = (i * PI) / 2 + 0.4;
            M(
              taper(
                [
                  [0, 0.1, 0],
                  [0, 3.35, 0],
                ],
                0.1,
                0.055,
                1,
                4,
                8,
              ),
              WOOD,
              WDK,
              0.03,
              b,
            );
            M(
              box(0.72, 2.5, 0.05, 0.02),
              i % 2 ? "#ffffff" : "#d5f0ff",
              "#0072b5",
              0.035,
              b,
              0.45,
              1.98,
              0.02,
              0,
              0.16,
            );
            for (const x of [0.1, 0.45, 0.8])
              M(box(0.05, 2.56, 0.05, 0.01), WOOD, null, 0, b, x, 1.98, 0.07 - (x - 0.45) * 0.16);
            for (let y = 0; y < 5; y++)
              M(
                box(0.82, 0.05, 0.05, 0.01),
                WOOD,
                null,
                0,
                b,
                0.45,
                0.78 + y * 0.6,
                0.075,
                0,
                0.16,
              );
          }
          return [f];
        });
    L.push(
      piece((g) => {
        M(cyl(0.16, 0.2, 1.1, 12), "#8a5a34", WDK, 0.035, g, 0, 6.95, 1.2, PI / 2 - 0.08);
        M(ell(0.3, 0.3, 0.26), "#ffd23f", "#c46a00", 0.045, g, 0, 6.95, 1.74);
      }),
    );
    for (let i = 0; i < 4; i++) L.push(sail([i]));
    const s = site(q.name, ["#00a2f2", "#8fd8ff", LINE], 0, 0, L, 0, 10.6, three(br, W, LINE));
    s.live = [];
    s.tick = () => spin.forEach((f) => (f.rotation.z = s.n >= s.max ? -now() * 0.55 : 0));
    scaf(-1.95, -1.95, 3.4, 4, F);
    stock(st, ST, LINE, spot(-36, 4.1), 0.8, 0.42, 0.42);
    return s;
  }

  function lighthouse(q) {
    const L = [],
      LINE = "#8a4560",
      br = box(0.7, 0.42, 0.26, 0.07),
      W = ["#ffffff", "#fff7f8", "#f9eef1"],
      P = ["#ee7fae", "#e56b9f", "#f391bb"],
      r0 = (y) => 1.72 - 0.105 * y;
    L.push(
      piece((g, w) => {
        for (let i = 0; i < 15; i++) {
          const a = (i / 15) * PI * 2 + 0.2,
            z = 0.42 + ((i * 37) % 10) * 0.035;
          /* leave the way to the door free */
          if (Math.abs(a - F) < 0.48) continue;
          M(
            memo("lhr" + (i % 4), () =>
              new T.DodecahedronGeometry(1, 0).scale(1, 0.8 + (i % 3) * 0.12, 0.9),
            ),
            pick1(["#b9b3ae", "#a59f9b", "#cbc5bf"], i),
            "#5f5a58",
            0.05 / z,
            w,
            Math.sin(a) * 2.15,
            0.14 + (i % 3) * 0.07,
            Math.cos(a) * 2.15,
            i,
            i * 2,
            0,
          ).scale.setScalar(z);
        }
        M(cyl(2.05, 2.25, 0.5, 30), "#d9d2ca", "#5f5a58", 0.05, w, 0, 0.18, 0);
      }),
    );
    for (let k = 0; k < 15; k++) {
      const y = 0.64 + k * 0.42,
        r = r0(y),
        pink = Math.floor(k / 3) % 2 == 0,
        n = Math.round((2 * PI * r) / 0.66),
        B = ring(n, r, y, br, (i) => pick1(pink ? P : W, i + k * 4), (k % 2) / 2);
      B.push({
        g: memo("lhc" + k, () => new T.CylinderGeometry(r - 0.04, r, 0.42, 24)),
        c: pink ? "#d95c90" : "#ecdfe4",
        p: [0, y, 0],
      });
      L.push(...halves(B));
      if (k == 5)
        L.push(
          piece((g) => {
            const z = r0(1.2) + 0.06;
            M(box(1.2, 1.95, 0.3, 0.45), "#fff", LINE, 0.045, g, 0, 1.38, z);
            M(box(0.9, 1.62, 0.3, 0.36), "#7a4b2c", WDK, 0.03, g, 0, 1.24, z + 0.08);
            M(ell(0.07, 0.07, 0.05), "#ffd23f", null, 0, g, 0.27, 1.2, z + 0.25);
            for (let i = 0; i < 3; i++)
              M(
                box(1.5 - i * 0.12, 0.16, 0.34, 0.05),
                "#e8e1d9",
                "#5f5a58",
                0.03,
                g,
                0,
                0.42 - i * 0.14,
                z + 0.3 + i * 0.26,
              );
          }),
        );
      if (k == 8 || k == 12)
        L.push(
          piece((g) => {
            const y = k == 8 ? 3.25 : 4.9;
            const w = G(g, k == 8 ? 0.35 : -0.3, y, r0(y) + 0.07, k == 8 ? 0.22 : -0.2);
            M(tor(0.34, 0.09, 24), "#fff", LINE, 0.035, w);
            M(ell(0.33, 0.33, 0.06), glow, null, 0, w);
            M(box(0.05, 0.62, 0.1, 0.01), "#fff", null, 0, w, 0, 0, 0.05);
            M(box(0.62, 0.05, 0.1, 0.01), "#fff", null, 0, w, 0, 0, 0.05);
          }),
        );
    }
    const Y = 6.98;
    L.push(
      piece((g, w) => {
        M(cyl(1.62, 1.18, 0.3, 32), "#fff", LINE, 0.045, w, 0, Y - 0.02, 0);
        M(cyl(1.68, 1.68, 0.1, 32), "#4a5f7a", "#2b3b50", 0.03, w, 0, Y + 0.17, 0);
      }),
    );
    L.push(
      piece((g, w) => {
        for (let i = 0; i < 14; i++)
          M(
            cyl(0.03, 0.03, 0.55, 6),
            "#4a5f7a",
            null,
            0,
            w,
            Math.sin((i / 14) * PI * 2) * 1.56,
            Y + 0.45,
            Math.cos((i / 14) * PI * 2) * 1.56,
          );
        for (const y of [0.5, 0.74])
          M(
            memo("lhrail", () => new T.TorusGeometry(1.56, 0.045, 8, 44).rotateX(PI / 2)),
            "#4a5f7a",
            y > 0.6 ? "#2b3b50" : null,
            0.02,
            w,
            0,
            Y + y,
            0,
          );
      }),
    );
    L.push(
      piece((g, w) => {
        M(cyl(0.86, 0.86, 1.15, 24), "#ffeeb0", "#8a4560", 0.035, w, 0, Y + 0.82, 0);
        for (let i = 0; i < 8; i++)
          M(
            cyl(0.045, 0.045, 1.2, 6),
            "#fff",
            null,
            0,
            w,
            Math.sin((i * PI) / 4) * 0.88,
            Y + 0.82,
            Math.cos((i * PI) / 4) * 0.88,
          );
        for (const y of [0.24, 0.84])
          M(
            memo("lhb", () => new T.TorusGeometry(0.88, 0.05, 8, 32).rotateX(PI / 2)),
            "#fff",
            null,
            0,
            w,
            0,
            Y + y,
            0,
          );
      }),
    );
    L.push(
      piece((g) => {
        M(
          lathe("lhd", [
            [1.16, 0],
            [1.1, 0.1],
            [0.94, 0.55],
            [0.5, 0.98],
            [0.16, 1.2],
            [0.001, 1.24],
          ]),
          "#e56b9f",
          LINE,
          0.05,
          g,
          0,
          Y + 1.38,
          0,
        );
        M(cyl(1.18, 1.18, 0.12, 32), "#fff", LINE, 0.035, g, 0, Y + 1.38, 0);
        M(ell(0.15, 0.15, 0.15), "#ffd23f", "#c46a00", 0.035, g, 0, Y + 2.68, 0);
        M(cyl(0.025, 0.025, 0.7, 6), "#4a5f7a", null, 0, g, 0, Y + 3, 0);
      }),
    );
    const s = site(
        q.name,
        ["#e97fb4", "#ffc3da", LINE],
        0,
        0,
        L,
        0,
        11,
        three(br, [P[0], W[0], P[2]], LINE),
      ),
      /* bright at the lamp, gone well before its end, and soft along its sides */
      bm = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: { k: { value: 0 } },
        vertexShader:
          "varying float t;varying vec3 n;void main(){t=1.-uv.y;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying float t;varying vec3 n;uniform float k;
void main(){float e=abs(normalize(n).z);gl_FragColor=vec4(1.,.9,.62,k*pow(1.-t,1.5)*smoothstep(0.,.8,e)*smoothstep(0.,.05,t));
#include <colorspace_fragment>
}`,
      }),
      beam = G(s.root, 0, Y + 0.85, 0);
    for (const d of [-1, 1]) {
      const m = new T.Mesh(
        memo("beam", () => new T.CylinderGeometry(0.2, 1.7, 9, 32, 1, true).translate(0, -4.5, 0)),
        bm,
      );
      m.rotation.z = (d * PI) / 2 + 0.05 * d;
      m.renderOrder = 7;
      beam.add(m);
    }
    s.live = [];
    s.halo = [[s.root, 0, Y + 0.85, 0, 5]];
    s.tick = () => {
      beam.visible = s.n >= s.max && dark() > 0.05;
      bm.uniforms.k.value = 0.42 * dark();
      beam.rotation.y = now() * 0.5;
    };
    scaf(-1.9, -1.9, 3.2, 4.2, F);
    stock(br, [P[0], W[0], P[2], W[1]], LINE, spot(-36, 4.3), 0.76, 0.42, 0.34);
    return s;
  }

  /* pirate ship */
  function ship(q) {
    const L = [],
      LINE = "#5d3a22",
      pl = box(0.86, 0.2, 0.3, 0.05),
      C = ["#b9793f", "#c98a4d", "#a96b35"],
      /* the hull seen from above: how wide it is at u, from the stern (-1) to the bow (1) */
      wide = (u, k) =>
        (0.72 + 0.075 * k) *
        (u < -0.55
          ? 1 - ((-u - 0.55) / 0.45) ** 3 * 0.35
          : u > 0.1
            ? 1 - ((u - 0.1) / 0.9) ** 2.1
            : 1),
      len = (k) => 2.55 + 0.115 * k,
      deck = (k, i = 0) => {
        const P = [];
        for (let j = 0; j <= 20; j++)
          P.push([(-1 + j / 10) * len(k), -Math.max(0.02, wide(-1 + j / 10, k) - i)]);
        for (let j = 20; j >= 0; j--)
          P.push([(-1 + j / 10) * len(k), Math.max(0.02, wide(-1 + j / 10, k) - i)]);
        return P;
      },
      layer = (key, k, h, i = 0) =>
        memo(key, () => {
          const s = new T.Shape();
          deck(k, i).forEach((p, j) => (j ? s.lineTo(...p) : s.moveTo(...p)));
          return new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2);
        });
    L.push(
      piece((g) => {
        for (const x of [-1.7, 0, 1.6]) {
          M(box(0.34, 0.34, 3.4, 0.05), WOOD, WDK, 0.04, g, x, 0.16, 0);
          for (const z of [-1, 1])
            M(box(0.24, 1.25, 0.24, 0.05), WOOD, WDK, 0.035, g, x, 0.62, z * 1.2, z * 0.42);
        }
      }),
    );
    L.push(piece((g) => M(box(4.7, 0.36, 0.3, 0.1), "#8a5a34", LINE, 0.045, g, 0.1, 0.55, 0)));
    for (let k = 0; k < 9; k++)
      L.push(
        piece((g) =>
          M(
            layer("hull" + k, k, 0.235),
            k == 6 ? "#ffd23f" : k == 7 ? "#ff9600" : C[k % 3],
            LINE,
            0.035,
            g,
            0,
            0.72 + k * 0.24,
            0,
          ),
        ),
      );
    L.push(
      piece((g) => {
        M(layer("deck", 8, 0.06, 0.1), PLANK, null, 0, g, 0, 2.86, 0);
        for (let i = -4; i < 5; i++)
          M(box(4, 0.02, 0.025, 0.005), "#c99a6b", null, 0, g, -0.5, 2.93, i * 0.22);
      }),
    );
    L.push(
      piece((g) => {
        /* gun ports */
        for (const x of [-1.5, -0.7, 0.1, 0.9]) {
          const z = wide(x / len(4), 4) + 0.02;
          M(box(0.4, 0.4, 0.12, 0.05), "#5d3a22", LINE, 0.03, g, x, 1.86, z);
          M(cyl(0.11, 0.13, 0.42, 12), "#46505a", "#2b3138", 0.03, g, x, 1.86, z + 0.18, PI / 2);
          M(box(0.42, 0.07, 0.36, 0.02), "#ff9600", "#8a4b00", 0.025, g, x, 2.12, z + 0.17, -0.35);
        }
      }),
    );
    for (const z of [-1, 1])
      L.push(
        piece((g) => {
          const P = [];
          for (let i = 0; i <= 10; i++) {
            const u = -0.42 + i * 0.137;
            P.push([
              u * len(8),
              3.32 + Math.max(0, u - 0.4) * 0.5,
              z * Math.max(0.03, wide(u, 8) - 0.06),
            ]);
            if (i % 2 == 0)
              M(
                cyl(0.045, 0.045, 0.5, 6),
                "#fff4de",
                null,
                0,
                g,
                P[i][0],
                3.08 + Math.max(0, u - 0.4) * 0.25,
                P[i][2],
              );
          }
          M(tube(P, 0.065), "#8a5a34", LINE, 0.03, g);
        }),
      );
    /* the captain's cabin */
    for (let k = 0; k < 4; k++)
      L.push(
        piece((g) => {
          M(
            box(1.5, 0.27, 1.95 + k * 0.06, 0.05),
            k == 3 ? "#ff9600" : C[(k + 1) % 3],
            LINE,
            0.035,
            g,
            -2.6 - k * 0.045,
            3.02 + k * 0.26,
            0,
          );
        }),
      );
    L.push(
      piece((g) => {
        for (const x of [-3, -2.4]) {
          M(box(0.42, 0.5, 0.12, 0.1), "#ffd23f", "#8a4b00", 0.03, g, x, 3.33, 1.02);
          M(box(0.28, 0.36, 0.14, 0.06), glow, null, 0, g, x, 3.33, 1.03);
        }
        M(box(0.1, 0.74, 0.5, 0.05), "#7a4b2c", LINE, 0.03, g, -1.84, 3.28, 0.2);
        for (const [x, z] of [
          [-3.4, 0.95],
          [-3.4, -0.95],
          [-2.1, 0.95],
          [-2.1, -0.95],
        ])
          M(cyl(0.05, 0.05, 0.5, 6), "#fff4de", null, 0, g, x, 4.15, z);
        for (const z of [-0.95, 0.95])
          M(box(1.5, 0.09, 0.09, 0.03), "#8a5a34", LINE, 0.025, g, -2.75, 4.4, z);
        M(box(0.09, 0.09, 1.95, 0.03), "#8a5a34", LINE, 0.025, g, -3.42, 4.4, 0);
        lamp(g, -3.45, 4.75, 0, 1.2, "#8a4b00");
        const w = G(g, -2.2, 4.42, 0, PI / 2);
        M(tor(0.3, 0.045, 20), WOOD, LINE, 0.025, w);
        for (let i = 0; i < 4; i++)
          M(cap(0.028, 0.74), WOOD, null, 0, w, 0, 0, 0, 0, 0, (i * PI) / 4);
      }),
    );
    L.push(
      piece((g) => {
        M(
          taper(
            [
              [2.7, 2.9, 0],
              [3.5, 3.35, 0],
              [4.35, 3.75, 0],
            ],
            0.13,
            0.06,
          ),
          WOOD,
          LINE,
          0.035,
          g,
        );
        M(ell(0.22, 0.26, 0.2), "#ffd23f", "#8a4b00", 0.035, g, 3.45, 2.75, 0);
        M(cone(0.12, 0.3), "#ffb347", "#8a4b00", 0.025, g, 3.68, 2.75, 0, 0, 0, -PI / 2);
      }),
    );
    const masts = [
      [-1.1, 6.2],
      [0.75, 6.9],
    ];
    masts.forEach(([x, h]) =>
      L.push(
        piece((g) => {
          M(cyl(0.09, 0.15, h - 2.8, 12), WOOD, LINE, 0.035, g, x, 2.85 + (h - 2.8) / 2, 0);
          M(cyl(0.3, 0.22, 0.3, 14), "#8a5a34", LINE, 0.035, g, x, h - 0.75, 0);
        }),
      ),
    );
    /* with at: only a stripe of it, just in front of the cloth */
    const sailG = (w, h, b, at) =>
        memo("sail" + [w, h, b, at], () => {
          const g =
              at === undefined
                ? new T.BoxGeometry(w, h, 0.06, 10, 8, 1)
                : new T.BoxGeometry(0.17, h * 0.97, 0.03, 2, 8, 1).translate(at * w, 0, 0.03),
            p = g.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const u = p.getX(i) / (w / 2),
              v = p.getY(i) / (h / 2);
            p.setZ(i, p.getZ(i) + b * (1 - u * u) * (1 - v * v * 0.8));
            p.setX(i, p.getX(i) * (1 - (v > 0 ? 0.14 * v : 0)));
          }
          g.computeVertexNormals();
          return g;
        }),
      wind = [];
    const sail = (x, y, w, h, c, mark) =>
      piece((g) => {
        const s = G(g, x + 0.06, y, 0.1, 0.42);
        M(cyl(0.06, 0.06, w + 0.35, 8), WOOD, LINE, 0.028, s, 0, h / 2, 0, 0, 0, PI / 2);
        const f = G(s, 0, 0, 0.05);
        M(sailG(w, h, 0.42), c, "#8a4b00", 0.04, f);
        if (mark)
          for (const [a, b, r] of [
            [0, -0.1, 0.3],
            [-0.36, 0.24, 0.13],
            [-0.13, 0.4, 0.14],
            [0.13, 0.4, 0.14],
            [0.36, 0.24, 0.13],
          ])
            M(ell(r, r * 0.85, 0.05), "#ff9600", null, 0, f, a, b, 0.44 - (a * a + b * b) * 0.3);
        else
          for (const u of [-0.31, 0, 0.31])
            M(sailG(w, h, 0.42, u), "#ffc93f", null, 0, f).castShadow = false;
        wind.push(f);
        return [f];
      });
    L.push(sail(0.75, 4.5, 2.3, 1.75, "#fffaf0", 1));
    L.push(sail(-1.1, 4.75, 1.7, 1.35, "#fff1d0", 0));
    L.push(sail(0.75, 6.35, 1.5, 0.95, "#fff1d0", 0));
    L.push(
      piece((g) => {
        for (const [x, h, z] of [
          [-1.1, 5.6, 1],
          [0.75, 6.2, 1],
          [-1.1, 5.6, -1],
          [0.75, 6.2, -1],
        ])
          for (const d of [-0.42, 0.42]) {
            const e = [x + d, 3.25, z * 0.98],
              t = [x, h, 0],
              v = new T.Vector3(t[0] - e[0], t[1] - e[1], t[2] - e[2]),
              m = M(
                cyl(0.018, 0.018, 1, 5),
                "#6b4a2c",
                null,
                0,
                g,
                (e[0] + t[0]) / 2,
                (e[1] + t[1]) / 2,
                (e[2] + t[2]) / 2,
              );
            m.scale.y = v.length();
            m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
          }
      }),
    );
    let flg;
    L.push(
      piece((g) => {
        const f = (flg = G(g, 0.75, 7.4, 0));
        M(cyl(0.035, 0.035, 1.1, 8), WOOD, LINE, 0.022, g, 0.75, 7.2, 0);
        M(
          flat(
            "shipf",
            [
              [0, -0.3],
              [1.15, -0.2],
              [0.86, 0.04],
              [1.15, 0.3],
              [0, 0.3],
            ],
            0.04,
            0,
          ),
          "#ff9600",
          "#8a4b00",
          0.035,
          f,
          0.04,
          0,
          0,
        );
        M(ell(0.13, 0.12, 0.04), "#fff", null, 0, f, 0.42, 0, 0.03);
        for (const a of [-1, 0, 1])
          M(
            ell(0.05, 0.055, 0.04),
            "#fff",
            null,
            0,
            f,
            0.42 + a * 0.11,
            0.16 - Math.abs(a) * 0.04,
            0.03,
          );
        return [f];
      }),
    );
    const s = site(q.name, ["#ff9600", "#ffd08a", LINE], 0, 0, L, 0, 9.2, three(pl, C, LINE));
    s.live = [];
    s.tick = () => {
      wind.forEach((f, i) => f.scale.set(1, 1, 0.85 + 0.2 * Math.sin(now() * 1.1 + i)));
      flg.rotation.y = Math.sin(now() * 2.1) * 0.22;
    };
    stock(pl, C, LINE, spot(-36, 5.1), 0.9, 0.2, 0.34);
    return s;
  }

  /* giant robot */
  function robot(q) {
    const L = [],
      LINE = "#33506b",
      pt = box(0.6, 0.42, 0.22, 0.06),
      W = ["#ffffff", "#eef6fb", "#dcebf5"],
      B = "#3fb6f5",
      BK = "#0072b5",
      Y = "#ffc93f",
      YK = "#c46a00",
      G1 = "#7d8d9b",
      GK = "#36404a",
      eye = new T.MeshBasicMaterial({ color: "#8fe3ff" });
    const bolt = (g, x, y, z) => M(ell(0.07, 0.07, 0.05), "#b9c8d4", null, 0, g, x, y, z);
    L.push(
      piece((g, w) => {
        M(cyl(2.45, 2.6, 0.24, 8), "#b9c3cb", "#4e5a66", 0.05, w, 0, 0.08, 0);
        M(cyl(2.05, 2.05, 0.05, 8), "#dde3e7", null, 0, w, 0, 0.21, 0);
      }),
    );
    for (const x of [-1, 1]) {
      L.push(
        piece((g) => {
          M(box(1.15, 0.6, 1.7, 0.26), B, BK, 0.05, g, x * 0.78, 0.54, 0.22);
          M(box(1.17, 0.16, 1.72, 0.07), "#46505a", GK, 0.03, g, x * 0.78, 0.3, 0.22);
          M(box(0.8, 0.24, 0.3, 0.1), W[0], null, 0, g, x * 0.78, 0.62, 0.97);
        }),
      );
      L.push(
        piece((g) => {
          for (let i = 0; i < 3; i++)
            M(
              cyl(0.34, 0.34, 0.16, 18),
              i % 2 ? "#5d6b78" : G1,
              GK,
              0.03,
              g,
              x * 0.78,
              0.92 + i * 0.17,
              0,
            );
        }),
      );
      L.push(
        piece((g) => {
          M(box(0.95, 1.05, 0.95, 0.24), W[0], LINE, 0.05, g, x * 0.78, 1.85, 0);
          M(ell(0.3, 0.3, 0.16), Y, YK, 0.035, g, x * 0.78, 1.95, 0.48);
        }),
      );
    }
    L.push(
      piece((g) => {
        M(box(2.3, 0.55, 1.25, 0.2), G1, GK, 0.045, g, 0, 2.62, 0);
        M(box(0.6, 0.62, 0.3, 0.1), Y, YK, 0.035, g, 0, 2.62, 0.58);
      }),
    );
    /* the chest goes up plate by plate */
    L.push([
      {
        g: memo("rbcore", () => new T.BoxGeometry(2.66, 2.1, 1.6)),
        c: "#9fb2c1",
        p: at(0, 3.98, 0),
        r: [0, F, 0],
      },
    ]);
    for (let k = 0; k < 5; k++) {
      const y = 3.15 + k * 0.43,
        face = (n, z, dx, side) =>
          [...Array(n)].map((_, i) => {
            const u = (i - (n - 1) / 2) * 0.62;
            return {
              g: pt,
              c: pick1(W, i + k * 3 + side),
              p: side ? at(dx, y, u) : at(u, y, z),
              r: [0, F + (side ? PI / 2 : 0), 0],
            };
          });
      L.push(
        face(5, 0.86, 0, 0).filter((_, i) => k == 0 || k == 4 || i == 0 || i == 4),
        [...face(3, 0, 1.44, 1), ...face(3, 0, -1.44, 1)],
        face(5, -0.86, 0, 0),
      );
    }
    L.push(
      piece((g) => {
        M(box(1.86, 1.34, 0.22, 0.2), B, BK, 0.045, g, 0, 4.02, 0.94);
        M(box(1.5, 0.98, 0.2, 0.14), "#17395a", null, 0, g, 0, 4.02, 1);
        const s = flat(
          "heart",
          [
            [0, -0.36],
            [0.4, 0.04],
            [0.4, 0.26],
            [0.22, 0.36],
            [0, 0.2],
            [-0.22, 0.36],
            [-0.4, 0.26],
            [-0.4, 0.04],
          ],
          0.08,
          0.02,
        );
        M(s, "#ff7fae", null, 0, g, 0, 4.02, 1.12);
        for (const x of [-1.16, 1.16]) for (const y of [3.1, 4.95]) bolt(g, x, y, 1);
        M(box(3.14, 0.26, 1.98, 0.1), B, BK, 0.04, g, 0, 5.2, 0);
      }),
    );
    const arms = [],
      heads = [];
    for (const x of [-1, 1]) {
      L.push(piece((g) => M(ell(0.62, 0.58, 0.62), Y, YK, 0.05, g, x * 1.86, 4.85, 0)));
      L.push(
        piece((g) => {
          const a = G(g, x * 1.98, 4.75, 0);
          a.rotation.z = x * 0.16;
          for (let i = 0; i < 4; i++)
            M(
              cyl(0.26, 0.26, 0.17, 16),
              i % 2 ? "#5d6b78" : G1,
              GK,
              0.028,
              a,
              0,
              -0.5 - i * 0.18,
              0,
            );
          M(box(0.86, 1.15, 0.86, 0.26), W[0], LINE, 0.045, a, 0, -1.72, 0);
          M(box(0.88, 0.2, 0.88, 0.08), B, BK, 0.03, a, 0, -1.42, 0);
          M(cyl(0.3, 0.3, 0.18, 16), G1, GK, 0.028, a, 0, -2.36, 0);
          for (const [u, w] of [
            [-0.24, 0.2],
            [0.24, 0.2],
            [0, -0.28],
          ])
            M(cap(0.15, 0.34), Y, YK, 0.03, a, u, -2.66, w, w > 0 ? -0.2 : 0.3, 0, -u * 0.6);
          a.userData.x = x;
          arms.push(a);
          return [a];
        }),
      );
    }
    L.push(
      piece((g) => {
        for (let i = 0; i < 3; i++)
          M(cyl(0.44, 0.44, 0.13, 18), i % 2 ? "#5d6b78" : G1, GK, 0.028, g, 0, 5.42 + i * 0.14, 0);
      }),
    );
    const head = (f) =>
      piece((g) => {
        const h = G(g, 0, 5.75, 0);
        f(h);
        heads.push(h);
        return [h];
      });
    L.push(
      head((h) => {
        M(box(2.3, 1.62, 1.66, 0.42), W[0], LINE, 0.055, h, 0, 0.86, 0);
        M(box(2.34, 0.26, 1.7, 0.1), B, BK, 0.03, h, 0, 1.42, 0);
      }),
      head((h) => {
        M(box(1.82, 0.88, 0.2, 0.26), "#17395a", BK, 0.035, h, 0, 0.8, 0.8);
        for (const x of [-0.44, 0.44]) M(ell(0.2, 0.25, 0.08), eye, null, 0, h, x, 0.86, 0.91);
        M(
          tube(
            [
              [-0.2, 0.56, 0.92],
              [0, 0.48, 0.93],
              [0.2, 0.56, 0.92],
            ],
            0.035,
          ),
          "#8fe3ff",
          null,
          0,
          h,
        );
      }),
      head((h) => {
        for (const x of [-1, 1]) {
          M(cyl(0.36, 0.36, 0.26, 20), Y, YK, 0.035, h, x * 1.22, 0.84, 0, 0, 0, PI / 2);
          M(cyl(0.18, 0.18, 0.34, 16), W[0], null, 0, h, x * 1.26, 0.84, 0, 0, 0, PI / 2);
        }
      }),
      head((h) => {
        M(cyl(0.05, 0.07, 0.75, 8), G1, GK, 0.028, h, 0, 1.98, 0);
        M(ell(0.2, 0.2, 0.2), glow, YK, 0.04, h, 0, 2.42, 0);
      }),
    );
    const s = site(q.name, ["#00a2f2", "#8fd8ff", LINE], 0, 0, L, 0, 9.5, three(pt, W, LINE));
    s.root.rotation.y = -0.22;
    s.live = [];
    s.tick = () => {
      const t = now(),
        on = s.n >= s.max,
        w = on ? Math.max(0, Math.sin(t * 0.35)) ** 0.5 * (Math.sin(t * 0.35) > 0 ? 1 : 0) : 0;
      heads.forEach((h) => (h.rotation.y = on ? Math.sin(t * 0.5) * 0.35 : 0));
      arms.forEach((a) => {
        const x = a.userData.x;
        a.rotation.x = on ? (x > 0 ? 0 : Math.sin(t * 0.9) * 0.08) : 0;
        /* it waves now and then */
        a.rotation.z = x > 0 ? 0.16 + w * (2.25 + Math.sin(t * 6) * 0.18) : -0.16;
      });
    };
    scaf(-1.95, -1.95, 3.6, 6.1, F);
    stock(pt, W, LINE, spot(-36, 4.3), 0.68, 0.42, 0.3);
    return s;
  }

  /* giant cake */
  function cake(q) {
    const L = [],
      LINE = "#9a5a3c",
      N = 8,
      wedge = (r, h) =>
        memo("wdg" + [r, h], () => {
          const s = new T.Shape();
          s.moveTo(0, 0);
          s.absarc(0, 0, r, 0, (PI * 2) / N, false);
          s.lineTo(0, 0);
          return new T.ExtrudeGeometry(s, {
            depth: h,
            bevelEnabled: false,
            curveSegments: 6,
          }).rotateX(-PI / 2);
        }),
      tier = (r, y, h, sp, cr) => {
        const layers = Math.round(h / 0.52);
        for (let k = 0; k < layers; k++) {
          const g = wedge(r, 0.36);
          for (let j = 0; j < N; j += 2)
            L.push(
              [0, 1].map((i) => ({
                g,
                c: sp[(i + j + k) % sp.length],
                p: [0, y + k * 0.52, 0],
                r: [0, ((i + j) * PI * 2) / N, 0],
              })),
            );
          L.push([
            {
              g: memo("crm" + r, () => new T.CylinderGeometry(r + 0.05, r + 0.05, 0.17, 40)),
              c: cr,
              p: [0, y + k * 0.52 + 0.44, 0],
            },
          ]);
        }
      },
      icing = (r, y, c, line, n) =>
        piece((g) => {
          M(
            lathe(
              "ice" + r,
              [
                [r + 0.13, -0.1],
                [r + 0.16, 0.06],
                [r + 0.06, 0.2],
                [r - 0.3, 0.25],
                [0.001, 0.25],
              ],
              44,
            ),
            c,
            line,
            0.045,
            g,
            0,
            y,
            0,
          );
          for (let i = 0; i < n; i++) {
            const a = (i / n) * PI * 2,
              l = 0.16 + ((i * 7) % 5) * 0.075;
            M(
              cap(0.17, l),
              c,
              line,
              0.035,
              g,
              Math.sin(a) * (r + 0.05),
              y - 0.05 - l / 2,
              Math.cos(a) * (r + 0.05),
            );
          }
          M(cyl(r + 0.02, r + 0.02, 0.24, 40), c, null, 0, g, 0, y + 0.02, 0);
        }),
      SP = ["#f6cf90", "#f2c480", "#fbdba6"],
      CH = ["#a8683f", "#9b5d36", "#b6754a"],
      st = box(0.62, 0.34, 0.5, 0.08);
    L.push(
      piece((g) => {
        M(
          lathe(
            "plate",
            [
              [0.9, 0],
              [1.3, 0.02],
              [2.5, 0.16],
              [2.95, 0.3],
              [2.98, 0.37],
              [2.6, 0.32],
              [0.001, 0.26],
            ],
            48,
          ),
          "#ffffff",
          "#e97fb4",
          0.05,
          g,
          0,
          0,
          0,
        );
        M(
          memo("plr", () => new T.TorusGeometry(2.72, 0.035, 6, 60).rotateX(PI / 2)),
          "#ff9cc8",
          null,
          0,
          g,
          0,
          0.35,
          0,
        );
      }),
    );
    tier(2.25, 0.3, 1.56, SP, "#fff7ef");
    L.push(icing(2.25, 1.86, "#ff9cc8", "#b9507f", 18));
    L.push(
      piece((g) => {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * PI * 2;
          M(
            lathe(
              "dollop",
              [
                [0.24, 0],
                [0.26, 0.08],
                [0.17, 0.2],
                [0.19, 0.26],
                [0.08, 0.38],
                [0.001, 0.46],
              ],
              14,
            ),
            "#fffaf4",
            "#d8a9b8",
            0.03,
            g,
            Math.sin(a) * 1.96,
            2.1,
            Math.cos(a) * 1.96,
          );
        }
      }),
    );
    tier(1.6, 2.1, 1.56, CH, "#fff7ef");
    L.push(icing(1.6, 3.66, "#fff6e9", "#b98a5f", 14));
    L.push(
      piece((g) => {
        /* strawberries */
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * PI * 2,
            b = G(g, Math.sin(a) * 1.3, 3.9, Math.cos(a) * 1.3);
          M(
            lathe(
              "berry",
              [
                [0.001, 0],
                [0.2, 0.05],
                [0.24, 0.17],
                [0.13, 0.36],
                [0.001, 0.44],
              ],
              14,
            ),
            "#ee3f56",
            "#9c1f34",
            0.032,
            b,
          );
          for (let j = 0; j < 5; j++)
            M(
              ell(0.018, 0.025, 0.018),
              "#ffe9a8",
              null,
              0,
              b,
              Math.sin(j * 1.26 + a) * 0.22,
              0.16 + (j % 2) * 0.09,
              Math.cos(j * 1.26 + a) * 0.22,
            );
        }
      }),
    );
    L.push(
      piece((g) => {
        for (let i = 0; i < 26; i++) {
          const a = i * 2.4,
            y = 0.55 + ((i * 29) % 10) * 0.1;
          M(
            cap(0.035, 0.12),
            ["#00a2f2", "#ff9600", "#e97fb4", "#8fbf5f", "#ffd23f"][i % 5],
            null,
            0,
            g,
            Math.sin(a) * 2.3,
            y,
            Math.cos(a) * 2.3,
            i,
            a,
            i * 2,
          );
        }
      }),
    );
    tier(0.98, 3.9, 1.04, SP, "#fff7ef");
    L.push(icing(0.98, 4.94, "#8fd8ff", "#0072b5", 10));
    const fl = [];
    for (let i = 0; i < 5; i++)
      L.push(
        piece((g) => {
          const a = (i / 4) * PI * 2,
            x = i == 4 ? 0 : Math.sin(a + 0.4) * 0.6,
            z = i == 4 ? 0 : Math.cos(a + 0.4) * 0.6,
            h = i == 4 ? 1.15 : 0.8;
          M(
            cyl(0.09, 0.09, h, 12),
            "#fff",
            ["#0072b5", "#b9507f", "#c46a00", "#5f9440", "#b9507f"][i],
            0.03,
            g,
            x,
            5.18 + h / 2,
            z,
          );
          for (let j = 0; j < 4; j++)
            M(
              memo("cst", () => new T.TorusGeometry(0.093, 0.026, 6, 16).rotateX(PI / 2 + 0.35)),
              ["#00a2f2", "#e97fb4", "#ff9600", "#8fbf5f", "#e97fb4"][i],
              null,
              0,
              g,
              x,
              5.32 + (j * h) / 4.4,
              z,
            );
          const f = G(g, x, 5.24 + h, z);
          M(
            lathe(
              "cfl",
              [
                [0.001, 0],
                [0.1, 0.09],
                [0.08, 0.2],
                [0.001, 0.4],
              ],
              12,
            ),
            "#ffb02e",
            "#e06a00",
            0.025,
            f,
          );
          M(ell(0.045, 0.09, 0.045), "#fff3b0", null, 0, f, 0, 0.11, 0.05);
          fl.push(f);
          return [f];
        }),
      );
    const s = site(
      q.name,
      ["#e97fb4", "#ffc3da", LINE],
      0,
      0,
      L,
      0,
      8.2,
      three(st, [SP[0], "#fff", CH[0]], LINE),
    );
    s.live = [];
    s.halo = [[s.root, 0, 6.5, 0, 3.6]];
    s.tick = () => fl.forEach((f, i) => f.scale.set(1, 0.9 + 0.2 * Math.sin(now() * 9 + i * 2), 1));
    stock(st, [SP[0], CH[0], "#fff7ef", SP[2]], LINE, spot(-36, 4.7), 0.68, 0.34, 0.54);
    return s;
  }

  /* ferris wheel */
  function wheel(q) {
    const L = [],
      LINE = "#8a4b00",
      H = 5.35,
      Q = 3.55,
      N = 10,
      C = ["#00a2f2", "#e97fb4", "#ff9600", "#8fbf5f", "#b48ae8"],
      CK = ["#0072b5", "#b9507f", "#b05f00", "#4d7a33", "#6b45a3"],
      bm = box(0.62, 0.24, 0.24, 0.05),
      spin = [],
      cabs = [];
    L.push(
      piece((g) => {
        M(box(5.4, 0.24, 3.2, 0.1), PLANK, WDK, 0.05, g, 0, 0.12, 0);
        for (let i = -2; i < 3; i++)
          M(box(5.3, 0.02, 0.03, 0.005), WOOD, null, 0, g, 0, 0.25, i * 0.55);
      }),
      piece((g) => {
        M(box(5.6, 0.16, 0.5, 0.05), PLANK, WDK, 0.035, g, 0, 0, 1.75);
        for (const x of [-2.5, -1.5, 1.5, 2.5])
          M(cyl(0.06, 0.06, 0.8, 8), "#fff", LINE, 0.025, g, x, 0.62, 1.45);
        for (const x of [-2, 2])
          M(box(1.1, 0.09, 0.09, 0.03), "#ff9600", LINE, 0.025, g, x, 0.95, 1.45);
      }),
    );
    for (const z of [-1, 1])
      for (const x of [-1, 1])
        L.push(
          piece((g) => {
            const a = [x * 1.9, 0.24, z * 1.02],
              b = [0, H, z * 0.72],
              v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
              l = v.length(),
              m = M(
                box(0.26, l, 0.22, 0.06),
                "#fff",
                LINE,
                0.045,
                g,
                (a[0] + b[0]) / 2,
                (a[1] + b[1]) / 2,
                (a[2] + b[2]) / 2,
              );
            m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
            M(box(0.62, 0.3, 0.5, 0.08), "#ff9600", LINE, 0.035, g, ...a);
            if (x > 0) M(box(1.9, 0.18, 0.16, 0.04), "#ffc93f", LINE, 0.035, g, 0, 2.7, z * 0.89);
          }),
        );
    const wpiece = (f) => [
      {
        obj: (g) => {
          const w = G(front(g), 0, H, 0),
            r = f(w),
            more = Array.isArray(r) ? r : [];
          spin.push(w);
          bake(w, new Set(more));
          more.forEach((c) => bake(c, NO));
        },
      },
    ];
    L.push(
      wpiece((w) => {
        M(cyl(0.2, 0.2, 1.75, 16), "#7d8d9b", "#36404a", 0.035, w, 0, 0, 0, PI / 2);
        for (const z of [-0.5, 0.5])
          M(cyl(0.55, 0.55, 0.16, 24), "#ffc93f", LINE, 0.04, w, 0, 0, z, PI / 2);
        M(ell(0.3, 0.3, 0.14), "#ff9600", LINE, 0.04, w, 0, 0, 0.92);
      }),
    );
    for (let i = 0; i < N; i++)
      L.push(
        wpiece((w) => {
          const a = (i / N) * PI * 2;
          for (const z of [-0.5, 0.5])
            M(
              box(0.1, Q - 0.45, 0.1, 0.03),
              "#fff",
              LINE,
              0.028,
              w,
              (Math.sin(a) * (Q + 0.45)) / 2,
              (Math.cos(a) * (Q + 0.45)) / 2,
              z,
              0,
              0,
              -a,
            );
        }),
      );
    for (let i = 0; i < N; i++)
      L.push(
        wpiece((w) => {
          const a = ((i + 0.5) / N) * PI * 2,
            l = 2 * Q * Math.sin(PI / N) + 0.06;
          for (const z of [-0.5, 0.5]) {
            M(
              box(l, 0.17, 0.14, 0.05),
              C[i % 5],
              CK[i % 5],
              0.035,
              w,
              Math.sin(a) * Q * Math.cos(PI / N),
              Math.cos(a) * Q * Math.cos(PI / N),
              z,
              0,
              0,
              -a,
            );
            M(
              box(l * 0.55, 0.08, 0.1, 0.03),
              "#fff",
              LINE,
              0.022,
              w,
              Math.sin(a) * Q * 0.52,
              Math.cos(a) * Q * 0.52,
              z,
              0,
              0,
              -a,
            );
          }
          for (const u of [-0.3, 0.3])
            M(
              ell(0.09, 0.09, 0.08),
              glow,
              null,
              0,
              w,
              Math.sin(a) * Q * 0.955 + Math.cos(a) * u * l,
              Math.cos(a) * Q * 0.955 - Math.sin(a) * u * l,
              0.61,
            );
        }),
      );
    for (let i = 0; i < N; i++)
      L.push(
        wpiece((w) => {
          const a = (i / N) * PI * 2,
            c = G(w, Math.sin(a) * Q, Math.cos(a) * Q, 0);
          M(cyl(0.05, 0.05, 1.15, 8), "#7d8d9b", "#36404a", 0.022, c, 0, 0, 0, PI / 2);
          for (const x of [-0.33, 0.33])
            M(cyl(0.03, 0.03, 0.62, 6), "#fff", LINE, 0.018, c, x, -0.42, 0);
          M(
            lathe(
              "cabr",
              [
                [0.5, 0],
                [0.46, 0.09],
                [0.24, 0.24],
                [0.001, 0.3],
              ],
              20,
            ),
            C[i % 5],
            CK[i % 5],
            0.032,
            c,
            0,
            -0.14,
            0,
          );
          M(
            lathe(
              "cabb",
              [
                [0.001, 0],
                [0.3, 0.02],
                [0.45, 0.16],
                [0.47, 0.42],
                [0.42, 0.44],
                [0.4, 0.2],
                [0.001, 0.16],
              ],
              20,
            ),
            C[i % 5],
            CK[i % 5],
            0.032,
            c,
            0,
            -1.1,
            0,
          );
          M(
            memo("cabs", () => new T.TorusGeometry(0.465, 0.04, 6, 24).rotateX(PI / 2)),
            "#fff",
            null,
            0,
            c,
            0,
            -0.76,
            0,
          );
          cabs.push(c);
          return [c];
        }),
      );
    L.push(
      piece((g) => {
        /* the ticket booth */
        const b = G(g, 2.35, 0.24, 1.05);
        b.scale.setScalar(0.86);
        M(box(0.9, 0.75, 0.8, 0.08), "#fff", "#b9507f", 0.04, b, 0, 0.38, 0);
        for (const x of [-0.3, 0, 0.3])
          M(box(0.15, 0.73, 0.02, 0.005), "#ff9cc8", null, 0, b, x, 0.38, 0.41);
        for (const x of [-0.38, 0.38])
          M(cyl(0.05, 0.05, 0.7, 8), "#fff", "#b9507f", 0.022, b, x, 1.05, 0.3);
        M(box(0.8, 0.66, 0.1, 0.03), glow, null, 0, b, 0, 1.05, -0.3);
        M(cone(0.78, 0.55, 1, 4), "#e97fb4", "#b9507f", 0.04, b, 0, 1.68, 0, 0, F);
        M(ell(0.09, 0.09, 0.09), "#ffd23f", LINE, 0.025, b, 0, 2, 0);
      }),
    );
    const s = site(q.name, ["#ff9600", "#ffd08a", LINE], 0, 0, L, 0, 10.6, three(bm, C, LINE));
    s.live = [];
    s.halo = [[s.root, 0, H, 0, 5.5]];
    s.tick = () => {
      const a = s.n >= s.max ? now() * 0.16 : 0;
      spin.forEach((w) => (w.rotation.z = a));
      cabs.forEach((c, i) => (c.rotation.z = -a + Math.sin(now() * 1.3 + i) * 0.05));
    };
    stock(bm, C, LINE, spot(-36, 4.7), 0.66, 0.24, 0.3);
    return s;
  }

  /* arcade machine */
  function arcade(q) {
    const L = [],
      LINE = "#4a2f7a",
      A = 0.52,
      cb = box(A, A, A, 0.07),
      V1 = ["#8a63d8", "#7d56cc", "#9771e2"],
      DK = "#3a2464",
      /* the side of the cabinet, from the feet up: how far the front and the back are out */
      side = [
        [1.3, -1.3],
        [1.3, -1.3],
        [1.3, -1.3],
        [1.3, -1.3],
        [1.3, -1.3],
        [1.82, -1.3],
        [0.78, -1.3],
        [0.78, -1.3],
        [0.26, -1.3],
        [0.26, -1.3],
        [0.26, -1.3],
        [0.78, -1.3],
        [1.3, -1.3],
        [1.3, -1.3],
      ];
    L.push(
      piece((g) => {
        M(box(4, 0.2, 3.7, 0.1), "#5b6b7a", "#36404a", 0.05, g, 0, 0.08, 0.15);
        M(box(3.7, 0.05, 3.4, 0.02), "#7fe0d4", null, 0, g, 0, 0.19, 0.15);
      }),
    );
    side.forEach(([f, b], k) => {
      const y = 0.45 + k * A,
        row = (x) => {
          const R = [];
          for (let z = b; z <= f + 0.01; z += A)
            R.push({
              g: cb,
              c: pick1(V1, Math.round(z * 4) + k * 3 + (x > 0)),
              p: at(x, y, z),
              r: [0, F, 0],
            });
          return R;
        },
        mid = (z, c) =>
          [-2, -1, 0, 1, 2].map((i) => ({
            g: cb,
            c: c || pick1(V1, i + k * 2 + 9),
            p: at(i * A, y, z),
            r: [0, F, 0],
          }));
      L.push(row(-3 * A), row(3 * A), mid(b));
      if (k < 5 || k > 11) L.push(mid(f - A, k == 0 ? DK : k > 11 ? "#ffc93f" : undefined));
      if (k == 13) for (const z of [b + A, b + 2 * A, b + 3 * A]) L.push(mid(z));
    });
    L.push(
      piece((g) => {
        /* coin door */
        M(box(1.5, 1.3, 0.12, 0.08), "#46505a", "#2b3138", 0.035, g, 0, 1.35, 1.08);
        for (const x of [-0.36, 0.36]) {
          M(box(0.46, 0.66, 0.1, 0.06), "#7d8d9b", "#2b3138", 0.025, g, x, 1.5, 1.14);
          M(box(0.08, 0.3, 0.1, 0.02), "#ff5d5d", null, 0, g, x, 1.56, 1.18);
        }
        M(box(0.9, 0.2, 0.1, 0.05), "#2b3138", null, 0, g, 0, 0.94, 1.14);
      }),
    );
    L.push(
      piece((g) => {
        /* controls */
        const c = G(g, 0, 3.12, 1.28);
        c.rotation.x = 0.24;
        M(box(2.62, 0.2, 1.2, 0.06), DK, LINE, 0.035, c);
        M(cyl(0.2, 0.24, 0.1, 18), "#17122b", null, 0, c, -0.72, 0.14, 0.05);
        M(cyl(0.055, 0.055, 0.5, 8), "#cfd6dc", "#36404a", 0.022, c, -0.72, 0.4, 0.05, 0, 0, 0.12);
        M(ell(0.19, 0.19, 0.19), "#ff4d6a", "#9c1f34", 0.035, c, -0.75, 0.7, 0.05);
        [
          ["#00a2f2", 0.1, 0.22],
          ["#ff9600", 0.5, 0.05],
          ["#e97fb4", 0.92, -0.02],
          ["#8fe06a", 0.18, -0.24],
          ["#ffd23f", 0.58, -0.38],
        ].forEach(([k, x, z]) => {
          M(cyl(0.17, 0.17, 0.06, 18), "#17122b", null, 0, c, x, 0.12, z);
          M(cyl(0.13, 0.14, 0.12, 18), k, null, 0, c, x, 0.17, z);
        });
      }),
    );
    /* the picture: little invaders over a cow */
    const tex = cvs(160, 144, (g) => {
        g.fillStyle = "#141033";
        g.fillRect(0, 0, 160, 144);
        g.fillStyle = "#fff";
        for (let i = 0; i < 34; i++) g.fillRect((i * 53) % 160, (i * 37) % 120, 2, 2);
        const spr = (S, x, y, c, u = 3) => {
          g.fillStyle = c;
          S.forEach((r, j) =>
            [...r].forEach((q, i) => q == "#" && g.fillRect(x + i * u, y + j * u, u, u)),
          );
        };
        const CAT = ["#.....#", "##...##", "#######", "#.###.#", "#######", ".#.#.#."],
          BRD = ["..###..", ".#.##..", "#####..", "..####.", "..####.", "..#.#.."],
          COW = ["#.....#", ".#####.", "##.#.##", ".#####.", ".#####.", "..###.."];
        for (let i = 0; i < 4; i++) {
          spr(CAT, 16 + i * 34, 22, "#ff8fc4");
          spr(BRD, 16 + i * 34, 52, "#ffb347");
        }
        spr(COW, 62, 108, "#4cc8ff", 4);
        g.fillStyle = "#ffe96b";
        g.fillRect(75, 88, 3, 12);
        g.fillRect(75, 74, 3, 8);
        g.font = "700 12px Fredoka, Arial";
        g.fillText("SCORE 0042", 6, 14);
      }),
      scr = new T.MeshBasicMaterial({ map: tex });
    L.push([
      {
        obj: (g) => {
          const w = G(front(g), 0, 4.75, 0.72);
          w.rotation.x = -0.2;
          M(box(2.62, 2.35, 0.16, 0.08), "#17122b", LINE, 0.03, w);
          bake(w, NO);
          const p = new T.Mesh(new T.PlaneGeometry(2.2, 1.98), scr);
          p.position.z = 0.1;
          w.add(p);
        },
      },
    ]);
    const mar = cvs(256, 72, (g) => {
      g.fillStyle = "#ffcf3f";
      g.fillRect(0, 0, 256, 72);
      g.strokeStyle = "#ff7a1a";
      g.lineWidth = 8;
      g.strokeRect(5, 5, 246, 62);
      g.font = "700 46px Fredoka, Arial Rounded MT Bold, Arial";
      g.textAlign = "center";
      g.fillStyle = "#4a2f7a";
      g.fillText("PLAY", 128, 53);
    });
    L.push([
      {
        obj: (g) => {
          const w = front(g);
          M(box(2.9, 1, 0.16, 0.1), "#ff9600", "#8a4b00", 0.04, w, 0, 6.95, 1.14);
          bake(w, NO);
          const p = new T.Mesh(
            new T.PlaneGeometry(2.66, 0.76),
            new T.MeshBasicMaterial({ map: mar }),
          );
          p.position.set(0, 6.95, 1.24);
          w.add(p);
        },
      },
    ]);
    L.push(
      piece((g) => {
        for (const x of [-1, 1])
          for (let i = 0; i < 7; i++)
            M(
              ell(0.08, 0.08, 0.08),
              i % 2 ? "#fff" : "#ffd23f",
              "#8a4b00",
              0.018,
              g,
              -1.35 + i * 0.45,
              x > 0 ? 7.5 : 6.4,
              1.24,
            );
      }),
    );
    const s = site(q.name, ["#8a63d8", "#cdbaf2", LINE], 0, 0, L, 0, 8.8, three(cb, V1, LINE));
    s.root.rotation.y = -0.42;
    s.live = [];
    s.halo = [[s.root, 0.7, 4.8, 0.7, 3.6]];
    s.tick = () => {
      scr.color.setScalar(0.93 + 0.07 * Math.sin(now() * 5));
    };
    scaf(-1.95, -1.95, 4, 6.1, F);
    stock(cb, V1, LINE, spot(-36, 4.3), 0.56, 0.52, 0.56);
    return s;
  }

  function pagoda(q) {
    const L = [],
      LINE = "#6e2a26",
      RED = "#d8483f",
      RK = "#7f211d",
      tile = box(0.6, 0.24, 0.44, 0.07);
    L.push(
      piece((g) => {
        M(box(5, 0.36, 5, 0.1), "#cbc5bf", "#5f5a58", 0.05, g, 0, 0.12, 0);
        M(box(4.4, 0.3, 4.4, 0.08), "#dfd9d2", "#5f5a58", 0.04, g, 0, 0.42, 0);
        for (let i = 0; i < 3; i++)
          M(
            box(1.5, 0.17, 0.36, 0.04),
            "#eee9e3",
            "#5f5a58",
            0.03,
            g,
            0,
            0.44 - i * 0.15,
            2.3 + i * 0.24,
          );
      }),
    );
    let y = 0.56;
    const bells = [];
    [
      [1.62, 2.6, 1.5],
      [1.28, 2.15, 1.25],
      [0.96, 1.72, 1.1],
    ].forEach(([w, e, h], f) => {
      const Y = y,
        k = f;
      L.push(
        piece((g) =>
          M(box(w * 2 + 0.5, 0.16, w * 2 + 0.5, 0.05), "#b9793f", LINE, 0.035, g, 0, Y + 0.06, 0),
        ),
      );
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ])
        L.push([
          {
            g: memo("pgp" + h, () => new T.CylinderGeometry(0.15, 0.15, h, 14)),
            c: RED,
            p: at(a * w, Y + 0.14 + h / 2, b * w),
          },
        ]);
      for (let r = 0; r < 4; r++)
        L.push(
          piece((g) => {
            const s = G(g, 0, Y + 0.14 + h / 2, 0, (r * PI) / 2);
            M(box(w * 2 - 0.2, h, 0.12, 0.03), "#fff3df", LINE, 0.03, s, 0, 0, w - 0.06);
            const door = !k && r == 0;
            if (door) {
              M(box(1.25, 1.36, 0.14, 0.05), RED, RK, 0.035, s, 0, -0.06, w);
              for (const x of [-0.3, 0.3]) {
                M(box(0.5, 1.12, 0.14, 0.04), "#8f2f2a", null, 0, s, x, -0.1, w + 0.03);
                M(ell(0.06, 0.06, 0.05), "#ffd23f", null, 0, s, x * 0.35, -0.1, w + 0.13);
              }
            } else {
              const n = k == 2 ? 1 : 2;
              for (let i = 0; i < n; i++) {
                const x = n == 1 ? 0 : (i - 0.5) * w * 0.92;
                M(box(0.8 - k * 0.08, h * 0.6, 0.14, 0.05), RED, RK, 0.03, s, x, 0.02, w - 0.02);
                M(box(0.62 - k * 0.08, h * 0.46, 0.14, 0.03), glow, null, 0, s, x, 0.02, w + 0.01);
                M(box(0.035, h * 0.46, 0.16, 0.005), RED, null, 0, s, x, 0.02, w + 0.02);
                for (const v of [-0.12, 0.12])
                  M(
                    box(0.62 - k * 0.08, 0.035, 0.16, 0.005),
                    RED,
                    null,
                    0,
                    s,
                    x,
                    0.02 + v,
                    w + 0.02,
                  );
              }
            }
          }),
        );
      y += 0.14 + h;
      const Yr = y;
      L.push(
        piece((g) =>
          M(box(w * 2 + 0.45, 0.2, w * 2 + 0.45, 0.04), RED, RK, 0.035, g, 0, Yr + 0.06, 0),
        ),
      );
      const top = f == 2 ? 0.12 : [1.28, 0.96][f] + 0.12,
        rh = f == 2 ? 1.35 : 0.8;
      L.push(
        piece((g) => {
          M(bent(e, top, rh, 0.46), "#3f8f86", "#1f4f4c", 0.05, g, 0, Yr + 0.2, 0);
          for (let r = 0; r < 4; r++) {
            const s = G(g, 0, Yr + 0.2, 0, (r * PI) / 2),
              R = [];
            for (let i = 0; i <= 8; i++) {
              const v = i / 8,
                d = top + (e - top) * (1 - v) ** 1.35;
              R.push([d * 0.985, rh * v ** 1.15 + 0.46 * (1 - v) ** 2 + 0.05, d * 0.985]);
            }
            M(tube(R, 0.075), "#57ab9f", "#1f4f4c", 0.025, s);
            for (const u of [-0.66, -0.33, 0, 0.33, 0.66]) {
              const Q = [];
              for (let i = 0; i <= 6; i++) {
                const v = i / 6,
                  d = top + (e - top) * (1 - v) ** 1.35;
                Q.push([
                  u * d,
                  rh * v ** 1.15 + 0.46 * Math.abs(u) ** 3 * (1 - v) ** 2 + 0.015,
                  d + 0.01,
                ]);
              }
              M(tube(Q, 0.035), "#57ab9f", null, 0, s);
            }
          }
        }),
      );
      L.push(
        piece((g) => {
          const out = [];
          for (const [a, b] of [
            [-1, 1],
            [1, 1],
            [1, -1],
          ]) {
            const l = G(g, a * e * 0.95, Yr + 0.5, b * e * 0.95);
            M(cyl(0.015, 0.015, 0.3, 5), RK, null, 0, l, 0, -0.12, 0);
            M(ell(0.17, 0.2, 0.17), glow, RK, 0.03, l, 0, -0.42, 0);
            for (const v of [-0.24, -0.6]) M(cyl(0.09, 0.09, 0.06, 10), RK, null, 0, l, 0, v, 0);
            M(cyl(0.02, 0.05, 0.2, 6), "#ffd23f", null, 0, l, 0, -0.72, 0);
            bells.push(l);
            out.push(l);
          }
          return out;
        }),
      );
      y += 0.2 + (f == 2 ? rh : rh - 0.08);
    });
    const Yt = y;
    L.push(
      piece((g) => {
        M(cyl(0.05, 0.07, 1.4, 8), "#ffc93f", "#8a4b00", 0.03, g, 0, Yt + 0.5, 0);
        for (const [h, r] of [
          [0.1, 0.26],
          [0.36, 0.21],
          [0.6, 0.16],
        ])
          M(ell(r, 0.08, r), "#ffd96b", "#8a4b00", 0.028, g, 0, Yt + h, 0);
        M(ell(0.13, 0.17, 0.13), "#ffd96b", "#8a4b00", 0.03, g, 0, Yt + 1.22, 0);
      }),
    );
    const s = site(
      q.name,
      ["#d8483f", "#ffc1b5", LINE],
      0,
      0,
      L,
      0,
      Yt + 2.2,
      three(tile, ["#3f8f86", "#57ab9f", "#d8483f"], LINE),
    );
    s.root.rotation.y = -0.5;
    s.live = [];
    s.halo = [[s.root, 1.6, 2, 1.6, 3.6]];
    s.tick = () => bells.forEach((l, i) => (l.rotation.z = Math.sin(now() * 1.4 + i) * 0.12));
    scaf(-2.5, -2.5, 3.6, 4, F);
    stock(tile, ["#3f8f86", "#57ab9f", "#4a9b91"], "#1f4f4c", spot(-36, 4.6), 0.66, 0.24, 0.48);
    return s;
  }
  return { windmill, lighthouse, ship, robot, cake, wheel, arcade, pagoda };
}
