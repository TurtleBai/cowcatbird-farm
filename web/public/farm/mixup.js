import { works } from "./works.js";

/* The big one, for the island where every chat without a project goes: one crooked house with a bit
   of all the other buildings in it. Made the same way as the ones in models.js. */
export function mixup(K) {
  const {
      T,
      M,
      G,
      box,
      ell,
      cyl,
      cone,
      tube,
      memo,
      site,
      pick1,
      glow,
      now,
      PI,
      at,
      piece,
      lathe,
      tor,
      flat,
      bent,
      three,
      stock,
      WOOD,
      WDK,
      PLANK,
      lamp,
    } = K,
    STONE = ["#efe4d2", "#e3d5bf", "#f6eddd", "#d9c9b1"],
    LINE = "#6f5a48",
    /* a storey that leans a little */
    storey = (g, x, y, z, lean, turn = 0) => {
      const w = G(g, x, y, z, turn);
      w.rotation.z = lean;
      return w;
    },
    pane = (p, x, y, z, w, h, frame, line) => {
      M(box(w + 0.2, h + 0.2, 0.14, 0.05), frame, line, 0.03, p, x, y, z);
      M(box(w, h, 0.14, 0.03), glow, null, 0, p, x, y, z + 0.03);
      M(box(0.05, h, 0.16, 0.01), frame, null, 0, p, x, y, z + 0.04);
      M(box(w, 0.05, 0.16, 0.01), frame, null, 0, p, x, y, z + 0.04);
    },
    porthole = (p, x, y, z, r, frame, line) => {
      M(tor(r, 0.09, 26), frame, line, 0.03, p, x, y, z);
      M(ell(r, r, 0.06), glow, null, 0, p, x, y, z);
      M(box(r * 1.9, 0.05, 0.05, 0.01), frame, null, 0, p, x, y, z + 0.05);
      M(box(0.05, r * 1.9, 0.05, 0.01), frame, null, 0, p, x, y, z + 0.05);
    };

  const yard = works(K);

  return function (q) {
    const L = [],
      stone = box(0.76, 0.5, 0.5, 0.08),
      W = 3.05,
      Z0 = -2.7,
      Z1 = 2.1,
      ZM = (Z0 + Z1) / 2;
    /* the crane comes first and never leaves */
    const crane = yard.crane({
      x: 3.95,
      z: -0.5,
      h: 11.2,
      a: [4.37, 1.42, 1.93],
      b: [1.32, 3.6, 2.06],
      stone,
      color: STONE[0],
      line: LINE,
    });
    L.push(crane.mast);
    /* a castle at the bottom */
    L.push(
      piece((g) => {
        M(box(6.9, 0.26, 5.6, 0.1), "#cfc4b4", LINE, 0.05, g, 0, 0.06, ZM);
        for (let i = 0; i < 2; i++)
          M(
            box(1.9 + i * 0.3, 0.14, 0.4, 0.04),
            "#efe4d2",
            LINE,
            0.03,
            g,
            0,
            0.2 - i * 0.12,
            Z1 + 0.5 + i * 0.3,
          );
      }),
    );
    for (let k = 0; k < 5; k++) {
      const y = 0.44 + k * 0.5,
        off = k % 2 ? 0.19 : -0.19,
        front = [],
        rest = [];
      for (let i = 0; i < 8; i++) {
        const x = -2.67 + i * 0.763;
        if (k > 3 || Math.abs(x) > 0.8)
          front.push({
            g: stone,
            c: pick1(STONE, i + k * 3),
            p: at(x + off * 0.4, y, Z1 - 0.25),
            r: [0, PI / 4, 0],
          });
        rest.push({
          g: stone,
          c: pick1(STONE, i * 2 + k),
          p: at(x - off * 0.4, y, Z0 + 0.25),
          r: [0, PI / 4, 0],
        });
      }
      for (const s of [-1, 1])
        for (let i = 0; i < 5; i++)
          rest.push({
            g: stone,
            c: pick1(STONE, i + k * 5 + s),
            p: at(s * (W - 0.25), y, ZM - 1.56 + i * 0.78 + off),
            r: [0, -PI / 4, 0],
          });
      rest.push({
        g: memo("mxin", () => new T.BoxGeometry(5.3, 0.5, 4)),
        c: "#8d7a66",
        p: at(0, y, ZM),
        r: [0, PI / 4, 0],
      });
      L.push(rest, front);
      if (k == 3)
        L.push(
          piece((g) => {
            const d = G(g, 0, 0.18, Z1 - 0.12),
              arch = (r, h) => [
                [r, 0],
                ...[...Array(13)].map((_, i) => [
                  Math.cos((i * PI) / 12) * r,
                  h + Math.sin((i * PI) / 12) * r,
                ]),
                [-r, 0],
              ];
            M(flat("mxd0", arch(0.98, 1.05), 0.5), "#cdbba2", LINE, 0.045, d);
            M(flat("mxd1", arch(0.76, 1.05), 0.64, 0), "#5e3b22", null, 0, d);
            for (const s of [-1, 1]) {
              for (const i of [0, 1])
                M(
                  box(0.32, 1.42 - i * 0.28, 0.1, 0.03),
                  i ? "#b4743c" : "#c4854a",
                  null,
                  0,
                  d,
                  s * (0.19 + i * 0.34),
                  0.74 - i * 0.13,
                  0.32,
                );
              M(ell(0.06, 0.06, 0.06), "#ffd23f", "#a05a00", 0.02, d, s * 0.1, 0.78, 0.38);
              lamp(d, s * 1.24, 1.42, 0.42, 1);
            }
          }),
        );
    }
    L.push(
      piece((g) => {
        porthole(g, 2.4, 1.35, Z1 + 0.06, 0.4, "#fff", "#8a7a68");
      }),
    );
    /* this corner is still being worked on */
    L.push(
      piece((g) => {
        for (const [x, y] of [
          [1.72, 0.72],
          [2.02, 0.94],
          [2.86, 2.1],
          [2.56, 2.32],
          [2.92, 0.7],
        ])
          M(box(0.36, 0.17, 0.08, 0.03), "#d98a63", "#a8623f", 0.014, g, x, y, Z1 + 0.02);
        yard.scaffold(g, 2.4, Z1 + 0.68, 1.55, 0.56, 0.02, 4.5, [1.7, 3.3]);
        /* a bucket and a few planks left on it */
        M(cyl(0.17, 0.14, 0.28, 16), "#4a9bdc", "#1f5a8c", 0.022, g, 2.9, 3.49, Z1 + 0.86);
        for (let i = 0; i < 3; i++)
          M(
            box(0.8, 0.07, 0.17, 0.02),
            PLANK,
            WDK,
            0.018,
            g,
            2.25,
            1.79 + i * 0.075,
            Z1 + 0.86,
            0,
            i * 0.12 - 0.1,
          );
        yard.tape(g, 2.4, 2.24, Z1 + 1.0, 1.75);
      }),
    );
    L.push(piece((g) => M(box(6.5, 0.24, 5.2, 0.06), "#d9c9b1", LINE, 0.045, g, 0, 2.8, ZM)));
    {
      const m = box(0.48, 0.44, 0.34, 0.06),
        up = [];
      for (let i = 0; i < 8; i++)
        up.push({
          g: m,
          c: pick1(STONE, i),
          p: at(-2.9 + i * 0.83, 3.12, Z1 - 0.02),
          r: [0, PI / 4, 0],
        });
      for (const s of [-1, 1])
        for (let i = 1; i < 6; i++)
          up.push({
            g: m,
            c: pick1(STONE, i + 3),
            p: at(s * 3.02, 3.12, Z1 - i * 0.86),
            r: [0, -PI / 4, 0],
          });
      L.push(up);
    }
    /* a round tower on the corner */
    const TX = -3,
      TZ = 1.55;
    for (let k = 0; k < 5; k++)
      L.push(
        piece((g) => {
          const y = 0.7 + k * 1.02;
          M(
            cyl(1.05 - k * 0.02, 1.07 - k * 0.02, 1.02, 28),
            /* the painter has not got to the top yet */
            k > 2 ? "#e9dcc8" : k % 2 ? "#ffd9e8" : "#ffe6f0",
            "#a8567f",
            0.045,
            g,
            TX,
            y,
            TZ,
          );
          if (k > 2)
            for (const [a, u] of [
              [-0.62, -0.2],
              [-0.36, 0.12],
              [0.75, -0.05],
              [0.95, 0.24],
            ]) {
              const w = G(g, TX, y + u, TZ, a + k * 0.12);
              M(box(0.36, 0.17, 0.08, 0.03), "#d98a63", "#a8623f", 0.014, w, 0, 0, 1.01);
            }
          if (k == 1 || k == 3) {
            const w = G(g, TX, y + 0.1, TZ, k == 1 ? -0.25 : 0.2);
            M(box(0.5, 0.86, 0.12, 0.24), "#fff", "#a8567f", 0.03, w, 0, 0, 1.03);
            M(box(0.32, 0.66, 0.14, 0.15), glow, null, 0, w, 0, 0, 1.05);
            M(box(0.62, 0.12, 0.24, 0.04), "#e97fb4", "#a8567f", 0.02, w, 0, -0.48, 1.1);
          }
        }),
      );
    L.push(
      piece((g) => {
        M(cyl(1.24, 1.1, 0.26, 28), "#fff", "#a8567f", 0.04, g, TX, 5.42, TZ);
        M(
          lathe("mxtr", [
            [1.46, 0],
            [1.0, 0.62],
            [0.5, 1.55],
            [0.12, 2.35],
            [0.001, 2.5],
          ]),
          "#00a2f2",
          "#0072b5",
          0.05,
          g,
          TX,
          5.54,
          TZ,
        );
      }),
    );
    const lift = yard.lift({ x: TX, z: TZ + 1.42, lo: 1.9, hi: 4.1, top: 5.66 });
    L.push(lift.put);
    const flag = [];
    L.push(
      piece((g) => {
        M(cyl(0.04, 0.05, 1, 8), WOOD, WDK, 0.02, g, TX, 8.4, TZ);
        const f = G(g, TX, 8.62, TZ);
        M(
          flat(
            "mxfl",
            [
              [0, 0.26],
              [0.95, 0],
              [0, -0.26],
            ],
            0.04,
          ),
          "#ff9600",
          "#c46a00",
          0.025,
          f,
        );
        flag.push(f);
        return [f];
      }),
    );
    /* a cottage on top of the castle */
    const C1 = [-0.72, 2.92, -0.75, 0.028];
    L.push(
      piece((g) => {
        const w = storey(g, ...C1);
        M(box(4, 2.1, 3.3, 0.06), "#fff3df", "#7d5636", 0.045, w, 0, 1.05, 0);
      }),
      piece((g) => {
        const w = storey(g, ...C1),
          beam = (l, x, y, z, rz = 0, ry = 0) =>
            M(box(l, 0.2, 0.14, 0.03), "#9a6438", "#5d3a1e", 0.025, w, x, y, z, 0, ry, rz);
        for (const y of [0.1, 2]) {
          beam(4.1, 0, y, 1.66);
          beam(3.4, 2.01, y, 0, 0, PI / 2);
        }
        for (const x of [-1.95, 0, 1.95]) beam(1.9, x, 1.05, 1.67, PI / 2);
        for (const z of [-1.55, 1.55])
          M(box(0.14, 1.9, 0.2, 0.03), "#9a6438", null, 0, w, 2.02, 1.05, z);
        beam(1.1, 1.62, 0.55, 1.65, -0.9);
      }),
      piece((g) => {
        const w = storey(g, ...C1);
        for (const x of [-0.95, 0.95]) {
          pane(w, x, 1.2, 1.7, 0.72, 0.8, "#fff", "#7d5636");
          for (const s of [-1, 1])
            M(box(0.26, 0.98, 0.08, 0.03), "#48a868", "#2c6b41", 0.025, w, x + s * 0.6, 1.2, 1.76);
          M(box(1, 0.2, 0.3, 0.05), "#c98750", "#7d5636", 0.025, w, x, 0.62, 1.88);
          for (const i of [-0.34, -0.11, 0.12, 0.35])
            M(
              ell(0.13, 0.12, 0.12),
              pick1(["#ff7fb5", "#ffd23f", "#fff"], Math.round(i * 9 + 9)),
              null,
              0,
              w,
              x + i,
              0.78,
              1.92,
            );
        }
        const s = G(w, 2.02, 0, 0, PI / 2);
        pane(s, 0, 1.2, 0.03, 0.8, 0.8, "#fff", "#7d5636");
      }),
    );
    /* a small observatory next to it */
    const OX = 2.25,
      OZ = 0.35,
      scope = [];
    L.push(
      piece((g) => {
        M(cyl(0.98, 1.02, 0.95, 28), "#fff", "#4b5f86", 0.045, g, OX, 3.36, OZ);
        M(cyl(1.08, 1.08, 0.16, 28), "#6d8fe8", "#33489a", 0.035, g, OX, 3.86, OZ);
        porthole(G(g, OX, 0, OZ, 0.15), 0, 3.36, 1, 0.24, "#ffd23f", "#a05a00");
      }),
      piece((g) => {
        const w = G(g, OX, 3.92, OZ, 0.5),
          t = G(w, 0, 0.35, 0);
        M(
          memo("mxdo", () => new T.SphereGeometry(1, 26, 14, 0, PI * 2, 0, PI / 2)),
          "#7f9df0",
          "#33489a",
          0.045,
          w,
        );
        M(
          tube(
            [
              [0, 0.05, 1.02],
              [0, 0.72, 0.74],
              [0, 1.02, 0],
            ],
            0.07,
          ),
          "#fff",
          "#33489a",
          0.02,
          w,
        );
        t.rotation.x = 0.85;
        M(cyl(0.27, 0.23, 1.5, 20), "#fff", "#4b5f86", 0.035, t, 0, 0.95, 0);
        M(cyl(0.33, 0.33, 0.24, 20), "#ffc93f", "#a05a00", 0.03, t, 0, 1.7, 0);
        M(ell(0.25, 0.05, 0.25), "#9fd8ff", null, 0, t, 0, 1.82, 0);
        scope.push(w);
        return [w];
      }),
    );
    /* a temple's roof on the cottage */
    L.push(
      piece((g) => {
        const w = storey(g, -0.76, 5, -0.75, 0.028);
        M(box(4.3, 0.2, 3.7, 0.04), "#d8483f", "#7f211d", 0.035, w, 0, 0.06, 0);
        const r = G(w, 0, 0.16, 0);
        r.scale.set(1.08, 1, 0.94);
        M(bent(2.5, 1.5, 1.1, 0.34), "#3f8f86", "#1f4f4c", 0.05, r);
        for (let i = 0; i < 4; i++) {
          const s = G(r, 0, 0, 0, (i * PI) / 2);
          M(
            tube(
              [...Array(9)].map((_, i) => {
                const v = i / 8,
                  d = 1.5 + (1 - v) ** 1.35;
                return [d * 0.985, 1.1 * v ** 1.15 + 0.34 * (1 - v) ** 2 + 0.05, d * 0.985];
              }),
              0.075,
            ),
            "#57ab9f",
            "#1f4f4c",
            0.025,
            s,
          );
        }
      }),
    );
    /* a windmill's cabin, leaning the other way */
    const C2 = [-0.55, 6.08, -0.75, -0.045];
    for (let k = 0; k < 5; k++)
      L.push(
        piece((g) => {
          const w = storey(g, ...C2);
          M(
            box(2.8 - k * 0.05, 0.44, 2.5 - k * 0.05, 0.06),
            k % 2 ? "#ffcf5c" : "#ffd97a",
            "#a06a14",
            0.04,
            w,
            0,
            0.2 + k * 0.42,
            0,
          );
        }),
      );
    L.push(
      piece((g) => {
        const w = storey(g, ...C2),
          s = G(w, 1.33, 0, 0, PI / 2);
        pane(s, 0, 1.15, 0.03, 0.7, 0.7, "#fff", "#a06a14");
        M(box(3.3, 0.2, 3, 0.05), PLANK, WDK, 0.04, w, 0, 2.3, 0);
        yard.tape(w, 0, 2.3, 1.52, 3.2);
        for (let i = 0; i < 5; i++)
          for (const z of [-1.38, 1.38])
            M(cyl(0.05, 0.05, 0.46, 8), "#fff", WDK, 0.02, w, -1.5 + i * 0.75, 2.6, z);
        for (let i = 1; i < 4; i++)
          for (const x of [-1.5, 1.5])
            M(cyl(0.05, 0.05, 0.46, 8), "#fff", WDK, 0.02, w, x, 2.6, -1.38 + i * 0.69);
        for (const z of [-1.38, 1.38])
          M(box(3.2, 0.09, 0.12, 0.03), "#fff", WDK, 0.025, w, 0, 2.85, z);
        for (const x of [-1.5, 1.5])
          M(box(0.12, 0.09, 2.8, 0.03), "#fff", WDK, 0.025, w, x, 2.85, 0);
      }),
    );
    const spin = [],
      HUB = [-0.5, 7.25, 0.75];
    L.push(
      piece((g) => {
        M(cyl(0.12, 0.15, 0.7, 12), "#8a5a34", WDK, 0.03, g, HUB[0], HUB[1], HUB[2] - 0.2, PI / 2);
        M(ell(0.24, 0.24, 0.2), "#ff7fb5", "#b9507f", 0.035, g, HUB[0], HUB[1], HUB[2] + 0.24);
      }),
    );
    for (const from of [
      [0, 2],
      [1, 3],
    ])
      L.push(
        piece((g) => {
          const f = G(g, HUB[0], HUB[1], HUB[2] + 0.12);
          spin.push(f);
          for (const i of from) {
            const b = G(f);
            b.rotation.z = (i * PI) / 2 + 0.4;
            M(cyl(0.05, 0.08, 2.3, 8), WOOD, WDK, 0.025, b, 0, 1.15, 0);
            M(
              box(0.56, 1.6, 0.05, 0.02),
              i % 2 ? "#fff" : "#ffd3e6",
              "#b9507f",
              0.03,
              b,
              0.34,
              1.38,
              0.02,
            );
            for (let y = 0; y < 4; y++)
              M(box(0.6, 0.045, 0.05, 0.01), WOOD, null, 0, b, 0.34, 0.72 + y * 0.44, 0.06);
          }
          return [f];
        }),
      );
    /* and a rocket for a spire */
    const RX = -0.42,
      RY = 8.45,
      RZ = -0.75,
      ship = (g) => storey(g, RX, RY, RZ, -0.03);
    L.push(
      piece((g) => {
        const w = ship(g);
        M(cyl(0.6, 0.78, 0.34, 20), "#6d7b88", "#36404a", 0.035, w, 0, 0.18, 0);
        for (let i = 0; i < 4; i++) {
          const f = G(w, 0, 0, 0, (i * PI) / 2 + PI / 4);
          M(
            flat(
              "mxfin",
              [
                [0.6, 1.5],
                [1.32, 0.45],
                [1.32, -0.02],
                [0.6, 0.35],
              ],
              0.12,
            ),
            "#ff6b5e",
            "#a33328",
            0.035,
            f,
          );
        }
      }),
      piece((g) => {
        const w = ship(g);
        M(cyl(0.86, 0.76, 1.1, 28), "#fff", "#4a6478", 0.045, w, 0, 0.88, 0);
        M(cyl(0.88, 0.88, 0.16, 28), "#00a2f2", "#0072b5", 0.02, w, 0, 1.36, 0);
      }),
      piece((g) => {
        const w = ship(g);
        M(cyl(0.78, 0.86, 1, 28), "#fff", "#4a6478", 0.045, w, 0, 1.92, 0);
        porthole(w, 0, 1.95, 0.84, 0.3, "#ffd23f", "#a05a00");
      }),
      piece((g) => {
        const w = ship(g);
        M(
          lathe("mxno", [
            [0.8, 0],
            [0.7, 0.42],
            [0.42, 0.95],
            [0.12, 1.32],
            [0.001, 1.38],
          ]),
          "#ff6b5e",
          "#a33328",
          0.045,
          w,
          0,
          2.42,
          0,
        );
        M(ell(0.12, 0.12, 0.12), "#ffd23f", "#a05a00", 0.03, w, 0, 3.84, 0);
      }),
    );
    /* a crooked chimney */
    const PX = 2.2,
      PZ = -1.7,
      puff = [];
    for (let k = 0; k < 3; k++)
      L.push(
        piece((g) => {
          for (let j = 0; j < 3; j++) {
            const i = k * 3 + j;
            M(
              box(0.72, 0.42, 0.72, 0.06),
              pick1(["#e08a62", "#d67a52", "#ea9b75"], i),
              "#8a4a30",
              0.035,
              g,
              PX + Math.sin(i * 0.8) * 0.13,
              3.12 + i * 0.4,
              PZ,
              0,
              i * 0.06,
              0,
            );
          }
          if (k == 2) M(box(0.98, 0.2, 0.98, 0.05), "#efe4d2", LINE, 0.035, g, PX, 6.62, PZ);
        }),
      );
    L.push(
      piece((g) => {
        for (let i = 0; i < 4; i++) {
          const p = G(g, PX, 6.8, PZ);
          M(ell(0.36, 0.32, 0.36), "#ffffff", null, 0, p).castShadow = false;
          puff.push(p);
        }
        return puff;
      }),
    );
    L.push(
      piece((g) => {
        yard.scaffold(g, PX, PZ, 1.5, 1.4, 2.9, 7.5, [4.3, 5.8]);
      }),
    );
    /* the sign: somebody is chatting in there */
    const sign = [];
    L.push(
      piece((g) => {
        const b = G(g, 0, 3.02, Z1 + 0.62);
        M(ell(1.14, 0.62, 0.24), "#fff", "#4a6478", 0.05, b);
        M(cone(0.26, 0.6, 0.6), "#fff", "#4a6478", 0.045, b, -0.5, -0.68, 0, 0, 0, PI - 0.35);
        M(ell(1.08, 0.57, 0.24), "#fff", null, 0, b, 0, 0, 0.02);
        ["#00a2f2", "#e97fb4", "#ff9600"].forEach((c, i) =>
          M(ell(0.17, 0.17, 0.1), c, null, 0, b, (i - 1) * 0.52, 0.07, 0.25),
        );
        sign.push(b);
        return [b];
      }),
    );
    const s = site(
      q.name,
      ["#ff7fb5", "#ffe6f0", LINE],
      0,
      0,
      L,
      0,
      18.2,
      three(stone, STONE, LINE),
    );
    s.size = 1.35;
    s.live = [];
    s.halo = [
      [s.root, ...at(0, 1.5, Z1 + 0.9), 3.6],
      [s.root, ...at(-0.7, 4.2, 1.5), 3.4],
    ];
    s.tick = () => {
      const t = now(),
        on = s.n >= s.max;
      crane.tick();
      lift.tick();
      yard.blink();
      spin.forEach((f) => (f.rotation.z = on ? -t * 0.6 : 0));
      flag.forEach((f) => (f.rotation.y = Math.sin(t * 2.2) * 0.3));
      sign.forEach((b) => (b.rotation.z = Math.sin(t * 1.3) * 0.035));
      scope.forEach((w) => (w.rotation.y = 0.5 + (on ? Math.sin(t * 0.16) * 0.5 : 0)));
      puff.forEach((p, i) => {
        const u = (t * 0.22 + i / puff.length) % 1;
        p.visible = on;
        p.position.set(PX + u * 0.7 + Math.sin(t + i * 2) * 0.1, 6.8 + u * 2.4, PZ);
        p.scale.setScalar(Math.sin(Math.min(1, u * 1.15) * PI) * (0.6 + u * 0.7) + 0.001);
      });
    };
    stock(
      stone,
      STONE,
      LINE,
      at(5.9, 0, 2.6).filter((_, i) => i != 1),
      0.84,
      0.5,
      0.56,
    );
    return s;
  };
}
