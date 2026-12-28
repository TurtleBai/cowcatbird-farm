/* What makes each theme feel like a place: its trees, what lies in the grass, what falls from the sky, and the sea. */
export function nature(K) {
  const { T, M, G, box, ell, cyl, cone, taper, tube, memo, lathe, TH, PI, WOOD, WDK } = K,
    snowy = TH.falls == "snow";
  /* a pine: skirts of branches, each with a wavy hem */
  const skirt = (r, h, n, key, low = 0) =>
    memo("pine" + [r, h, n, key], () => {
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
          P.push(
            Math.sin(a) * q,
            h * v - (1 - v) ** 3 * (0.16 + 0.12 * w) * (low || 1),
            Math.cos(a) * q,
          );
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
  function pine(g, i) {
    const tall = 0.92 + (i % 3) * 0.12,
      green = snowy ? [TH.leaf[0], TH.leaf[1]] : [TH.leaf[1], TH.leaf[2]];
    M(
      taper(
        [
          [0, -0.1, 0],
          [0.02, 0.5, 0],
          [0, 1.2, 0],
        ],
        0.26,
        0.17,
        0.6,
      ),
      WOOD,
      WDK,
      0.045,
      g,
    );
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257 + i;
      M(
        taper(
          [
            [Math.cos(a) * 0.1, 0.24, Math.sin(a) * 0.1],
            [Math.cos(a) * 0.36, 0.06, Math.sin(a) * 0.36],
            [Math.cos(a) * 0.52, -0.06, Math.sin(a) * 0.52],
          ],
          0.11,
          0.03,
          0.8,
          8,
        ),
        WOOD,
        WDK,
        0.03,
        g,
      );
    }
    [
      [1.18, 1.25, 0.7, 9],
      [0.98, 1.15, 1.42, 8],
      [0.76, 1.05, 2.08, 7],
      [0.52, 1.0, 2.7, 6],
    ].forEach(([r, h, y, n], k) => {
      const c = "#" + new T.Color(green[0]).lerp(new T.Color(green[1]), k / 3.4).getHexString();
      M(skirt(r, h, n, 0), c, TH.leafLine, 0.05, g, 0, y * tall, 0, 0, i + k);
      if (snowy)
        M(
          skirt(r * 0.8, h * 0.86, n, 1, 1.6),
          "#ffffff",
          "#b9d2e6",
          0.022,
          g,
          0,
          y * tall + 0.2,
          0,
          0,
          i + k + 0.3,
        );
    });
  }
  function palm(g, i) {
    const b = 0.5 + (i % 3) * 0.16,
      a = i * 1.9,
      cx = Math.cos(a) * b,
      cz = Math.sin(a) * b,
      H = 3 + (i % 2) * 0.4,
      P = [
        [0, -0.1, 0],
        [cx * 0.25, H * 0.35, cz * 0.25],
        [cx * 0.68, H * 0.7, cz * 0.68],
        [cx * 1.1, H, cz * 1.1],
      ];
    M(taper(P, 0.25, 0.14, 0.7, 18), "#c79a63", "#7d5636", 0.045, g);
    const c = new T.CatmullRomCurve3(P.map((p) => new T.Vector3(...p)));
    for (let k = 1; k < 8; k++) {
      const p = c.getPoint(k / 8);
      M(
        memo("prg" + k, () =>
          new T.TorusGeometry(0.235 - k * 0.0115, 0.028, 5, 18).rotateX(PI / 2),
        ),
        "#a87a45",
        null,
        0,
        g,
        p.x,
        p.y,
        p.z,
      );
    }
    const top = G(g, cx * 1.1, H, cz * 1.1);
    for (let k = 0; k < 9; k++) {
      const f = G(top, 0, 0.02, 0, (k / 9) * PI * 2 + i);
      f.rotation.order = "YXZ";
      f.rotation.x = k % 2 ? 0.12 : -0.2;
      M(
        memo("frond", () => {
          /* one leaf: a folded blade with a toothed edge that hangs over */
          const V = [],
            X = [],
            n = 16;
          for (let j = 0; j <= n; j++) {
            const u = j / n,
              y = Math.sin(u * 1.5) * 0.62 - u * u * 1.25,
              z = u * 1.75,
              w = 0.36 * Math.sin(Math.min(1, u * 1.12 + 0.06) * PI) ** 0.6 * (j % 2 ? 1 : 0.62);
            V.push(-w, y - w * 0.45, z - 0.08, 0, y, z, w, y - w * 0.45, z - 0.08, 0, y - 0.05, z);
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
          q.setAttribute("position", new T.Float32BufferAttribute(V, 3));
          q.setIndex(X);
          const s = q.toNonIndexed();
          s.computeVertexNormals();
          return s;
        }),
        k % 2 ? TH.leaf[1] : TH.leaf[2],
        TH.leafLine,
        0.035,
        f,
      );
    }
    for (let k = 0; k < 3; k++)
      M(
        ell(0.15, 0.16, 0.15),
        "#8a5a34",
        "#4a2f1a",
        0.026,
        top,
        Math.sin(k * 2.1) * 0.18,
        -0.12,
        Math.cos(k * 2.1) * 0.18,
      );
  }
  /* little finds: [name, how many per island] */
  const FINDS = {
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
  };
  const finds = [
    ...(TH.snowmen ? [["snowman", 0.75]] : []),
    ...(TH.mushrooms ? [["mushrooms", 2]] : []),
    ...(TH.shells
      ? [
          ["parasol", 0.55],
          ["shells", 1.6],
        ]
      : []),
  ];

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

  /* the sea: shallow and bright round every island, with foam that breathes */
  function sea(I, y, uN, uT, glsl) {
    if (!TH.sea) return null;
    const L = Object.values(I),
      A = L.map((q) => new T.Vector4(q.x, q.z, q.R, q.s)),
      B = L.map(() => new T.Vector4(1, 0.9, 0, 0)),
      depth = (d) =>
        d < 1
          ? 0.96
          : d < 2.05
            ? 0.955 - (d - 1) * 0.09
            : d < 3
              ? 0.86 - (d - 2.05) * 0.126
              : Math.max(0.3, 0.74 - (d - 3) * 0.14),
      m = new T.Mesh(
        new T.PlaneGeometry(1000, 1000).rotateX(-PI / 2),
        new T.ShaderMaterial({
          uniforms: { uN, uT, A: { value: A }, B: { value: B } },
          vertexShader:
            "varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}",
          fragmentShader: `varying vec2 p;uniform float uN,uT;uniform vec4 A[${L.length}];uniform vec4 B[${L.length}];
float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
void main(){float d=1e3;
for(int i=0;i<${L.length};i++){vec2 q=p-A[i].xy;float a=atan(q.y,q.x),s=A[i].w,r=A[i].z*B[i].x*B[i].y*(1.+.055*sin(2.*a+s)+.035*sin(3.*a+s*2.1)+.016*sin(5.*a+s));if(B[i].x>.05)d=min(d,length(q)-r);}
float w=n(p*.55+vec2(uT*.18,-uT*.12))-.5,b=n(p*.14+uT*.03);
vec3 c=mix(${glsl("#5fd0dd")},${glsl("#3bb0cf")},smoothstep(1.5,9.,d+w*2.5));c=mix(c,${glsl("#2f9cc2")},smoothstep(8.,24.,d+b*6.));
c=mix(${glsl("#a9ecec")},c,smoothstep(.6,2.6,d+w*1.1));
float e=.42+.2*sin(uT*.9+p.x*.12)+w*.55,f=1.-smoothstep(e,e+.09,d);
float g=1.7+.35*sin(uT*.7+1.4)+w*1.1,r2=smoothstep(g-.1,g-.04,d)*(1.-smoothstep(g+.05,g+.12,d))*step(.42,n(p*.9+3.));
/* short drawn waves out on the open water */
vec2 q=vec2((p.x-p.y)*.5,(p.x+p.y)*1.25);q.y+=sin(q.x*1.1+uT*.5)*.55;float l=fract(q.y*.5+uT*.03),k=n(vec2(q.x*.42+floor(q.y*.5+uT*.03)*7.3,floor(q.y*.5+uT*.03)*3.1));
float v=smoothstep(.0,.03,l)*(1.-smoothstep(.07,.1,l))*smoothstep(.66,.7,k)*smoothstep(2.6,4.5,d);
c=mix(c,${glsl("#e9fdfd")},max(f,max(r2*.7,v*.5)));
c*=mix(vec3(1.),vec3(.16,.2,.42),uN);c+=uN*v*vec3(.12,.14,.2);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
        }),
      );
    m.position.y = y;
    m.frustumCulled = false;
    m.renderOrder = -50;
    return {
      m,
      shift: (k, x, z) => A[Object.keys(I).indexOf(k)].setX(x).setY(z),
      tick() {
        L.forEach((q, i) => B[i].set(q.grow ? (q.c > 0.05 ? q.c : 0) : 1, depth(q.y - y), 0, 0));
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
  return { tree: { pine, palm }[TH.tree], finds, make: FINDS, weather, sea, boats };
}
