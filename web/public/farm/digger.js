/* A patched-up digger that drives round the garden of the mix-up house. It takes earth from one heap
   to the other, turns round, and brings it back. */
const PI = Math.PI,
  SIZE = 1.1,
  /* how far in front of the digger its bucket meets the ground */
  REACH = 1.72 * SIZE,
  ease = (u) => u * u * (3 - 2 * u);

/* The longest bend of free ground: at(angle, r) gives a spot, clear(x, z) says whether the digger fits there. */
export function findTrack(radii, at, clear) {
  const STEP = 0.05,
    FAR = 2.3;
  let best = null;
  for (const r of radii) {
    let from = null;
    /* from straight in front of the house round to its side */
    for (let a = -0.9; a <= FAR; a += STEP) {
      const ok = clear(...at(a, r));
      if (ok) from ??= a;
      if (from != null && (!ok || a + STEP > FAR)) {
        /* the heap at the far end is wider than the digger */
        const to = (ok ? a : a - STEP) - 0.75 / r,
          l = (to - from) * r;
        if (!best || l > best.l) best = { from, to, r, l };
        from = null;
      }
    }
  }
  return best && best.l > 2 * REACH + 2.2 ? best : null;
}

export function digger(K, track, at) {
  const { T, M, G, box, ell, cyl, bake, glow } = K,
    ORA = "#ff9f1c",
    OLN = "#9a5200",
    DARK = "#46505a",
    DLN = "#2b3138",
    EARTH = "#a5754a",
    ELN = "#6b4526",
    all = G(null),
    car = G(all);
  car.scale.setScalar(SIZE);

  /* the tracks, and the cleats that run along the top of them */
  for (const x of [-0.42, 0.42]) {
    M(box(0.3, 0.38, 1.5, 0.17), DARK, DLN, 0.03, car, x, 0.2, 0);
    for (const z of [-0.45, 0, 0.45])
      M(cyl(0.11, 0.11, 0.33, 12), "#b9c8d4", null, 0, car, x, 0.2, z, 0, 0, PI / 2);
  }
  M(box(0.56, 0.18, 0.8, 0.04), "#6d7b88", DLN, 0.022, car, 0, 0.27, 0);
  M(cyl(0.22, 0.24, 0.14, 18), DARK, DLN, 0.022, car, 0, 0.42, 0);
  const cleats = G(car);
  for (const x of [-0.42, 0.42])
    for (let i = 0; i < 7; i++)
      M(box(0.32, 0.05, 0.07, 0.01), DLN, null, 0, cleats, x, 0.4, -0.54 + i * 0.16);

  /* the part that turns: engine, cab, and everything somebody fixed with a spare plate */
  const body = G(car, 0, 0.5, 0);
  M(box(0.98, 0.16, 1.2, 0.05), DARK, DLN, 0.025, body, 0, 0.09, -0.1);
  M(box(0.94, 0.46, 0.56, 0.08), ORA, OLN, 0.035, body, 0, 0.4, -0.42);
  M(box(0.36, 0.28, 0.05, 0.02), "#7cc6b8", "#2f6e64", 0.016, body, 0.2, 0.42, -0.72, 0, 0, 0.12);
  M(box(0.05, 0.24, 0.32, 0.02), "#e97fb4", "#b9507f", 0.016, body, 0.49, 0.42, -0.42, 0.14);
  M(box(0.48, 0.72, 0.56, 0.06), "#ffc93f", OLN, 0.032, body, -0.23, 0.54, 0.17);
  M(box(0.36, 0.36, 0.05, 0.03), glow, null, 0, body, -0.23, 0.64, 0.45);
  M(box(0.05, 0.36, 0.38, 0.03), glow, null, 0, body, -0.47, 0.64, 0.17);
  M(box(0.62, 0.07, 0.7, 0.02), "#c99a6b", ELN, 0.022, body, -0.23, 0.95, 0.17, 0, 0, 0.05);
  M(cyl(0.055, 0.065, 0.5, 10), "#8b9097", DLN, 0.02, body, 0.3, 0.86, -0.46, 0, 0, -0.08);
  const lamp = new T.MeshBasicMaterial({ color: "#ff9a2e" });
  M(ell(0.08, 0.09, 0.08), lamp, OLN, 0.018, body, -0.36, 1.06, 0.02);
  const smoke = [0, 1, 2].map(() => {
    const p = G(body, 0.32, 1.1, -0.46);
    M(ell(0.13, 0.12, 0.13), "#dfe4e8", null, 0, p).castShadow = false;
    return p;
  });

  /* the arm: two bars and a bucket, each hanging from the one before */
  const UP = 1.12,
    LOW = 0.84,
    boom = G(body, 0.22, 0.3, 0.36),
    stick = G(boom, 0, 0, UP),
    pail = G(stick, 0, 0, LOW);
  M(cyl(0.12, 0.12, 0.24, 14), DARK, DLN, 0.02, boom, 0, 0, 0, 0, 0, PI / 2);
  M(box(0.17, 0.2, UP, 0.05), ORA, OLN, 0.03, boom, 0, 0, UP / 2);
  M(box(0.2, 0.24, 0.24, 0.02), "#b9c8d4", "#56636e", 0.018, boom, 0, 0, 0.5, 0, 0, 0.06);
  M(cyl(0.1, 0.1, 0.23, 14), DARK, DLN, 0.02, stick, 0, 0, 0, 0, 0, PI / 2);
  M(box(0.13, 0.16, LOW, 0.04), "#ffc93f", OLN, 0.026, stick, 0, 0, LOW / 2);
  /* open at the top, with its back to the arm */
  M(box(0.46, 0.07, 0.34, 0.02), DARK, DLN, 0.022, pail, 0, -0.42, 0.12);
  M(box(0.46, 0.34, 0.07, 0.02), DARK, DLN, 0.022, pail, 0, -0.27, -0.06);
  for (const x of [-0.21, 0.21])
    M(box(0.05, 0.28, 0.32, 0.02), DARK, DLN, 0.02, pail, x, -0.28, 0.12);
  for (const x of [-0.15, 0, 0.15])
    M(box(0.06, 0.05, 0.13, 0.01), "#cfd6dc", null, 0, pail, x, -0.42, 0.33);
  M(box(0.12, 0.2, 0.08, 0.02), "#b9c8d4", DLN, 0.018, pail, 0, -0.05, -0.01);
  const load = G(pail, 0, -0.29, 0.13);
  M(ell(0.17, 0.12, 0.13), EARTH, ELN, 0.02, load);

  /* two heaps of earth, one past each end of the track */
  const A0 = track.from + REACH / track.r,
    A1 = track.to - REACH / track.r,
    heaps = [track.from, track.to].map((a, i) => {
      const [x, z] = at(a, track.r),
        h = G(all, x, 0, z);
      M(ell(0.62, 0.42, 0.62), EARTH, ELN, 0.035, h, 0, 0.02, 0);
      M(ell(0.34, 0.26, 0.36), "#b98556", ELN, 0.028, h, 0.3 - i * 0.55, 0.06, 0.38);
      M(ell(0.14, 0.11, 0.13), "#b9bec4", "#6d7b88", 0.018, h, -0.5 + i * 0.9, 0.04, 0.42);
      return h;
    });
  {
    const parts = [car, cleats, body, boom, stick, pail, load, ...smoke, ...heaps];
    for (const p of parts) bake(p, new Set(parts.filter((q) => q != p)));
  }

  /* boom, stick and bucket angles: how it holds them on the road, over a heap, in a heap, and tipping out */
  const ROAD = [-1.25, 1.3, 0],
    OVER = [-1.0, 0.95, 0],
    DIG = [-0.58, 1.42, 0.45],
    SCOOP = [-0.72, 1.62, -0.25],
    TIP = [-1.05, 1.1, 1.25],
    PLAN = [
      /* seconds, arm, what happens */
      [0.9, OVER],
      [0.7, TIP, "drop"],
      [0.5, OVER],
      [0.9, DIG],
      [0.9, SCOOP, "take"],
      [0.9, ROAD],
      [2.4, ROAD, "turn"],
    ],
    TURN = PLAN.reduce((n, p) => n + p[0], 0),
    LONG = (A1 - A0) * track.r,
    PACE = 1.7;
  let end = 0,
    mode = "work",
    t = 0,
    u = 0,
    speed = 0,
    gone = 0,
    arm = [...ROAD],
    full = 1,
    puffT = 0;
  const pile = [1, 0.72],
    step = (dt, busy) => {
      if (mode == "drive") {
        const left = (1 - u) * LONG,
          want = busy ? 0 : Math.min(PACE, 0.12 + left * 1.6, 0.25 + u * LONG * 1.6);
        speed += (want - speed) * Math.min(1, dt * 5);
        if (busy && speed < 0.05) speed = 0;
        u = Math.min(1, u + (speed * dt) / LONG);
        gone += speed * dt * (end ? 1 : -1);
        if (u > 0.999) {
          mode = "work";
          t = speed = 0;
        }
        return;
      }
      t += dt;
      if (t >= TURN) {
        mode = "drive";
        end = 1 - end;
        u = 0;
      }
    };

  const pose = () => {
    const goal = end ? A1 : A0,
      start = end ? A0 : A1,
      a = mode == "drive" ? start + (goal - start) * u : goal,
      [x, z] = at(a, track.r),
      [x1, z1] = at(a + 0.01, track.r),
      head = Math.atan2(x1 - x, z1 - z);
    let spin = 0,
      from = ROAD,
      to = ROAD,
      k = 0;
    if (mode == "work") {
      let s = t,
        i = 0;
      while (i < PLAN.length - 1 && s > PLAN[i][0]) s -= PLAN[i++][0];
      k = ease(Math.min(1, s / PLAN[i][0]));
      from = i ? PLAN[i - 1][1] : ROAD;
      to = PLAN[i][1];
      if (PLAN[i][2] == "drop") {
        full = Math.min(full, 1 - k);
        pile[end] = Math.max(pile[end], 0.72 + 0.28 * k);
      }
      if (PLAN[i][2] == "take") {
        full = Math.max(full, k);
        pile[end] = Math.min(pile[end], 1 - 0.28 * k);
      }
      if (PLAN[i][2] == "turn") spin = k;
    }
    arm = from.map((v, i) => v + (to[i] - v) * k);
    /* it looks toward the heap it is at, then turns by way of the open side */
    const out =
        Math.sign(Math.cos(head) * (x - at(a, 0)[0]) - Math.sin(head) * (z - at(a, 0)[1])) || 1,
      look = end ? 0 : PI;
    car.position.set(x, 0, z);
    car.rotation.y = head;
    body.rotation.y = look + (end ? 1 : -1) * out * PI * spin;
    boom.rotation.x = arm[0];
    stick.rotation.x = arm[1];
    /* the bucket stays level by itself; the plan only says how far it tips */
    pail.rotation.x = -arm[0] - arm[1] + arm[2];
    load.scale.setScalar(Math.max(0.001, full));
    heaps.forEach((h, i) => h.scale.set(0.8 + pile[i] * 0.2, pile[i], 0.8 + pile[i] * 0.2));
    cleats.position.z = ((((gone / SIZE) % 0.16) + 0.16) % 0.16) - 0.08;
  };
  pose();
  return {
    g: all,
    tick(dt, busy) {
      step(
        Math.min(dt, 0.1),
        busy(car.position, mode == "drive" ? (end ? 1 : -1) : 0, car.rotation.y),
      );
      pose();
      puffT += dt * (0.5 + speed * 0.5);
      const shake = Math.sin(puffT * 55) * 0.006;
      body.position.y =
        0.5 + Math.abs(shake) + (speed > 0.1 ? Math.abs(Math.sin(gone * 5)) * 0.018 : 0);
      smoke.forEach((p, i) => {
        const v = (puffT + i / 3) % 1;
        p.position.set(0.32 + v * 0.12, 1.16 + v * 0.7, -0.46 - v * 0.2);
        p.scale.setScalar(0.35 + Math.sin(v * PI) * 0.75);
      });
      lamp.color.set(Math.sin(puffT * 9) > 0 ? "#ffb347" : "#a8500a");
    },
  };
}
