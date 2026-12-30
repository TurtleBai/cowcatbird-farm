/* Every kind of tree. A theme names the kinds that grow there (see grove in themes.js). */
export function trees(K) {
  const { T, M, G, ell, cyl, cone, taper, tube, memo, leafy, TH, PI, WOOD, WDK } = K,
    snowy = TH.falls == "snow",
    V3 = (x, y, z) => new T.Vector3(x, y, z),
    mix = (a, b, u) => "#" + new T.Color(a).lerp(new T.Color(b), u).getHexString(),
    turn = (i, n, a = 0) => {
      const u = (i / n) * PI * 2 + a;
      return [Math.sin(u), Math.cos(u)];
    },
    roots = (g, n, a, long, r, c = WOOD, o = WDK) => {
      for (let i = 0; i < n; i++) {
        const [s, k] = turn(i, n, a),
          q = long * (0.88 + (i % 3) * 0.12),
          w = i % 2 ? 0.1 : -0.1;
        M(
          taper(
            [
              [s * long * 0.15, 0.4 * long + 0.1, k * long * 0.15],
              [s * long * 0.48, 0.14, k * long * 0.48],
              [s * q * 0.76 + k * w, 0.04, k * q * 0.76 - s * w],
              [s * q, -0.07, k * q],
            ],
            r,
            r * 0.25,
            0.8,
            10,
          ),
          c,
          o,
          0.035,
          g,
        );
      }
    },
    limb = (g, pts, r0, r1, c = WOOD, o = WDK, w = 0.04) => M(taper(pts, r0, r1, 0.7), c, o, w, g);

  /* trees with real leaves */
  const LEAF = TH.leaf,
    LINE = TH.leafLine;
  function round(g, i) {
    limb(
      g,
      [
        [0, -0.1, 0],
        [0.03, 0.3, 0.01],
        [0.05, 0.7, 0.02],
        [-0.05, 1.2, 0],
        [0.05, 1.9, 0],
      ],
      0.36,
      0.17,
      WOOD,
      WDK,
      0.05,
    );
    roots(g, 5, i, 0.78, 0.16);
    M(
      tube(
        [
          [-0.02, 0.95, 0],
          [0.35, 1.35, 0.12],
          [0.62, 1.75, 0.2],
        ],
        0.11,
      ),
      WOOD,
      WDK,
      0.045,
      g,
    );
  }
  const CROWN = [
    [0, 2.45, 0, 1.02],
    [0.8, 2.15, 0.25, 0.72],
    [-0.75, 2.1, -0.1, 0.74],
    [0.1, 2.2, 0.75, 0.66],
    [0.15, 3.15, -0.1, 0.68],
  ];
  function leafyRound(g, i) {
    round(g, i);
    leafy(g, CROWN, LEAF, LINE, 0.33);
  }
  function tall(g, i) {
    round(g, i);
    leafy(
      g,
      [
        [0, 2.1, 0, 0.95],
        [0.1, 3, 0.05, 0.8],
        [0, 3.75, 0, 0.5],
        [-0.65, 2, 0.25, 0.6],
      ],
      LEAF,
      LINE,
      0.33,
    );
  }
  function apple(g, i) {
    round(g, i);
    leafy(g, CROWN, LEAF, LINE, 0.33);
    /* they hang where the leaves end, all the way round */
    let n = 0;
    for (let k = 0; k < 70 && n < 15; k++) {
      const [x, y, z, q] = CROWN[k % 5],
        [s, c] = turn(k * 0.2764 + (k % 5) * 0.31, 1, i),
        h = 0.62 - ((k * 0.7549) % 1) * 1.1,
        r = Math.sqrt(1 - h * h),
        at = [x + s * r * q * 1.02, y + h * q * 0.9, z + c * r * q * 1.02];
      if (
        CROWN.some(
          (b, j) =>
            j != k % 5 && Math.hypot(at[0] - b[0], (at[1] - b[1]) / 0.87, at[2] - b[2]) < b[3],
        )
      )
        continue;
      n++;
      fruit(g, ...at);
    }
    fruit(g, 0.95, 0.1, 0.5);
    fruit(g, -0.35, 0.1, 1.05);
  }
  function fruit(g, x, y, z) {
    M(ell(0.135, 0.125, 0.135), "#ee5145", "#8d2a22", 0.025, g, x, y, z);
    M(cyl(0.014, 0.014, 0.1, 5), WDK, null, 0, g, x, y + 0.15, z, 0, 0, 0.25);
  }
  /* white bark with dark marks, small light leaves */
  const BIRCH = {
    autumn: [["#cf8d12", "#ecb42e", "#ffd45a", "#ffe998"], "#8a5a08"],
    forest: [["#5d9a48", "#7db85a", "#a3d274", "#c8e79b"], "#3f6f33"],
  }[TH.falls == "leaf" ? "autumn" : TH.mushrooms ? "forest" : ""] || [
    ["#86b548", "#a8ce5e", "#cbe47f", "#e6f3ab"],
    "#5f8a35",
  ];
  function birch(g, i) {
    const b = i % 2 ? 1 : -1,
      P = [
        [0, -0.1, 0],
        [0.05 * b, 0.9, 0.02],
        [-0.07 * b, 1.9, 0],
        [0.05 * b, 3.1, 0.02],
      ],
      c = new T.CatmullRomCurve3(P.map((p) => V3(...p))),
      bark = "#f6f1e8",
      edge = "#8f857b",
      r = (u) => 0.19 - 0.12 * u ** 0.7;
    M(taper(P, 0.19, 0.07, 0.7), bark, edge, 0.035, g);
    roots(g, 4, i, 0.42, 0.1, bark, edge);
    for (let k = 0; k < 9; k++) {
      const u = 0.1 + k * 0.058,
        p = c.getPoint(u),
        a = k * 2.4 + i,
        q = r(u) - 0.012;
      M(
        ell(0.075 - (k % 3) * 0.015, 0.02 + (k % 2) * 0.008, 0.026),
        "#544b45",
        null,
        0,
        g,
        p.x + Math.sin(a) * q,
        p.y,
        p.z + Math.cos(a) * q,
        0,
        a,
        0,
      );
    }
    for (const [y, x, z, up] of [
      [1.3, 0.5, 0.24, 0.62],
      [1.55, -0.5, -0.16, 0.6],
    ])
      limb(
        g,
        [
          [0, y, 0],
          [x * 0.55, y + up * 0.45, z * 0.55],
          [x, y + up, z],
        ],
        0.07,
        0.03,
        bark,
        edge,
        0.028,
      );
    leafy(
      g,
      [
        [0, 2.45, 0, 0.64],
        [0.5, 2, 0.24, 0.45],
        [-0.5, 2.15, -0.16, 0.48],
        [0.05, 2.15, 0.5, 0.36],
        [0.03, 3.12, 0, 0.5],
        [0, 3.66, 0, 0.3],
      ],
      ...BIRCH,
      0.25,
    );
  }
  function poplar(g, i) {
    limb(
      g,
      [
        [0, -0.1, 0],
        [0.02, 0.6, 0],
        [0, 1.4, 0],
      ],
      0.23,
      0.14,
    );
    roots(g, 4, i, 0.5, 0.11);
    leafy(
      g,
      [
        [0, 1.25, 0, 0.5],
        [0.03, 1.85, 0, 0.6],
        [-0.03, 2.55, 0.02, 0.57],
        [0.02, 3.2, 0, 0.47],
        [0, 3.75, 0, 0.34],
        [0, 4.15, 0, 0.2],
      ],
      LEAF,
      LINE,
      0.3,
    );
  }
  const DARK = LEAF.map((c, k) => mix(c, LINE, 0.28 - k * 0.07));
  function oak(g, i) {
    limb(
      g,
      [
        [0, -0.1, 0],
        [0.04, 0.5, 0],
        [-0.04, 1, 0],
        [0, 1.6, 0],
      ],
      0.5,
      0.27,
      WOOD,
      WDK,
      0.05,
    );
    roots(g, 6, i, 0.95, 0.2);
    for (const [x, z, y] of [
      [0.95, 0.2, 1.75],
      [-0.95, 0.15, 1.8],
      [0.05, 0.85, 1.7],
    ])
      limb(
        g,
        [
          [0, 0.85, 0],
          [x * 0.5, 1.2, z * 0.5],
          [x, y, z],
        ],
        0.2,
        0.1,
      );
    /* a hole somebody could live in */
    M(ell(0.13, 0.17, 0.06), WDK, null, 0, g, 0.28, 0.72, 0.28, 0, PI / 4);
    leafy(
      g,
      [
        [0, 2.5, 0, 1.1],
        [1.1, 2.15, 0.2, 0.75],
        [-1.1, 2.2, 0.1, 0.78],
        [0.05, 2.15, 0.95, 0.7],
        [-0.1, 2.3, -0.95, 0.72],
        [0.45, 3.05, -0.1, 0.7],
        [-0.45, 3, 0.1, 0.62],
      ],
      LEAF == TH.leaf && TH.mushrooms && TH.falls != "leaf"
        ? ["#3d7a36", "#569a45", "#78b859", "#a3d57c"]
        : DARK,
      LINE,
      0.36,
    );
  }
  const RED = ["#a82c25", "#d2453a", "#ee6d52", "#ff9a78"];
  function maple(g, i) {
    fork(g, i, WOOD, WDK);
    leafy(g, WIDE, RED, "#74201b", 0.33);
    litter(g, i, ["#d2453a", "#ee6d52", "#a82c25"]);
  }
  const WIDE = [
    [0, 2.65, 0, 0.9],
    [1, 2.35, 0.15, 0.7],
    [-1, 2.4, -0.1, 0.72],
    [0.2, 2.3, 0.95, 0.62],
    [-0.1, 2.45, -0.9, 0.66],
    [0.4, 3.1, -0.1, 0.55],
  ];
  /* two stems from one foot, for the wide ones */
  function fork(g, i, c, o) {
    limb(
      g,
      [
        [0, -0.1, 0],
        [-0.03, 0.45, 0],
        [0.06, 0.95, 0],
      ],
      0.33,
      0.24,
      c,
      o,
      0.045,
    );
    roots(g, 5, i, 0.7, 0.15, c, o);
    for (const [x, z, y] of [
      [0.75, 0.1, 2.1],
      [-0.72, -0.05, 2.15],
      [0.15, 0.6, 2.05],
    ])
      limb(
        g,
        [
          [0.02, 0.75, 0],
          [x * 0.42, 1.25, z * 0.42],
          [x * 0.72, 1.65, z * 0.72],
          [x, y, z],
        ],
        0.19,
        0.08,
        c,
        o,
      );
  }
  /* what already fell */
  function litter(g, i, cs) {
    for (let k = 0; k < 10; k++) {
      const [s, c] = turn(k * 0.618, 1, i),
        d = 0.75 + ((k * 0.43) % 1) * 0.85;
      M(
        ell(0.085, 0.012, 0.055),
        cs[k % cs.length],
        null,
        0,
        g,
        s * d,
        0.025,
        c * d,
        0,
        k * 1.7,
      ).castShadow = false;
    }
  }
  const PINK = ["#e87fa8", "#f5a0c1", "#ffc2d9", "#ffe4ee"];
  function cherry(g, i) {
    fork(g, i, "#96685a", "#54322b");
    leafy(g, WIDE, PINK, "#ad4d76", 0.31);
    litter(g, i, ["#ffc2d9", "#ffe4ee", "#f5a0c1"]);
  }
  function plum(g, i) {
    fork(g, i, "#8a6a60", "#4d342e");
    leafy(g, WIDE, ["#eab4c8", "#f8d8e3", "#fdeff3", "#ffffff"], "#b97d95", 0.31);
    litter(g, i, ["#ffffff", "#fdeff3"]);
  }
  /* long strings of leaves that hang to just above the grass */
  const WEEP =
    TH.falls == "petal"
      ? [PINK, "#ad4d76"]
      : TH.falls == "leaf"
        ? [["#b9861c", "#dfae36", "#f7d060", "#ffe998"], "#80560c"]
        : [["#6ba043", "#8fbf55", "#b3da74", "#d6eda0"], "#4b7a2f"];
  function willow(g, i) {
    limb(
      g,
      [
        [0, -0.1, 0],
        [0.1, 0.5, 0.02],
        [-0.04, 1.2, 0],
        [0.05, 2.4, 0],
      ],
      0.42,
      0.2,
      WOOD,
      WDK,
      0.05,
    );
    roots(g, 6, i, 0.85, 0.18);
    const more = [];
    for (let k = 0; k < 38; k++) {
      const [s, c] = turn(k, 38, (k % 2) * 0.05),
        out = [1.5, 1.22, 1.36][k % 3],
        low = 0.42 + ((k * 0.618) % 1) * 0.75,
        top = 2.85,
        path = new T.QuadraticBezierCurve3(
          V3(s * 0.8, top, c * 0.8),
          V3(s * out, top - 0.05, c * out),
          V3(s * out * 1.03, low, c * out * 1.03),
        ),
        n = Math.round(path.getLength() / 0.125);
      for (let j = 1; j <= n; j++) {
        const p = path.getPoint(j / n),
          t = path.getTangent(j / n),
          w = (j % 2 ? 0.055 : -0.055) * (1 - (j / n) * 0.5);
        more.push({
          at: [p.x + c * w, p.y, p.z - s * w],
          out: [s + c * w * 5, 0.25, c - s * w * 5],
          tip: [t.x + c * w * 4, t.y, t.z - s * w * 4],
          size: 0.225 - 0.06 * (j / n),
          lit: 2.2 - (j / n) * 1.1 + (s * 0.35 + c * 0.4) * 0.7,
        });
      }
    }
    leafy(
      g,
      [
        [0, 2.8, 0, 0.98],
        [0.65, 2.65, 0.2, 0.6],
        [-0.65, 2.65, -0.1, 0.62],
        [0, 2.65, 0.65, 0.58],
        [0.1, 2.65, -0.65, 0.6],
      ],
      ...WEEP,
      0.29,
      more,
    );
  }

  /* without leaves: branches that split twice, some still with berries */
  function bare(g, i, berries) {
    limb(
      g,
      [
        [0, -0.1, 0],
        [0.05, 0.7, 0],
        [-0.05, 1.5, 0],
        [0.03, 2.5, 0],
        [-0.04, 3.45, 0.04],
      ],
      0.3,
      0.014,
    );
    roots(g, 5, i, 0.65, 0.14);
    collar(g, i, 0.85, 0.24);
    for (let k = 0; k < 8; k++) {
      const [s, c] = turn(k * 0.382, 1, i),
        y = 0.95 + k * 0.2,
        q = 1.25 - k * 0.09,
        end = [s * q * 1.04, y + 1.12 - k * 0.02, c * q * 1.04],
        mid = [s * q * 0.6, y + 0.3, c * q * 0.6];
      limb(
        g,
        [[0, y, 0], mid, [s * q * 0.9, y + 0.68, c * q * 0.9], end],
        0.125 - k * 0.009,
        0.012,
        WOOD,
        WDK,
        0.03,
      );
      for (const w of [-1, 1]) {
        const tip = [
          mid[0] + s * 0.28 + c * w * 0.36,
          mid[1] + 0.52,
          mid[2] + c * 0.28 - s * w * 0.36,
        ];
        limb(
          g,
          [
            mid,
            [
              (mid[0] + tip[0]) / 2 + c * w * 0.07,
              mid[1] + 0.2,
              (mid[2] + tip[2]) / 2 - s * w * 0.07,
            ],
            tip,
          ],
          0.055,
          0.012,
          WOOD,
          WDK,
          0.024,
        );
        if (berries)
          for (let j = 0; j < 3; j++)
            M(
              ell(0.075, 0.075, 0.075),
              "#e5443c",
              "#8d1f1f",
              0.02,
              g,
              tip[0] + Math.sin(j * 2.1 + k) * 0.075,
              tip[1] - 0.02 + (j % 2) * 0.07,
              tip[2] + Math.cos(j * 2.1 + k) * 0.075,
            );
      }
    }
  }

  /* needles: skirts of branches, each with a wavy hem */
  const skirt = (r, h, n) =>
    memo("pine" + [r, h, n], () => {
      const P = [],
        X = [],
        N = n * 6,
        rows = 5;
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= N; i++) {
          const a = (i / N) * PI * 2,
            v = j / rows,
            w = Math.abs(Math.sin((a * n) / 2)),
            q = r * (1 - v) ** 0.82 * (1 + (1 - v) * (0.13 * w - 0.06)) + 0.02;
          P.push(Math.sin(a) * q, h * v - (1 - v) ** 3 * (0.16 + 0.12 * w), Math.cos(a) * q);
          if (i < N && j < rows) {
            const k = j * (N + 1) + i;
            X.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1);
          }
        }
      const o = P.length / 3;
      P.push(0, 0.05, 0);
      for (let i = 0; i < N; i++) X.push(o, i + 1, i);
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
      g.setIndex(X);
      g.computeVertexNormals();
      return g;
    });
  /* snow on a skirt: hugs its upper part, and hangs lowest where the branches stick out */
  const cover = (r, h, n) =>
    memo("snow" + [r, h, n], () => {
      const P = [],
        X = [],
        N = n * 6,
        rows = 3;
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= N; i++) {
          const a = (i / N) * PI * 2,
            w = Math.abs(Math.sin((a * n) / 2)),
            k = Math.floor((i % N) / 6),
            from = 0.42 - 0.3 * w ** 0.8 * (0.6 + ((k * 0.618) % 1) * 0.4),
            v = from + (1 - from) * (j / rows),
            /* round at its edge, not cut off */
            fat = j ? 0.05 : 0.005,
            q = j < rows ? r * (1 - v) ** 0.82 * (1 + (1 - v) * (0.13 * w - 0.06)) + 0.02 + fat : 0;
          P.push(Math.sin(a) * q, h * v - (1 - v) ** 3 * (0.16 + 0.12 * w) + fat, Math.cos(a) * q);
          if (i < N && j < rows) {
            const o = j * (N + 1) + i;
            X.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1);
          }
        }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
      g.setIndex(X);
      g.computeVertexNormals();
      return g;
    });
  const NEEDLE = snowy
    ? [LEAF[0], LEAF[1]]
    : TH.grove.includes("pine")
      ? [LEAF[1], LEAF[2]]
      : ["#4f8a4c", "#74ab62"];
  /* rows of [width, height, where it starts, number of waves] */
  const needles =
    (rows, foot, colors = NEEDLE, line = TH.grove.includes("pine") ? LINE : "#2f5c33") =>
    (g, i) => {
      const s = 0.92 + (i % 3) * 0.12,
        top = rows.at(-1);
      limb(
        g,
        [
          [0, -0.1, 0],
          [0.02, foot * 0.8, 0],
          [0, rows[0][2] + 0.5, 0],
        ],
        rows[0][0] * 0.22,
        rows[0][0] * 0.14,
        WOOD,
        WDK,
        0.045,
      );
      roots(g, 5, i, rows[0][0] * 0.46, rows[0][0] * 0.09);
      collar(g, i, rows[0][0] * 0.72, rows[0][2] * 0.32);
      const f = tuft(g, 0.055);
      rows.forEach(([r, h, y, n], k) => {
        const c = mix(colors[0], colors[1], k / (rows.length - 0.6));
        M(skirt(r, h, n), c, line, 0.05, f, 0, y * s, 0, 0, i + k);
        if (snowy) M(cover(r, h, n), "#ffffff", "#a9c6de", 0.018, f, 0, y * s, 0, 0, i + k);
      });
      return top[2] * s + top[1];
    };
  /* low and lumpy, thin at its edge */
  const mound = (key) =>
    memo("drift" + key, () => {
      const P = [],
        X = [],
        N = 26,
        rows = 6;
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= N; i++) {
          const a = ((i % N) / N) * PI * 2,
            v = j / rows,
            q = v * (1 + 0.1 * Math.sin(a * 2 + key * 2.3) + 0.06 * Math.sin(a * 5 + key)),
            y = (1 - v * v) ** 1.3 * (1 + 0.22 * v * Math.sin(a * 3 + key * 1.7));
          P.push(Math.sin(a) * q, y - 0.05 * v, Math.cos(a) * q);
          if (i < N && j < rows) {
            const k = j * (N + 1) + i;
            X.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
          }
        }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
      g.setIndex(X);
      g.computeVertexNormals();
      return g;
    });
  /* the same three shapes everywhere: r wide, h high */
  const drift = (g, i, r, h, c, o, w, x = 0, y = 0, z = 0, a = 0) =>
    M(mound(i % 3), c, o, w, g, x, y, z, 0, a).scale.set(r, h, r);
  K.drift = drift;
  /* snow that gathered around the foot */
  const collar = (g, i, r, h) =>
    snowy && drift(g, i, r, h, "#ffffff", "#a9c6de", 0.035, 0.05, -0.01, 0.03, i);
  /* leaves and needles that bob; far: how much */
  const tuft = (g, far, x = 0, y = 0, z = 0) => {
    const f = G(g, x, y, z);
    f.userData.flap = far;
    return f;
  };
  const PINE = [
      [1.18, 1.25, 0.7, 9],
      [0.98, 1.15, 1.42, 8],
      [0.76, 1.05, 2.08, 7],
      [0.52, 1.0, 2.7, 6],
    ],
    pine = needles(PINE, 0.6),
    fir = needles(
      [
        [0.82, 0.95, 0.5, 8],
        [0.74, 0.95, 1.05, 8],
        [0.64, 0.92, 1.6, 7],
        [0.53, 0.9, 2.15, 6],
        [0.41, 0.86, 2.7, 6],
        [0.28, 0.85, 3.22, 5],
      ],
      0.5,
      NEEDLE.map((c) => mix(c, "#2c6f74", snowy ? 0.12 : 0.22)),
    ),
    young = needles(
      [
        [0.78, 0.8, 0.28, 7],
        [0.58, 0.72, 0.72, 6],
        [0.36, 0.68, 1.14, 5],
      ],
      0.3,
      NEEDLE.map((c) => mix(c, "#b9dc7a", snowy ? 0 : 0.25)),
    ),
    larch = needles(PINE, 0.6, ["#d99a22", "#f6cc55"], "#80560c");
  /* the one by the fire in winter: lights all the way up and a star */
  function lit(g, i) {
    const top = pine(g, i),
      f = tuft(g, 0.055),
      s = 0.92 + (i % 3) * 0.12,
      C = ["#ffd84d", "#ff6b5e", "#5cc8ff", "#ff9ccb"].map((c) =>
        memo("bulb" + c, () => new T.MeshBasicMaterial({ color: c })),
      );
    let n = 0;
    PINE.forEach(([r, h, y], k) => {
      const N = 11 - k * 2;
      for (let j = 0; j < N; j++) {
        const v = 0.06 + (j / N) * 0.3,
          [a, b] = turn(j, N, k * 0.7),
          q = r * (1 - v) ** 0.82 * 1.05 + 0.05;
        M(
          ell(0.085, 0.1, 0.085),
          C[n++ % 4],
          WDK,
          0.018,
          f,
          a * q,
          y * s + h * v - (1 - v) ** 3 * 0.18,
          b * q,
        );
      }
    });
    const star = new T.Shape();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * PI * 2,
        q = k % 2 ? 0.15 : 0.33;
      star[k ? "lineTo" : "moveTo"](Math.sin(a) * q, Math.cos(a) * q);
    }
    M(
      memo("xstar", () =>
        new T.ExtrudeGeometry(star, {
          depth: 0.06,
          bevelSize: 0.03,
          bevelThickness: 0.04,
          bevelSegments: 1,
        }).translate(0, 0, -0.03),
      ),
      C[0],
      "#a05a00",
      0.03,
      g,
      0,
      top + 0.16,
      0,
      0,
      PI / 4 - g.rotation.y,
    );
  }

  /* leaves as one long blade, folded along the middle, hanging over at the end */
  const blade = (key, long, wide, up, down, tooth) =>
    memo("bl" + key, () => {
      const P = [],
        X = [],
        n = 16;
      for (let j = 0; j <= n; j++) {
        const u = j / n,
          y = Math.sin(u * 1.5) * up - u * u * down,
          z = u * long,
          w = wide * Math.sin(Math.min(1, u * 1.12 + 0.06) * PI) ** 0.6 * (j % 2 ? 1 : tooth);
        P.push(-w, y - w * 0.45, z - 0.08, 0, y, z, w, y - w * 0.45, z - 0.08, 0, y - 0.05, z);
        if (j < n) {
          const o = j * 4;
          for (const [p, q] of [
            [0, 1],
            [1, 2],
            [2, 3],
            [3, 0],
          ])
            X.push(o + p, o + 4 + p, o + q, o + q, o + 4 + p, o + 4 + q);
        }
      }
      const q = new T.BufferGeometry();
      q.setAttribute("position", new T.Float32BufferAttribute(P, 3));
      q.setIndex(X);
      const s = q.toNonIndexed();
      s.computeVertexNormals();
      return s;
    });
  K.blade = blade;
  const SKIN = "#c79a63",
    RING = "#a87a45";
  function palm(g, i, H = 3 + (i % 2) * 0.4, b = 0.5 + (i % 3) * 0.16) {
    const [s, k] = turn(i * 0.3, 1),
      P = [
        [0, -0.1, 0],
        [k * b * 0.25, H * 0.35, s * b * 0.25],
        [k * b * 0.68, H * 0.7, s * b * 0.68],
        [k * b * 1.1, H, s * b * 1.1],
      ],
      curve = new T.CatmullRomCurve3(P.map((p) => V3(...p)));
    M(taper(P, 0.25, 0.14, 0.7, 18), SKIN, WDK, 0.045, g);
    for (let j = 1; j < 8; j++) {
      const p = curve.getPoint(j / 8);
      M(
        memo("prg" + j, () =>
          new T.TorusGeometry(0.235 - j * 0.0115, 0.028, 5, 18).rotateX(PI / 2),
        ),
        RING,
        null,
        0,
        g,
        p.x,
        p.y,
        p.z,
      );
    }
    const top = tuft(g, 0.085, ...P[3]);
    for (let j = 0; j < 9; j++) {
      const f = G(top, 0, 0.02, 0, (j / 9) * PI * 2 + i);
      f.rotation.order = "YXZ";
      f.rotation.x = j % 2 ? 0.12 : -0.2;
      M(blade("frond", 1.75, 0.36, 0.62, 1.25, 0.62), j % 2 ? LEAF[1] : LEAF[2], LINE, 0.035, f);
    }
    for (let j = 0; j < 3; j++)
      M(
        ell(0.15, 0.16, 0.15),
        "#8a5a34",
        "#4a2f1a",
        0.026,
        top,
        Math.sin(j * 2.1) * 0.18,
        -0.12,
        Math.cos(j * 2.1) * 0.18,
      );
  }
  /* two from one spot, leaning away from each other */
  function pair(g, i) {
    const a = G(g, 0.1, 0, 0),
      b = G(g, -0.12, 0, 0.1, PI);
    b.scale.setScalar(0.74);
    palm(a, i, 3.5, 0.75);
    palm(b, i, 2.9, 1.05);
  }
  /* low, with leaves like open hands */
  function fan(g, i) {
    M(
      taper(
        [
          [0, -0.1, 0],
          [0.04, 0.5, 0],
          [0, 1.15, 0],
        ],
        0.27,
        0.19,
      ),
      SKIN,
      WDK,
      0.045,
      g,
    );
    for (let j = 0; j < 9; j++) {
      const [s, c] = turn(j, 9, (j % 3) * 0.2);
      M(
        cone(0.1, 0.24, 6),
        RING,
        WDK,
        0.02,
        g,
        s * 0.22,
        0.22 + (j % 3) * 0.3,
        c * 0.22,
        c * 0.75,
        0,
        -s * 0.75,
      );
    }
    const hand = memo("fan", () => {
      const P = [],
        X = [],
        n = 14;
      for (const low of [0, -0.035]) {
        const o = P.length / 3;
        P.push(0, low, 0);
        for (let j = 0; j <= n; j++) {
          const a = (j / n - 0.5) * 3.3,
            q = j % 2 ? 0.8 * (1 - Math.abs(a) * 0.14) : 0.46,
            y = (j % 2 ? 0.02 : -0.06) - q * q * 0.32;
          P.push(Math.sin(a) * q, y + low, Math.cos(a) * q);
          if (j < n) X.push(o, o + j + (low ? 2 : 1), o + j + (low ? 1 : 2));
        }
      }
      for (let j = 0; j <= n; j++) {
        const a = j + 1,
          b = ((j + 1) % (n + 1)) + 1,
          o = n + 2;
        X.push(a, o + a, b, b, o + a, o + b);
      }
      const q = new T.BufferGeometry();
      q.setAttribute("position", new T.Float32BufferAttribute(P, 3));
      q.setIndex(X);
      const s = q.toNonIndexed();
      s.computeVertexNormals();
      return s;
    });
    const top = tuft(g, 0.07, 0, 1.12, 0);
    for (let j = 0; j < 9; j++) {
      const up = j > 5,
        f = G(top, 0, 0, 0, up ? ((j - 6) / 3) * PI * 2 + i + 0.4 : (j / 6) * PI * 2 + i),
        q = up ? 0.34 : 0.92,
        y = up ? 1.05 : 0.42 + (j % 2) * 0.16;
      M(
        taper(
          [
            [0, 0, 0],
            [0, y * 0.65, q * 0.45],
            [0, y, q],
          ],
          0.04,
          0.025,
          1,
          6,
          6,
        ),
        LEAF[1],
        LINE,
        0.022,
        f,
      );
      M(hand, up ? LEAF[2] : LEAF[1], LINE, 0.03, f, 0, y, q, up ? 0.35 : 0.7).scale.setScalar(
        up ? 0.95 : 0.88,
      );
    }
  }
  function banana(g, i) {
    M(
      taper(
        [
          [0, -0.1, 0],
          [0.05, 0.8, 0],
          [0, 2.1, 0],
        ],
        0.24,
        0.15,
      ),
      "#a9c46a",
      "#5f7a35",
      0.04,
      g,
    );
    const top = tuft(g, 0.085, 0, 2, 0);
    for (let j = 0; j < 8; j++) {
      const f = G(top, 0, (j % 2) * 0.08, 0, (j / 8) * PI * 2 + i);
      f.rotation.order = "YXZ";
      f.rotation.x = j % 2 ? -0.55 : -0.22;
      M(
        blade("paddle", 1.6, 0.4, 0.75, 1.15, 0.93),
        j % 2 ? "#9bd86f" : "#7cc65c",
        "#3f7f35",
        0.035,
        f,
      );
      M(
        taper(
          [0, 0.33, 0.66, 0.9].map((u) => [
            0,
            Math.sin(u * 1.5) * 0.75 - u * u * 1.15 + 0.012,
            u * 1.6,
          ]),
          0.035,
          0.015,
          1,
          10,
          5,
        ),
        "#d3efa0",
        null,
        0,
        f,
      );
    }
    /* the fruit hangs on the side you see */
    const b = G(g, 0, 1.5, 0, PI / 4 - g.rotation.y);
    M(
      tube(
        [
          [0, 0.35, 0.05],
          [0, 0.38, 0.3],
          [0, 0.1, 0.42],
          [0, -0.5, 0.42],
        ],
        0.04,
      ),
      "#a9c46a",
      "#5f7a35",
      0.02,
      b,
    );
    M(ell(0.085, 0.13, 0.085), "#b0486a", "#6b2440", 0.02, b, 0, -0.6, 0.42);
    for (let r = 0; r < 3; r++)
      for (let j = 0; j < 5; j++) {
        const [s, c] = turn(j, 5, r * 0.6),
          q = 0.13 - r * 0.02;
        M(
          taper(
            [
              [s * 0.03, -r * 0.17, c * 0.03 + 0.42],
              [s * (q + 0.06), -r * 0.17 + 0.02, c * (q + 0.06) + 0.42],
              [s * (q + 0.07), -r * 0.17 + 0.17, c * (q + 0.07) + 0.42],
            ],
            0.05,
            0.032,
            1,
            6,
            7,
          ),
          r == 2 ? "#e6dc5a" : "#ffd84d",
          "#a87a12",
          0.018,
          b,
        );
      }
  }
  function bamboo(g, i) {
    for (let k = 0; k < 7; k++) {
      const [s, c] = turn(k * 0.382, 1, i),
        q = k ? 0.22 + (k % 3) * 0.13 : 0,
        H = 3.9 - k * 0.27,
        f = G(g, s * q, -0.05, c * q, k * 1.1);
      f.rotation.x = c * 0.075;
      f.rotation.z = -s * 0.075;
      const green = ["#8fc65c", "#a8d672", "#7bb54e"][k % 3];
      M(cyl(0.062, 0.085, H, 9), green, "#4a7a32", 0.028, f, 0, H / 2, 0);
      for (let y = 0.4; y < H - 0.1; y += 0.44)
        M(cyl(0.1 - y * 0.005, 0.1 - y * 0.005, 0.045, 10), "#d9efab", null, 0, f, 0, y, 0);
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4 + k,
          y = H - 0.02 - (j >> 1) * 0.36,
          b = G(f, 0, y, 0, a);
        b.rotation.order = "YXZ";
        b.userData.flap = 0.13;
        b.rotation.x = -0.25 + (j % 3) * 0.2;
        M(
          blade("boo", 0.72, 0.1, 0.2, 0.42, 0.98),
          j % 2 ? "#a5d871" : "#7fbf55",
          "#4a7a32",
          0.022,
          b,
        );
      }
    }
  }
  /* an old one that was cut, with a new one starting */
  function stump(g, i) {
    M(cyl(0.44, 0.56, 0.62, 18), WOOD, WDK, 0.045, g, 0, 0.26, 0);
    roots(g, 6, i, 0.95, 0.19);
    M(cyl(0.37, 0.37, 0.03, 20), "#f0d3a6", WDK, 0.02, g, 0, 0.58, 0);
    for (const r of [0.26, 0.15])
      M(
        memo("stp" + r, () => new T.TorusGeometry(r, 0.014, 4, 22).rotateX(PI / 2)),
        "#c99a6b",
        null,
        0,
        g,
        0.02,
        0.597,
        0,
      );
    limb(
      g,
      [
        [0.3, 0.5, 0.2],
        [0.36, 0.75, 0.24],
        [0.34, 1.02, 0.22],
      ],
      0.04,
      0.022,
      "#8fbf55",
      LINE,
      0.02,
    );
    for (const [y, a] of [
      [0.82, 0.6],
      [0.92, 3.6],
      [1.02, 2],
    ]) {
      const f = G(g, 0.35, y, 0.23, a);
      M(blade("bud", 0.36, 0.11, 0.14, 0.12, 0.98), "#a3d46e", LINE, 0.02, f);
    }
    for (const [x, y, z, r] of [
      [-0.5, 0.36, 0.16, 0.17],
      [-0.42, 0.22, 0.36, 0.13],
    ])
      M(ell(r, r * 0.36, r), "#f3b27a", "#8a4f28", 0.024, g, x, y, z);
  }

  const KINDS = {
    round: leafyRound,
    tall,
    apple,
    birch,
    poplar,
    oak,
    maple,
    cherry,
    plum,
    willow,
    pine,
    fir,
    young,
    larch,
    lit,
    bare,
    berry: (g, i) => bare(g, i, true),
    palm: (g, i) => palm(g, i),
    pair,
    fan,
    banana,
    bamboo,
    stump,
  };
  /* each kind is made twice, the rest are copies turned another way. These two have a side that faces you */
  const made = {},
    faces = { lit, banana };
  /* how far each leans in the wind. The ones with real leaves only rustle: see windy in farm.js */
  const LEAN = {
    pine: 0.009,
    fir: 0.01,
    young: 0.022,
    larch: 0.009,
    lit: 0.007,
    bare: 0.008,
    berry: 0.008,
    palm: 0.017,
    pair: 0.017,
    fan: 0.03,
    banana: 0.026,
    bamboo: 0.017,
  };
  return (g, i, kind = TH.grove[i % TH.grove.length]) => {
    if (LEAN[kind]) g.userData.sway = [LEAN[kind], (i * 0.382) % 1];
    if (faces[kind]) return faces[kind](g, i);
    let one = made[kind + (i % 2)];
    if (!one) {
      one = made[kind + (i % 2)] = new T.Group();
      KINDS[kind](one, i);
    }
    g.add(...one.clone().children);
  };
}
