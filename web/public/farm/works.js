/* The mix-up house is never finished: a crane, a painter's lift and scaffolding that stay for good. */
export function works(K) {
  const { T, M, G, box, ell, cyl, memo, bake, glow, now, PI, NO, front, WOOD, WDK, PLANK } = K,
    YEL = "#ffc529",
    YLN = "#94610c",
    DARK = "#46505a",
    DLN = "#2b3138",
    AMBER = new T.MeshBasicMaterial({ color: "#ff9a2e" }),
    ease = (u) => u * u * (3 - 2 * u),
    /* a bar from one point to another */
    bar = (p, a, b, r, c, o) => {
      const A = new T.Vector3(...a),
        B = new T.Vector3(...b),
        d = B.clone().sub(A),
        n = d.length(),
        m = M(cyl(r, r, Number(n.toFixed(2)), 6), c, o, 0.018, p);
      m.position.copy(A).add(B).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
      return m;
    },
    /* a piece with parts that move inside moving parts: every one is joined up on its own */
    nested = (f) => [
      {
        obj: (g) => {
          const all = f(front(g)),
            skip = new Set(all);
          bake(g, skip);
          all.forEach((p) => bake(p, skip.size ? new Set(all.filter((q) => q != p)) : NO));
        },
      },
    ];

  /* yellow and black, like the tape round a building site */
  const tape = (p, x, y, z, w, ry = 0) => {
    const g = G(p, x, y, z, ry),
      n = Math.round(w / 0.3);
    M(box(w, 0.24, 0.08, 0.02), YEL, YLN, 0.022, g);
    for (let i = 0; i < n; i++)
      M(
        memo("tape", () => new T.BoxGeometry(0.13, 0.24, 0.03)),
        DLN,
        null,
        0,
        g,
        -w / 2 + (i + 0.5) * (w / n),
        0,
        0.032,
      );
  };

  /* The crane stands at x, z. It carries one stone from a to b, has second thoughts, and takes it back. */
  function crane({ x, z, h, a, b, stone, color, line }) {
    const R = { top: null, car: null, rope: null, hook: null, load: null },
      polar = ([px, , pz]) => ({ f: Math.atan2(px - x, pz - z), r: Math.hypot(px - x, pz - z) }),
      A = { ...polar(a), y: a[1] },
      B = { ...polar(b), y: b[1] },
      HIGH = 6.4,
      GAP = 0.66,
      /* when, how far from a to b, how high the hook is, and whether it holds the stone */
      PLAN = [
        [0, 0, A.y + GAP, 1],
        [2.6, 0, HIGH, 1],
        [6.8, 1, HIGH, 1],
        [9.4, 1, B.y + GAP, 0],
        [10.6, 1, B.y + GAP + 1.3, 0],
        [12.4, 1, B.y + GAP + 1.3, 0],
        [13.6, 1, B.y + GAP, 1],
        [16.2, 1, HIGH, 1],
        [20.4, 0, HIGH, 1],
        [23, 0, A.y + GAP, 0],
        [24.2, 0, A.y + GAP + 1.3, 0],
        [26, 0, A.y + GAP + 1.3, 0],
        [27.2, 0, A.y + GAP, 1],
      ];
    const mast = nested((g) => {
      const m = G(g, x, 0, z);
      M(box(1.08, 0.34, 1.08, 0.06), "#cfd6dc", DLN, 0.035, m, 0, 0.1, 0);
      const w = 0.31,
        n = Math.round((h - 0.3) / 0.95),
        s = (h - 0.3) / n;
      for (const i of [-1, 1])
        for (const j of [-1, 1]) bar(m, [i * w, 0.2, j * w], [i * w, h, j * w], 0.07, YEL, YLN);
      for (let k = 0; k < n; k++) {
        const y = 0.3 + k * s,
          u = k % 2 ? 1 : -1;
        for (let r = 0; r < 4; r++) {
          const f = G(m, 0, 0, 0, (r * PI) / 2);
          bar(f, [-w * u, y, w], [w * u, y + s, w], 0.04, YEL, null);
          bar(f, [-w, y + s, w], [w, y + s, w], 0.04, YEL, null);
        }
      }
      const top = (R.top = G(g, x, h, z));
      M(cyl(0.44, 0.44, 0.2, 20), DARK, DLN, 0.03, top, 0, 0.08, 0);
      /* the driver's cab */
      M(box(0.62, 0.7, 0.72, 0.1), "#fff", DLN, 0.035, top, 0.7, 0.36, 0.3);
      M(box(0.5, 0.36, 0.1, 0.04), glow, null, 0, top, 0.7, 0.44, 0.65);
      M(box(0.1, 0.36, 0.5, 0.04), glow, null, 0, top, 0.99, 0.44, 0.3);
      M(box(0.7, 0.1, 0.8, 0.04), "#e9564a", "#8c2f22", 0.025, top, 0.72, 0.76, 0.3);
      /* the arm, its counterweight and the cables that hold both */
      const LEN = 5.1,
        BACK = -1.9;
      for (const i of [-0.2, 0.2]) bar(top, [i, 0.26, BACK], [i, 0.26, LEN], 0.065, YEL, YLN);
      bar(top, [0, 0.62, 0], [0, 0.62, LEN - 0.3], 0.06, YEL, YLN);
      for (let k = 0; k < 10; k++) {
        const c = 0.1 + k * 0.48;
        for (const i of [-0.2, 0.2]) {
          bar(top, [i, 0.26, c], [0, 0.62, c + 0.24], 0.026, YEL, null);
          bar(top, [0, 0.62, c + 0.24], [i, 0.26, c + 0.48], 0.026, YEL, null);
        }
      }
      M(box(0.78, 0.62, 0.56, 0.06), DARK, DLN, 0.035, top, 0, -0.14, BACK + 0.32);
      bar(top, [0, 0.2, 0], [0, 1.7, 0], 0.08, YEL, YLN);
      bar(top, [0, 1.68, 0], [0, 0.62, LEN - 1.2], 0.022, DLN, null);
      bar(top, [0, 1.68, 0], [0, 0.3, BACK + 0.2], 0.022, DLN, null);
      M(ell(0.13, 0.13, 0.13), AMBER, YLN, 0.025, top, 0, 1.8, 0);
      M(ell(0.1, 0.1, 0.1), AMBER, YLN, 0.02, top, 0, 0.5, LEN);
      const car = (R.car = G(top, 0, 0.09, 2));
      M(box(0.5, 0.16, 0.42, 0.04), DARK, DLN, 0.025, car);
      const rope = (R.rope = G(top, 0, 0.02, 2));
      for (const i of [-0.07, 0.07]) M(cyl(0.02, 0.02, 1, 6), DLN, null, 0, rope, i, -0.5, 0);
      const hook = (R.hook = G(top, 0, -3, 2));
      M(box(0.3, 0.3, 0.2, 0.06), "#e9564a", "#8c2f22", 0.025, hook, 0, 0, 0);
      M(
        memo("crhk", () => new T.TorusGeometry(0.1, 0.035, 6, 14, 4.6).rotateZ(2.4)),
        DARK,
        null,
        0,
        hook,
        0,
        -0.25,
        0,
      );
      const load = (R.load = G(g, 0, 0, 0));
      M(stone, color, line, 0.04, load);
      M(box(0.1, 0.54, 0.54, 0.03), "#e9564a", null, 0, load);
      return [top, car, rope, hook, load];
    });
    return {
      mast,
      tick() {
        const all = PLAN.at(-1)[0],
          t = now() % all;
        let i = 0;
        while (PLAN[i + 1][0] < t) i++;
        const p = PLAN[i],
          n = PLAN[i + 1],
          u = ease((t - p[0]) / (n[0] - p[0])),
          k = p[1] + (n[1] - p[1]) * u,
          y = p[2] + (n[2] - p[2]) * u,
          f = A.f + (B.f - A.f) * k,
          r = A.r + (B.r - A.r) * k,
          held = p[3] == 1;
        R.top.rotation.y = f;
        R.car.position.z = R.rope.position.z = R.hook.position.z = r;
        R.hook.position.y = y - h;
        R.rope.scale.y = h + 0.02 - y;
        R.load.position.set(
          x + Math.sin(f) * r,
          held ? y - GAP : k > 0.5 ? B.y : A.y,
          z + Math.cos(f) * r,
        );
        R.load.rotation.y = f;
      },
    };
  }

  /* a painter's lift on two ropes, up and down between lo and hi */
  function lift({ x, z, lo, hi, top, wall }) {
    let deck, ropes;
    const put = nested((g) => {
      deck = G(g, x, lo, z);
      M(box(1.7, 0.1, 0.56, 0.03), PLANK, WDK, 0.028, deck);
      for (const i of [-0.78, 0.78]) {
        for (const j of [-0.22, 0.22]) M(cyl(0.03, 0.03, 0.56, 6), DARK, null, 0, deck, i, 0.3, j);
      }
      for (const j of [-0.22, 0.22])
        M(cyl(0.035, 0.035, 1.6, 6), YEL, YLN, 0.016, deck, 0, 0.56, j, 0, 0, PI / 2);
      /* paint, and the brush in it */
      M(cyl(0.17, 0.15, 0.28, 16), "#cfd6dc", DLN, 0.022, deck, -0.42, 0.2, 0);
      M(cyl(0.14, 0.14, 0.03, 16), "#ff9cc8", null, 0, deck, -0.42, 0.34, 0);
      M(cyl(0.03, 0.03, 0.5, 6), WOOD, WDK, 0.014, deck, -0.36, 0.52, 0, 0, 0, -0.3);
      M(cyl(0.17, 0.15, 0.28, 16), "#cfd6dc", DLN, 0.022, deck, 0.1, 0.2, 0.04);
      M(cyl(0.14, 0.14, 0.03, 16), "#fff", null, 0, deck, 0.1, 0.34, 0.04);
      /* two beams out of the wall hold it */
      for (const i of [-0.78, 0.78])
        M(
          box(0.12, 0.12, z + 0.16 - wall, 0.03),
          WOOD,
          WDK,
          0.022,
          g,
          x + i,
          top + 0.05,
          (z + 0.16 + wall) / 2,
        );
      ropes = G(g, x, top, z);
      for (const i of [-0.78, 0.78]) M(cyl(0.022, 0.022, 1, 6), DLN, null, 0, ropes, i, -0.5, 0);
      return [deck, ropes];
    });
    return {
      put,
      tick() {
        /* it waits a moment at each end */
        const u = Math.max(0, Math.min(1, 0.5 - 0.72 * Math.cos(now() * 0.38))),
          y = lo + (hi - lo) * u;
        deck.position.y = y;
        deck.rotation.z = Math.sin(now() * 1.7) * 0.012;
        ropes.scale.y = top - y - 0.05;
      },
    };
  }

  /* poles and planks round a square: w wide, d deep, from y0 to y1 */
  function scaffold(g, x, z, w, d, y0, y1, decks, round) {
    const s = G(g, x, 0, z);
    let k0 = 0;
    for (const i of [-w / 2, w / 2])
      for (const j of [-d / 2, d / 2]) bar(s, [i, y0, j], [i, y1, j], 0.05, WOOD, WDK);
    for (const y of decks) {
      /* planks lie on cross bars: between the poles, or outside them when something stands in the middle */
      const rows = round ? [-d / 2 - 0.24, d / 2 + 0.24] : [0],
        deep = round ? 0.34 : d - 0.16;
      for (const i of [-w / 2, w / 2]) {
        const far = round ? d / 2 + 0.44 : d / 2 + 0.1;
        bar(s, [i, y - 0.08, -far], [i, y - 0.08, far], 0.035, WOOD, WDK);
      }
      rows.forEach((j, i) =>
        M(
          box(w + 0.44, 0.08, deep, 0.02),
          (i + k0++) % 2 ? PLANK : "#d6a467",
          WDK,
          0.024,
          s,
          0,
          y,
          j,
        ),
      );
      if (y + 0.6 < y1)
        for (const j of [-d / 2, d / 2])
          bar(s, [-w / 2 - 0.1, y + 0.55, j], [w / 2 + 0.1, y + 0.55, j], 0.035, WOOD, WDK);
    }
    for (let k = 0; k < decks.length; k++) {
      const lo = k ? decks[k - 1] : y0,
        u = k % 2 ? 1 : -1;
      bar(s, [(-w / 2) * u, lo, d / 2], [(w / 2) * u, decks[k], d / 2], 0.03, WOOD, null);
    }
  }

  /* a bucket on a rope, over an arm that sticks out toward you */
  function hoist({ x, y, z, reach, lo, hi }) {
    let pail, rope;
    const put = nested((g) => {
      bar(g, [x - 0.62, y, z], [x + 0.62, y, z], 0.04, WOOD, WDK);
      bar(g, [x, y + 0.07, z - 0.1], [x, y + 0.07, z + reach + 0.1], 0.05, WOOD, WDK);
      M(cyl(0.13, 0.13, 0.08, 16), DARK, DLN, 0.02, g, x, y - 0.1, z + reach, 0, 0, PI / 2);
      rope = G(g, x, y - 0.2, z + reach);
      M(cyl(0.02, 0.02, 1, 6), DLN, null, 0, rope, 0, -0.5, 0);
      pail = G(g, x, lo, z + reach);
      M(cyl(0.18, 0.14, 0.28, 16), "#e9564a", "#8c2f22", 0.022, pail, 0, -0.14, 0);
      M(cyl(0.15, 0.15, 0.03, 16), "#8b6b4a", null, 0, pail, 0, 0, 0);
      return [rope, pail];
    });
    return {
      put,
      tick() {
        const u = Math.max(0, Math.min(1, 0.5 + 0.7 * Math.sin(now() * 0.55))),
          h = lo + (hi - lo) * u;
        pail.position.y = h;
        rope.scale.y = y - 0.2 - h;
      },
    };
  }

  /* washing on a line from a to b */
  function laundry(a, b) {
    const all = [],
      put = nested((g) => {
        bar(g, a, b, 0.018, DLN, null);
        const turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
        [
          [0.15, 0.28, 0.42, "#e97fb4", "#b9507f"],
          [0.37, 0.4, 0.36, "#fff", "#6d7b88"],
          [0.8, 0.2, 0.48, "#00a2f2", "#0072b5"],
          [0.58, 0.18, 0.36, "#ffc93f", "#a05a00"],
        ].forEach(([u, w, h, c, o]) => {
          const p = G(
            g,
            a[0] + (b[0] - a[0]) * u,
            a[1] + (b[1] - a[1]) * u,
            a[2] + (b[2] - a[2]) * u,
            turn,
          );
          M(box(w, h, 0.04, 0.02), c, o, 0.02, p, 0, h * -0.5 - 0.02, 0);
          all.push(p);
        });
        return [...all];
      });
    return {
      put,
      tick() {
        all.forEach((p, i) => (p.rotation.x = Math.sin(now() * 1.9 + i * 0.7) * 0.13));
      },
    };
  }

  const blink = () => AMBER.color.set(Math.sin(now() * 4) > 0 ? "#ffb347" : "#a8500a");
  return { crane, lift, scaffold, hoist, laundry, tape, blink };
}
