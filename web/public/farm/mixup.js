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
    ODD = ["#d98a63", "#b9c3cb", "#c99a6b", "#cfd9b0"],
    /* mostly the same stone, and now and then whatever was lying around */
    any = (n) => ((n * 37) % 11 < 2 ? ODD[n % 4] : pick1(STONE, n)),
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
    const CRX = 4.12,
      CRZ = -0.5,
      crane = yard.crane({
        x: CRX,
        z: CRZ,
        h: 11.9,
        a: [4.07, 1.54, 1.7],
        b: [1.2, 3.61, 2.06],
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
            c: any(i + k * 9),
            p: at(x + off * 0.4, y, Z1 - 0.25),
            r: [0, PI / 4, 0],
          });
        rest.push({
          g: stone,
          c: any(i * 2 + k * 5),
          p: at(x - off * 0.4, y, Z0 + 0.25),
          r: [0, PI / 4, 0],
        });
      }
      for (const s of [-1, 1])
        for (let i = 0; i < 5; i++)
          rest.push({
            g: stone,
            c: any(i + k * 6 + s + 3),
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
                  i ? (s > 0 ? "#7cc6b8" : "#b4743c") : s > 0 ? "#c4854a" : "#d6a467",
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
          [1.6, 0.93],
          [2.86, 2.1],
          [2.56, 2.32],
          [2.92, 0.7],
        ])
          M(box(0.36, 0.17, 0.08, 0.03), "#d98a63", "#a8623f", 0.014, g, x, y, Z1 + 0.02);
        yard.scaffold(g, 2.65, Z1 + 0.77, 1.3, 0.56, 0.02, 4.5, [1.7, 3.3]);
        /* a bucket and a few planks left on it */
        M(cyl(0.17, 0.14, 0.28, 16), "#4a9bdc", "#1f5a8c", 0.022, g, 2.95, 3.5, Z1 + 0.77);
        for (let i = 0; i < 3; i++)
          M(
            box(0.8, 0.07, 0.17, 0.02),
            PLANK,
            WDK,
            0.018,
            g,
            2.6,
            1.79 + i * 0.08,
            Z1 + 0.77,
            0,
            i * 0.12 - 0.1,
          );
        yard.tape(g, 2.65, 2.24, Z1 + 1.15, 1.5);
      }),
    );
    L.push(piece((g) => M(box(6.5, 0.24, 5.2, 0.06), "#d9c9b1", LINE, 0.045, g, 0, 2.8, ZM)));
    {
      const m = box(0.48, 0.44, 0.34, 0.06),
        up = [];
      /* none where the round tower stands */
      for (let i = 2; i < 8; i++)
        up.push({
          g: m,
          c: any(i + 2),
          p: at(-2.9 + i * 0.83, 3.12, Z1 - 0.02),
          r: [0, PI / 4, 0],
        });
      for (let i = 3; i < 6; i++)
        up.push({
          g: m,
          c: any(i + 3),
          p: at(-3.02, 3.12, Z1 - i * 0.86),
          r: [0, -PI / 4, 0],
        });
      L.push(up);
    }
    /* a round tower on the corner */
    const TX = -3,
      TZ = 1.55,
      nailed = (g, y, a, r, w, h, c, o, lean) => {
        const n = G(g, TX, y, TZ, a);
        M(box(w, h, 0.07, 0.02), c, o, 0.018, n, 0, 0, r + 0.05, 0, 0, lean);
      };
    for (let k = 0; k < 6; k++)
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
            ])
              nailed(g, y + u, a + k * 0.12, 0.98, 0.34, 0.17, "#d98a63", "#a8623f", 0);
          if (k == 0) {
            nailed(g, y + 0.05, -0.5, 1.05, 0.62, 0.17, "#c99a6b", WDK, 0.12);
            nailed(g, y - 0.18, -0.55, 1.05, 0.56, 0.17, "#9fd3e6", "#3f7d95", -0.08);
          }
          if (k == 2) nailed(g, y - 0.1, 0.42, 1.01, 0.5, 0.18, "#c99a6b", WDK, -0.2);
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
        M(cyl(1.12, 1.02, 0.26, 28), "#fff", "#a8567f", 0.04, g, TX, 6.45, TZ);
        const hat = G(g, TX, 6.57, TZ);
        hat.scale.set(0.85, 1, 0.85);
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
          hat,
        );
        /* where it leaked */
        for (const [a, c, o] of [
          [0.3, "#c99a6b", WDK],
          [-0.55, "#e97fb4", "#b9507f"],
        ]) {
          const p = G(hat, 0, 0.52, 0, a);
          M(box(0.42, 0.44, 0.06, 0.02), c, o, 0.02, p, 0, 0, 1.17, -0.62, 0, 0.14);
        }
      }),
    );
    const lift = yard.lift({ x: TX, z: TZ + 1.6, lo: 2.4, hi: 4.9, top: 6.1, wall: TZ + 0.6 });
    L.push(lift.put);
    const flag = [];
    L.push(
      piece((g) => {
        M(cyl(0.04, 0.05, 1, 8), WOOD, WDK, 0.02, g, TX, 9.42, TZ);
        const f = G(g, TX, 9.64, TZ);
        M(
          flat(
            "mxfl",
            [
              [0.05, 0.26],
              [0.95, 0],
              [0.05, -0.26],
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
    /* a cottage on top of the castle, pushed back so its roof clears the round tower */
    const CX = -0.35,
      CZ = -1.2,
      LEAN = 0.028,
      C1 = [CX, 2.93, CZ, LEAN],
      flap = [];
    L.push(
      piece((g) => {
        const w = storey(g, ...C1);
        M(box(3.3, 2.1, 2.8, 0.06), "#fff3df", "#7d5636", 0.045, w, 0, 1.05, 0);
      }),
      piece((g) => {
        const w = storey(g, ...C1),
          beam = (l, x, y, z, rz = 0, ry = 0, c = "#9a6438") =>
            M(box(l, 0.2, 0.14, 0.03), c, "#5d3a1e", 0.025, w, x, y, z, 0, ry, rz);
        for (const y of [0.1, 2]) {
          beam(3.4, 0, y, 1.41, 0, 0, y > 1 ? "#9a6438" : "#b98150");
          beam(2.9, 1.66, y, 0, 0, PI / 2);
        }
        beam(1.68, -1.55, 1.05, 1.42, PI / 2);
        beam(1.68, 0, 1.05, 1.42, PI / 2 + 0.03, 0, "#c99a6b");
        beam(1.68, 1.55, 1.05, 1.42, PI / 2);
        /* bare bricks where the plaster came off */
        for (const [x, y] of [
          [-1.2, 0.42],
          [-0.86, 0.42],
          [-1.02, 0.6],
          [0.36, 1.79],
        ])
          M(box(0.3, 0.14, 0.06, 0.02), "#d98a63", "#a8623f", 0.014, w, x, y, 1.42);
      }),
      piece((g) => {
        const w = storey(g, ...C1);
        /* one window is boarded up, the other has a shutter hanging by a nail */
        pane(w, -0.78, 1.26, 1.44, 0.6, 0.66, "#fff", "#7d5636");
        M(box(1.02, 0.17, 0.07, 0.02), "#c99a6b", WDK, 0.02, w, -0.78, 1.26, 1.6, 0, 0, 0.42);
        M(box(1.02, 0.17, 0.07, 0.02), "#e9c493", WDK, 0.02, w, -0.78, 1.26, 1.69, 0, 0, -0.36);
        pane(w, 0.78, 1.26, 1.44, 0.6, 0.66, "#fff", "#7d5636");
        M(box(0.24, 0.84, 0.08, 0.03), "#48a868", "#2c6b41", 0.025, w, 0.26, 1.26, 1.58);
        M(box(0.72, 0.18, 0.28, 0.05), "#c98750", "#7d5636", 0.025, w, 0.74, 0.7, 1.66);
        for (const i of [-0.25, 0, 0.25])
          M(ell(0.12, 0.11, 0.11), i ? "#ff7fb5" : "#ffd23f", null, 0, w, 0.74 + i, 0.84, 1.68);
        const s = G(w, 1.66, 0, 0, PI / 2);
        pane(s, 0, 1.2, 0.03, 0.7, 0.7, "#fff", "#7d5636");
        const f = G(w, 1.36, 1.7, 1.6);
        M(box(0.24, 0.84, 0.08, 0.03), "#48a868", "#2c6b41", 0.025, f, 0, -0.4, 0);
        M(ell(0.04, 0.04, 0.03), "#46505a", null, 0, f, 0, -0.03, 0.05);
        flap.push(f);
        return [f];
      }),
      /* things nobody has unpacked yet */
      piece((g) => {
        M(box(0.62, 0.56, 0.62, 0.04), "#d6a467", WDK, 0.03, g, -1.12, 3.21, 1.02, 0, 0.25);
        M(box(0.44, 0.4, 0.44, 0.04), "#c18c4f", WDK, 0.028, g, -1.1, 3.7, 1.02, 0, -0.3);
        M(cyl(0.2, 0.18, 0.32, 16), "#cfd6dc", "#2b3138", 0.024, g, 0.32, 3.09, 1.24);
        M(cyl(0.17, 0.17, 0.03, 16), "#00a2f2", null, 0, g, 0.32, 3.26, 1.24);
        M(cyl(0.2, 0.18, 0.32, 16), "#cfd6dc", "#2b3138", 0.024, g, 0.78, 3.09, 1.12);
        M(cyl(0.17, 0.17, 0.03, 16), "#ff9600", null, 0, g, 0.78, 3.26, 1.12);
      }),
    );
    /* a small observatory next to it */
    const OX = 2.37,
      OZ = 0.4,
      scope = [],
      small = (g, ry = 0) => {
        const o = G(g, OX, 2.93, OZ, ry);
        o.scale.setScalar(0.78);
        return o;
      };
    L.push(
      piece((g) => {
        const o = small(g);
        M(cyl(0.98, 1.02, 0.95, 28), "#fff", "#4b5f86", 0.045, o, 0, 0.48, 0);
        M(cyl(1.08, 1.08, 0.16, 28), "#6d8fe8", "#33489a", 0.035, o, 0, 1, 0);
        porthole(G(o, 0, 0, 0, 0.15), 0, 0.5, 1.02, 0.24, "#ffd23f", "#a05a00");
        const b = G(o, 0, 0.4, 0, -0.62);
        M(box(0.5, 0.18, 0.07, 0.02), "#c99a6b", WDK, 0.02, b, 0, 0, 1.06, 0, 0, 0.3);
      }),
      piece((g) => {
        const w = small(g, 0.5),
          d = G(w, 0, 1.07, 0),
          t = G(d, 0, 0.35, 0);
        M(
          memo("mxdo", () => new T.SphereGeometry(1, 26, 14, 0, PI * 2, 0, PI / 2)),
          "#7f9df0",
          "#33489a",
          0.045,
          d,
        );
        t.rotation.x = 0.85;
        M(cyl(0.27, 0.23, 1.5, 20), "#fff", "#4b5f86", 0.035, t, 0, 0.95, 0);
        M(cyl(0.29, 0.28, 0.2, 20), "#e97fb4", "#b9507f", 0.02, t, 0, 1.25, 0);
        M(cyl(0.33, 0.33, 0.24, 20), "#ffc93f", "#a05a00", 0.03, t, 0, 1.7, 0);
        M(ell(0.25, 0.05, 0.25), "#9fd8ff", null, 0, t, 0, 1.82, 0);
        scope.push(w);
        return [w];
      }),
    );
    /* a temple's roof on the cottage, patched with whatever was around */
    const RW = 2,
      RT = 1.25,
      RH = 1.1,
      RU = 0.3,
      eave = (v) => RT + (RW - RT) * (1 - v) ** 1.35;
    L.push(
      piece((g) => {
        const w = storey(g, CX - 0.06, 5.03, CZ, LEAN);
        M(box(3.5, 0.2, 3, 0.04), "#d8483f", "#7f211d", 0.035, w, 0, 0.1, 0);
        const r = G(w, 0, 0.2, 0);
        r.scale.set(0.95, 1, 0.9);
        M(bent(RW, RT, RH, RU), "#3f8f86", "#1f4f4c", 0.05, r);
        for (let i = 0; i < 4; i++) {
          const s = G(r, 0, 0, 0, (i * PI) / 2);
          M(
            tube(
              [...Array(9)].map((_, i) => {
                const v = i / 8,
                  d = eave(v);
                return [d * 0.985, RH * v ** 1.15 + RU * (1 - v) ** 2 + 0.05, d * 0.985];
              }),
              0.075,
            ),
            "#57ab9f",
            "#1f4f4c",
            0.025,
            s,
          );
        }
        M(box(2.7, 0.12, 2.42, 0.03), PLANK, WDK, 0.03, w, 0, RH + 0.27, 0);
      }),
      piece((g) => {
        const r = G(storey(g, CX - 0.06, 5.03, CZ, LEAN), 0, 0.2, 0);
        r.scale.set(0.95, 1, 0.9);
        for (const [side, x, v0, v1, b, c, o] of [
          [0, -1.05, 0.08, 0.5, 0.44, "#c99a6b", WDK],
          [0, -0.56, 0.16, 0.6, 0.4, "#e9c493", WDK],
          [0, 0.3, 0.1, 0.44, 0.7, "#b9c8d4", "#56636e"],
          [0, 0.96, 0.3, 0.7, 0.42, "#e97fb4", "#b9507f"],
          [1, 0.5, 0.1, 0.5, 0.6, "#e9564a", "#8c2f22"],
          [1, -0.4, 0.2, 0.62, 0.5, "#c99a6b", WDK],
        ]) {
          const s = G(r, 0, 0, 0, (side * PI) / 2),
            [ya, yb] = [v0, v1].map(
              (v) => RH * v ** 1.15 + RU * Math.abs(x / eave(v)) ** 3 * (1 - v) ** 2,
            ),
            [za, zb] = [eave(v0), eave(v1)],
            n = Math.hypot(yb - ya, zb - za),
            p = G(s, x, (ya + yb) / 2, (za + zb) / 2);
          p.rotation.x = Math.atan2(zb - za, yb - ya);
          M(box(b, Number(n.toFixed(2)), 0.06, 0.02), c, o, 0.022, p, 0, 0, 0.1, 0, 0, x * 0.06);
          for (const u of [-1, 1])
            M(ell(0.03, 0.03, 0.02), "#46505a", null, 0, p, (u * b) / 3, (u * n) / 3, 0.135);
        }
      }),
    );
    /* a windmill's cabin: every row was made from something else, and each leans a bit more */
    let px = CX - 0.1,
      py = 6.47;
    ["#ffcf5c", "#7cc6b8", "#ffd97a", "#e98a6b", "#c99a6b", "#9fd3e6", "#ffcf5c"].forEach(
      (c, k) => {
        const a = LEAN - k * 0.0147,
          x = px - Math.sin(a) * 0.21 + [0, 0.03, -0.03, 0.02, -0.02, 0.03, 0][k],
          y = py + Math.cos(a) * 0.21;
        L.push(
          piece((g) => {
            const w = storey(g, x, y, CZ, a, [0, 0.03, -0.02, 0.02, -0.03, 0.02, 0][k]);
            M(box(2.2 - k * 0.03, 0.42, 1.9 - k * 0.03, 0.06), c, "#8a5a14", 0.04, w);
            if (k == 4) pane(G(w, 1.05, -0.2, 0, PI / 2), 0, 0, 0.03, 0.6, 0.5, "#fff", "#8a5a14");
            if (k == 1 || k == 5)
              M(
                box(0.7, 0.15, 0.06, 0.02),
                "#e9c493",
                WDK,
                0.018,
                w,
                -0.5,
                0,
                0.95 - k * 0.015,
                0,
                0,
                0.08,
              );
          }),
        );
        px -= Math.sin(a) * 0.42;
        py += Math.cos(a) * 0.42;
      },
    );
    const TILT = LEAN - 6 * 0.0147,
      deck = (g) => storey(g, px, py, CZ, TILT);
    L.push(
      piece((g) => {
        const w = deck(g);
        M(box(3.1, 0.2, 2.7, 0.05), PLANK, WDK, 0.04, w, 0, 0.11, 0);
        yard.tape(w, 0, 0.11, 1.4, 3);
        const post = (x, z, h = 0.46) =>
          M(cyl(0.05, 0.05, h, 8), "#fff", WDK, 0.02, w, x, 0.21 + h / 2, z);
        for (let i = 0; i < 5; i++) for (const z of [-1.24, 1.24]) post(-1.42 + i * 0.71, z);
        for (const z of [-0.62, 0, 0.62]) for (const x of [-1.42, 1.42]) post(x, z);
        /* the rail ran out, so the rest is planks */
        for (const [l, x, z, ry, c] of [
          [2.94, 0, -1.24, 0, "#fff"],
          [1.5, -0.72, 1.24, 0, "#fff"],
          [1.42, 0.74, 1.24, 0, "#c99a6b"],
          [2.36, -1.42, 0, PI / 2, "#fff"],
          [2.36, 1.42, 0, PI / 2, "#e97fb4"],
        ])
          M(box(l, 0.09, 0.12, 0.03), c, WDK, 0.025, w, x, 0.72, z, 0, ry, 0);
      }),
    );
    /* its sails turn in front of everything and stay above the roof */
    const spin = [],
      HX = px,
      HY = 7.76,
      HZ = 0.5;
    L.push(
      piece((g) => {
        M(cyl(0.1, 0.13, 0.72, 12), "#8a5a34", WDK, 0.03, g, HX, HY, HZ - 0.38, PI / 2);
        M(ell(0.2, 0.2, 0.14), "#ff7fb5", "#b9507f", 0.035, g, HX, HY, HZ + 0.14);
      }),
    );
    for (const from of [
      [0, 2],
      [1, 3],
    ])
      L.push(
        piece((g) => {
          const f = G(g, HX, HY, HZ);
          spin.push(f);
          for (const i of from) {
            const b = G(f);
            b.scale.set(0.85, 0.85, 1);
            b.rotation.z = (i * PI) / 2 + 0.4;
            M(cyl(0.05, 0.08, 2.26, 8), WOOD, WDK, 0.025, b, 0, 1.13, 0);
            /* one sail is sewn from other cloth, one is half gone */
            const h = i == 3 ? 1 : 1.56;
            M(
              box(0.52, h, 0.04, 0.02),
              ["#ffd3e6", "#fff", "#9fd3e6", "#fff"][i],
              "#b9507f",
              0.03,
              b,
              0.35,
              0.56 + h / 2,
              0.02,
            );
            if (i == 1)
              M(
                box(0.26, 0.3, 0.03, 0.01),
                "#ffc93f",
                "#a05a00",
                0.014,
                b,
                0.38,
                1.7,
                0.06,
                0,
                0,
                0.2,
              );
            for (let y = 0; y < 4; y++)
              M(box(0.58, 0.045, 0.04, 0.01), WOOD, null, 0, b, 0.33, 0.7 + y * 0.42, 0.075);
          }
          return [f];
        }),
      );
    /* and a rocket for a spire, which keeps trying to leave */
    const rock = [],
      ship = (g) => {
        const w = G(deck(g), 0, 0.25, 0);
        rock.push(w);
        return w;
      };
    L.push(
      piece((g) => {
        const w = ship(g);
        M(cyl(0.6, 0.76, 0.34, 20), "#6d7b88", "#36404a", 0.035, w, 0, 0.18, 0);
        for (let i = 0; i < 4; i++) {
          const f = G(w, 0, 0, 0, (i * PI) / 2 + PI / 4);
          M(
            flat(
              "mxfin",
              [
                [0.6, 1.5],
                [1.28, 0.5],
                [1.28, 0.08],
                [0.6, 0.35],
              ],
              0.12,
            ),
            i == 3 ? "#7cc6b8" : "#ff6b5e",
            i == 3 ? "#2f6e64" : "#a33328",
            0.035,
            f,
          );
        }
        return [w];
      }),
      piece((g) => {
        const w = ship(g);
        M(cyl(0.86, 0.76, 1.1, 28), "#fff", "#4a6478", 0.045, w, 0, 0.88, 0);
        M(cyl(0.88, 0.88, 0.16, 28), "#00a2f2", "#0072b5", 0.02, w, 0, 1.36, 0);
        const p = G(w, 0, 0.9, 0, -0.12);
        M(box(0.44, 0.34, 0.06, 0.02), "#b9c8d4", "#56636e", 0.02, p, 0, 0, 0.87, 0.08, 0, 0.16);
        return [w];
      }),
      piece((g) => {
        const w = ship(g);
        M(cyl(0.78, 0.86, 1, 28), "#fff", "#4a6478", 0.045, w, 0, 1.92, 0);
        porthole(w, 0, 1.95, 0.84, 0.3, "#ffd23f", "#a05a00");
        const p = G(w, 0, 2.12, 0, 0.72);
        M(box(0.4, 0.15, 0.05, 0.02), "#e9c493", WDK, 0.018, p, 0, 0, 0.85, -0.08, 0, 0.7);
        M(box(0.4, 0.15, 0.05, 0.02), "#c99a6b", WDK, 0.018, p, 0, 0, 0.92, -0.08, 0, -0.7);
        return [w];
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
        return [w];
      }),
    );
    /* a crooked chimney */
    const PX = 2.55,
      PZ = -1.7,
      puff = [];
    for (let k = 0; k < 3; k++)
      L.push(
        piece((g) => {
          for (let j = 0; j < 3; j++) {
            const i = k * 3 + j;
            M(
              box(0.6, 0.4, 0.6, 0.06),
              [
                "#e08a62",
                "#d67a52",
                "#b9c3cb",
                "#ea9b75",
                "#e08a62",
                "#e9c493",
                "#d67a52",
                "#ea9b75",
                "#c9746a",
              ][i],
              "#8a4a30",
              0.035,
              g,
              PX + Math.sin(i * 0.9) * 0.07,
              3.13 + i * 0.4,
              PZ,
              0,
              ((i % 3) - 1) * 0.07,
              0,
            );
          }
          if (k == 2) M(cyl(0.44, 0.36, 0.28, 18), "#b9c8d4", "#46505a", 0.03, g, PX, 6.68, PZ);
        }),
      );
    L.push(
      piece((g) => {
        for (let i = 0; i < 4; i++) {
          const p = G(g, PX, 6.95, PZ);
          M(ell(0.32, 0.28, 0.32), "#ffffff", null, 0, p).castShadow = false;
          puff.push(p);
        }
        return puff;
      }),
    );
    L.push(piece((g) => yard.scaffold(g, PX, PZ, 1.24, 1.4, 2.93, 7.5, [4.3, 5.8], true)));
    const hoist = yard.hoist({ x: PX, y: 7.4, z: PZ + 0.7, reach: 0.72, lo: 5, hi: 6.7 });
    L.push(hoist.put);
    const wash = yard.laundry([PX - 0.62, 7.12, PZ + 0.76], [CRX - 0.36, 6.95, CRZ - 0.28]);
    L.push(wash.put);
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
    const s = site(q.name, ["#ff7fb5", "#ffe6f0", LINE], 0, 0, L, 0, 20, three(stone, STONE, LINE));
    s.size = 1.35;
    s.live = [];
    s.halo = [
      [s.root, ...at(0, 1.5, Z1 + 0.9), 3.6],
      [s.root, ...at(CX, 4.2, 0.9), 3.4],
    ];
    s.tick = () => {
      const t = now(),
        on = s.n >= s.max;
      crane.tick();
      lift.tick();
      hoist.tick();
      wash.tick();
      yard.blink();
      spin.forEach((f) => (f.rotation.z = on ? -t * 0.6 : 0));
      flag.forEach((f) => (f.rotation.y = Math.sin(t * 2.2) * 0.3));
      sign.forEach((b) => (b.rotation.z = Math.sin(t * 1.3) * 0.035));
      scope.forEach((w) => (w.rotation.y = 0.5 + (on ? Math.sin(t * 0.16) * 0.5 : 0)));
      flap.forEach((f) => (f.rotation.z = 0.13 + Math.sin(t * 2.6) * 0.06));
      /* every so often the rocket has a go at taking off */
      const go = Math.max(0, Math.sin(t * 0.45) - 0.72) / 0.28;
      rock.forEach((w) => {
        w.position.y = 0.25 + go * 0.07 * (1 + Math.sin(t * 41));
        w.rotation.z = go * Math.sin(t * 33) * 0.012;
      });
      puff.forEach((p, i) => {
        const u = (t * 0.22 + i / puff.length) % 1;
        p.visible = on;
        p.position.set(PX + u * 0.5, 6.95 + u * 2.4, PZ);
        p.scale.setScalar(Math.sin(Math.min(1, u * 1.15) * PI) * (0.55 + u * 0.6) + 0.001);
      });
    };
    stock(
      stone,
      STONE,
      LINE,
      at(5.7, 0, 2.4).filter((_, i) => i != 1),
      0.84,
      0.5,
      0.56,
    );
    return s;
  };
}
