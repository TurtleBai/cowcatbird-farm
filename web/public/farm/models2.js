/* More buildings, made the same way as the ones in models.js. */
export function models2(K) {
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
      now,
      PI,
      NO,
      F,
      at,
      piece,
      ring,
      halves,
      lathe,
      tor,
      flat,
      tiled,
      three,
      stock,
      WOOD,
      WDK,
      spot,
      lamp,
    } = K,
    done = (s) => s.n >= s.max,
    /* the woodwork under a round roof, seen until the roof is on */
    rafters = (g, y, r, high, n = 5) => {
      for (let i = 0; i < n; i++)
        M(
          box(r * 2, 0.1, 0.17, 0.02),
          i % 2 ? WOOD : "#d9ae7e",
          WDK,
          0.025,
          g,
          0,
          y + 0.05 + i * 0.004,
          0,
          0,
          (i / n) * PI,
        );
      for (const q of [r * 0.97, r * 0.55])
        M(tor(q, 0.07, 40), "#b98a5b", WDK, 0.022, g, 0, y + 0.1, 0, PI / 2);
      M(cyl(0.13, 0.17, high, 12), "#d9ae7e", WDK, 0.03, g, 0, y + high / 2, 0);
      M(cyl(0.3, 0.34, 0.2, 14), WOOD, WDK, 0.03, g, 0, y + 0.14, 0);
    },
    /* a piece whose parts all belong to something that moves as one: a wheel, a balloon, a carousel */
    moving = (all, y, f, turn = F) => [
      {
        obj: (g) => {
          const w = G(g, 0, y, 0, turn),
            r = f(w),
            more = Array.isArray(r) ? r : [];
          all.push(w);
          bake(w, new Set(more));
          more.forEach((c) => bake(c, NO));
        },
      },
    ];

  /* clock tower: it shows the real time */
  function clock(q) {
    const L = [],
      LINE = "#6b4632",
      A = 1.32,
      br = box(0.62, 0.36, 0.24, 0.06),
      cn = box(0.46, 0.38, 0.46, 0.07),
      C = ["#e9a27c", "#e2946c", "#efb08d", "#d98a63"],
      Q = ["#fff4e4", "#f6e7d1"];
    L.push(
      piece((_, w) => {
        M(box(3.6, 0.3, 3.6, 0.1), "#cbc5bf", "#5f5a58", 0.05, w, 0, 0.1, 0);
        M(box(3.2, 0.26, 3.2, 0.08), "#dfd9d2", "#5f5a58", 0.04, w, 0, 0.34, 0);
      }),
    );
    for (let k = 0; k < 17; k++) {
      const y = 0.64 + k * 0.36,
        S = [0, 1, 2, 3].map((r) => {
          const a = (r * PI) / 2,
            c = Math.cos(a),
            e = Math.sin(a),
            R = [-1, 0, 1].map((i) => {
              const u = i * 0.64 + (k % 2 ? 0.1 : -0.1);
              return {
                g: br,
                c: k == 12 ? Q[0] : pick1(C, i + k * 3 + r + 4),
                p: [u * c + A * e, y, -u * e + A * c],
                r: [0, a, 0],
              };
            });
          return [...R, { g: cn, c: Q[k % 2], p: [A * c + A * e, y, -A * e + A * c] }];
        });
      L.push(
        [
          ...S[0],
          ...S[1],
          { g: memo("ckc", () => new T.BoxGeometry(2.6, 0.36, 2.6)), c: "#c9835f", p: [0, y, 0] },
        ],
        [...S[2], ...S[3]],
      );
      if (k == 5)
        L.push(
          piece((_, w) => {
            const d = G(w, 0, 0.5, A + 0.12);
            M(box(1.24, 1.9, 0.2, 0.4), Q[0], LINE, 0.045, d, 0, 0.92, 0);
            M(box(0.92, 1.58, 0.2, 0.32), "#3f8f86", "#1f4f4c", 0.03, d, 0, 0.78, 0.07);
            M(ell(0.06, 0.06, 0.05), "#ffd23f", null, 0, d, 0.28, 0.76, 0.2);
            M(box(1.4, 0.16, 0.5, 0.05), "#dfd9d2", "#5f5a58", 0.03, d, 0, -0.02, 0.24);
          }),
        );
      if (k == 9)
        L.push(
          piece((_, w) => {
            for (const r of [0, PI / 2]) {
              const s = G(w, 0, 3.05, 0, r);
              for (const x of r ? [-0.45, 0.45] : [-0.45, 0.45]) {
                M(box(0.5, 1, 0.16, 0.22), Q[0], LINE, 0.035, s, x, 0, A + 0.1);
                M(box(0.32, 0.8, 0.16, 0.15), glow, null, 0, s, x, 0, A + 0.13);
                M(box(0.04, 0.8, 0.18, 0.01), Q[0], null, 0, s, x, 0, A + 0.14);
              }
            }
          }),
        );
    }
    const Y = 5.55,
      hands = [];
    L.push(piece((_, w) => M(box(3.3, 0.24, 3.3, 0.06), Q[0], LINE, 0.045, w, 0, 6.74, 0)));
    for (const r of [0, PI / 2])
      L.push(
        piece((_, w) => {
          const s = G(w, 0, Y, 0, r);
          M(cyl(1.08, 1.08, 0.22, 40), "#ffc93f", "#a05a00", 0.045, s, 0, 0, A + 0.14, PI / 2);
          M(cyl(0.93, 0.93, 0.1, 40), "#fffdf6", null, 0, s, 0, 0, A + 0.22, PI / 2);
          for (let i = 0; i < 12; i++)
            M(
              box(i % 3 ? 0.05 : 0.09, i % 3 ? 0.12 : 0.2, 0.03, 0.01),
              "#46362b",
              null,
              0,
              s,
              Math.sin((i * PI) / 6) * 0.78,
              Math.cos((i * PI) / 6) * 0.78,
              A + 0.28,
              0,
              0,
              (-i * PI) / 6,
            );
          const h = G(s, 0, 0, A + 0.3),
            m = G(s, 0, 0, A + 0.33);
          M(box(0.11, 0.54, 0.03, 0.01), "#46362b", null, 0, h, 0, 0.2, 0);
          M(box(0.075, 0.8, 0.03, 0.01), "#46362b", null, 0, m, 0, 0.3, 0);
          M(ell(0.09, 0.09, 0.04), "#ff6b4a", null, 0, m);
          hands.push([h, m]);
          return [h, m];
        }),
      );
    L.push(
      piece((_, w) => {
        for (const [x, z] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ])
          M(box(0.4, 1.35, 0.4, 0.06), Q[1], LINE, 0.04, w, x * 1.18, 7.5, z * 1.18);
        for (const r of [0, 1, 2, 3]) {
          const s = G(w, 0, 8.1, 0, (r * PI) / 2);
          M(
            memo("arch", () => new T.TorusGeometry(0.92, 0.13, 8, 20, PI)),
            Q[0],
            LINE,
            0.03,
            s,
            0,
            -0.68,
            1.2,
          );
        }
      }),
    );
    let bell;
    L.push(
      piece((_, w) => {
        bell = G(w, 0, 8.05, 0);
        M(
          lathe("bell", [
            [0.001, 0],
            [0.2, -0.02],
            [0.32, -0.2],
            [0.36, -0.55],
            [0.52, -0.78],
            [0.5, -0.84],
            [0.001, -0.8],
          ]),
          "#ffc93f",
          "#a05a00",
          0.04,
          bell,
        );
        M(ell(0.12, 0.12, 0.12), "#a05a00", null, 0, bell, 0, -0.9, 0);
        return [bell];
      }),
    );
    L.push(piece((_, w) => M(box(3.3, 0.22, 3.3, 0.06), Q[0], LINE, 0.045, w, 0, 8.24, 0)));
    const roof = (w0, w1, h) =>
      memo("ckr" + [w0, w1, h], () =>
        new T.CylinderGeometry(w1 * Math.SQRT1_2, w0 * Math.SQRT1_2, h, 4)
          .rotateY(PI / 4)
          .toNonIndexed(),
      );
    [
      [3.5, 2.3, 0.62],
      [2.42, 1.4, 0.66],
      [1.5, 0.62, 0.72],
      [0.72, 0.05, 0.8],
    ].reduce((y, [a, b, h], i) => {
      L.push(
        piece((_, w) => {
          M(roof(a, b, h), "#37817a", "#1f4f4c", 0.05, w, 0, y + h / 2, 0);
          tiled(w, y, ["#4fa297", "#41918a"], "#1f4f4c", "ck" + i, a / 2, b / 2, h, 2, 0.42, false);
        }),
      );
      return y + h - 0.02;
    }, 8.34);
    L.push(
      piece((_, w) => {
        M(cyl(0.035, 0.035, 0.7, 6), "#ffc93f", "#a05a00", 0.02, w, 0, 11.3, 0);
        M(ell(0.15, 0.15, 0.15), "#ffc93f", "#a05a00", 0.03, w, 0, 11.2, 0);
      }),
    );
    const s = site(q.name, ["#3f8f86", "#b5e3da", LINE], 0, 0, L, 0, 12, three(br, C, LINE));
    s.live = [];
    s.tick = () => {
      const d = new Date(),
        m = d.getMinutes() + d.getSeconds() / 60;
      hands.forEach(([h, n]) => {
        h.rotation.z = -((d.getHours() % 12) + m / 60) * (PI / 6);
        n.rotation.z = -m * (PI / 30);
      });
      bell.rotation.z = done(s)
        ? Math.sin(now() * 2.2) * 0.3 * Math.max(0, Math.sin(now() * 0.25))
        : 0;
    };
    scaf(0, -2.2, 3.4, 6.1);
    stock(br, C, LINE, spot(-36, 4.2), 0.7, 0.36, 0.32);
    return s;
  }

  function observatory(q) {
    const L = [],
      LINE = "#4b5f86",
      br = box(0.72, 0.42, 0.26, 0.07),
      W = ["#ffffff", "#f3f6fc", "#e8edf8"],
      RR = 2.15;
    L.push(
      piece((g, w) => {
        M(cyl(2.75, 2.9, 0.26, 40), "#cfd6e2", LINE, 0.05, w, 0, 0.08, 0);
        for (let i = 0; i < 3; i++)
          M(
            box(1.5, 0.15, 0.4, 0.04),
            "#e8edf8",
            LINE,
            0.03,
            g,
            0,
            0.42 - i * 0.14,
            2.42 + i * 0.26,
          );
      }),
    );
    for (let k = 0; k < 8; k++) {
      const y = 0.42 + k * 0.42,
        n = 20,
        B = ring(n, RR, y, br, (i) => (k == 7 ? "#6d8fe8" : pick1(W, i + k * 4)), (k % 2) / 2);
      B.push({
        g: memo("obc", () => new T.CylinderGeometry(RR - 0.05, RR - 0.05, 0.42, 30)),
        c: "#cdd6e8",
        p: [0, y, 0],
      });
      L.push(...halves(B));
      if (k == 5)
        L.push(
          piece((g) => {
            const d = G(g, 0, 0.5, RR + 0.16);
            M(box(1.3, 1.85, 0.3, 0.4), "#6d8fe8", "#33489a", 0.045, d, 0, 0.88, 0);
            M(box(0.98, 1.54, 0.3, 0.3), "#33489a", null, 0, d, 0, 0.74, 0.05);
            for (const x of [-0.25, 0.25])
              M(box(0.42, 1.36, 0.3, 0.1), "#4f6bc9", "#26367a", 0.02, d, x, 0.68, 0.08);
            for (const x of [-0.07, 0.07])
              M(ell(0.04, 0.05, 0.04), "#ffd23f", null, 0, d, x, 0.68, 0.25);
          }),
        );
      if (k == 6)
        L.push(
          piece((g, w) => {
            for (const a of [-0.95, 0.95]) {
              const s = G(w, 0, 2.2, 0, F + a);
              M(tor(0.42, 0.09, 26), "#fff", LINE, 0.035, s, 0, 0, RR + 0.1);
              M(ell(0.4, 0.4, 0.06), glow, null, 0, s, 0, 0, RR + 0.1);
              M(
                flat(
                  "obst",
                  [...Array(10)].map((_, i) => [
                    Math.sin((i * PI) / 5) * (i % 2 ? 0.09 : 0.21),
                    Math.cos((i * PI) / 5) * (i % 2 ? 0.09 : 0.21),
                  ]),
                  0.03,
                  0,
                ),
                "#ffd23f",
                null,
                0,
                s,
                0,
                0,
                RR + 0.19,
              );
            }
          }),
        );
    }
    const Y = 3.74,
      dome = [];
    L.push(piece((_, w) => M(cyl(2.38, 2.38, 0.24, 44), "#fff", LINE, 0.045, w, 0, Y - 0.02, 0)));
    L.push(
      moving(dome, Y, (w) => {
        const t = G(w, 0, 0.6, 0);
        t.rotation.x = 0.72;
        M(cyl(0.5, 0.44, 2.5, 26), "#fff", LINE, 0.045, t, 0, 1.6, 0);
        M(cyl(0.6, 0.6, 0.34, 26), "#6d8fe8", "#33489a", 0.04, t, 0, 2.9, 0);
        M(cyl(0.46, 0.46, 0.36, 26), "#17264f", null, 0, t, 0, 2.92, 0);
        M(ell(0.4, 0.06, 0.4), "#9fd8ff", null, 0, t, 0, 3.08, 0);
        M(ell(0.1, 0.03, 0.14), "#fff", null, 0, t, -0.14, 3.14, 0);
        M(cyl(0.53, 0.53, 0.14, 26), "#ffc93f", "#a05a00", 0.025, t, 0, 1.5, 0);
        M(cyl(2.1, 2.1, 0.06, 36), "#33489a", null, 0, w, 0, 0.14, 0);
      }),
    );
    /* the dome goes up slice by slice and leaves a gap for the telescope */
    const N = 14;
    for (let i = 1; i < N; i++)
      L.push(
        moving(dome, Y, (w) => {
          const a = PI / 2 + ((i - 0.5) / N) * PI * 2;
          M(
            memo(
              "gore" + i,
              () => new T.SphereGeometry(2.24, 5, 14, a, (PI * 2) / N + 0.01, 0, PI / 2),
            ),
            i % 2 ? "#6d8fe8" : "#7f9df0",
            "#33489a",
            0.045,
            w,
            0,
            0.1,
            0,
          );
        }),
      );
    L.push(
      moving(dome, Y, (w) => {
        for (const x of [-1, 1]) {
          const P = [...Array(13)].map((_, i) => {
            const a = (i / 12) * (PI / 2);
            return [x * (0.5 - 0.32 * (i / 12)), 0.1 + Math.sin(a) * 2.28, Math.cos(a) * 2.28];
          });
          M(tube(P, 0.08), "#fff", LINE, 0.03, w);
        }
        M(ell(0.26, 0.16, 0.26), "#ffc93f", "#a05a00", 0.035, w, 0, 2.38, 0);
      }),
    );
    const s = site(q.name, ["#6d8fe8", "#cdd9ff", LINE], 0, 0, L, 0, 7.9, three(br, W, LINE));
    s.live = [];
    s.halo = [[s.root, 1.6, 2, 1.6, 3.4]];
    s.tick = () => {
      const a = done(s) ? Math.sin(now() * 0.13) * 0.8 : 0;
      dome.forEach((w) => (w.rotation.y = F + a));
    };
    scaf(-2.2, -2.2, 3.8, 4, F);
    stock(br, W, LINE, spot(-36, 4.6), 0.76, 0.42, 0.34);
    return s;
  }

  /* mushroom house */
  function mushroom(q) {
    const L = [],
      LINE = "#7a3b2e",
      br = box(0.7, 0.44, 0.28, 0.12),
      W = ["#fff6e6", "#fbecd3", "#fff1dc"],
      RED = ["#ea5548", "#e14a3f"],
      r0 = (y) => 1.62 - 0.2 * Math.sin(Math.min(1, y / 3.6) * PI * 0.9);
    L.push(
      piece((g, w) => {
        M(cyl(2.05, 2.3, 0.24, 36), "#a9845c", LINE, 0.05, w, 0, 0.06, 0);
        for (let i = 0; i < 9; i++) {
          const a = i * 0.7 + 0.5;
          M(
            ell(0.32, 0.2, 0.26),
            pick1(["#cfd6dc", "#b9c3cb", "#dde3e7"], i),
            "#5b6570",
            0.035,
            w,
            Math.sin(a) * 2.1,
            0.16,
            Math.cos(a) * 2.1,
            0,
            a,
          );
        }
      }),
    );
    for (let k = 0; k < 8; k++) {
      const y = 0.4 + k * 0.44,
        r = r0(y),
        n = Math.round((2 * PI * r) / 0.68),
        B = ring(n, r, y, br, (i) => pick1(W, i + k * 4), (k % 2) / 2);
      B.push({
        g: memo("msc" + k, () => new T.CylinderGeometry(r - 0.04, r - 0.04, 0.44, 24)),
        c: "#e9d6b6",
        p: [0, y, 0],
      });
      L.push(...halves(B));
      if (k == 5)
        L.push(
          piece((g) => {
            const d = G(g, 0, 0.2, r0(1) + 0.1);
            M(box(1.24, 1.86, 0.22, 0.6), "#a9713f", LINE, 0.045, d, 0, 0.92, 0);
            M(box(0.98, 1.58, 0.2, 0.48), "#ff9600", "#8a4b00", 0.03, d, 0, 0.82, 0.07);
            for (const x of [-0.2, 0.06, 0.3])
              M(box(0.03, 1.3, 0.02, 0.005), "#8a4b00", null, 0, d, x, 0.8, 0.18);
            M(ell(0.07, 0.07, 0.06), "#ffd23f", null, 0, d, 0.3, 0.8, 0.2);
            M(ell(0.62, 0.07, 0.4), "#cfd6dc", "#5b6570", 0.03, d, 0, 0.02, 0.36);
            lamp(d, -0.92, 1.5, 0.12, 0.9);
          }),
        );
      if (k == 7)
        L.push(
          piece((g) => {
            for (const x of [-0.86, 0.86]) {
              const s = G(g, x, 2.75, Math.sqrt(1.5 ** 2 - x * x) + 0.1, x * 0.72);
              M(tor(0.31, 0.08, 24), "#a9713f", LINE, 0.032, s);
              M(ell(0.3, 0.3, 0.06), glow, null, 0, s);
              M(box(0.05, 0.6, 0.1, 0.01), "#a9713f", null, 0, s, 0, 0, 0.05);
              M(box(0.6, 0.05, 0.1, 0.01), "#a9713f", null, 0, s, 0, 0, 0.05);
            }
          }),
        );
    }
    /* the cap, in rings from the brim to the top */
    const Y = 3.55,
      N = 6,
      RX = 3.05,
      H = 2.75,
      pr = (u) => [Math.cos(u * PI * 0.5) ** 0.72 * RX, Math.sin(u * PI * 0.5) * H];
    L.push(
      piece((_, w) => {
        M(
          lathe(
            "gill",
            [
              [1.3, -0.12],
              [2.1, 0.02],
              [2.9, 0.16],
              [3.02, 0.24],
              [0.001, 0.26],
            ],
            44,
          ),
          "#ffe9cf",
          LINE,
          0.045,
          w,
          0,
          Y,
          0,
        );
        for (let i = 0; i < 30; i++) {
          const a = (i / 30) * PI * 2;
          M(
            box(0.035, 0.05, 1.3, 0.01),
            "#e3bf98",
            null,
            0,
            w,
            Math.sin(a) * 2.1,
            Y + 0.0,
            Math.cos(a) * 2.1,
            0.12,
            a,
            0,
            "YXZ",
          ).rotation.order = "YXZ";
        }
        rafters(w, Y + 0.25, 2.62, 2.1);
      }),
    );
    for (let k = 0; k < N; k++)
      L.push(
        piece((_, w) => {
          const P = [];
          for (let i = 0; i <= 8; i++) P.push(pr((k + i / 8) / N));
          /* the cut, until the next ring covers it */
          if (k < N - 1)
            M(
              memo("mcut" + k, () => new T.CircleGeometry(P[8][0] * 0.985, 40).rotateX(-PI / 2)),
              "#ffe9cf",
              null,
              0,
              w,
              0,
              Y + 0.23 + P[8][1],
              0,
            );
          M(
            memo(
              "mcap" + k,
              () =>
                new T.LatheGeometry(
                  P.map((p) => new T.Vector2(Math.max(0, p[0]), p[1])),
                  48,
                ),
            ),
            RED[0],
            "#8d2a22",
            0.045,
            w,
            0,
            Y + 0.24,
            0,
          );
        }),
      );
    const dot = (a, u, s) =>
      piece((_, w) => {
        const [r, y] = pr(u),
          [r2, y2] = pr(u + 0.03),
          n = new T.Vector3(y2 - y, r - r2, 0).normalize(),
          d = M(
            ell(s, 0.09, s * 0.92),
            "#fff8ee",
            "#8d2a22",
            0.03,
            w,
            Math.sin(a) * r,
            Y + 0.24 + y,
            Math.cos(a) * r,
          );
        d.quaternion.setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          new T.Vector3(Math.sin(a) * n.x, n.y, Math.cos(a) * n.x),
        );
      });
    [
      [F, 0.36, 0.56],
      [F - 0.95, 0.26, 0.42],
      [F + 0.95, 0.3, 0.46],
      [F - 0.5, 0.62, 0.4],
      [F + 0.62, 0.66, 0.34],
      [F + 2.1, 0.34, 0.5],
      [F - 2, 0.4, 0.5],
      [F + PI, 0.5, 0.5],
    ].forEach((d) => L.push(dot(...d)));
    const puff = [];
    L.push(
      piece((g) => {
        M(box(0.6, 1.25, 0.6, 0.08), "#c9835f", LINE, 0.04, g, 1.15, Y + 2.8, -0.3);
        M(box(0.76, 0.2, 0.76, 0.05), "#fff1dc", LINE, 0.035, g, 1.15, Y + 3.46, -0.3);
        for (let i = 0; i < 3; i++) {
          const p = G(g, 1.15, Y + 3.7, -0.3);
          M(ell(0.26, 0.24, 0.26), "#ffffff", null, 0, p);
          puff.push(p);
        }
        return puff;
      }),
    );
    L.push(
      piece((g) => {
        for (const [x, z, s] of [
          [-2.15, 1.15, 1],
          [-2.55, 0.5, 0.65],
          [2.2, 1.05, 0.8],
        ]) {
          const m = G(g, x, 0.02, z);
          m.scale.setScalar(s);
          M(
            lathe(
              "mstem",
              [
                [0.17, 0],
                [0.13, 0.3],
                [0.16, 0.6],
                [0.001, 0.62],
              ],
              14,
            ),
            "#fff1dc",
            LINE,
            0.03,
            m,
          );
          M(
            lathe(
              "mhat",
              [
                [0.001, 0.48],
                [0.46, 0.5],
                [0.44, 0.68],
                [0.26, 0.9],
                [0.001, 0.98],
              ],
              20,
            ),
            "#ff9600",
            "#8a4b00",
            0.035,
            m,
          );
          for (const [a, b] of [
            [0.2, 0.78],
            [-0.18, 0.84],
            [0, 0.95],
          ])
            M(ell(0.07, 0.04, 0.07), "#fff", null, 0, m, a, b, a ? 0.2 : 0);
        }
      }),
    );
    const s = site(q.name, ["#ea5548", "#ffc7bf", LINE], 0, 0, L, 0, 8.6, three(br, W, LINE));
    s.live = [];
    s.halo = [[s.root, 1.2, 2.2, 1.2, 3.6]];
    s.tick = () =>
      puff.forEach((p, i) => {
        const u = (now() * 0.22 + i / 3) % 1;
        p.visible = done(s);
        p.position.set(1.15 + u * 0.5, Y + 3.6 + u * 1.7, -0.3);
        p.scale.setScalar(Math.sin(Math.min(1, u * 1.15) * PI) * (0.6 + u * 0.7) + 0.001);
      });
    stock(br, W, LINE, spot(-36, 4.5), 0.74, 0.44, 0.36);
    return s;
  }

  /* a round length of a curve in the x-y plane, from u0 to u1 */
  function limb(curve, size, u0, u1, from = { x: 0, y: 0 }) {
    const P = [],
      N = [],
      X = [],
      n = 24,
      m = 5,
      o = new T.Vector3(),
      t = new T.Vector3();
    for (let j = 0; j <= m; j++) {
      const u = u0 + ((u1 - u0) * j) / m,
        r = size(u);
      curve.getPoint(u, o);
      curve.getTangent(u, t);
      /* how fast it gets thinner tilts the light, so the joints do not show */
      const e = 0.01,
        k = (size(Math.min(1, u + e)) - size(Math.max(0, u - e))) / (2 * e * curve.getLength());
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2,
          c = Math.cos(a),
          z = Math.sin(a);
        P.push(o.x - from.x - t.y * c * r, o.y - from.y + t.x * c * r, z * r * 0.96);
        const v = new T.Vector3(-t.y * c - t.x * k, t.x * c - t.y * k, z).normalize();
        N.push(v.x, v.y, v.z);
        if (i < n && j < m) {
          const q = j * (n + 1) + i;
          X.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1);
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
    g.setIndex(X);
    return g;
  }

  /* dinosaur */
  function dino(q) {
    const L = [],
      LINE = "#2f6b3f",
      C = ["#8ed081", "#8ed081"],
      SP = "#ff9600",
      SK = "#a85400",
      head = [],
      tail = [];
    L.push(
      piece((g, w) => {
        M(cyl(3.05, 3.2, 0.22, 44), "#d8c3a0", "#7d5636", 0.05, w, 0, 0.04, 0);
        M(cyl(2.8, 2.8, 0.05, 44), "#e8d7b8", null, 0, w, 0, 0.16, 0);
      }),
    );
    for (const [x, z] of [
      [-1.15, -0.62],
      [1.05, -0.62],
      [-1.15, 0.62],
      [1.05, 0.62],
    ])
      L.push(
        piece((g) => {
          M(
            lathe(
              "dleg",
              [
                [0.001, 0],
                [0.5, 0.01],
                [0.6, 0.14],
                [0.5, 0.36],
                [0.45, 0.7],
                [0.56, 1.2],
                [0.66, 1.6],
              ],
              24,
            ),
            C[0],
            LINE,
            0.045,
            g,
            x,
            0.16,
            z,
          );
          M(ell(0.8, 0.88, 0.42), C[0], LINE, 0.045, g, x * 0.96, 2.02, z * 1.24);
          for (const a of [-0.5, 0, 0.5])
            M(
              ell(0.13, 0.12, 0.1),
              "#fffbe8",
              LINE,
              0.022,
              g,
              x + Math.sin(a + 0.35) * 0.56,
              0.28,
              z + Math.cos(a + 0.35) * 0.56,
            );
        }),
      );
    /* the body goes on in slices, like a loaf */
    const N = 9,
      bw = (u) => Math.sqrt(Math.max(0, 1 - u * u));
    for (let i = 0; i < N; i++)
      L.push(
        piece((g) => {
          const u0 = -1 + (2 * i) / N,
            u1 = u0 + 2 / N,
            P = [];
          for (let j = 0; j <= 4; j++)
            P.push([bw(u0 + ((u1 - u0) * j) / 4), u0 + ((u1 - u0) * j) / 4]);
          /* the cut end, tucked in so it leaves no ring behind */
          M(
            memo("dcut" + i, () =>
              new T.CircleGeometry(1, 32)
                .rotateY(PI / 2)
                .scale(1, 1.36, 1.24)
                .scale(1, 0.99, 0.99),
            ),
            "#b9e6a8",
            null,
            0,
            g,
            u1 * 2.15 - 0.01,
            2.55,
            0,
          ).scale.set(1, bw(u1) + 0.001, bw(u1) + 0.001);
          M(
            memo("dbod" + i, () =>
              new T.LatheGeometry(
                P.map((p) => new T.Vector2(...p)),
                32,
              )
                .rotateZ(-PI / 2)
                .scale(2.15, 1.36, 1.24),
            ),
            C[i % 2],
            LINE,
            0.045,
            g,
            0,
            2.55,
            0,
          );
        }),
      );
    L.push(
      piece((g) => {
        for (const [x, y, r] of [
          [-1, 3.0, 0.24],
          [-0.3, 3.25, 0.32],
          [0.55, 3.05, 0.27],
          [0.1, 2.6, 0.2],
          [-0.75, 2.45, 0.17],
        ]) {
          const z = 1.24 * Math.sqrt(Math.max(0, 1 - (x / 2.15) ** 2 - ((y - 2.55) / 1.36) ** 2));
          const m = M(ell(r, r, 0.05), "#62ad5c", null, 0, g, x, y, z);
          m.quaternion.setFromUnitVectors(
            new T.Vector3(0, 0, 1),
            new T.Vector3(x / 4.6, (y - 2.55) / 1.85, z / 1.54).normalize(),
          );
        }
      }),
    );
    /* one smooth neck, put up in five lengths */
    const NC = new T.CatmullRomCurve3(
        [
          [1.35, 2.75],
          [1.95, 3.6],
          [2.28, 4.55],
          [2.42, 5.5],
          [2.46, 6.6],
        ].map(([x, y]) => new T.Vector3(x, y, 0)),
      ),
      nr = (u) => 1.02 - 0.72 * u + 0.24 * u * u;
    for (let i = 0; i < 5; i++)
      L.push(
        piece((g) =>
          M(
            memo("dneck" + i, () => limb(NC, nr, i / 5, (i + 1) / 5)),
            C[0],
            LINE,
            0.045,
            g,
          ),
        ),
      );
    const hd = (f) =>
      piece((g) => {
        const h = G(g, 2.46, 6.45, 0);
        f(h);
        head.push(h);
        return [h];
      });
    L.push(
      hd((h) => {
        M(ell(0.86, 0.7, 0.72), C[0], LINE, 0.05, h, 0.2, 0.42, 0);
        M(ell(0.62, 0.44, 0.58), C[0], LINE, 0.05, h, 0.86, 0.2, 0);
        M(
          tube(
            [
              [0.42, 0.06, 0.56],
              [0.86, -0.06, 0.53],
              [1.3, 0.1, 0.36],
            ],
            0.03,
          ),
          LINE,
          null,
          0,
          h,
        );
        for (const z of [-1, 1]) M(ell(0.045, 0.06, 0.05), LINE, null, 0, h, 1.32, 0.38, z * 0.2);
        M(ell(0.16, 0.1, 0.05), "#ffbdd0", null, 0, h, 0.48, 0.2, 0.64);
      }),
      hd((h) => {
        for (const z of [-1, 1]) {
          M(ell(0.19, 0.23, 0.1), "#fff", LINE, 0.03, h, 0.36, 0.62, z * 0.62);
          M(ell(0.12, 0.16, 0.07), "#23402a", null, 0, h, 0.4, 0.61, z * 0.69);
          M(ell(0.045, 0.05, 0.03), "#fff", null, 0, h, 0.44, 0.68, z * 0.75);
        }
      }),
    );
    /* the tail is one smooth line too; its six lengths bend at their joints */
    const TC = new T.CatmullRomCurve3(
        [
          [-1.35, 2.58],
          [-2.1, 2.2],
          [-2.7, 1.6],
          [-3.25, 1.1],
          [-3.8, 0.84],
          [-4.3, 0.9],
        ].map(([x, y]) => new T.Vector3(x, y, 0)),
      ),
      tr = (u) => 0.9 * (1 - u) ** 1.15 + 0.1,
      sway = (t, u) => Math.sin(t * 1.3 - u * 3) * 0.6 * u * u;
    for (let i = 0; i < 6; i++)
      L.push(
        piece((g) => {
          const p0 = TC.getPoint(i / 6),
            p1 = TC.getPoint((i + 1) / 6),
            t = G(g, p0.x, p0.y, 0);
          M(
            memo("dtail" + i, () => limb(TC, tr, i / 6, (i + 1) / 6, p0)),
            C[0],
            LINE,
            0.045,
            t,
          );
          const e = tr((i + 1) / 6);
          if (!i) M(ell(0.985, 0.985, 0.95), C[0], null, 0, t);
          M(
            ell(e * 0.985, e * 0.985, e * 0.95),
            C[0],
            i == 5 ? LINE : null,
            0.045,
            t,
            p1.x - p0.x,
            p1.y - p0.y,
            0,
          );
          tail.push([t, i / 6, p0.x - p1.x]);
          return [t];
        }),
      );
    const plate = () =>
      flat(
        "dpl",
        [
          [-0.2, -0.1],
          [-0.4, 0.34],
          [0, 0.9],
          [0.4, 0.34],
          [0.2, -0.1],
        ],
        0.16,
        0.06,
      );
    [
      [1.86, 5.35, 0.6, 1.3],
      [1.6, 4.45, 0.76, 1.15],
      [1.12, 3.68, 0.92, 0.75],
      [0.32, 3.84, 1.12, 0.1],
      [-0.58, 3.78, 1.12, -0.16],
      [-1.42, 3.4, 0.98, -0.5],
      [-2.02, 3.08, 0.78, -0.62],
      [-2.54, 2.68, 0.6, -0.76],
      [-3.02, 2.1, 0.44, -0.78],
    ].forEach(([x, y, s, r], i) =>
      L.push(
        piece((g) =>
          M(
            plate(),
            i % 2 ? "#ffb23e" : SP,
            SK,
            0.045 / s,
            g,
            x,
            y,
            0,
            0,
            0,
            -r * -1,
          ).scale.setScalar(s),
        ),
      ),
    );
    const s = site(
      q.name,
      ["#5fae58", "#cdeec0", LINE],
      0,
      0,
      L,
      0,
      8.6,
      three(box(0.6, 0.36, 0.42, 0.12), C, LINE),
    );
    s.live = [];
    s.tick = () => {
      const t = now(),
        k = done(s) ? 1 : 0;
      head.forEach((h) => {
        h.rotation.z = Math.sin(t * 0.8) * 0.06 * k;
        h.rotation.y = Math.sin(t * 0.45) * 0.32 * k - 0.25 * k;
      });
      tail.forEach(([g, u, l]) => {
        const z = sway(t, u) * k;
        g.position.z = z;
        g.rotation.y = Math.atan2(sway(t, u + 1 / 6) * k - z, l);
      });
    };
    scaf(-1.9, -1.9, 4, 4, F);
    stock(box(0.6, 0.36, 0.42, 0.12), C, LINE, spot(-36, 5), 0.66, 0.36, 0.46);
    return s;
  }

  /* hot-air balloon */
  function balloon(q) {
    const L = [],
      LINE = "#7d4a63",
      up = [],
      H = 6.1,
      N = 12,
      pal2 = ["#00a2f2", "#ffffff", "#e97fb4", "#ffffff", "#ff9600", "#ffffff"],
      ln = ["#0072b5", "#9fb6c9", "#b9507f", "#9fb6c9", "#b05f00", "#9fb6c9"],
      /* how wide the balloon is, from the mouth (0) to the crown (1) */
      prof = (u) => [
        2.72 * Math.sin(Math.min(1, 0.16 + u * 0.84) ** 1.25 * PI) ** 0.78 * (u < 1 ? 1 : 0) +
          0.001,
        u * H,
      ],
      gore = (i, a, b) =>
        memo("blg" + [i, a, b], () => {
          const g = new T.CylinderGeometry(1, 1, 1, 6, 10, true, (i / N) * PI * 2, (PI * 2) / N),
            p = g.attributes.position;
          for (let j = 0; j < p.count; j++) {
            const [r, y] = prof(a + (b - a) * (p.getY(j) + 0.5)),
              x = p.getX(j),
              z = p.getZ(j),
              t = (((Math.atan2(x, z) / (PI * 2)) * N - i + N * 2) % N) - 0.5,
              puff = 1 + 0.045 * Math.cos(Math.max(-0.5, Math.min(0.5, t)) * PI);
            p.setXYZ(j, x * r * puff, y, z * r * puff);
          }
          g.computeVertexNormals();
          return g;
        });
    L.push(
      piece((g, w) => {
        M(cyl(2.3, 2.45, 0.2, 40), "#d8c3a0", "#7d5636", 0.05, w, 0, 0.05, 0);
        for (let i = 0; i < 4; i++)
          M(
            cone(0.12, 0.5),
            WOOD,
            WDK,
            0.025,
            w,
            Math.sin(i * PI * 0.5 + 0.8) * 2.05,
            0.36,
            Math.cos(i * PI * 0.5 + 0.8) * 2.05,
          );
      }),
    );
    /* the basket */
    L.push(moving(up, 0, (w) => M(box(1.7, 0.2, 1.7, 0.08), "#8a5a34", WDK, 0.045, w, 0, 0.34, 0)));
    for (let k = 0; k < 5; k++)
      L.push(
        moving(up, 0, (w) => {
          for (let r = 0; r < 4; r++) {
            const s = G(w, 0, 0.54 + k * 0.2, 0, (r * PI) / 2);
            for (let i = 0; i < 4; i++)
              M(
                box(0.44, 0.21, 0.13, 0.06),
                (i + k + r) % 2 ? "#d6a467" : "#c18c4f",
                "#7d5636",
                0.022,
                s,
                -0.6 + i * 0.4,
                0,
                0.78,
              );
          }
        }),
      );
    L.push(
      moving(up, 0, (w) => {
        for (let r = 0; r < 4; r++)
          M(
            cap(0.1, 1.6),
            "#8a5a34",
            WDK,
            0.035,
            G(w, 0, 1.56, 0, (r * PI) / 2),
            0,
            0,
            0.8,
            0,
            0,
            PI / 2,
          );
        for (const [x, z] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ]) {
          M(ell(0.2, 0.3, 0.2), "#e8d2ac", "#7d5636", 0.03, w, x * 0.98, 1.05, z * 0.98);
          M(cyl(0.07, 0.07, 0.14, 8), "#7d5636", null, 0, w, x * 0.98, 1.34, z * 0.98);
        }
      }),
    );
    L.push(
      moving(up, 0, (w) => {
        for (const [x, z] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ])
          M(
            tube(
              [
                [x * 0.76, 1.55, z * 0.76],
                [x * 0.66, 2.1, z * 0.66],
                [x * 0.72, 2.75, z * 0.72],
              ],
              0.035,
            ),
            "#7d5636",
            null,
            0,
            w,
          );
        M(box(1.1, 0.09, 0.1, 0.03), "#7d8d9b", "#36404a", 0.025, w, 0, 2.15, 0);
        M(cyl(0.2, 0.26, 0.42, 16), "#cfd6dc", "#36404a", 0.03, w, 0, 2.3, 0);
      }),
    );
    const fl = [];
    L.push(
      moving(up, 0, (w) => {
        const f = G(w, 0, 2.5, 0);
        M(
          lathe(
            "bfl",
            [
              [0.001, 0],
              [0.17, 0.14],
              [0.13, 0.36],
              [0.001, 0.75],
            ],
            12,
          ),
          "#ffb02e",
          "#e06a00",
          0.025,
          f,
        );
        M(ell(0.07, 0.16, 0.07), "#fff3b0", null, 0, f, 0, 0.18, 0.07);
        fl.push(f);
        return [f];
      }),
    );
    L.push(
      moving(up, 0, (w) =>
        M(
          memo("blr", () => new T.TorusGeometry(1.08, 0.09, 8, 36).rotateX(PI / 2)),
          "#8a5a34",
          WDK,
          0.03,
          w,
          0,
          2.9,
          0,
        ),
      ),
    );
    for (const [a, b] of [
      [0, 0.3],
      [0.3, 0.62],
      [0.62, 1],
    ])
      for (let i = 0; i < N; i += a ? 1 : 2)
        L.push(
          moving(up, 2.9, (w) => {
            for (const j of a ? [i] : [i, i + 1])
              M(gore(j, a, b), pal2[j % 6], ln[j % 6], 0.045, w);
          }),
        );
    L.push(
      moving(up, 0, (w) => {
        M(ell(0.42, 0.14, 0.42), "#ffc93f", "#a05a00", 0.04, w, 0, 2.9 + H - 0.02, 0);
        /* a string of little flags round the middle */
        M(
          memo("bstr", () =>
            new T.TorusGeometry(prof(0.3)[0] + 0.16, 0.022, 5, 48).rotateX(PI / 2),
          ),
          LINE,
          null,
          0,
          w,
          0,
          2.9 + H * 0.3,
          0,
        );
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * PI * 2,
            [r] = prof(0.3);
          M(
            flat(
              "bflag",
              [
                [-0.2, 0],
                [0.2, 0],
                [0, -0.36],
              ],
              0.03,
              0,
            ),
            i % 2 ? "#ffd23f" : "#fff",
            LINE,
            0.022,
            w,
            Math.sin(a) * (r + 0.16),
            2.9 + H * 0.3,
            Math.cos(a) * (r + 0.16),
            0,
            a,
          );
        }
      }),
    );
    L.push(
      moving(up, 0, (w) => {
        for (let i = 0; i < 4; i++) {
          const a = i * PI * 0.5 + 0.8 - F;
          M(
            tube(
              [
                [Math.sin(a) * 0.9, 1.5, Math.cos(a) * 0.9],
                [Math.sin(a) * 1.5, 0.8, Math.cos(a) * 1.5],
                [Math.sin(a) * 2.05, 0.3, Math.cos(a) * 2.05],
              ],
              0.03,
            ),
            "#c99a6b",
            null,
            0,
            w,
          );
        }
      }),
    );
    const s = site(
      q.name,
      ["#e97fb4", "#ffc3da", LINE],
      0,
      0,
      L,
      0,
      10.4,
      three(box(0.44, 0.24, 0.3, 0.08), ["#d6a467", "#c18c4f", "#d6a467"], "#7d5636"),
    );
    s.live = [];
    s.halo = [[s.root, 0, 3.4, 0, 4.6]];
    const base = up.map((w) => w.position.y);
    s.tick = () => {
      const t = now(),
        k = done(s) ? 1 : 0;
      up.forEach((w, i) => {
        w.position.y = base[i] + (0.1 + Math.sin(t * 0.9) * 0.1) * k;
        w.rotation.x = Math.sin(t * 0.7) * 0.012 * k;
      });
      fl.forEach((f) => f.scale.set(1, 0.85 + 0.3 * Math.abs(Math.sin(t * 7)), 1));
    };
    scaf(-1.95, -1.95, 3.6, 6.1, F);
    stock(
      box(0.44, 0.24, 0.3, 0.08),
      ["#d6a467", "#c18c4f"],
      "#7d5636",
      spot(-36, 4.2),
      0.5,
      0.24,
      0.34,
    );
    return s;
  }

  function carousel(q) {
    const L = [],
      LINE = "#a05a00",
      spin = [],
      ride = [],
      N = 8,
      C = ["#00a2f2", "#e97fb4", "#ff9600"],
      CK = ["#0072b5", "#b9507f", "#b05f00"],
      slice = (r, h, n, k) =>
        memo("sl" + [r, h, n, k], () => {
          const s = new T.Shape();
          s.moveTo(0, 0);
          s.absarc(0, 0, r, 0, (PI * 2) / n, false);
          s.lineTo(0, 0);
          return new T.ExtrudeGeometry(s, {
            depth: h,
            bevelEnabled: false,
            curveSegments: 5,
          }).rotateX(-PI / 2);
        });
    L.push(
      piece((_, w) => (M(cyl(3.05, 3.15, 0.2, 48), "#cfd6dc", "#5b6570", 0.05, w, 0, 0.04, 0), 0)),
    );
    for (let i = 0; i < 8; i += 2)
      L.push(
        [0, 1].map((j) => ({
          g: slice(2.8, 0.26, 8, 0),
          c: (i + j) % 2 ? "#ffe2b8" : "#fff4e0",
          p: [0, 0.18, 0],
          r: [0, ((i + j) * PI) / 4, 0],
        })),
      );
    L.push(
      piece((_, w) => {
        M(cyl(2.84, 2.84, 0.12, 48), "#e97fb4", "#b9507f", 0.04, w, 0, 0.26, 0);
        for (let i = 0; i < 20; i++)
          M(
            ell(0.07, 0.07, 0.07),
            "#ffd23f",
            null,
            0,
            w,
            Math.sin((i / 20) * PI * 2) * 2.86,
            0.26,
            Math.cos((i / 20) * PI * 2) * 2.86,
          );
      }),
    );
    for (let k = 0; k < 4; k++)
      L.push(
        moving(spin, 0, (w) => {
          M(
            cyl(0.72, 0.72, 0.86, 8),
            k % 2 ? "#fff" : "#ffd3e4",
            "#b9507f",
            0.04,
            w,
            0,
            0.88 + k * 0.87,
            0,
          );
          for (let i = 0; i < 8; i++)
            M(
              box(0.3, 0.6, 0.05, 0.05),
              k % 2 ? "#cdeeff" : "#fff",
              null,
              0,
              w,
              Math.sin((i + 0.5) * (PI / 4)) * 0.68,
              0.88 + k * 0.87,
              Math.cos((i + 0.5) * (PI / 4)) * 0.68,
              0,
              (i + 0.5) * (PI / 4),
            );
          M(cyl(0.78, 0.78, 0.08, 24), "#ffc93f", LINE, 0.02, w, 0, 1.32 + k * 0.87, 0);
        }),
      );
    const poles = (from) =>
      moving(spin, 0, (w) => {
        for (const i of from) {
          const a = (i / N) * PI * 2;
          M(
            cyl(0.055, 0.055, 3.6, 10),
            "#ffc93f",
            LINE,
            0.022,
            w,
            Math.sin(a) * 2.05,
            2.2,
            Math.cos(a) * 2.05,
          );
        }
      });
    L.push(poles([0, 2, 4, 6]), poles([1, 3, 5, 7]));
    /* cows, cats and ducks to ride on */
    for (let i = 0; i < N; i++)
      L.push(
        moving(spin, 0, (w) => {
          const a = (i / N) * PI * 2,
            k = i % 3,
            r = G(w, Math.sin(a) * 2.05, 1.5, Math.cos(a) * 2.05, a + PI / 2),
            o = CK[k];
          M(ell(0.32, 0.33, 0.5), "#fff", C[k], 0.035, r);
          M(ell(0.3, 0.28, 0.28), "#fff", C[k], 0.035, r, 0, 0.42, 0.5);
          M(box(0.5, 0.09, 0.4, 0.05), C[k], o, 0.025, r, 0, 0.3, -0.05);
          for (const x of [-1, 1]) {
            M(ell(0.035, 0.05, 0.03), o, null, 0, r, x * 0.13, 0.5, 0.75);
            if (k == 2) M(ell(0.07, 0.2, 0.27), "#ffe3bd", C[k], 0.025, r, x * 0.33, 0.02, -0.05);
            else
              for (const z of [-0.28, 0.28])
                M(cap(0.075, 0.22), "#fff", C[k], 0.028, r, x * 0.17, -0.34, z, z * -1.2);
            if (k == 0)
              M(
                taper(
                  [
                    [x * 0.12, 0.66, 0.48],
                    [x * 0.22, 0.78, 0.48],
                    [x * 0.2, 0.92, 0.5],
                  ],
                  0.055,
                  0.02,
                  1,
                  6,
                  8,
                ),
                "#bfe6ff",
                C[k],
                0.02,
                r,
              );
            if (k == 1)
              M(
                cone(0.1, 0.24, 0.6),
                "#fff",
                C[k],
                0.026,
                r,
                x * 0.17,
                0.72,
                0.48,
                0,
                0,
                -x * 0.35,
              );
          }
          if (k == 0) M(ell(0.2, 0.13, 0.1), "#bfe6ff", C[k], 0.025, r, 0, 0.34, 0.74);
          if (k == 2) M(cone(0.09, 0.22), "#ff9600", o, 0.02, r, 0, 0.42, 0.86, PI / 2);
          M(
            tube(
              [
                [0, 0.1, -0.46],
                [0, 0.2, -0.62],
                [0, 0.42, -0.62],
              ],
              0.045,
            ),
            k == 2 ? "#ffe3bd" : "#fff",
            C[k],
            0.024,
            r,
          );
          ride.push([r, i]);
          return [r];
        }),
      );
    const Y = 4.0;
    L.push(
      moving(spin, 0, (w) => {
        M(cyl(2.75, 2.75, 0.16, 44), "#fff4e0", LINE, 0.04, w, 0, Y + 0.06, 0);
        rafters(w, Y + 0.14, 2.5, 1.4, 4);
        for (let i = 0; i < 16; i++)
          M(
            ell(0.09, 0.09, 0.09),
            glow,
            LINE,
            0.02,
            w,
            Math.sin(((i + 0.5) / 16) * PI * 2) * 2.5,
            Y - 0.07,
            Math.cos(((i + 0.5) / 16) * PI * 2) * 2.5,
          );
      }),
    );
    const M2 = 16;
    for (let i = 0; i < M2; i += 2)
      L.push(
        moving(spin, 0, (w) => {
          for (const j of [i, i + 1]) {
            const a0 = (j / M2) * PI * 2;
            M(
              memo("rf" + j, () => {
                const g = new T.CylinderGeometry(0.14, 3.02, 1.75, 4, 6, true, a0, (PI * 2) / M2),
                  p = g.attributes.position;
                for (let n = 0; n < p.count; n++) {
                  const v = (p.getY(n) + 0.875) / 1.75,
                    k = 1 - 0.2 * Math.sin(v * PI);
                  p.setX(n, p.getX(n) * k);
                  p.setZ(n, p.getZ(n) * k);
                }
                g.computeVertexNormals();
                return g;
              }),
              j % 2 ? "#fff" : C[(j >> 1) % 3],
              j % 2 ? "#c9a877" : CK[(j >> 1) % 3],
              0.04,
              w,
              0,
              Y + 1.02,
              0,
            );
            /* the scalloped edge */
            const a = a0 + PI / M2;
            M(
              memo("scl", () =>
                new T.CylinderGeometry(0.58, 0.58, 0.08, 16, 1, false, 0, PI)
                  .rotateX(PI / 2)
                  .rotateZ(PI),
              ),
              j % 2 ? C[(j >> 1) % 3] : "#fff",
              j % 2 ? CK[(j >> 1) % 3] : "#c9a877",
              0.03,
              w,
              Math.sin(a) * 2.95,
              Y + 0.13,
              Math.cos(a) * 2.95,
              0,
              a,
              PI / 2,
              "YXZ",
            ).rotation.order = "YXZ";
          }
        }),
      );
    L.push(
      moving(spin, 0, (w) => {
        M(
          lathe(
            "crn",
            [
              [0.3, 0],
              [0.34, 0.12],
              [0.16, 0.3],
              [0.2, 0.42],
              [0.001, 0.62],
            ],
            18,
          ),
          "#ffc93f",
          LINE,
          0.035,
          w,
          0,
          Y + 1.8,
          0,
        );
        M(cyl(0.025, 0.025, 0.8, 6), LINE, null, 0, w, 0, Y + 2.7, 0);
        M(
          flat(
            "crf",
            [
              [0, 0],
              [0.7, 0.14],
              [0, 0.32],
            ],
            0.03,
            0,
          ),
          "#e97fb4",
          "#b9507f",
          0.025,
          w,
          0.02,
          Y + 2.75,
          0,
        );
      }),
    );
    const s = site(
      q.name,
      ["#e97fb4", "#ffc3da", LINE],
      0,
      0,
      L,
      0,
      8,
      three(box(0.6, 0.26, 0.36, 0.07), ["#fff4e0", "#ffd3e4", "#ffe2b8"], LINE),
    );
    s.live = [];
    s.halo = [[s.root, 0, Y - 0.2, 0, 6.4]];
    s.tick = () => {
      const t = now(),
        k = done(s);
      spin.forEach((w) => (w.rotation.y = F + (k ? -t * 0.32 : 0)));
      ride.forEach(([r, i]) => (r.position.y = 1.5 + Math.sin(t * 1.6 + i * 2.1) * (k ? 0.24 : 0)));
    };
    stock(
      box(0.6, 0.26, 0.36, 0.07),
      ["#fff4e0", "#ffd3e4", "#ffe2b8"],
      LINE,
      spot(-36, 4.8),
      0.66,
      0.26,
      0.4,
    );
    return s;
  }

  /* steam train */
  function train(q) {
    const L = [],
      LINE = "#8c2f22",
      R1 = "#e9564a",
      BKK = "#46505a",
      BK = "#2b3138",
      Y1 = "#ffc93f",
      YK = "#a05a00",
      wh = [];
    L.push(
      piece((g) => {
        /* a bed of gravel, or the track would hover over the grass */
        M(box(7.75, 0.18, 2.95, 0.08), "#cfc3ae", "#7d7060", 0.035, g, 0, 0, 0);
        for (let i = 0; i < 34; i++) {
          const x = -3.75 + ((i * 0.618) % 1) * 7.5,
            z = [-1.38, 1.38, -0.35, 0.35][i % 4] + ((i * 0.37) % 1) * 0.14 - 0.07,
            r = 0.09 + (i % 3) * 0.025;
          M(ell(r, r * 0.7, r), ["#bdb09a", "#e2d8c5", "#a99d8a"][i % 3], null, 0, g, x, 0.09, z);
        }
        for (let i = 0; i < 9; i++)
          M(
            box(0.36, 0.16, 2.5, 0.04),
            i % 2 ? "#8a5a34" : "#9b6a40",
            WDK,
            0.032,
            g,
            -3.3 + i * 0.83,
            0.1,
            0,
          );
      }),
      piece((g) => {
        for (const z of [-0.78, 0.78])
          M(box(7.3, 0.14, 0.14, 0.03), "#aeb9c2", BK, 0.028, g, 0, 0.25, z);
      }),
    );
    const wheelG = (r) =>
      memo("tw" + r, () => {
        const g = new T.TorusGeometry(r - 0.09, 0.09, 8, 28);
        return g;
      });
    const wheel = (x, r) =>
      piece((g) => {
        const out = [];
        for (const z of [-0.78, 0.78]) {
          const w = G(g, x, 0.32 + r, z);
          M(wheelG(r), R1, LINE, 0.03, w);
          M(
            cyl(r - 0.12, r - 0.12, 0.07, 24),
            "#5a2320",
            null,
            0,
            w,
            0,
            0,
            -Math.sign(z) * 0.05,
            PI / 2,
          );
          for (let i = 0; i < 4; i++)
            M(box(0.08, r * 1.8, 0.09, 0.02), R1, null, 0, w, 0, 0, 0, 0, 0, (i * PI) / 4);
          M(cyl(0.13, 0.13, 0.22, 14), Y1, YK, 0.025, w, 0, 0, 0, PI / 2);
          wh.push([w, r]);
          out.push(w);
        }
        return out;
      });
    L.push(piece((g) => M(box(5.2, 0.34, 1.3, 0.08), BKK, BK, 0.045, g, -0.1, 1.05, 0)));
    L.push(wheel(-1.75, 0.68), wheel(-0.2, 0.68), wheel(1.15, 0.46), wheel(2.15, 0.46));
    /* the boiler, ring by ring */
    for (let i = 0; i < 6; i++)
      L.push(
        piece((g) => {
          M(
            cyl(0.86, 0.86, 0.5, 30),
            i % 2 ? "#3f8fd0" : "#4a9bdc",
            "#1f5a8c",
            0.04,
            g,
            -0.45 + i * 0.5,
            2.02,
            0,
            0,
            0,
            PI / 2,
          );
          if (i % 2 == 0)
            M(cyl(0.9, 0.9, 0.1, 30), Y1, YK, 0.022, g, -0.45 + i * 0.5, 2.02, 0, 0, 0, PI / 2);
        }),
      );
    L.push(
      piece((g) => {
        M(cyl(0.94, 0.94, 0.3, 30), BKK, BK, 0.045, g, 2.45, 2.02, 0, 0, 0, PI / 2);
        M(cyl(0.72, 0.78, 0.12, 30), "#5f6c78", BK, 0.03, g, 2.66, 2.02, 0, 0, 0, PI / 2);
        /* it smiles */
        for (const z of [-0.27, 0.27]) M(ell(0.05, 0.13, 0.1), "#fff", null, 0, g, 2.73, 2.2, z);
        M(
          tube(
            [
              [2.73, 1.86, -0.28],
              [2.75, 1.74, 0],
              [2.73, 1.86, 0.28],
            ],
            0.035,
          ),
          "#fff",
          null,
          0,
          g,
        );
      }),
      piece((g) => {
        /* the cowcatcher, of course */
        for (let i = -3; i < 4; i++) {
          const v = 1 - Math.abs(i) / 5;
          M(
            tube(
              [
                [2.5, 1.05, i * 0.26],
                [2.9 + v * 0.32, 0.42, i * 0.26],
              ],
              0.065,
            ),
            Y1,
            YK,
            0.024,
            g,
          );
        }
        M(box(0.16, 0.18, 1.8, 0.05), R1, LINE, 0.03, g, 2.5, 1.06, 0);
      }),
      piece((g) => {
        M(cyl(0.26, 0.3, 0.7, 20), BKK, BK, 0.04, g, 1.85, 3.1, 0);
        M(
          lathe(
            "stack",
            [
              [0.28, 0],
              [0.5, 0.42],
              [0.52, 0.56],
              [0.36, 0.62],
              [0.001, 0.5],
            ],
            22,
          ),
          R1,
          LINE,
          0.04,
          g,
          1.85,
          3.36,
          0,
        );
        M(cyl(0.3, 0.3, 0.1, 20), Y1, YK, 0.022, g, 1.85, 3.36, 0);
      }),
      piece((g) => {
        M(
          lathe(
            "sdome",
            [
              [0.36, 0],
              [0.36, 0.2],
              [0.26, 0.42],
              [0.001, 0.5],
            ],
            20,
          ),
          Y1,
          YK,
          0.035,
          g,
          0.85,
          2.82,
          0,
        );
        M(
          lathe(
            "bellp",
            [
              [0.001, 0.36],
              [0.12, 0.33],
              [0.17, 0.1],
              [0.25, 0],
              [0.001, 0.02],
            ],
            16,
          ),
          Y1,
          YK,
          0.028,
          g,
          0.1,
          2.98,
          0,
        );
        M(cyl(0.03, 0.03, 0.4, 6), BKK, null, 0, g, 0.1, 3.18, 0);
      }),
    );
    for (let k = 0; k < 4; k++)
      L.push(
        piece((g) => {
          M(
            box(1.62, 0.42, 1.72, 0.05),
            k == 3 ? "#f3796e" : R1,
            LINE,
            0.04,
            g,
            -1.62,
            1.42 + k * 0.42,
            0,
          );
          if (k == 2)
            for (const z of [-0.88, 0.88])
              M(box(1.1, 0.1, 0.06, 0.02), Y1, null, 0, g, -1.62, 2.2, z);
        }),
      );
    L.push(
      piece((g) => {
        for (const [x, z] of [
          [-2.32, -0.76],
          [-0.92, -0.76],
          [-2.32, 0.76],
          [-0.92, 0.76],
        ])
          M(box(0.18, 0.86, 0.18, 0.04), R1, LINE, 0.032, g, x, 3.25, z);
        M(box(1.3, 0.72, 1.44, 0.04), glow, null, 0, g, -1.62, 3.2, 0);
      }),
      piece((g) => {
        M(box(2.05, 0.14, 2.05, 0.06), "#1f5a8c", "#123a5c", 0.04, g, -1.62, 3.72, 0);
        M(
          memo("cabt", () =>
            new T.CylinderGeometry(1.1, 1.1, 2, 20, 1, false, -PI / 2, PI)
              .rotateX(-PI / 2)
              .rotateY(PI / 2)
              .scale(1, 0.36, 0.9),
          ),
          "#3f8fd0",
          "#1f5a8c",
          0.04,
          g,
          -1.62,
          3.78,
          0,
        );
      }),
      piece((g) => {
        /* side rod */
        M(box(1.75, 0.13, 0.09, 0.04), "#cfd6dc", BK, 0.026, g, -0.98, 0.84, 0.96);
        for (const x of [-1.75, -0.2])
          M(cyl(0.1, 0.1, 0.12, 12), Y1, YK, 0.02, g, x, 0.84, 1.0, PI / 2);
        M(box(0.72, 0.4, 0.34, 0.08), "#4a9bdc", "#1f5a8c", 0.035, g, 1.65, 1.1, 0.92);
      }),
    );
    /* the coal wagon */
    L.push(
      piece((g) => {
        M(box(1.5, 0.95, 1.5, 0.08), "#4a9bdc", "#1f5a8c", 0.045, g, -3.42, 1.45, 0);
        M(box(1.56, 0.12, 1.56, 0.04), Y1, YK, 0.025, g, -3.42, 1.9, 0);
        M(cyl(0.05, 0.05, 0.5, 8), BKK, null, 0, g, -2.6, 1.05, 0, 0, 0, PI / 2);
      }),
      piece((g) => {
        for (let i = 0; i < 11; i++)
          M(
            memo("coal" + (i % 3), () => new T.DodecahedronGeometry(0.27 + (i % 3) * 0.03, 0)),
            i % 2 ? "#3b434c" : "#4c5661",
            "#1d2126",
            0.025,
            g,
            -3.42 + ((i % 4) - 1.5) * 0.36,
            1.98 + (i > 7 ? 0.22 : 0),
            ((i >> 2) - 1) * 0.42 + (i > 7 ? -0.35 : 0),
            i,
            i * 2,
          );
      }),
      wheel(-3.75, 0.38),
      wheel(-3.05, 0.38),
    );
    const puff = [];
    L.push(
      piece((g) => {
        lamp(g, 2.35, 3.05, 0, 1, YK);
        for (let i = 0; i < 4; i++) {
          const p = G(g, 1.85, 4, 0);
          M(ell(0.32, 0.29, 0.32), "#ffffff", null, 0, p);
          M(ell(0.22, 0.2, 0.22), "#ffffff", null, 0, p, 0.24, 0.08, 0.08);
          puff.push(p);
        }
        return puff;
      }),
    );
    const s = site(
      q.name,
      ["#e9564a", "#ffc7bf", LINE],
      0,
      0,
      L,
      0,
      6.6,
      three(box(0.62, 0.34, 0.4, 0.07), [R1, "#4a9bdc", Y1], BK),
    );
    s.root.rotation.y = -0.2;
    s.live = [];
    s.halo = [[s.root, -1.1, 3.2, 1.1, 3]];
    s.tick = () => {
      const t = now(),
        k = done(s);
      puff.forEach((p, i) => {
        const u = (t * 0.3 + i / 4) % 1;
        p.visible = k;
        p.position.set(1.85 - u * 1.5, 4 + u * 2, 0);
        p.scale.setScalar(Math.sin(Math.min(1, u * 1.1) * PI) * (0.5 + u) + 0.001);
      });
    };
    stock(box(0.62, 0.34, 0.4, 0.07), [R1, "#4a9bdc", Y1], BK, spot(-36, 5.1), 0.68, 0.34, 0.44);
    return s;
  }

  function pyramid(q) {
    const L = [],
      LINE = "#a8763a",
      A = 0.62,
      bl = box(A, 0.56, A, 0.07),
      C = ["#f6d999", "#efcd86", "#fae3ae", "#e8c078"],
      N = 9;
    L.push(
      piece(
        (_, w) => (
          M(cyl(3.9, 4.05, 0.16, 4).clone(), "#eed6a2", LINE, 0.05, w, 0, 0.02, 0, 0, PI / 2),
          0
        ),
      ),
    );
    for (let k = 0; k < N; k++) {
      const n = N - k,
        y = 0.38 + k * 0.56,
        o = ((n - 1) * A) / 2,
        S = [[], []];
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          if (i && j && i < n - 1 && j < n - 1) continue;
          const x = i * A - o,
            z = j * A - o;
          if (k < 2 && j == n - 1 && Math.abs(x) < A * 0.8) continue;
          S[j == n - 1 || i == n - 1 ? 0 : 1].push({
            g: bl,
            c: pick1(C, i * 3 + j * 5 + k),
            p: at(x, y, z),
            r: [0, F, 0],
          });
        }
      if (n > 2)
        S[1].push({
          g: memo("pyc" + n, () => new T.BoxGeometry((n - 2) * A, 0.56, (n - 2) * A)),
          c: "#d9ae66",
          p: at(0, y, 0),
          r: [0, F, 0],
        });
      if (n > 3) L.push(S[1], S[0].slice(0, S[0].length >> 1), S[0].slice(S[0].length >> 1));
      else L.push([...S[1], ...S[0]]);
      if (k == 2)
        L.push(
          piece((g) => {
            /* the way in */
            const z = 2.5;
            M(box(1.1, 1.1, 0.4, 0.05), "#5b3d22", null, 0, g, 0, 0.65, z - 0.4);
            for (const x of [-1, 1])
              M(box(0.4, 1.3, 0.66, 0.05), "#fae3ae", LINE, 0.04, g, x * 0.72, 0.72, z);
            M(box(2.1, 0.36, 0.8, 0.06), "#fae3ae", LINE, 0.04, g, 0, 1.52, z);
            M(cyl(0.24, 0.24, 0.1, 20), "#ffc93f", "#a05a00", 0.025, g, 0, 1.54, z + 0.4, PI / 2);
            for (const x of [-1, 1])
              M(
                taper(
                  [
                    [x * 0.22, 1.54, z + 0.42],
                    [x * 0.5, 1.62, z + 0.42],
                    [x * 0.78, 1.52, z + 0.42],
                  ],
                  0.1,
                  0.03,
                  1,
                  8,
                  8,
                ),
                "#3fb6d8",
                "#1f6c88",
                0.02,
                g,
              );
          }),
        );
    }
    L.push(
      piece((g) => {
        [0, 1].map((k) =>
          M(
            /* a lit pair of sides and a shaded pair */
            memo("cap4" + k, () => {
              const c = new T.ConeGeometry(0.74, 1.05, 4, 1, true).rotateY(PI / 4).toNonIndexed(),
                P = c.attributes.position.array,
                n = P.length / 4,
                g = new T.BufferGeometry();
              g.setAttribute(
                "position",
                new T.Float32BufferAttribute(
                  [...P.slice(k * n, (k + 1) * n), ...P.slice((k + 2) * n, (k + 3) * n)],
                  3,
                ),
              );
              g.computeVertexNormals();
              return g;
            }),
            k ? "#f2ac1f" : "#ffdc55",
            "#a05a00",
            0.045,
            g,
            0,
            0.1 + N * 0.56 + 0.5,
            0,
          ),
        );
      }),
    );
    const fire = [];
    for (const x of [-1, 1])
      L.push(
        piece((g) => {
          /* a stone cat on each side, and a torch */
          const c = G(g, x * 1.75, 0.1, 3);
          M(box(0.86, 0.34, 1.2, 0.06), "#fae3ae", LINE, 0.035, c, 0, 0.16, 0);
          M(ell(0.32, 0.44, 0.36), "#f6d999", LINE, 0.035, c, 0, 0.72, -0.12);
          for (const u of [-0.15, 0.15])
            M(cap(0.09, 0.42), "#f6d999", LINE, 0.028, c, u, 0.56, 0.2);
          M(ell(0.33, 0.29, 0.29), "#f6d999", LINE, 0.035, c, 0, 1.3, 0.04);
          for (const u of [-1, 1]) {
            M(cone(0.12, 0.32, 0.55), "#f6d999", LINE, 0.028, c, u * 0.2, 1.62, 0, 0, 0, -u * 0.25);
            M(ell(0.045, 0.06, 0.03), "#7a4f1e", null, 0, c, u * 0.12, 1.34, 0.31);
          }
          M(cyl(0.34, 0.34, 0.12, 20), "#3fb6d8", "#1f6c88", 0.025, c, 0, 1.02, 0);
          const t = G(g, x * 2.55, 0.1, 2.3);
          M(cyl(0.09, 0.12, 1.3, 10), "#8a5a34", WDK, 0.03, t, 0, 0.65, 0);
          M(cyl(0.22, 0.12, 0.26, 12), "#ffc93f", "#a05a00", 0.028, t, 0, 1.36, 0);
          const f = G(t, 0, 1.45, 0);
          M(
            lathe(
              "tfl",
              [
                [0.001, 0],
                [0.17, 0.12],
                [0.13, 0.32],
                [0.001, 0.62],
              ],
              12,
            ),
            "#ff9d2e",
            "#d85a00",
            0.025,
            f,
          );
          M(ell(0.07, 0.13, 0.07), "#ffe58a", null, 0, f, 0, 0.16, 0.08);
          fire.push(f);
          return [f];
        }),
      );
    const s = site(q.name, ["#e0a53c", "#ffe3a6", LINE], 0, 0, L, 0, 7, three(bl, C, LINE));
    s.root.rotation.y = -0.45;
    s.live = [];
    s.halo = [
      [s.root, 3.4, 1.7, -0.2, 2.6],
      [s.root, -0.2, 1.7, 3.4, 2.6],
    ];
    s.tick = () =>
      fire.forEach((f, i) => f.scale.set(1, 0.88 + 0.22 * Math.sin(now() * 8 + i * 2), 1));
    stock(bl, C, LINE, spot(-36, 5.2), 0.66, 0.56, 0.66);
    return s;
  }
  return { clock, observatory, mushroom, dino, balloon, carousel, train, pyramid };
}
