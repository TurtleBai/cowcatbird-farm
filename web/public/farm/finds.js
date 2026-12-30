/* Little things to come across in the grass. A theme names its own, and how many an island gets (see finds in themes.js). */
export function finds(K) {
  const { T, M, G, box, ell, cyl, cone, taper, tube, memo, lathe, TH, PI, WOOD, WDK } = K;
  return {
    snowman(g) {
      M(ell(0.52, 0.46, 0.52), "#fff", "#8fb2d1", 0.04, g, 0, 0.4, 0);
      M(ell(0.38, 0.35, 0.38), "#fff", "#8fb2d1", 0.04, g, 0, 1.02, 0);
      M(ell(0.29, 0.27, 0.29), "#fff", "#8fb2d1", 0.04, g, 0, 1.52, 0);
      for (const x of [-0.1, 0.1]) M(ell(0.035, 0.045, 0.03), "#2b3138", null, 0, g, x, 1.58, 0.27);
      M(cone(0.055, 0.3), "#ff9b3d", "#b85a08", 0.016, g, 0, 1.5, 0.4, PI / 2);
      for (const y of [0.92, 1.1]) M(ell(0.04, 0.04, 0.03), "#2b3138", null, 0, g, 0, y, 0.37);
      M(
        memo("smsc", () => new T.TorusGeometry(0.27, 0.08, 8, 24).rotateX(PI / 2)),
        "#e9564a",
        "#8d2f26",
        0.024,
        g,
        0,
        1.3,
        0,
      );
      M(
        box(0.15, 0.42, 0.07, 0.03),
        "#e9564a",
        "#8d2f26",
        0.022,
        g,
        0.16,
        1.1,
        0.33,
        -0.1,
        0,
        0.15,
      );
      M(cyl(0.34, 0.34, 0.05, 22), "#46505a", "#2b3138", 0.022, g, 0, 1.74, 0);
      M(cyl(0.2, 0.22, 0.32, 20), "#46505a", "#2b3138", 0.028, g, 0, 1.92, 0);
      M(cyl(0.225, 0.228, 0.08, 20), "#e9564a", null, 0, g, 0, 1.82, 0);
      for (const s of [-1, 1])
        M(
          tube(
            [
              [s * 0.34, 1.08, 0],
              [s * 0.62, 1.26, 0.05],
              [s * 0.8, 1.5, 0.05],
            ],
            0.03,
          ),
          WOOD,
          WDK,
          0.016,
          g,
        );
    },
    /* swept together: one with the shovel left in it, one plain, one with snowballs ready */
    heap(g, i) {
      const S = "#ffffff",
        L = "#9dbdd8",
        ball = (x, y, z, r = 0.17) => M(ell(r, r * 0.95, r), S, L, 0.026, g, x, y, z);
      /* blue where it is steep, white where fresh snow lies on it */
      K.drift(g, i, 0.92, 0.82, "#dbe9f6", L, 0.042);
      K.drift(g, i + 1, 0.58, 0.44, "#dbe9f6", L, 0.055, 0.72, 0, 0.3);
      if (i % 3 == 0) {
        const s = G(g, 0.04, 0.4, 0.1, 0.5);
        s.rotation.order = "YXZ";
        s.rotation.x = 0.3;
        M(cyl(0.04, 0.04, 1.25, 8), "#c99a6b", "#7d5636", 0.022, s, 0, 0.66, 0);
        M(
          tube(
            [
              [-0.15, 1.28, 0],
              [-0.13, 1.42, 0],
              [0.13, 1.42, 0],
              [0.15, 1.28, 0],
              [-0.15, 1.28, 0],
            ],
            0.035,
          ),
          "#e9564a",
          "#8d2f26",
          0.02,
          s,
        );
        M(box(0.5, 0.5, 0.07, 0.05), "#e9564a", "#8d2f26", 0.028, s, 0, -0.08, 0.02);
      } else if (i % 3 == 1) {
        for (const [x, y, z] of [
          [-0.72, 0.15, 0.78],
          [-0.4, 0.15, 0.94],
          [-0.6, 0.15, 1.1],
          [-0.57, 0.42, 0.94],
        ])
          ball(x, y, z);
      }
    },
    sled(g) {
      const R = "#e9564a",
        D = "#8d2f26";
      for (const x of [-0.27, 0.27]) {
        M(
          tube(
            [
              [x, 0.05, -0.75],
              [x, 0.05, 0.45],
              [x, 0.12, 0.72],
              [x, 0.36, 0.84],
              [x, 0.42, 0.66],
            ],
            0.04,
          ),
          R,
          D,
          0.022,
          g,
        );
        for (const z of [-0.5, 0.3]) M(cyl(0.032, 0.032, 0.24, 7), R, D, 0.016, g, x, 0.17, z);
      }
      for (const x of [-0.24, 0, 0.24])
        M(box(0.21, 0.06, 1.35, 0.025), "#dcb07c", "#7d5636", 0.024, g, x, 0.32, -0.12);
      for (const z of [-0.5, 0.3])
        M(box(0.68, 0.05, 0.12, 0.02), "#c99a6b", null, 0, g, 0, 0.28, z);
      M(cyl(0.035, 0.035, 0.6, 8), R, D, 0.018, g, 0, 0.42, 0.66, 0, 0, PI / 2);
      M(
        tube(
          [
            [-0.2, 0.42, 0.7],
            [-0.12, 0.12, 1.05],
            [0.12, 0.06, 1.25],
            [0.28, 0.06, 1.02],
            [0.2, 0.42, 0.7],
          ],
          0.022,
        ),
        "#f3dcae",
        "#9a7341",
        0.012,
        g,
      );
      /* a present somebody has yet to bring round */
      M(box(0.42, 0.34, 0.42, 0.05), "#5cc8ff", "#0072b5", 0.028, g, 0.02, 0.52, -0.42, 0, 0.2);
      for (const a of [0.2, 0.2 + PI / 2])
        M(box(0.1, 0.355, 0.435, 0.03), "#fff", null, 0, g, 0.02, 0.52, -0.42, 0, a);
      for (const s of [-1, 1])
        M(
          ell(0.1, 0.055, 0.06),
          "#fff",
          "#7fa6c4",
          0.018,
          g,
          0.02 + s * 0.09,
          0.74,
          -0.42,
          0,
          0,
          s * 0.5,
        );
    },
    /* a wall of snow blocks to duck behind */
    fort(g) {
      const S = ["#ffffff", "#eef6fd", "#e2eef9"],
        L = "#93b4d0";
      for (let r = 0; r < 3; r++) {
        const n = 8 - r * 2 - (r == 2 ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const a = (i - (n - 1) / 2) * 0.36,
            b = M(
              box(0.4, 0.27, 0.3, 0.07),
              S[(i * 2 + r) % 3],
              L,
              0.026,
              g,
              Math.sin(a) * 1.12,
              0.13 + r * 0.262,
              Math.cos(a) * 1.12 - 0.5,
              0,
              a,
              0,
            );
          b.scale.y = 1;
        }
      }
      M(cyl(0.028, 0.028, 1, 7), WOOD, WDK, 0.016, g, 0, 1.1, 0.62);
      const s = new T.Shape([
        new T.Vector2(0, 0),
        new T.Vector2(0.5, 0.17),
        new T.Vector2(0, 0.34),
      ]);
      const flag = G(g, 0, 1.24, 0.605);
      flag.userData.sway = [0, 0.3];
      flag.userData.flap = 0.3;
      M(
        memo("ffl", () => new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false })),
        "#e97fb4",
        "#b9507f",
        0.022,
        flag,
      );
      for (const [x, y, z] of [
        [-0.2, 0.13, -0.2],
        [0.08, 0.13, -0.12],
        [-0.04, 0.13, -0.38],
        [-0.05, 0.34, -0.23],
      ])
        M(ell(0.15, 0.145, 0.15), "#fff", L, 0.024, g, x, y, z);
    },
    mushrooms(g) {
      for (const [x, z, s, c] of [
        [0, 0, 1, "#ea5548"],
        [0.38, 0.2, 0.62, "#ff9600"],
        [-0.32, 0.24, 0.5, "#ea5548"],
      ]) {
        const m = G(g, x, 0, z);
        m.scale.setScalar(s);
        M(
          lathe(
            "nst2",
            [
              [0.13, 0],
              [0.1, 0.2],
              [0.13, 0.4],
              [0.001, 0.42],
            ],
            14,
          ),
          "#fff1dc",
          "#7a3b2e",
          0.026,
          m,
        );
        M(
          lathe(
            "nht2",
            [
              [0.001, 0.32],
              [0.34, 0.33],
              [0.32, 0.48],
              [0.18, 0.64],
              [0.001, 0.69],
            ],
            20,
          ),
          c,
          "#8d2a22",
          0.03,
          m,
        );
        for (const [u, y, w] of [
          [0.14, 0.58, 0.14],
          [-0.17, 0.56, 0.1],
          [0, 0.68, -0.02],
          [0.02, 0.48, 0.29],
        ])
          M(ell(0.055, 0.035, 0.055), "#fff", null, 0, m, u, y, w);
      }
    },
    shells(g) {
      /* a starfish, a scallop and a spiral */
      const s = G(g, 0, 0.06, 0, 0.4);
      for (let i = 0; i < 5; i++)
        M(
          taper(
            [
              [0, 0, 0],
              [Math.sin(i * 1.257) * 0.3, 0, Math.cos(i * 1.257) * 0.3],
            ],
            0.11,
            0.035,
            1,
            5,
            8,
          ),
          "#ff8a5c",
          "#b8501f",
          0.022,
          s,
        );
      const c = G(g, 0.52, 0.05, 0.3, -0.5);
      c.rotation.x = 0.5;
      for (let i = -3; i < 4; i++)
        M(
          taper(
            [
              [0, 0, 0],
              [Math.sin(i * 0.26) * 0.27, 0.05, Math.cos(i * 0.26) * 0.27],
            ],
            0.022,
            0.055,
            1,
            4,
            7,
          ),
          i % 2 ? "#ffd3e0" : "#ffeaf0",
          "#c26a86",
          0.014,
          c,
        );
      const w = G(g, -0.4, 0.1, 0.42, 1);
      for (let i = 0; i < 4; i++)
        M(
          ell(0.13 - i * 0.03, 0.12 - i * 0.026, 0.11 - i * 0.02),
          i % 2 ? "#ffe9c9" : "#f3cf9e",
          "#a8763a",
          0.016,
          w,
          i * 0.12,
          0,
          0,
        );
    },
    parasol(g) {
      const p = G(g, 0, 0, 0);
      p.rotation.set(-0.12, 0, 0.16);
      M(cyl(0.045, 0.045, 2.1, 8), "#fff", "#8a6a4a", 0.022, p, 0, 1, 0);
      for (let i = 0; i < 10; i++)
        M(
          memo(
            "para" + i,
            () => new T.SphereGeometry(1.12, 4, 6, (i / 10) * PI * 2, PI / 5 + 0.01, 0, PI * 0.4),
          ),
          i % 2 ? "#fff" : "#ff6f61",
          i % 2 ? "#b9a28a" : "#a83a30",
          0.035,
          p,
          0,
          1.2,
          0,
        );
      M(ell(0.07, 0.09, 0.07), "#ffd23f", "#a05a00", 0.016, p, 0, 2.35, 0);
      const t = G(g, 0.75, 0.02, 0.5, 0.5);
      M(box(0.7, 0.05, 1.45, 0.02), "#8fd8ff", "#0072b5", 0.024, t);
      for (const z of [-0.45, 0, 0.45])
        M(box(0.71, 0.055, 0.16, 0.01), "#fff", null, 0, t, 0, 0, z);
      M(ell(0.24, 0.24, 0.24), "#fff", "#b9507f", 0.026, g, -0.7, 0.24, 0.55);
      M(
        memo("bbl", () => new T.TorusGeometry(0.235, 0.035, 6, 24)),
        "#e97fb4",
        null,
        0,
        g,
        -0.7,
        0.24,
        0.55,
        0.4,
        0.7,
      );
    },
    /* lunch for whoever is done first */
    picnic(g) {
      const c = G(g, 0, 0.02, 0, 0.3);
      M(box(1.75, 0.05, 1.35, 0.02), "#fff", "#b9507f", 0.026, c);
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 3; k++)
          if ((i + k) % 2 == 0)
            M(
              box(0.42, 0.055, 0.43, 0.01),
              "#f8a9c9",
              null,
              0,
              c,
              (i - 1.5) * 0.43,
              0,
              (k - 1) * 0.44,
            );
      const b = G(c, -0.42, 0.03, -0.25, 0.2);
      M(box(0.62, 0.34, 0.42, 0.08), "#c98f52", "#7a4d22", 0.028, b, 0, 0.17, 0);
      for (const y of [0.1, 0.23])
        M(box(0.635, 0.035, 0.435, 0.02), "#a87343", null, 0, b, 0, y, 0);
      M(box(0.66, 0.07, 0.46, 0.03), "#dba86a", "#7a4d22", 0.024, b, 0, 0.36, 0);
      M(
        tube(
          [
            [-0.27, 0.34, 0],
            [-0.24, 0.58, 0],
            [0, 0.68, 0],
            [0.24, 0.58, 0],
            [0.27, 0.34, 0],
          ],
          0.032,
        ),
        "#a87343",
        "#7a4d22",
        0.018,
        b,
      );
      /* a pie with one slice gone */
      const p = G(c, 0.42, 0.03, -0.12);
      M(cyl(0.29, 0.29, 0.03, 22), "#fff", "#7fa6c4", 0.02, p, 0, 0.015, 0);
      M(
        memo("pie", () => new T.CylinderGeometry(0.25, 0.21, 0.13, 22, 1, false, 0.9, 5.4)),
        "#e8b25c",
        "#99631d",
        0.022,
        p,
        0,
        0.1,
        0,
      );
      M(
        memo("pief", () => new T.CylinderGeometry(0.2, 0.2, 0.02, 22, 1, false, 0.9, 5.4)),
        "#c93b4e",
        null,
        0,
        p,
        0,
        0.17,
        0,
      );
      for (const [x, z, k] of [
        [0.02, 0.36, "#8fd8ff"],
        [-0.5, 0.36, "#ffd84d"],
      ]) {
        M(cyl(0.085, 0.07, 0.17, 12), k, "#0072b5", 0.018, c, x, 0.12, z);
        M(cyl(0.065, 0.065, 0.01, 12), "#8a4b2a", null, 0, c, x, 0.205, z);
      }
    },
    /* a straw hive on a stool, with bees that hang in the air */
    hive(g) {
      M(box(0.95, 0.09, 0.8, 0.03), "#d9a266", WDK, 0.028, g, 0, 0.5, 0);
      for (const x of [-0.34, 0.34])
        for (const z of [-0.26, 0.26])
          M(
            cyl(0.05, 0.06, 0.5, 8),
            WOOD,
            WDK,
            0.022,
            g,
            x * 1.06,
            0.24,
            z * 1.06,
            z * 0.3,
            0,
            -x * 0.2,
          );
      [0.36, 0.385, 0.36, 0.3, 0.2].forEach((r, i) =>
        M(
          ell(r, 0.105, r),
          i % 2 ? "#f3c25a" : "#ffd873",
          "#a86a10",
          0.026,
          g,
          0,
          0.64 + i * 0.145,
          0,
        ),
      );
      M(ell(0.085, 0.1, 0.05), "#5b3a16", null, 0, g, 0, 0.7, 0.36);
      const air = G(g, 0, 0, 0);
      air.userData.sway = [0, 0.5];
      air.userData.flap = 0.3;
      for (const [x, y, z, a] of [
        [0.62, 1.15, 0.35, 0.6],
        [-0.55, 0.92, 0.55, 2.2],
        [0.2, 1.62, 0.5, -0.7],
      ]) {
        const b = G(air, x, y, z, a);
        M(ell(0.085, 0.075, 0.12), "#ffd23f", "#6b4a10", 0.018, b);
        for (const s of [-0.03, 0.045])
          M(ell(0.083, 0.078, 0.02), "#46362b", null, 0, b, 0, 0.002, s);
        for (const s of [-1, 1])
          M(
            ell(0.075, 0.012, 0.05),
            "#fff",
            "#9fb4c4",
            0.01,
            b,
            s * 0.08,
            0.09,
            0,
            0,
            s * 0.4,
            s * 0.45,
          );
      }
    },
    pumpkins(g, i) {
      const body = memo("pump", () => {
        const q = new T.SphereGeometry(1, 40, 14),
          p = q.attributes.position;
        for (let j = 0; j < p.count; j++) {
          const x = p.getX(j),
            y = p.getY(j),
            z = p.getZ(j),
            k = 0.86 + 0.14 * Math.abs(Math.sin(Math.atan2(x, z) * 4)) ** 0.7;
          p.setXYZ(
            j,
            x * k,
            y * 0.74 - 0.2 * Math.max(0, Math.abs(y) - 0.72) * Math.sign(y) * 4,
            z * k,
          );
        }
        q.computeVertexNormals();
        return q;
      });
      const one = (x, z, s, a, c) => {
        const p = G(g, x, s * 0.6, z, a);
        p.scale.setScalar(s);
        M(body, c, "#8f4a08", 0.045, p);
        M(
          taper(
            [
              [0, 0.48, 0],
              [0.02, 0.78, 0],
              [0.14, 0.98, 0.03],
            ],
            0.12,
            0.075,
          ),
          "#7d9a45",
          "#4d6426",
          0.04,
          p,
        );
        return p;
      };
      const big = one(0, 0, 0.52, PI / 8, "#f58a1f");
      one(0.66, 0.3, 0.33, 0.5, "#ffa53a");
      one(-0.56, 0.36, 0.26, 1.2, "#ffc15a");
      M(
        tube(
          [
            [-0.42, 0.06, 0.02],
            [-0.75, 0.05, -0.1],
            [-0.95, 0.09, 0.12],
            [-0.8, 0.16, 0.24],
            [-0.7, 0.08, 0.1],
          ],
          0.025,
        ),
        "#7d9a45",
        "#4d6426",
        0.014,
        g,
      );
      /* every other one has a face, lit from inside at night */
      if (i % 2 || !K.glow) return;
      const f = G(big, 0, 0, 0, -PI / 8);
      const eye = (pts, x, y, a) => {
        const s = new T.Shape(pts.map((p) => new T.Vector2(...p)));
        const h = Math.atan2(x, 1);
        M(
          memo(
            "pf" + pts,
            () => new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 4 }),
          ),
          K.glow,
          "#8f4a08",
          0.018,
          f,
          Math.sin(h) * 0.965 * Math.cos(y * 1.35),
          y,
          Math.cos(h) * 0.965 * Math.cos(y * 1.35),
          a,
          h,
          0,
        );
      };
      const tri = [
        [-0.13, -0.1],
        [0.13, -0.1],
        [0, 0.15],
      ];
      eye(tri, -0.36, 0.3, -0.5);
      eye(tri, 0.36, 0.3, -0.5);
      eye(
        [
          [-0.34, 0.08],
          [-0.2, -0.1],
          [-0.07, -0.13],
          [-0.03, -0.05],
          [0.05, -0.05],
          [0.08, -0.13],
          [0.2, -0.1],
          [0.34, 0.08],
          [0.12, 0],
          [-0.12, 0],
        ],
        0,
        0,
        -0.05,
      );
    },
    leafpile(g, i) {
      const C = TH.leaf;
      K.drift(g, i, 0.88, 0.62, C[1], TH.leafLine, 0.042);
      for (let j = 0; j < 46; j++) {
        const a = j * 2.39996,
          v = Math.sqrt((j + 0.5) / 46) * 1.16,
          y = v < 0.96 ? 0.62 * (1 - v * v) ** 1.3 : 0,
          up = v < 0.96 ? v * 0.75 : 0;
        const l = G(g, Math.sin(a) * v * 0.88, y + 0.03, Math.cos(a) * v * 0.88, a);
        l.rotation.order = "YXZ";
        l.rotation.x = up;
        M(ell(0.1, 0.014, 0.16), C[(j * 7) % 4], TH.leafLine, 0.012, l, 0, 0, 0, 0, j * 1.3, 0.12);
      }
      /* the rake waits against it */
      const r = G(g, 0.62, 0.1, 0.62, 0.9);
      r.rotation.order = "YXZ";
      r.rotation.x = -0.5;
      M(cyl(0.032, 0.032, 1.6, 8), "#d9a266", WDK, 0.018, r, 0, 0.88, 0);
      M(box(0.52, 0.07, 0.07, 0.02), WOOD, WDK, 0.02, r, 0, 0.08, 0);
      for (let k = 0; k < 6; k++)
        M(cyl(0.017, 0.012, 0.17, 5), "#6d747c", null, 0, r, (k - 2.5) * 0.092, -0.01, 0.03, -0.3);
    },
    /* it fell long ago: moss on top, mushrooms along the side */
    log(g) {
      const l = G(g, 0, 0.3, 0, 0.35);
      M(cyl(0.3, 0.33, 1.9, 18), "#a8744a", WDK, 0.036, l, 0, 0, 0, 0, 0, PI / 2);
      for (const s of [-1, 1]) {
        M(cyl(0.25, 0.25, 0.02, 18), "#f0d3a6", null, 0, l, s * 0.955, 0, 0, 0, 0, PI / 2);
        M(
          memo("lgr", () => new T.TorusGeometry(0.15, 0.014, 4, 20).rotateY(PI / 2)),
          "#c99a6b",
          null,
          0,
          l,
          s * 0.967,
          0,
          0,
        );
      }
      M(cyl(0.1, 0.13, 0.4, 10), "#a8744a", WDK, 0.028, l, 0.42, 0.34, -0.1, -0.35, 0, -0.3);
      for (const [x, z, a, b, c] of [
        [-0.45, 0.04, 0.42, 0.12, 0.27],
        [0.05, -0.04, 0.3, 0.1, 0.24],
        [0.68, 0.05, 0.22, 0.1, 0.23],
      ])
        M(ell(a, b, c), "#7fb84f", TH.line, 0.024, l, x, 0.255, z);
      for (const [x, y, r] of [
        [-0.55, 0.02, 0.17],
        [-0.3, -0.08, 0.13],
        [0.32, 0.03, 0.15],
      ])
        M(ell(r, r * 0.38, r), "#f3b27a", "#8a4f28", 0.022, l, x, y, 0.31);
    },
    ferns(g, i) {
      for (const [x, z, s] of [
        [0, 0, 1],
        [0.5, 0.28, 0.66],
      ]) {
        const f = G(g, x, 0, z, i + x);
        f.scale.setScalar(s);
        f.userData.sway = [0, (i * 0.37 + x) % 1];
        f.userData.flap = 0.12;
        for (let j = 0; j < 9; j++) {
          const b = G(f, 0, 0.02, 0, (j / 9) * PI * 2);
          b.rotation.order = "YXZ";
          b.rotation.x = j % 2 ? -0.35 : 0;
          M(
            K.blade("fern", 0.86, 0.2, 0.55, 0.5, 0.45),
            j % 2 ? "#8ccb5e" : "#6db14c",
            TH.line,
            0.02,
            b,
          );
        }
      }
    },
    /* a stone lamp that glows after dark */
    lantern(g) {
      const S = ["#d5dade", "#c3cad0", "#e4e8eb"],
        L = "#5f6871";
      M(cyl(0.36, 0.42, 0.14, 6), S[1], L, 0.03, g, 0, 0.06, 0);
      M(cyl(0.15, 0.2, 0.52, 10), S[0], L, 0.03, g, 0, 0.38, 0);
      M(cyl(0.34, 0.22, 0.13, 6), S[1], L, 0.028, g, 0, 0.68, 0);
      M(cyl(0.23, 0.23, 0.44, 6), K.glow || "#ffe9a8", null, 0, g, 0, 0.95, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2;
        M(
          cyl(0.03, 0.03, 0.46, 6),
          S[0],
          L,
          0.016,
          g,
          Math.sin(a) * 0.25,
          0.96,
          Math.cos(a) * 0.25,
        );
      }
      M(cone(0.42, 0.26, 1, 6), S[2], L, 0.03, g, 0, 1.3, 0);
      M(ell(0.08, 0.11, 0.08), S[1], L, 0.022, g, 0, 1.48, 0);
      for (const [x, z, r] of [
        [0.42, 0.26, 0.13],
        [-0.36, 0.34, 0.1],
      ])
        M(ell(r, r * 0.6, r), "#9ccf7a", TH.line, 0.022, g, x, 0.04, z);
    },
    /* carp streamers, one for each of us */
    koi(g) {
      M(cyl(0.045, 0.06, 3.3, 9), "#f3e3c6", WDK, 0.024, g, 0, 1.6, 0);
      M(ell(0.11, 0.11, 0.11), "#ffc93f", "#a05a00", 0.022, g, 0, 3.32, 0);
      M(ell(0.24, 0.12, 0.24), "#cfd6dc", "#5f6871", 0.024, g, 0, 0.05, 0);
      const fish = memo("koif", () => {
        const P = [],
          X = [],
          n = 12,
          m = 14;
        for (let j = 0; j <= n; j++) {
          const u = j / n,
            open = 0.19 - 0.12 * u ** 1.4 + 0.02 * Math.sin(u * PI),
            wide = u > 0.8 ? 0.02 : open * 0.72,
            tall = u > 0.8 ? 0.07 + (u - 0.8) * 0.85 : open;
          for (let i = 0; i <= m; i++) {
            const a = (i / m) * PI * 2;
            P.push(
              u * 1.15 - (u > 0.95 ? 0.16 * (1 - Math.abs(Math.sin(a))) : 0),
              Math.sin(a) * tall,
              Math.cos(a) * wide,
            );
            if (i < m && j < n) {
              const k = j * (m + 1) + i;
              X.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2);
            }
          }
        }
        const o = P.length / 3;
        P.push(0.06, 0, 0, 1.0, 0, 0);
        for (let i = 0; i < m; i++)
          X.push(o, i, i + 1, o + 1, n * (m + 1) + i + 1, n * (m + 1) + i);
        const q = new T.BufferGeometry();
        q.setAttribute("position", new T.Float32BufferAttribute(P, 3));
        q.setIndex(X);
        q.computeVertexNormals();
        return q;
      });
      [
        ["#5cc0f5", "#0072b5", "#d8f0fd", 2.92, 1],
        ["#f79ac4", "#b9507f", "#ffe3ef", 2.4, 0.88],
        ["#ffab3d", "#a85a00", "#ffe9c4", 1.95, 0.76],
      ].forEach(([c, o, l, y, s], i) => {
        const f = G(g, 0.06, y, 0, -0.35);
        f.scale.setScalar(s);
        f.userData.sway = [0, i * 0.31];
        f.userData.flap = 0.17;
        M(fish, c, o, 0.03, f);
        for (const z of [-1, 1]) {
          M(ell(0.055, 0.055, 0.02), "#fff", o, 0.014, f, 0.16, 0.05, z * 0.135);
          M(ell(0.025, 0.028, 0.02), "#2b3138", null, 0, f, 0.165, 0.05, z * 0.15);
          for (const x of [0.36, 0.52, 0.68])
            M(ell(0.055, 0.1 - x * 0.05, 0.02), l, null, 0, f, x, 0, z * (0.132 - x * 0.055));
        }
        M(
          memo("koim", () =>
            new T.TorusGeometry(0.16, 0.028, 6, 18).rotateY(PI / 2).scale(1, 1.15, 0.85),
          ),
          "#fff",
          o,
          0.014,
          f,
          0.01,
          0,
          0,
        );
      });
    },
    sandcastle(g) {
      const S = ["#f0cf8c", "#e6bf76"],
        L = "#a8763a",
        keep = (x, z, r, h) => {
          M(cyl(r * 0.86, r, h, 14), S[0], L, 0.026, g, x, h / 2, z);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * PI * 2;
            M(
              box(r * 0.5, 0.1, r * 0.34, 0.025),
              S[1],
              L,
              0.018,
              g,
              x + Math.sin(a) * r * 0.72,
              h + 0.04,
              z + Math.cos(a) * r * 0.72,
              0,
              a,
            );
          }
        };
      M(cyl(0.88, 0.98, 0.1, 22), S[1], L, 0.028, g, 0, 0.03, 0);
      M(box(0.95, 0.34, 0.8, 0.05), S[0], L, 0.026, g, 0, 0.22, 0);
      keep(0, -0.05, 0.27, 0.86);
      for (const [x, z] of [
        [-0.5, 0.4],
        [0.5, 0.4],
        [-0.5, -0.4],
        [0.5, -0.4],
      ])
        keep(x, z, 0.19, 0.5);
      M(box(0.2, 0.24, 0.06, 0.08), "#b98a4a", null, 0, g, 0, 0.18, 0.39);
      for (const x of [-0.22, 0.22])
        M(ell(0.07, 0.065, 0.03), "#ffd3e0", "#c26a86", 0.014, g, x, 0.27, 0.42);
      M(cyl(0.016, 0.016, 0.5, 6), WOOD, null, 0, g, 0, 1.1, -0.05);
      const f = G(g, 0, 1.2, -0.05);
      f.userData.sway = [0, 0.7];
      f.userData.flap = 0.5;
      M(box(0.28, 0.17, 0.02, 0.005), "#ff6f61", "#a83a30", 0.016, f, 0.15, 0.04, 0);
      /* bucket and spade */
      const b = G(g, 1.02, 0.17, 0.62, 0.4);
      M(cyl(0.2, 0.15, 0.32, 14), "#5cc8ff", "#0072b5", 0.026, b);
      M(cyl(0.17, 0.17, 0.02, 14), S[0], null, 0, b, 0, 0.155, 0);
      M(
        memo("sbk", () => new T.TorusGeometry(0.19, 0.018, 5, 16, PI)),
        "#fff",
        "#7fa6c4",
        0.012,
        b,
        0,
        0.14,
        0,
        0.7,
      );
      M(cyl(0.022, 0.022, 0.4, 6), "#ffd23f", "#a05a00", 0.014, g, -0.95, 0.3, 0.62, 0.15, 0, 0.35);
      M(ell(0.09, 0.13, 0.03), "#ffd23f", "#a05a00", 0.016, g, -0.89, 0.1, 0.6, 0.15, 0, 0.35);
    },
  };
}
