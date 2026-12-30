/* Where the newer animals live. A home keeps its floor and beds; the lid lifts off when you look inside.
   sp: beds [x, y, z, turn], st: where someone who hit an error stands. */
export function homes(K) {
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
      glow,
      leafy,
      flat,
      tiled,
      lathe,
      tor,
      lamp,
      TH,
      PI,
      F,
      WOOD,
      WDK,
      PLANK,
    } = K,
    /* beds in a half circle at the back, everyone looking at the door */
    bedsAt = (r, y, n = 5) =>
      [...Array(n)].map((_, i) => {
        const a = F + PI + (i - (n - 1) / 2) * 0.86;
        return [Math.sin(a) * r, y, Math.cos(a) * r, F + (i - (n - 1) / 2) * 0.28];
      }),
    cushion = (b, [x, y, z], c, o, r = 0.95) => {
      M(ell(r, 0.2, r), c, o, 0.04, b, x, y - 0.12, z);
      M(
        memo("cush" + r, () => new T.TorusGeometry(r - 0.1, 0.16, 8, 30).rotateX(PI / 2)),
        c,
        o,
        0.035,
        b,
        x,
        y - 0.02,
        z,
      );
    },
    base = (k, over) => ({
      parts: [],
      wl: [],
      x: 0,
      z: 0,
      zm: 14.5,
      vy: 1.6,
      face: F,
      sz: 0.84,
      top: 6.6,
      hb: [7.4, 5.6, 7.4],
      ...over,
    });

  function dog(g0) {
    const b = G(g0, -1.2, 0.15, -1.2),
      D = "#6d431f",
      W = "#fbe6c6",
      W2 = "#f3d5a9",
      RF = "#d9634c",
      RK = "#8d3526",
      parts = [],
      wl = [],
      S = 2.85,
      up = (x, z, n) => {
        const g = G(b, x, 0.7, z);
        parts.push(g);
        wl.push({ g, n });
        return g;
      };
    M(box(6.1, 0.2, 6.1, 0.05), "#a8764a", D, 0.05, b, 0, 0.04, 0);
    for (let i = 0; i < 9; i++)
      M(
        box(0.62, 0.03, 5.7, 0.01),
        i % 2 ? "#ecc899" : "#e0b886",
        null,
        0,
        b,
        -2.6 + i * 0.65,
        0.15,
        0,
      );
    for (const q of [-1, 1]) M(box(0.24, 0.7, 5.9, 0.03), W2, D, 0.045, b, q * S, 0.36, 0);
    M(box(5.9, 0.7, 0.24, 0.03), W2, D, 0.045, b, 0, 0.36, -S);
    for (const q of [-1, 1]) M(box(1.7, 0.7, 0.24, 0.03), W2, D, 0.045, b, q * 2.08, 0.36, S);
    /* long walls */
    for (const q of [-1, 1]) {
      const g = up(q * S, 0, [q, 0]);
      for (let i = 0; i < 4; i++)
        M(box(0.22, 0.44, 5.9, 0.03), i % 2 ? W2 : W, D, 0.04, g, 0, 0.24 + i * 0.44, 0);
      for (const z of [-1.5, 1.3]) {
        M(box(0.34, 1.05, 1.15, 0.12), "#fff", D, 0.04, g, 0, 1, z);
        M(box(0.4, 0.76, 0.86, 0.06), glow, null, 0, g, 0, 1, z);
        M(box(0.44, 0.76, 0.07, 0.02), "#fff", null, 0, g, 0, 1, z);
        M(box(0.46, 0.16, 1.3, 0.05), RF, RK, 0.03, g, q * 0.06, 0.44, z);
      }
    }
    /* back and front */
    const face = (door) =>
      flat(
        "dogf" + door,
        [
          [-2.95, 0],
          ...(door
            ? [
                [-1.2, 0],
                [-1.2, 1.1],
                [-1.06, 1.55],
                [-0.72, 1.88],
                [-0.26, 2.04],
                [0.26, 2.04],
                [0.72, 1.88],
                [1.06, 1.55],
                [1.2, 1.1],
                [1.2, 0],
              ]
            : []),
          [2.95, 0],
          [2.95, 1.8],
          [0, 4.1],
          [-2.95, 1.8],
        ],
        0.24,
        0,
      );
    {
      const g = up(0, -S, [0, -1]);
      M(face(0), W, D, 0.045, g);
      const f = up(0, S, [0, 1]);
      M(face(1), W, D, 0.045, f);
      M(
        tube(
          [
            [-1.24, -0.4, 0.1],
            [-1.24, 1.1, 0.1],
            [-0.76, 1.86, 0.1],
            [0, 2.12, 0.1],
            [0.76, 1.86, 0.1],
            [1.24, 1.1, 0.1],
            [1.24, -0.4, 0.1],
          ],
          0.13,
        ),
        RF,
        RK,
        0.035,
        f,
      );
      /* a bone over the door */
      const n = G(f, 0, 2.78, 0.2);
      n.rotation.z = 0.06;
      M(cap(0.13, 1), "#fff", D, 0.035, n, 0, 0, 0, 0, 0, PI / 2);
      for (const x of [-0.6, 0.6])
        for (const y of [-0.14, 0.14]) M(ell(0.2, 0.2, 0.15), "#fff", D, 0.035, n, x, y, 0);
      M(cap(0.13, 1), "#fff", null, 0, n, 0, 0, 0.02, 0, 0, PI / 2);
    }
    /* roof */
    const lid = G(b);
    parts.push(lid);
    const sl = Math.hypot(3.3, 2.58),
      an = Math.atan2(2.58, 3.3);
    for (const q of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const u = (i + 0.5) / 5;
        M(
          box(sl / 5 + 0.16, 0.2, 6.7, 0.06),
          i % 2 ? RF : "#e3735c",
          RK,
          0.045,
          lid,
          q * 3.35 * (1 - u),
          2.42 + 2.62 * u + (i % 2) * 0.02,
          0,
          0,
          0,
          -q * an - q * 0.05,
        );
      }
    tiled(lid, 2.52, [RF, "#e3735c"], RK, "dog", 3.3, 0.12, 2.56, 7, 0.66, 3.2);
    M(box(0.5, 0.24, 6.86, 0.1), "#fbe6c6", D, 0.04, lid, 0, 5.12, 0);
    M(box(0.8, 1.4, 0.8, 0.06), "#c9835f", D, 0.045, lid, -1.5, 4.7, -1.5);
    M(box(0.98, 0.2, 0.98, 0.05), "#fff", D, 0.035, lid, -1.5, 5.4, -1.5);
    /* beds */
    const sp = [
      [-1.75, 0.3, -1.75, 0.35],
      [0, 0.3, -1.85, 0.3],
      [1.75, 0.3, -1.75, 0.2],
      [-1.8, 0.3, 0.2, 0.6],
      [1.75, 0.3, 0.35, 0.3],
    ];
    sp.forEach((p, i) =>
      cushion(b, p, ["#8ec9f0", "#f5a9a0", "#ffd884", "#b9dd98", "#cbb8f0"][i], D),
    );
    /* the yard */
    for (const [x, c] of [
      [-1, "#4aa8e0"],
      [-0.1, "#e9564a"],
    ]) {
      const w = G(b, 3.9, 0, x);
      M(
        lathe(
          "bowl",
          [
            [0.001, 0],
            [0.42, 0],
            [0.32, 0.26],
            [0.27, 0.27],
            [0.2, 0.14],
            [0.001, 0.13],
          ],
          22,
        ),
        c,
        D,
        0.035,
        w,
      );
      M(cyl(0.26, 0.26, 0.04, 20), x < -0.5 ? "#bfe9fb" : "#a8683f", null, 0, w, 0, 0.22, 0);
    }
    M(ell(0.3, 0.3, 0.3), "#d6ec4f", "#7f9422", 0.035, b, 2.2, 0.3, 4.3);
    const h = G(b, -2.2, 0, 4.1);
    M(cyl(0.34, 0.36, 0.9, 18), "#e9564a", RK, 0.04, h, 0, 0.45, 0);
    M(
      lathe(
        "hyd",
        [
          [0.42, 0],
          [0.42, 0.1],
          [0.3, 0.32],
          [0.1, 0.42],
          [0.001, 0.44],
        ],
        18,
      ),
      "#e9564a",
      RK,
      0.035,
      h,
      0,
      0.9,
      0,
    );
    M(cyl(0.44, 0.44, 0.12, 18), "#ffd23f", RK, 0.025, h, 0, 0.08, 0);
    for (const q of [-1, 1])
      M(cyl(0.13, 0.13, 0.2, 12), "#ffd23f", RK, 0.025, h, q * 0.38, 0.62, 0, 0, 0, PI / 2);
    M(cyl(0.16, 0.16, 0.2, 12), "#ffd23f", RK, 0.025, h, 0, 0.62, 0.38, PI / 2);
    return base("dog", {
      ext: b,
      parts,
      wl,
      lid,
      x: -1.2,
      z: -1.2,
      top: 6.9,
      st: [0.1, 0.16, 1.3],
      sp,
      face: 0.45,
      halo: [[0, 2.2, 3.4, 3]],
    });
  }

  function bunny(g0) {
    const b = G(g0, -0.9, 0.15, -0.9),
      R = 3.35,
      GR = "#" + new T.Color(TH.grass).lerp(new T.Color(TH.line), 0.16).getHexString(),
      GL = TH.line,
      D = "#5d46a3",
      lid = G(b);
    M(cyl(R, R + 0.1, 0.16, 44), "#c79a6b", WDK, 0.05, b, 0, 0.02, 0);
    M(cyl(R - 0.25, R - 0.25, 0.05, 44), "#e6c698", null, 0, b, 0, 0.11, 0);
    M(cyl(1.25, 1.25, 0.04, 36), "#cbb8f0", D, 0.025, b, 0.35, 0.15, 0.35);
    M(cyl(0.85, 0.85, 0.04, 36), "#ebe4ff", null, 0, b, 0.35, 0.17, 0.35);
    /* a low wall with a gap for the door */
    M(
      memo(
        "bwall",
        () =>
          new T.LatheGeometry(
            [
              [R + 0.22, 0],
              [R + 0.05, 0.66],
              [R - 0.22, 0.62],
              [R - 0.22, 0],
            ].map((p) => new T.Vector2(...p)),
            44,
            F + 0.42,
            PI * 2 - 0.84,
          ),
      ),
      "#b98a5f",
      WDK,
      0.04,
      b,
    );
    /* the hill */
    M(
      memo(
        "hill",
        () =>
          new T.LatheGeometry(
            [
              [R + 0.42, 0],
              [R + 0.36, 0.5],
              [R + 0.1, 1.3],
              [R - 0.55, 2.2],
              [R - 1.5, 2.95],
              [R - 2.6, 3.32],
              [0.001, 3.42],
            ].map((p) => new T.Vector2(...p)),
            48,
          ),
      ),
      GR,
      GL,
      0.06,
      lid,
    );
    const on = (a, u) => {
        const y = 0.35 + u * 2.95,
          r = (R + 0.42) * Math.sqrt(Math.max(0, 1 - (y / 3.45) ** 2.35));
        return [Math.sin(a) * r, y, Math.cos(a) * r];
      },
      out = (m, [x, y, z]) => (
        m.quaternion.setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          new T.Vector3(x, y * 1.15, z).normalize(),
        ),
        m
      );
    for (let i = 0; i < 46; i++) {
      const p = on(i * 2.4 + 1.2, 0.12 + ((i * 7) % 17) * 0.05);
      const f = Math.abs(Math.atan2(p[0], p[2]) - F);
      /* not on the door or the windows */
      if ((f < 0.52 && p[1] < 2.7) || (f < 1.12 && p[1] > 0.7 && p[1] < 2.4)) continue;
      const g = out(G(lid, ...p), p);
      if (i % 3)
        for (const a of [0, 2, 4])
          M(
            taper(
              [
                [0, 0, 0],
                [Math.cos(a) * 0.08, 0.2, Math.sin(a) * 0.08],
                [Math.cos(a) * 0.22, 0.36, Math.sin(a) * 0.22],
              ],
              0.055,
              0.01,
              1,
              5,
              5,
            ),
            TH.tuft[i % 4],
            null,
            0,
            g,
          );
      else {
        for (let k = 0; k < 5; k++)
          M(
            ell(0.1, 0.045, 0.13),
            i % 2 ? "#fff" : "#ffb9d9",
            null,
            0,
            g,
            Math.sin(k * 1.257) * 0.13,
            0.1,
            Math.cos(k * 1.257) * 0.13,
            0,
            k * 1.257,
          );
        M(ell(0.075, 0.06, 0.075), "#ffc93f", null, 0, g, 0, 0.12, 0);
      }
    }
    /* door, windows and a chimney */
    const f = G(lid, 0, 0, 0, F),
      d = G(f, 0, 1.18, R + 0.16);
    M(cyl(1.26, 1.26, 0.7, 36), "#b98a5f", WDK, 0.045, d, 0, 0, -0.25, PI / 2);
    M(cyl(1.02, 1.02, 0.16, 36), "#9b83e0", D, 0.035, d, 0, 0, 0.12, PI / 2);
    for (const x of [-0.5, 0, 0.5])
      M(box(0.04, 1.98 * Math.sqrt(1 - x * x * 0.9), 0.02, 0.005), D, null, 0, d, x, 0, 0.21);
    M(
      flat(
        "hrt",
        [
          [0, -0.2],
          [0.22, 0.02],
          [0.22, 0.14],
          [0.12, 0.2],
          [0, 0.11],
          [-0.12, 0.2],
          [-0.22, 0.14],
          [-0.22, 0.02],
        ],
        0.05,
        0.01,
      ),
      "#fff",
      null,
      0,
      d,
      0,
      0.36,
      0.22,
    );
    M(ell(0.08, 0.08, 0.06), "#ffd23f", null, 0, d, 0.66, 0, 0.23);
    for (const a of [-0.78, 0.78]) {
      const w = G(f);
      w.rotation.y = a;
      const v = G(w, 0, 1.6, R + 0.08);
      v.rotation.x = -0.4;
      M(tor(0.42, 0.11, 26), "#b98a5f", WDK, 0.035, v);
      M(ell(0.41, 0.41, 0.08), glow, null, 0, v);
      M(box(0.06, 0.82, 0.12, 0.01), "#b98a5f", null, 0, v, 0, 0, 0.05);
      M(box(0.82, 0.06, 0.12, 0.01), "#b98a5f", null, 0, v, 0, 0, 0.05);
    }
    /* the carrot on top says who lives here */
    const c = G(lid, 0.1, 3.3, 0.1);
    c.rotation.z = 0.12;
    M(
      lathe(
        "carrot",
        [
          [0.34, 0],
          [0.56, 0.3],
          [0.52, 0.95],
          [0.3, 1.7],
          [0.08, 2.1],
          [0.001, 2.14],
        ],
        22,
      ),
      "#ff9b3d",
      "#b85a08",
      0.05,
      c,
      0,
      2.04,
      0,
      PI,
    );
    for (const [y, r] of [
      [0.7, 0.36],
      [1.15, 0.47],
      [1.6, 0.54],
    ])
      M(
        memo("cring" + y, () => new T.TorusGeometry(r, 0.028, 5, 22, 2.2).rotateX(PI / 2)),
        "#d97415",
        null,
        0,
        c,
        0,
        y,
        0,
        0,
        -0.4 + y,
      );
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      M(
        taper(
          [
            [0, 0, 0],
            [Math.cos(a) * 0.14, 0.45, Math.sin(a) * 0.14],
            [Math.cos(a) * 0.42, 0.85, Math.sin(a) * 0.42],
          ],
          0.1,
          0.05,
          1,
          8,
          8,
        ),
        "#6cb84a",
        "#3f7a2a",
        0.03,
        c,
        0,
        1.98,
        0,
      );
    }
    const sp = bedsAt(1.98, 0.34);
    sp.forEach((p, i) =>
      cushion(b, p, ["#ffd3e4", "#ddd2ff", "#ffe9b0", "#cfeec0", "#cde9ff"][i], D, 0.9),
    );
    /* the carrot patch */
    const p = G(b, 4.1, 0, -1.6, 0.35);
    M(box(1.7, 0.2, 2.9, 0.1), "#a87245", WDK, 0.04, p, 0, 0.06, 0);
    for (let i = 0; i < 8; i++) {
      const x = i % 2 ? 0.42 : -0.42,
        z = -1.05 + (i >> 1) * 0.7;
      M(ell(0.14, 0.12, 0.14), "#ff9b3d", "#b85a08", 0.025, p, x, 0.2, z);
      for (const a of [0.3, 2.4, 4.5])
        M(
          taper(
            [
              [0, 0, 0],
              [Math.cos(a) * 0.05, 0.22, Math.sin(a) * 0.05],
              [Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2],
            ],
            0.045,
            0.02,
            1,
            5,
            6,
          ),
          "#6cb84a",
          "#3f7a2a",
          0.016,
          p,
          x,
          0.26,
          z,
        );
    }
    return base("bunny", {
      ext: b,
      parts: [lid],
      lid,
      x: -0.9,
      z: -0.9,
      top: 6.9,
      st: [1.25, 0.18, 1.25],
      sp,
      vy: 1.4,
      halo: [[2.7, 1.3, 2.7, 3]],
    });
  }

  function penguin(g0) {
    const b = G(g0, -0.9, 0.15, -0.9),
      R = 3.3,
      O = "#7fa3c9",
      I1 = ["#ffffff", "#eef7ff", "#dcedfb"],
      lid = G(b),
      bl = (p, a, y, r, w, h, tilt, i) => {
        const g = G(p, 0, y, 0, a);
        M(box(w, h, 0.42, 0.1), I1[i % 3], O, 0.035, g, 0, 0, r, -tilt);
      };
    M(cyl(R + 0.35, R + 0.55, 0.2, 48), "#ffffff", O, 0.05, b, 0, 0.03, 0);
    M(cyl(R - 0.2, R - 0.2, 0.06, 44), "#cfe8f8", null, 0, b, 0, 0.12, 0);
    M(cyl(1.3, 1.3, 0.04, 36), "#ff9b5c", "#b0541c", 0.025, b, 0.3, 0.16, 0.3);
    M(cyl(0.9, 0.9, 0.04, 36), "#ffe2cc", null, 0, b, 0.3, 0.18, 0.3);
    const n = 17;
    for (let i = 0; i < n; i++) {
      const a = F + ((i + 0.5) / n) * PI * 2,
        off = Math.abs(Math.atan2(Math.sin(a - F), Math.cos(a - F)));
      if (off < 0.4) continue;
      bl(b, a, 0.4, R, 1.18, 0.6, 0.04, i);
    }
    /* the dome, row by row */
    for (let k = 1; k < 6; k++) {
      const u = (k + 0.25) / 6.1,
        a0 = u * PI * 0.5,
        r = Math.cos(a0) * R,
        y = 0.4 + Math.sin(a0) * 3.15,
        m = Math.max(5, Math.round((2 * PI * r) / 1.2));
      for (let i = 0; i < m; i++) {
        const a = F + ((i + (k % 2 ? 0 : 0.5)) / m) * PI * 2,
          off = Math.abs(Math.atan2(Math.sin(a - F), Math.cos(a - F)));
        if (k < 3 && off < 0.44) continue;
        bl(lid, a, y, r, (2 * PI * r) / m + 0.04, 0.74, a0, i + k * 2);
      }
    }
    M(ell(1.0, 0.4, 1.0), "#ffffff", O, 0.045, lid, 0, 3.42, 0);
    M(
      memo("iginn", () =>
        new T.SphereGeometry(1, 28, 12, 0, PI * 2, 0, PI / 2).scale(R - 0.12, 3.0, R - 0.12),
      ),
      "#cfe4f5",
      null,
      0,
      lid,
      0,
      0.36,
      0,
    );
    /* the way in */
    const f = G(lid, 0, 0, 0, F);
    for (const z of [R + 0.1, R + 0.72])
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * PI;
        M(
          box(0.52, 0.66, 0.62, 0.1),
          I1[(i + (z > R + 0.5)) % 3],
          O,
          0.035,
          f,
          Math.cos(a) * 1.18,
          0.35 + Math.sin(a) * 1.45,
          z,
          0,
          0,
          a,
        );
      }
    M(cyl(1, 1, 0.1, 30), "#5b86b5", null, 0, f, 0, 0.62, R - 0.12, PI / 2);
    M(box(2, 0.7, 0.1, 0.02), "#5b86b5", null, 0, f, 0, 0.3, R - 0.12);
    for (const a of [-0.72, 0.72]) {
      const w = G(f, 0, 0, 0, a),
        v = G(w, 0, 1.75, R - 0.06);
      v.rotation.x = -0.42;
      M(tor(0.36, 0.1, 24), "#fff", O, 0.035, v);
      M(ell(0.35, 0.35, 0.08), glow, null, 0, v);
    }
    /* a flag with a fish */
    const fl = G(lid, 0, 3.75, 0, F);
    M(cyl(0.05, 0.05, 1.7, 8), WOOD, WDK, 0.028, fl, 0, 0.7, 0);
    fl.userData.sway = [0, 0.4];
    fl.userData.flap = 0.09;
    M(
      flat(
        "pgfl",
        [
          [0, 0],
          [1.35, 0.1],
          [1.05, 0.42],
          [1.35, 0.78],
          [0, 0.82],
        ],
        0.05,
        0,
      ),
      "#4a679c",
      "#263a5e",
      0.035,
      fl,
      0.05,
      0.72,
      0,
    );
    M(ell(0.26, 0.15, 0.05), "#fff", null, 0, fl, 0.5, 1.12, 0.04);
    M(cone(0.14, 0.22, 0.3, 3), "#fff", null, 0, fl, 0.82, 1.12, 0.04, 0, 0, PI / 2);
    const sp = bedsAt(1.95, 0.36);
    sp.forEach((p, i) =>
      cushion(b, p, ["#9fc4ee", "#ffb98a", "#bfe3ff", "#ffd884", "#c9d8f0"][i], "#263a5e", 0.88),
    );
    /* fish barrel, snowman's pile and a sledge */
    const br = G(b, 3.9, 0, -1.2);
    M(
      lathe(
        "barrel",
        [
          [0.001, 0],
          [0.4, 0],
          [0.5, 0.4],
          [0.5, 0.6],
          [0.42, 1],
          [0.34, 1],
          [0.34, 0.8],
          [0.001, 0.8],
        ],
        22,
      ),
      "#b98150",
      WDK,
      0.04,
      br,
    );
    for (const y of [0.24, 0.76])
      M(
        memo("brr" + y, () => new T.TorusGeometry(0.475, 0.04, 6, 26).rotateX(PI / 2)),
        "#6d7b88",
        null,
        0,
        br,
        0,
        y,
        0,
      );
    for (const [x, z, r] of [
      [-0.12, 0.05, 0.3],
      [0.14, -0.08, -0.5],
      [0.02, 0.16, 0.9],
    ]) {
      const s = G(br, x, 1.05, z, r);
      s.rotation.x = -0.2;
      M(ell(0.11, 0.3, 0.16), "#8fc3e8", "#3a6f9c", 0.025, s);
      M(cone(0.16, 0.2, 0.4, 3), "#8fc3e8", "#3a6f9c", 0.022, s, 0, 0.36, 0, PI);
    }
    const sl = G(b, -1.4, 0, 4.1, 0.5);
    for (const x of [-0.42, 0.42])
      M(
        tube(
          [
            [x, 0.1, -0.9],
            [x, 0.08, 0.7],
            [x, 0.3, 1.05],
            [x, 0.55, 0.95],
          ],
          0.055,
        ),
        "#e9564a",
        "#8d2f26",
        0.025,
        sl,
      );
    for (let i = 0; i < 4; i++)
      M(box(1.1, 0.09, 0.36, 0.03), PLANK, WDK, 0.028, sl, 0, 0.36, -0.7 + i * 0.42);
    return base("penguin", {
      ext: b,
      parts: [lid],
      lid,
      x: -0.9,
      z: -0.9,
      top: 6.4,
      st: [1.2, 0.2, 1.2],
      sp,
      vy: 1.4,
      halo: [[2.7, 1.2, 2.7, 3]],
    });
  }

  function fox(g0) {
    const b = G(g0, -0.9, 0.15, -0.9),
      R = 3.1,
      B1 = "#a8703f",
      B2 = "#94602f",
      D = "#5a3416",
      lid = G(b),
      /* bark: a wavy ring */
      bark = (r, h, a0, a1, key) =>
        memo("bark" + key, () => {
          const g = new T.LatheGeometry(
              [
                [r + 0.16, 0],
                [r + 0.08, h * 0.5],
                [r + 0.02, h],
                [r - 0.3, h],
                [r - 0.3, 0],
              ].map((p) => new T.Vector2(...p)),
              72,
              a0,
              a1,
            ),
            p = g.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const a = Math.atan2(p.getX(i), p.getZ(i)),
              q = Math.hypot(p.getX(i), p.getZ(i)),
              k = q > r - 0.1 ? 1 + 0.028 * Math.sin(a * 13) + 0.015 * Math.sin(a * 29 + 1) : 1;
            p.setX(i, p.getX(i) * k);
            p.setZ(i, p.getZ(i) * k);
          }
          g.computeVertexNormals();
          return g;
        });
    M(cyl(R - 0.1, R - 0.1, 0.1, 44), "#d9ae78", WDK, 0.04, b, 0, 0.06, 0);
    for (const [r, c] of [
      [2.3, "#c99a62"],
      [1.6, "#d3a66e"],
      [0.9, "#c99a62"],
    ])
      M(
        memo("rng" + r, () => new T.TorusGeometry(r, 0.03, 5, 44).rotateX(PI / 2)),
        c,
        null,
        0,
        b,
        0,
        0.115,
        0,
      );
    M(bark(R, 0.75, F + 0.42, PI * 2 - 0.84, "lo"), B1, D, 0.05, b);
    /* roots */
    for (let i = 0; i < 7; i++) {
      const a = F + 0.75 + i * 0.8,
        c = Math.sin(a),
        s = Math.cos(a);
      M(
        taper(
          [
            [c * 2.9, 0.75, s * 2.9],
            [c * 3.35, 0.35, s * 3.35],
            [c * 4.05, 0.05, s * 4.05],
            [c * 4.5, -0.15, s * 4.5],
          ],
          0.5,
          0.12,
          0.8,
          14,
          10,
        ),
        B1,
        D,
        0.05,
        b,
      );
    }
    M(bark(R - 0.02, 2, F + 0.42, PI * 2 - 0.84, "up"), B1, D, 0.05, lid, 0, 0.75, 0);
    M(bark(R - 0.02, 0.75, 0, PI * 2, "tp"), B2, D, 0.05, lid, 0, 2.62, 0);
    /* a thick roof of leaves */
    const LF = ["#b8481f", "#e0702c", "#f59d3c", "#ffc765"];
    leafy(
      lid,
      [
        [0, 3.55, 0, 2.5],
        [1.9, 3.35, 0.9, 1.55],
        [-1.9, 3.35, -0.5, 1.6],
        [0.5, 3.3, -2, 1.55],
        [-0.6, 3.3, 1.95, 1.5],
        [0.2, 4.9, 0.1, 1.5],
      ],
      LF,
      "#7d2f10",
      0.5,
    );
    const f = G(lid, 0, 0, 0, F);
    M(
      tube(
        [
          [-1.25, 0.05, R + 0.02],
          [-1.25, 1.2, R + 0.02],
          [-0.85, 2.15, R + 0.05],
          [0, 2.55, R + 0.08],
          [0.85, 2.15, R + 0.05],
          [1.25, 1.2, R + 0.02],
          [1.25, 0.05, R + 0.02],
        ],
        0.17,
      ),
      "#c98a4d",
      D,
      0.04,
      f,
    );
    M(box(2.4, 2.3, 0.08, 0.02), "#4a2a12", null, 0, f, 0, 1.1, R - 0.42);
    for (const x of [-1, 1]) {
      const w = G(f, 0, 0, 0, x * 0.82),
        v = G(w, 0, 1.75, R + 0.08);
      M(tor(0.42, 0.11, 24), "#c98a4d", D, 0.035, v);
      M(ell(0.41, 0.41, 0.08), glow, null, 0, v);
      M(box(0.06, 0.82, 0.12, 0.01), "#c98a4d", null, 0, v, 0, 0, 0.05);
      M(box(0.82, 0.06, 0.12, 0.01), "#c98a4d", null, 0, v, 0, 0, 0.05);
    }
    lamp(f, -1.75, 2.0, R - 0.15, 1.15, D);
    /* shelf mushrooms on the bark */
    for (const [a, y, s] of [
      [1.35, 1.3, 1],
      [1.5, 1.75, 0.7],
      [-1.3, 1.5, 0.9],
    ]) {
      const w = G(f, 0, y, 0, a);
      M(ell(0.42 * s, 0.13 * s, 0.32 * s), "#fff1dc", D, 0.03, w, 0, 0, R + 0.15);
      M(ell(0.4 * s, 0.16 * s, 0.3 * s), "#ea5548", "#8d2a22", 0.028, w, 0, 0.08 * s, R + 0.14);
    }
    const sp = bedsAt(1.82, 0.34);
    sp.forEach((p, i) =>
      cushion(b, p, ["#ffcf9e", "#f7b28c", "#ffe0a8", "#e9c7a4", "#cfe3ab"][i], D, 0.86),
    );
    for (const [x, z, s, c] of [
      [3.5, -1.8, 1, "#ea5548"],
      [3.9, -1.2, 0.7, "#ff9600"],
      [-1.7, 3.75, 0.85, "#ea5548"],
    ]) {
      const m = G(b, x, 0, z);
      m.scale.setScalar(s);
      M(
        lathe(
          "fmst",
          [
            [0.17, 0],
            [0.13, 0.35],
            [0.16, 0.66],
            [0.001, 0.68],
          ],
          14,
        ),
        "#fff1dc",
        D,
        0.03,
        m,
      );
      M(
        lathe(
          "fmht",
          [
            [0.001, 0.52],
            [0.5, 0.54],
            [0.47, 0.76],
            [0.28, 1],
            [0.001, 1.08],
          ],
          22,
        ),
        c,
        "#8d2a22",
        0.035,
        m,
      );
      for (const [u, y, w] of [
        [0.22, 0.86, 0.22],
        [-0.24, 0.88, 0.16],
        [0, 1.05, 0],
      ])
        M(ell(0.08, 0.05, 0.08), "#fff", null, 0, m, u, y, w);
    }
    return base("fox", {
      ext: b,
      parts: [lid],
      lid,
      x: -0.9,
      z: -0.9,
      top: 7.4,
      st: [1.15, 0.14, 1.15],
      sp,
      vy: 1.4,
      halo: [[1.1, 2.1, 3, 2.6]],
    });
  }

  function frog(g0) {
    const b = G(g0, -0.6, 0.15, -0.6),
      R = 4.1,
      D = "#2c6e27",
      W = TH.water,
      lily = (x, z, r, a, y = 0.24) => {
        const g = G(b, x, y, z, a);
        M(
          memo(
            "lily" + r,
            () => new T.CylinderGeometry(r, r * 0.94, 0.14, 40, 1, false, 0.22, PI * 2 - 0.44),
          ),
          "#8fd16a",
          D,
          0.04,
          g,
        );
        M(
          memo("lilyr" + r, () =>
            new T.TorusGeometry(r - 0.07, 0.055, 6, 40, PI * 2 - 0.46)
              .rotateX(PI / 2)
              .rotateY(0.23 - PI / 2),
          ),
          "#a9e084",
          null,
          0,
          g,
          0,
          0.07,
          0,
        );
        for (let i = 1; i < 7; i++)
          M(
            box(0.03, 0.02, r * 0.8, 0.005),
            "#74b951",
            null,
            0,
            G(g, 0, 0.075, 0, (i / 7) * PI * 2),
            0,
            0,
            r * 0.45,
          );
        return g;
      },
      lotus = (p, x, y, z, s, c) => {
        const g = G(p, x, y, z);
        g.scale.setScalar(s);
        for (const [n, t, l, k] of [
          [8, 1.05, 0.62, c],
          [7, 0.65, 0.56, "#ffe4ee"],
          [5, 0.3, 0.46, "#fff"],
        ])
          for (let i = 0; i < n; i++) {
            const h = G(g, 0, 0, 0, (i / n) * PI * 2 + t);
            const q = G(h);
            q.rotation.x = t;
            M(ell(0.17, l * 0.55, 0.07), k, "#b9507f", 0.022, q, 0, l * 0.5, 0);
          }
        M(ell(0.14, 0.12, 0.14), "#ffd23f", "#a05a00", 0.02, g, 0, 0.12, 0);
      };
    W.forEach(
      (c, i) =>
        (M(
          cyl([R, R - 0.3, R - 0.62, R - 1.5][i], [R, R - 0.3, R - 0.62, R - 1.5][i], 0.03, 56),
          c,
          null,
          0,
          b,
          0,
          0.03 + i * 0.012,
          0,
        ).castShadow = false),
    );
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a - F), Math.cos(a - F))) < 0.36) continue;
      const s = 0.36 + ((i * 7) % 5) * 0.05;
      M(
        ell(s * 1.2, s * 0.75, s),
        ["#c9ced3", "#b4bcc4", "#dde0e3"][i % 3],
        "#6d747c",
        0.04,
        b,
        Math.sin(a) * R,
        0.1,
        Math.cos(a) * R,
        0,
        a,
      );
    }
    /* stepping stones to the middle */
    for (const [r, s] of [
      [R + 0.1, 0.62],
      [R - 1.05, 0.55],
    ])
      M(
        cyl(s, s * 1.1, 0.24, 20),
        "#dde0e3",
        "#6d747c",
        0.035,
        b,
        Math.sin(F) * r,
        0.1,
        Math.cos(F) * r,
      );
    /* the toadstool house on its island */
    const h = G(b, -0.55, 0, -0.55);
    M(cyl(1.35, 1.6, 0.34, 32), TH.grass, TH.line, 0.045, h, 0, 0.12, 0);
    M(
      lathe(
        "fst",
        [
          [1.02, 0],
          [0.86, 0.6],
          [0.84, 1.5],
          [1.0, 2.3],
          [0.001, 2.35],
        ],
        28,
      ),
      "#fff6e6",
      "#8a6a4a",
      0.05,
      h,
      0,
      0.22,
      0,
    );
    M(
      lathe(
        "fgill",
        [
          [0.9, -0.05],
          [1.7, 0.08],
          [2.2, 0.22],
          [0.001, 0.26],
        ],
        40,
      ),
      "#e8f6d4",
      D,
      0.04,
      h,
      0,
      2.38,
      0,
    );
    M(
      lathe(
        "fcap",
        [
          [0.001, 0.1],
          [2.26, 0.14],
          [2.3, 0.38],
          [2.02, 1.02],
          [1.35, 1.6],
          [0.55, 1.9],
          [0.001, 1.95],
        ],
        44,
      ),
      "#5cb84f",
      D,
      0.055,
      h,
      0,
      2.44,
      0,
    );
    for (const [a, u, s] of [
      [F, 0.36, 0.42],
      [F - 0.95, 0.22, 0.3],
      [F + 0.95, 0.3, 0.34],
      [F + 0.4, 0.72, 0.28],
      [F - 0.6, 0.66, 0.24],
      [F + 2.2, 0.4, 0.36],
      [F - 2.2, 0.4, 0.36],
    ]) {
      const y = 0.38 + u * 1.5,
        r = 2.3 * Math.sqrt(Math.max(0, 1 - (y / 2.02) ** 2.3)),
        m = M(
          ell(s, 0.08, s * 0.92),
          "#eaffd8",
          D,
          0.025,
          h,
          Math.sin(a) * r,
          2.44 + y,
          Math.cos(a) * r,
        );
      m.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(
          Math.sin(a) * (0.9 - u * 0.5),
          0.35 + u,
          Math.cos(a) * (0.9 - u * 0.5),
        ).normalize(),
      );
    }
    const f = G(h, 0, 0, 0, F);
    M(box(0.98, 1.4, 0.3, 0.48), "#c98a4d", "#6d431f", 0.04, f, 0, 0.98, 0.82);
    M(box(0.74, 1.16, 0.3, 0.36), "#ff9600", "#8a4b00", 0.028, f, 0, 0.9, 0.88);
    M(ell(0.055, 0.055, 0.05), "#ffd23f", null, 0, f, 0.22, 0.88, 1.05);
    M(tor(0.23, 0.07, 20), "#c98a4d", "#6d431f", 0.028, f, 0, 2.02, 0.93);
    M(ell(0.22, 0.22, 0.06), glow, null, 0, f, 0, 2.02, 0.92);
    /* beds: big lily pads */
    const sp = [
      [-3.05, 0.42, 0.55, 0.9],
      [0.6, 0.42, -3.0, 0.5],
      [-1.0, 0.42, 2.75, 0.8],
      [2.8, 0.42, -0.95, 0.6],
    ];
    sp.forEach(([x, , z], i) => lily(x, z, 1.08, i * 1.9 + 0.6));
    lily(1.72, 1.02, 0.72, 0.4, 0.2);
    for (const [x, z, r, a] of [
      [-2.4, -2.35, 0.55, 1],
      [1.95, -2.55, 0.42, 3],
      [-2.6, 2.3, 0.4, 5],
    ])
      lily(x, z, r, a, 0.14);
    lotus(b, -2.4, 0.24, -2.35, 1.15, "#ffa6c9");
    lotus(b, 1.95, 0.22, -2.55, 0.8, "#ffc3da");
    for (const [x, z, t] of [
      [-3.75, -1.35, 2.1],
      [-3.5, -1.8, 2.7],
      [-3.95, -0.85, 1.7],
      [-1.5, -3.65, 2.2],
      [-1.0, -3.85, 2.7],
      [3.75, 0.7, 1.7],
    ]) {
      M(cyl(0.045, 0.065, t, 7), "#7dab4c", D, 0.024, b, x, t / 2, z, 0, 0, x * 0.02);
      M(cap(0.13, 0.42), "#8a5a34", "#5a3719", 0.03, b, x - x * 0.02 * t * 0.5, t, z);
      for (const q of [-1, 1])
        M(
          taper(
            [
              [0, 0, 0],
              [q * 0.14, t * 0.45, 0.05],
              [q * 0.46, t * 0.74, 0.1],
            ],
            0.07,
            0.012,
            1,
            8,
          ),
          "#9ccc62",
          D,
          0.022,
          b,
          x,
          0.02,
          z,
        );
    }
    return base("frog", {
      ext: b,
      x: -0.6,
      z: -0.6,
      top: 5.7,
      zm: 16,
      st: [1.72, 0.3, 1.02],
      sp,
      sz: 0.86,
      hb: [7.4, 4.6, 7.4],
      halo: [[0.6, 2, 0.6, 2.4]],
    });
  }
  return { dog, bunny, frog, penguin, fox };
}
