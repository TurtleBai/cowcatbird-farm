/* What makes each theme feel like a place: its trees, what stands in the grass, what falls from the sky, and the sea. */
import { finds } from "./finds.js";
import { trees } from "./trees.js";

export function nature(K) {
  const { T, M, G, cyl, memo, TH, PI, WOOD, WDK } = K,
    snowy = TH.falls == "snow";
  /* weather: a box of flakes, leaves or petals that follows the view */
  function weather(leaf) {
    if (!TH.falls) return null;
    const N = snowy ? 320 : 90,
      C = { snow: ["#ffffff"], leaf: TH.leaf.slice(1), petal: ["#ffc4da", "#ffe4ee", "#f7a5c4"] }[
        TH.falls
      ],
      m = new T.InstancedMesh(
        snowy ? new T.SphereGeometry(0.085, 6, 5) : leaf,
        new T.MeshBasicMaterial({ side: T.DoubleSide }),
        N,
      ),
      o = new T.Object3D(),
      c = new T.Color(),
      F = [...Array(N)].map((_, i) => ({
        u: Math.random(),
        v: Math.random(),
        h: Math.random(),
        s: 0.6 + Math.random() * 0.8,
        w: 0.6 + Math.random() * 0.8,
        p: i * 1.7,
      })),
      day = F.map((_, i) => new T.Color(C[i % C.length]));
    m.frustumCulled = false;
    m.renderOrder = 3;
    let was = -1;
    return {
      m,
      /* at: middle of the view, z: how much of the world is on screen */
      tick(t, at, z, night) {
        const S = Math.min(70, z * 1.5),
          H = Math.min(34, 12 + z * 0.5),
          k = Math.min(2.2, 0.75 + z * 0.016);
        if (Math.abs(night - was) > 0.01) {
          F.forEach((_, i) =>
            m.setColorAt(
              i,
              c
                .copy(day[i])
                .lerp(new T.Color(snowy ? "#8f9fd0" : "#3a3a5c"), night * (snowy ? 0.5 : 0.75)),
            ),
          );
          m.instanceColor.needsUpdate = true;
          was = night;
        }
        F.forEach((f, i) => {
          const fall = snowy ? 0.055 : 0.042,
            h = (((f.h - t * fall * f.w) % 1) + 1) % 1,
            sway = snowy ? 0.4 : 1.1,
            wrap = (q, b) => ((((q - b) / S) % 1) + 1) % 1;
          o.position.set(
            at.x + (wrap(f.u * S, at.x) - 0.5) * S + Math.sin(t * f.w + f.p) * sway,
            at.y - 4 + h * H,
            at.z + (wrap(f.v * S, at.z) - 0.5) * S + Math.cos(t * 0.7 * f.w + f.p) * sway,
          );
          if (!snowy) o.rotation.set(t * 1.3 * f.w + f.p, t * 0.8 + f.p, Math.sin(t * 1.9 + f.p));
          const e = Math.min(1, h * 9) * Math.min(1, (1 - h) * 9);
          o.scale.setScalar(k * f.s * e * (snowy ? 1 : TH.falls == "leaf" ? 0.26 : 0.17) + 0.0001);
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      },
    };
  }

  /* small sailing boats between the islands */
  function boats(at) {
    if (!TH.sea) return [];
    return at.map(([x, y, z], i) => {
      const g = G(K.sc, x, y, z, i * 2.2),
        c = ["#e97fb4", "#ff9600", "#00a2f2"][i % 3],
        o = ["#b9507f", "#8a4b00", "#0072b5"][i % 3];
      M(
        memo("sbo", () =>
          new T.SphereGeometry(1, 24, 10, 0, PI * 2, PI / 2, PI / 2).scale(1.5, 0.7, 0.62),
        ),
        c,
        o,
        0.05,
        g,
        0,
        0.42,
        0,
      );
      M(
        memo("sbr", () => new T.CylinderGeometry(1, 1, 0.1, 30).scale(1.53, 1, 0.64)),
        "#fff",
        o,
        0.03,
        g,
        0,
        0.44,
        0,
      );
      M(cyl(0.05, 0.06, 2.7, 8), WOOD, WDK, 0.025, g, 0.1, 1.75, 0);
      const s = new T.Shape();
      s.moveTo(0, 0);
      s.quadraticCurveTo(1.25, 0.25, 1.2, 0.1);
      s.quadraticCurveTo(0.75, 1.5, 0, 2.15);
      M(
        memo("sbs", () => new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false })),
        "#fff",
        o,
        0.035,
        g,
        -0.02,
        0.85,
        0,
        0,
        PI,
      );
      M(
        memo(
          "sbj",
          () =>
            new T.ExtrudeGeometry(
              new T.Shape([new T.Vector2(0, 0), new T.Vector2(1, 0.05), new T.Vector2(0, 1.6)]),
              { depth: 0.05, bevelEnabled: false },
            ),
        ),
        c,
        o,
        0.032,
        g,
        0.22,
        0.85,
        0,
      );
      g.userData = { x, y, z, i };
      return g;
    });
  }
  return { tree: trees(K), find: finds(K), weather, boats };
}
