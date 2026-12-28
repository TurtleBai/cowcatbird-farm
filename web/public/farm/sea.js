/* The sea around the islands and what lives in it: shallows, light on the bottom, foam at the shore, gulls, fish and one shark. */
export function ocean(K) {
  const { T, M, G, ell, cone, memo, cvs, bake, PI, sc, uN, uT, uF, uZ, glsl } = K;

  /* one small tile that repeats: two slopes, a height, and a web of light */
  function ripples() {
    const n = 512,
      h = new Float32Array(n * n),
      out = new Uint8Array(n * n * 4);
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let o = 4, gain = 0.5; o <= 64; o *= 2, gain *= 0.5) {
      const g = Array.from({ length: o * o }, rnd),
        at = (i, j) => g[(i % o) + (j % o) * o];
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const u = (x * o) / n,
            v = (y * o) / n,
            i = Math.floor(u),
            j = Math.floor(v),
            a = (u - i) ** 2 * (3 - 2 * (u - i)),
            b = (v - j) ** 2 * (3 - 2 * (v - j));
          h[x + y * n] +=
            gain *
            ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
              (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b);
        }
    }
    const H = (x, y) => h[((x + n) % n) + ((y + n) % n) * n],
      C = 6,
      dots = Array.from({ length: C * C }, () => [0.1 + rnd() * 0.8, 0.1 + rnd() * 0.8]),
      byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const k = (x + y * n) * 4,
          u = (x * C) / n + (H(x, y) - 0.5) * 1.5,
          v = (y * C) / n + (H(x + 180, y + 80) - 0.5) * 1.5;
        let near = 9,
          next = 9;
        for (let i = Math.floor(u) - 1; i < Math.floor(u) + 2; i++)
          for (let j = Math.floor(v) - 1; j < Math.floor(v) + 2; j++) {
            const p = dots[((i + C) % C) + ((j + C) % C) * C],
              d = Math.hypot(i + p[0] - u, j + p[1] - v);
            if (d < near) [near, next] = [d, near];
            else next = Math.min(next, d);
          }
        out[k] = byte(0.5 + (H(x + 1, y) - H(x - 1, y)) * 16);
        out[k + 1] = byte(0.5 + (H(x, y + 1) - H(x, y - 1)) * 16);
        out[k + 2] = byte(H(x, y));
        out[k + 3] = byte(0.8 * Math.exp(-(next - near) * 11) + 0.2 * Math.exp(-(next - near) * 4));
      }
    const t = new T.DataTexture(out, n, n, T.RGBAFormat);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }
  /* stones and weed on the bottom, one tile as well */
  function bottom() {
    const t = cvs(256, 256, (g) => {
      const C = ["#5fb7b4", "#4a9fae", "#79c9b8", "#3f8fa8", "#8bd3bf"];
      let s = 3;
      const rnd = () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
      };
      const stone = (x, y, r, c) => {
        const w = 0.8 + rnd() * 0.4,
          a = rnd() * 6;
        for (const dx of [-256, 0, 256])
          for (const dy of [-256, 0, 256]) {
            const path = (k, ox, oy) => {
              g.beginPath();
              for (let i = 0; i <= 14; i++) {
                const u = (i / 14) * PI * 2,
                  q = r * k * (1 + 0.1 * Math.sin(u * 3 + a) + 0.06 * Math.sin(u * 5 + a * 2));
                g.lineTo(x + dx + ox + Math.cos(u) * q, y + dy + oy + Math.sin(u) * q * w);
              }
              g.fill();
            };
            g.globalAlpha = 0.9;
            g.fillStyle = c;
            path(1, 0, 0);
            g.globalAlpha = 0.3;
            g.fillStyle = "#d9fff0";
            path(0.62, -r * 0.16, -r * 0.2);
          }
      };
      for (let i = 0; i < 9; i++) {
        const x = rnd() * 256,
          y = rnd() * 256,
          r = 13 + rnd() * 15;
        for (let k = 0; k < 4; k++)
          stone(
            x + Math.cos(k * 2.1 + i) * r * 1.3 * (k > 0),
            y + Math.sin(k * 2.1 + i) * r * (k > 0),
            r * (k ? 0.35 + rnd() * 0.4 : 1),
            C[(i + k) % 5],
          );
      }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }

  /* water: every island has a shelf, and the bed falls away from it */
  function water(I, y, fall, islets) {
    const L = Object.values(I),
      A = [
        ...L.map((q) => new T.Vector4(q.x, q.z, q.R, q.s)),
        ...islets.map(([x, z, r, s]) => new T.Vector4(x, z, r, s)),
      ],
      B = A.map(() => 0.9),
      depth = (d) =>
        d < 1
          ? 0.96
          : d < 2.05
            ? 0.955 - (d - 1) * 0.09
            : d < 3
              ? 0.86 - (d - 2.05) * 0.126
              : Math.max(0.3, 0.74 - (d - 3) * 0.14),
      N = A.length,
      m = new T.Mesh(
        new T.PlaneGeometry(1000, 1000).rotateX(-PI / 2),
        new T.ShaderMaterial({
          uniforms: {
            uN,
            uT,
            uF,
            uZ,
            A: { value: A },
            B: { value: B },
            W: { value: ripples() },
            S: { value: bottom() },
            uW: { value: new T.Vector2(...fall) },
          },
          vertexShader:
            "varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}",
          fragmentShader: `varying vec2 p;uniform float uN,uT,uZ;uniform vec3 uF;uniform vec2 uW;uniform vec4 A[${N}];uniform float B[${N}];uniform sampler2D W,S;
void main(){
float d=60.;
for(int i=0;i<${N};i++){if(B[i]<.02)continue;vec2 q=p-A[i].xy;float l=length(q),r=A[i].z*B[i];if(l-r*1.11>d)continue;
float a=atan(q.y,q.x),s=A[i].w;d=min(d,l-r*(1.+.055*sin(2.*a+s)+.035*sin(3.*a+s*2.1)+.016*sin(5.*a+s)));}
vec4 a=texture2D(W,p*vec2(.030,.036)+uT*vec2(.0052,-.0081)),b=texture2D(W,p.yx*vec2(.071,.083)+uT*vec2(-.0112,.0073)+a.b*.05),e=texture2D(W,p*vec2(.19,.23)+uT*vec2(.021,.013));
float bank=texture2D(W,p*.0061+.37).b;
vec2 s=(a.rg-.5)*.62+(b.rg-.5)*.5+(e.rg-.5)*.2;
/* from the pale shelf down to deep blue, with a few sandbanks far out */
float z=d+(a.b-.5)*3.2,f=smoothstep(.4,6.5,z),far=smoothstep(5.,26.,d+(bank-.5)*30.);
vec3 c=mix(${glsl("#5ed3d3")},${glsl("#24a4cc")},f);c=mix(c,${glsl("#1680bd")},far);
c=mix(c,${glsl("#3fc0cf")},smoothstep(.56,.72,bank)*.5*f);
/* the bottom, bent by the waves above it */
vec4 k=texture2D(S,p*.052+s*.03);
float seen=(1.-smoothstep(3.4,7.5,z))*.62+smoothstep(.6,.72,bank)*.34;
c=mix(c,mix(k.rgb,c,.42),k.a*seen);
/* sunlight drawn into a web by the surface */
vec2 g=p+s*1.6;
float w1=texture2D(W,g*.06+uT*vec2(.006,.0045)).a,w2=texture2D(W,g.yx*.052-uT*vec2(.0038,.0066)).a,web=w1*w2*1.1+w1*.16+w2*.1;
c+=${glsl("#8fe6d2")}*web*mix(mix(.62,.34,far),mix(.26,.1,far),uZ);
/* the slopes facing the sky are paler, the ones facing away deeper */
c*=1.+(a.g-.5)*.34+(b.g-.5)*mix(.26,.12,uZ);
c=mix(c,${glsl("#a5ecff")},mix(.2,.1,uZ)*smoothstep(.06,.3,s.y));
/* darker right under the shore, then a thin line of foam and a broken one after it */
c*=mix(vec3(.55,.74,.84),vec3(1.),smoothstep(-.1,1.25,d));
float t=d-.2-.09*sin(uT*.9+a.b*9.)-(b.b-.5)*.5,l1=(1.-smoothstep(.05,.12,abs(t)))*smoothstep(.2,.42,a.b),l2=(1.-smoothstep(.02,.07,abs(t-.55-.12*sin(uT*.6))))*smoothstep(.5,.62,b.b);
float foam=max(l1*.95,l2*.7);
/* where the waterfall lands */
float q=length((p-uW)*vec2(1.,1.))+(b.b-.5)*1.1+(e.b-.5)*.7,ring=fract(uT*.32);
foam=max(foam,(1.-smoothstep(.75,1.05,q))*.95);foam=max(foam,(1.-smoothstep(.03,.1,abs(q-1.1-ring*1.7)))*(1.-ring)*.6);
/* glitter in loose patches that drift */
float patchy=smoothstep(.55,.74,texture2D(W,p*vec2(.013,.017)+uT*vec2(.0016,.0011)).b)*smoothstep(1.,3.,d);
float hot=smoothstep(.2,.42,s.y*1.5+(e.b-.5)*.7+(b.b-.5)*.55);
float spark=hot*patchy;
vec2 u=vec2(p.x-p.y,(p.x+p.y)*.58)*.3,v=floor(u);vec4 o=texture2D(W,(v+.5)*.1373);vec2 h=abs(fract(u)-.5-(o.rg-.5)*.6);
float tw=smoothstep(.93,1.,sin(uT*(1.1+o.b)+o.r*50.)),star=(1.-smoothstep(.0,.11,h.x+h.y+60.*h.x*h.y))*tw*smoothstep(2.,4.,d);
c*=mix(vec3(1.),vec3(.17,.23,.42),uN);
vec3 white=mix(${glsl("#f4fffb")},${glsl("#7f97cf")},uN);
c=mix(c,white,min(.95,foam));
c+=white*(spark*mix(.62,.3,uN)*mix(1.,.6,uZ)+star*.8*(1.-uZ));
/* the campfire catches the waves at night */
c+=uN*vec3(1.,.42,.12)*smoothstep(.02,.3,s.y+.06)*.45*exp(-max(0.,length(p-uF.xz)-6.)*.5);
gl_FragColor=vec4(c,1.);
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
      /* the loose islets are put away while islands are being moved */
      islets: (on) => B.fill(on ? 0.9 : 0, L.length),
      tick() {
        L.forEach((q, i) => (B[i] = (q.grow ? (q.c > 0.05 ? q.c : 0) : 1) * depth(q.y - y)));
      },
    };
  }

  /* spots of open water, the roomiest first */
  function open(I, box, room, bridges) {
    const L = Object.values(I),
      out = [];
    for (let u = box.l; u <= box.r; u += 1.5)
      for (let w = box.t; w <= box.b; w += 1.5) {
        const x = (w + u) * Math.SQRT1_2,
          z = (w - u) * Math.SQRT1_2,
          d = Math.min(
            ...L.map((q) => Math.hypot(x - q.x, z - q.z) - q.R),
            ...bridges.map(([a, b]) => Math.hypot(x - a, z - b) + 0.6),
          );
        if (d > room) out.push([x, z, d]);
      }
    return out;
  }

  const GREY = "#b9c6d3",
    LINE = "#4c6076";
  function gull() {
    const g = G(sc),
      b = G(g),
      wing = (s) =>
        memo("gullw" + s, () => {
          const q = new T.Shape();
          q.moveTo(0, -0.2);
          q.quadraticCurveTo(0.75, -0.42, 1.5, 0.12);
          q.quadraticCurveTo(0.8, 0.12, 0, 0.26);
          const e = new T.ExtrudeGeometry(q, { depth: 0.05, bevelEnabled: false }).rotateX(PI / 2);
          return s < 0 ? e.rotateZ(PI) : e;
        });
    M(ell(0.2, 0.18, 0.46), "#ffffff", LINE, 0.035, b);
    M(ell(0.16, 0.16, 0.18), "#ffffff", LINE, 0.035, b, 0, 0.1, 0.46);
    M(cone(0.06, 0.22), "#ff9f2e", null, 0, b, 0, 0.08, 0.7, PI / 2);
    M(cone(0.16, 0.36, 0.4), "#ffffff", LINE, 0.03, b, 0, 0.02, -0.52, -PI / 2);
    const arms = [1, -1].map((s) => {
      const a = G(b, s * 0.12, 0.08, 0.02);
      M(wing(s), GREY, LINE, 0.032, a);
      M(ell(0.2, 0.05, 0.12), "#39485a", null, 0, a, s * 1.32, -0.02, 0.07);
      return a;
    });
    arms.forEach((a) => bake(a, new Set()));
    bake(b, new Set(arms));
    return { g, b, arms };
  }
  /* a flat fish seen through the water */
  const shape = (k, pts) =>
    memo(k, () => {
      const s = new T.Shape();
      s.moveTo(...pts[0]);
      s.splineThru(pts.slice(1).map((p) => new T.Vector2(...p)));
      return new T.ShapeGeometry(s, 24).rotateX(PI / 2);
    });
  const FISH = [
      [0, 0.62],
      [0.11, 0.38],
      [0.1, 0.02],
      [0.03, -0.36],
      [0.16, -0.62],
      [0, -0.52],
      [-0.16, -0.62],
      [-0.03, -0.36],
      [-0.1, 0.02],
      [-0.11, 0.38],
      [0, 0.62],
    ],
    SHARK = [
      [0, 1.7],
      [0.3, 1.1],
      [0.36, 0.55],
      [0.98, 0],
      [0.32, 0.05],
      [0.2, -0.8],
      [0.09, -1.35],
      [0.52, -1.95],
      [0, -1.66],
      [-0.42, -1.85],
      [-0.09, -1.35],
      [-0.2, -0.8],
      [-0.32, 0.05],
      [-0.98, 0],
      [-0.36, 0.55],
      [-0.3, 1.1],
      [0, 1.7],
    ];

  function life(I, box, y, bridges) {
    const shade = (o) =>
        new T.MeshBasicMaterial({
          color: "#0b4f7c",
          transparent: true,
          opacity: o,
          depthWrite: false,
          side: T.DoubleSide,
        }),
      foam = new T.MeshBasicMaterial({
        color: "#f2fffc",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: T.DoubleSide,
      }),
      day = new T.Color("#f2fffc"),
      dim = new T.Color("#7f97cf"),
      stay = [],
      spots = open(I, box, 4.6, bridges).filter((p) => p[2] < 7.5),
      /* near the islands, where someone will see it */
      close = open(I, box, 3.2, bridges).filter((p) => p[2] < 6.5),
      some = (L, i) => L[Math.floor(((i * 0.618034) % 1) * L.length)];

    /* two small schools */
    const N = 6,
      fish = new T.InstancedMesh(shape("fishy", FISH), shade(0.34), N * 2),
      o = new T.Object3D();
    fish.frustumCulled = false;
    fish.renderOrder = -40;
    sc.add(fish);
    stay.push(fish);
    const home = [some(close, 3), some(close, 7)];

    /* the shark: a shadow, a fin and its wake */
    const shark = G(sc),
      body = new T.Mesh(shape("sharky", SHARK), shade(0.44)),
      fin = memo("sharkfin", () => {
        const s = new T.Shape();
        s.moveTo(0.42, 0);
        s.quadraticCurveTo(0.1, 0.72, -0.36, 0.86);
        s.quadraticCurveTo(-0.14, 0.4, -0.3, 0);
        return new T.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false })
          .translate(0, 0, -0.035)
          .rotateY(-PI / 2);
      }),
      top = G(shark),
      wake = new T.Mesh(
        memo("wake", () => {
          const P = [],
            X = [];
          for (const s of [-1, 1])
            for (let i = 0; i <= 10; i++) {
              const u = i / 10,
                k = P.length / 3,
                w = 0.09 * (1 - u);
              P.push(s * (0.06 + u * 0.75), 0, 0.35 - u * 2.6);
              P.push(s * (0.06 + u * 0.75 + w), 0, 0.35 - u * 2.6);
              if (i < 10) X.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
            }
          const g = new T.BufferGeometry();
          g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
          g.setIndex(X);
          return g;
        }),
        foam,
      );
    body.renderOrder = -40;
    wake.renderOrder = -39;
    wake.position.y = 0.05;
    shark.add(body, wake);
    M(fin, "#7d93a8", "#33475a", 0.035, top, 0, 0, 0);
    shark.scale.setScalar(1.35);
    stay.push(shark);

    /* now and then a fish jumps */
    const jump = G(sc),
      leap = G(jump),
      ring = new T.Mesh(
        new T.RingGeometry(0.86, 1, 36).rotateX(-PI / 2),
        new T.MeshBasicMaterial({ color: "#f2fffc", transparent: true, depthWrite: false }),
      );
    M(ell(0.13, 0.19, 0.4), "#ff9a4a", "#a8501a", 0.03, leap);
    M(cone(0.2, 0.3, 0.3), "#ffb970", "#a8501a", 0.026, leap, 0, 0, -0.48, PI / 2);
    M(ell(0.1, 0.1, 0.24), "#fff1dc", null, 0, leap, 0, -0.1, 0.04);
    ring.position.y = 0.05;
    ring.renderOrder = -39;
    jump.add(ring);
    stay.push(jump);

    const gulls = [gull(), gull(), gull()];
    stay.push(...gulls.map((q) => q.g));

    return {
      stay,
      tick(t, night) {
        foam.color.lerpColors(day, dim, night);
        ring.material.color.copy(foam.color);
        home.forEach((c, s) => {
          for (let i = 0; i < N; i++) {
            const k = i + s * N,
              way = s ? -1 : 1,
              a = way * (t * (0.2 + s * 0.04) - (i >> 1) * 0.34 - (i % 2) * 0.15),
              r = 1.75 + ((i * 5) % 4) * 0.26 + Math.sin(t * 0.7 + i * 2) * 0.1;
            o.position.set(
              (c?.[0] || 0) + Math.cos(a) * r,
              y + 0.03,
              (c?.[1] || 0) + Math.sin(a) * r,
            );
            o.rotation.y = -a + (s ? PI : 0) + Math.sin(t * 6 + i * 2) * 0.16;
            o.scale.setScalar(c ? 0.62 + (i % 3) * 0.13 : 0.0001);
            o.updateMatrix();
            fish.setMatrixAt(k, o.matrix);
          }
        });
        fish.instanceMatrix.needsUpdate = true;

        /* up for half a minute, then gone for a while, then somewhere else */
        {
          const T0 = 75,
            u = t + 58,
            n = Math.floor(u / T0),
            q = u % T0,
            up = Math.max(0, Math.min(1, q / 5, (32 - q) / 5)),
            c = spots.length && some(spots, n * 7 + 1),
            a = t * 0.34;
          shark.visible = up > 0 && !!c;
          if (shark.visible) {
            const r = 2.4;
            shark.position.set(c[0] + Math.cos(a) * r, y + 0.04, c[1] + Math.sin(a) * r);
            shark.rotation.y = -a + Math.sin(t * 2.2) * 0.07;
            body.material.opacity = 0.44 * up;
            foam.opacity = 0.5 * up;
            top.position.y = -1 + up * 0.98;
          }
        }
        {
          const T0 = 19,
            n = Math.floor(t / T0),
            u = (t % T0) / 1.15,
            c = some(close, n + 2);
          jump.visible = u < 2.4 && !!c;
          if (jump.visible) {
            const h = Math.sin(Math.min(1, u) * PI),
              e = u < 1 ? 0 : Math.min(1, (u - 1) / 1.4);
            jump.position.set(c[0], y, c[1]);
            jump.rotation.y = n * 2.1;
            leap.visible = u < 1;
            leap.position.set(0, -0.25 + h * 1.5, (u - 0.5) * 1.9);
            leap.rotation.x = (Math.min(1, u) - 0.5) * 2.3;
            ring.position.z = u < 1 ? -0.95 : 0.95;
            const w = u < 1 ? u : e;
            ring.scale.setScalar(0.15 + w * 0.95);
            ring.material.opacity = 0.8 * (1 - w);
          }
        }
        /* three gulls cross the view, glide a little, and are gone */
        {
          const T0 = 44,
            u = t + 34,
            n = Math.floor(u / T0),
            q = (u % T0) / 24,
            s = n % 2 ? -1 : 1,
            wide = box.r - box.l + 60,
            lane = box.t + (box.b - box.t) * (0.2 + 0.6 * ((n * 0.618) % 1));
          gulls.forEach(({ g, b, arms }, i) => {
            const k = q - [0, 0.035, 0.05][i],
              du = s * (k - 0.5) * wide + (box.l + box.r) / 2,
              dw = lane + [0, 1.9, -1.6][i] + Math.sin(k * 7 + n) * 3;
            g.visible = k > 0 && k < 1;
            if (!g.visible) return;
            g.position.set(
              (dw + du) * Math.SQRT1_2,
              10.5 + Math.sin(t * 0.8 + i * 2) * 0.35,
              (dw - du) * Math.SQRT1_2,
            );
            const slope = (Math.cos(k * 7 + n) * 21) / wide;
            g.rotation.y = Math.atan2(slope + s, slope - s);
            b.rotation.z = Math.sin(t * 0.7 + i) * 0.12;
            /* a few beats, then a glide */
            const beat = Math.max(0, Math.sin(t * 0.9 + i * 1.7)) ** 0.5,
              f = Math.sin(t * 9 + i) * 0.5 * beat + 0.12;
            arms[0].rotation.z = f;
            arms[1].rotation.z = -f;
          });
        }
      },
    };
  }
  return { water, life };
}
