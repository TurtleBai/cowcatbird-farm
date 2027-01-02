/* T3 hands this frame its live data; see src/cowcatbird/FarmPage.tsx. Opened by itself, it shows a made-up farm. */
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ANIMALS, KINDS } from "./animals.js";
import { TYPES } from "./buildings.js";
import { homes } from "./homes.js";
import { digger, findTrack } from "./digger.js";
import { kit, models } from "./models.js";
import { models2 } from "./models2.js";
import { mixup } from "./mixup.js";
import { editor } from "./edit.js";
import { nature } from "./nature.js";
import { ocean } from "./sea.js";
import { props } from "./props.js";
import { moveIn, pipe, renumber, softBox, weld } from "./shapes.js";
import { SLOTS, bridges, place as cellPlace, settle, slotOf } from "./layout.js";
import { THEMES } from "./themes.js";

const farm = window.frameElement?.farm ?? (await import("./demo.js")).demo();
const keep = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem("cowcatbird:" + k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem("cowcatbird:" + k, JSON.stringify(v));
    } catch {}
  },
  drop(k) {
    try {
      localStorage.removeItem("cowcatbird:" + k);
    } catch {}
  },
};
/* The whole land is laid out from the first news. T3 can take a while to have any, so until then the
   farm stands as it was last time, without its animals. The very first time there is nothing to go by
   and it waits; a farm with no projects yet still gets built. */
let onNews = null,
  got = null,
  arrived = null;
const whole0 = (d) => d?.projects?.length > 0 && d.machines?.length > 0;
farm.on((d) => {
  if (onNews) return onNews(d);
  got = d;
  if (whole0(d)) arrived?.();
});
const before = keep.get("last", null);
if (!whole0(got) && !whole0(before))
  await new Promise((done) => {
    arrived = done;
    setTimeout(done, 6000);
  });
const news0 = whole0(got)
  ? got
  : whole0(before)
    ? { ...before, agents: [], old: true }
    : (got ?? { machines: [], projects: [], agents: [] });
/* the map: who lives where, kept between visits so nothing ever moves around */
const MOST = 16,
  MAP = keep.get("map", { homes: {}, projects: {} }),
  THEME = THEMES[keep.get("theme", "plains")] ? keep.get("theme", "plains") : "plains",
  TH = THEMES[THEME],
  KS = KINDS.filter(
    (k) => MAP.homes[k] || news0.homes?.[k] || news0.machines.some((m) => m.kind == k),
  ),
  wanted = (d) => {
    const old = Object.keys(MAP.projects);
    return [
      ...old,
      ...d.projects
        .filter((p) => !old.includes(p.id))
        .sort((a, b) => (b.last || 0) - (a.last || 0))
        .map((p) => p.id),
    ].slice(0, MOST);
  },
  PID = wanted(news0),
  /* the island where chats without a project go has a building of its own */
  isLoose = (id, d) => d.projects.some((p) => p.id == id && p.loose),
  BIG = Object.keys(TYPES).find((t) => TYPES[t].loose);
{
  const at = settle(
      [...KS.map((k) => "@" + k), ...PID],
      {
        ...Object.fromEntries(KS.map((k) => ["@" + k, MAP.homes[k]?.slot])),
        ...Object.fromEntries(PID.map((id) => [id, MAP.projects[id]?.slot])),
      },
      MAP.mine,
    ),
    used = PID.map((id) => MAP.projects[id]?.type);
  MAP.homes = Object.fromEntries(KS.map((k) => [k, { slot: slotOf(at["@" + k]) }]));
  MAP.projects = Object.fromEntries(
    PID.map((id) => {
      const old = MAP.projects[id],
        loose = old?.loose || isLoose(id, news0);
      let type = loose && !old?.loose ? BIG : old?.type;
      if (!TYPES[type]) {
        const n = (t) => used.filter((q) => q == t).length;
        type = Object.keys(TYPES)
          .filter((t) => t != BIG)
          .sort((a, b) => n(a) - n(b))[0];
        used.push(type);
      }
      return [id, { slot: slotOf(at[id]), type, ...(loose && { loose }) }];
    }),
  );
  keep.set("map", MAP);
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"),
  $ = (i) => document.getElementById(i),
  W = $("w"),
  cv = $("c"),
  V = (x, y, z) => new T.Vector3(x, y, z),
  R = Math.random,
  PI = Math.PI;
let ren;
try {
  ren = new T.WebGLRenderer({ canvas: cv, antialias: true });
} catch (e) {
  $("err").style.display = "grid";
  throw e;
}
/* shapes live only on the graphics card, so if it is reset the farm starts over; leaving hands everything back */
cv.addEventListener("webglcontextrestored", () => location.reload());
addEventListener("pagehide", (e) => {
  if (!e.persisted) ren.forceContextLoss();
});
const LITE = innerWidth < 600;
let sharp = Math.min(devicePixelRatio, LITE ? 1.5 : 2);
/* asking whether each program came out right makes the page wait for it */
ren.debug.checkShaderErrors = !!farm.demo;
ren.shadowMap.enabled = true;
ren.shadowMap.autoUpdate = false;
let fr = 0;
ren.shadowMap.type = T.PCFSoftShadowMap;
const sc = new T.Scene();
sc.background = new T.Color(TH.bg);
const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 260);
const hemi = new T.HemisphereLight("#ffffff", "#ffdcb8", 1.55),
  sun = new T.DirectionalLight("#fff3dc", 2);
sun.position.set(14, 50.4, 29.4);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(LITE ? 1024 : 2048);
Object.assign(sun.shadow.camera, { near: 1, far: 190 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.04;
sc.add(hemi, sun);
/* toon + coloured outline helper */
const gm = new T.DataTexture(new Uint8Array([165, 220, 255]), 3, 1, T.RedFormat);
gm.minFilter = gm.magFilter = T.NearestFilter;
gm.needsUpdate = true;
const uN = { value: 0 },
  uF = { value: new T.Vector3() },
  uT = { value: 0 },
  /* 0 up close, 1 with the whole farm in view */
  uZ = { value: 0 };
/* a line sits a hair behind its own shape, so parts that touch do not leave slivers of line on each other.
   Animals want the line between an arm and a belly, so theirs comes forward: less than a line is wide, so it
   never covers its own shape */
const behind = (s, fur) => {
  s.uniforms.uB = { value: fur ? -0.00013 : 0.0005 };
  s.vertexShader =
    "uniform float uB;\n" +
    s.vertexShader.replace(
      "#include <project_vertex>",
      "#include <project_vertex>\ngl_Position.z+=uB;",
    );
};
/* outlines dim with the scene at night and warm up near the campfire */
const BRIGHT = new Set(Object.values(ANIMALS).map((a) => a.c)),
  nightLine = (s, c) => {
    s.uniforms.uN = uN;
    s.uniforms.uF = uF;
    const k = BRIGHT.has(c) ? "vec3(.13,.14,.23)" : "vec3(.17,.18,.34)";
    s.vertexShader =
      "varying vec3 vWp;\n" +
      s.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWp=(modelMatrix*q).xyz;}",
      );
    s.fragmentShader =
      "uniform float uN;uniform vec3 uF;varying vec3 vWp;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n{float g=1.-smoothstep(1.5,8.5,distance(vWp,uF));diffuseColor.rgb*=mix(vec3(1.),mix(" +
          k +
          ",vec3(.5,.34,.26),g*.7),uN);}",
      );
  };
/* Winter: snow lies on whatever faces up and can see the sky. uH is the farm seen from straight above
   (see snowMap), so nothing under a roof turns white. */
const SNOW = TH.falls == "snow" && { uH: { value: null }, uHm: { value: new T.Matrix4() } },
  BARE = new Set(
    [TH.grass, TH.edge, TH.dirt, TH.patch, TH.grit, TH.pebble, TH.soil, TH.water, TH.tuft].flat(),
  ),
  snowOn = (s) => {
    Object.assign(s.uniforms, SNOW);
    s.vertexShader =
      "varying vec3 vSp,vSn;\n" +
      s.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n{vec4 q=vec4(position,1.);vec3 n=objectNormal;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;n=mat3(instanceMatrix)*n;\n#endif\nvSp=(modelMatrix*q).xyz;vSn=mat3(modelMatrix)*n;}",
      );
    s.fragmentShader =
      "uniform sampler2D uH;uniform mat4 uHm;varying vec3 vSp,vSn;\nfloat open(vec3 c,vec2 d){return step(c.z,texture2D(uH,c.xy+d*.0009).r+.0022);}\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n{float w=sin(vSp.x*4.7+sin(vSp.z*3.9)*1.3)*.5+sin(vSp.z*6.1+vSp.y*3.+vSp.x*1.7)*.5,k=smoothstep(.7,.76,normalize(vSn).y+w*.13);if(k>0.){vec3 c=(uHm*vec4(vSp,1.)).xyz;k*=(open(c,vec2(1.,.4))+open(c,vec2(-.4,1.))+open(c,vec2(-1.,-.4))+open(c,vec2(.4,-1.)))*.25;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.965,1.),k*.97);}}",
      );
  };
/* while an animal is being made: its parts stay free of snow */
let furry = false,
  snowDue = 0.5;
/* every surface: flat toon light, plus a soft shine where it curves away from you toward the sun */
const toon = (o, bare) => {
  const m = new T.MeshToonMaterial(o),
    snowy = SNOW && !bare && !furry;
  m.onBeforeCompile = (s) => {
    s.uniforms.uN = uN;
    s.fragmentShader =
      "uniform float uN;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        "{float r=pow(1.-clamp(abs(normal.z),0.,1.),2.2)*smoothstep(-.1,.9,dot(normal,vec3(-.38,.85,.36)));outgoingLight+=(diffuseColor.rgb*.55+.12)*r*mix(.62,.16,uN);}\n#include <opaque_fragment>",
      );
    if (snowy) snowOn(s);
  };
  m.customProgramCacheKey = () => "toon" + snowy;
  return m;
};
const mc = {},
  hc = {},
  mat = (c) => (mc[c] ??= inked(toon({ color: c, gradientMap: gm }, BARE.has(c)), c));
/* Joined shapes carry their colours in their points, so a whole island needs one material and one draw.
   Kept as square roots: four bytes a point is then enough for the dark tones too. */
const ink = (m, c, w, to) => {
  const q = new T.Color(c);
  m.userData.ink = [q.r, q.g, q.b].map((x) => Math.round(Math.sqrt(x) * 255)).concat(w);
  m.userData.to = to;
  return m;
};
const unroot = (s) => {
  s.vertexShader = s.vertexShader.replace(
    "#include <color_vertex>",
    "#include <color_vertex>\nvColor.rgb*=vColor.rgb;",
  );
};
/* Trees that give way to the wind. sway: how far this point leans, how far it bobs (both in halves), and
   when its tree has its turn. Shapes without it read zero and stand still, so they share the shader. */
const swayOn = (s) => {
  s.uniforms.uT = uT;
  s.vertexShader =
    "attribute vec4 sway;uniform float uT;\n" +
    s.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n{float p=sway.z*6.283,q=uT*1.7+p+position.x*1.3+position.z*1.6;vec3 d=vec3(sin(uT*.95+p)*.7+sin(uT*2.1+p*3.)*.3,0.,cos(uT*.75+p)*.6)*sway.x;d.y=(sin(q)*.65+sin(q*1.8+1.)*.35)*sway.y;transformed+=d*mat3(modelMatrix)*.5/length(modelMatrix[0].xyz);}",
    );
};
const swaying = new WeakSet(),
  swayed = (m) => {
    if (m == TOON || m == WHITE || HULL.includes(m) || swaying.has(m)) return m;
    const base = m.onBeforeCompile,
      key = m.customProgramCacheKey();
    m.onBeforeCompile = (s) => {
      base(s);
      swayOn(s);
    };
    m.customProgramCacheKey = () => key + "sway";
    swaying.add(m);
    return m;
  };
const [TOON, WHITE] = [true, false].map((bare) => {
  const m = toon({ gradientMap: gm, vertexColors: true }, bare),
    toon0 = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    toon0(s);
    unroot(s);
    swayOn(s);
  };
  m.customProgramCacheKey = () => "toons" + (SNOW && !bare);
  return m;
});
const HULL = [0, 1, 2, 3].map((i) => {
  const bright = i % 2 == 1;
  const m = new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true });
  m.onBeforeCompile = (s) => {
    unroot(s);
    s.vertexShader = s.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\ntransformed+=normalize(normal)*color.a*.255;",
    );
    swayOn(s);
    nightLine(s, bright ? ANIMALS.cow.c : "");
    behind(s, i > 1);
  };
  m.customProgramCacheKey = () => "hulls" + bright;
  return m;
});
function inked(m, c) {
  return ink(m, c, 255, () => (!SNOW || furry || BARE.has(c) ? TOON : WHITE));
}
const hull = (c, w) =>
  (hc[c + w] ??= (() => {
    const m = new T.MeshBasicMaterial({ color: c, side: T.BackSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.uW = { value: w };
      s.vertexShader =
        "uniform float uW;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ntransformed+=normalize(normal)*uW;",
        );
    };
    const f0 = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      f0(s);
      nightLine(s, c);
      behind(s);
    };
    m.customProgramCacheKey = () => "h" + BRIGHT.has(c);
    return ink(
      m,
      c,
      Math.min(255, Math.round(w * 1000)),
      () => HULL[+BRIGHT.has(c) + (furry ? 2 : 0)],
    );
  })());
const hg = new WeakMap(),
  hullGeo = (g) => {
    if (!hg.has(g)) {
      const m = weld(
        g,
        Object.keys(g.attributes).filter((n) => n != "normal" && n != "uv"),
        1e-3,
      );
      m.computeVertexNormals();
      hg.set(g, m);
    }
    return hg.get(g);
  };
function M(g, c, o, w = 0.045, p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new T.Mesh(g, typeof c == "string" ? mat(c) : c);
  m.castShadow = m.receiveShadow = true;
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  if (o) m.add(new T.Mesh(hullGeo(g), hull(o, w)));
  p?.add(m);
  return m;
}
/* Roof tiles: rows of thin rounded scales, each row lying over the one below it.
   Two shapes per roof, one for each shade. round: a cone from r0 (below) to r1; false: four flat sides; a number: two sides, that long each way. */
const scales = (key, r0, r1, h, rows, wide, round = true) =>
  memo("sc" + [key, r0, r1, h, rows, wide, round], () => {
    /* one scale: a thin round plate without the side nobody sees */
    const one = memo("scale", () => {
        const g = new T.CylinderGeometry(0.5, 0.5, 1, 10);
        g.setIndex(new T.BufferAttribute(g.index.array.slice(0, g.groups[2].start), 1));
        return g;
      }),
      L = [[], []],
      tilt = Math.atan2(h, r0 - r1),
      long = Math.hypot(h, r0 - r1) / rows,
      o = new T.Object3D();
    o.rotation.order = "YXZ";
    for (let k = 0; k < rows; k++) {
      const u = (k + 0.42) / rows,
        r = r0 + (r1 - r0) * u,
        long2 = round > 1,
        half = long2 ? round : r,
        n =
          round === true
            ? Math.max(5, Math.round((2 * PI * r) / wide))
            : Math.max(1, Math.round((2 * half) / wide)),
        w = round === true ? (2 * PI * r) / n : (2 * half) / n;
      for (let i = 0; i < n * (round === true ? 1 : long2 ? 2 : 4); i++) {
        const a =
            round === true
              ? ((i + (k % 2) / 2) / n) * 2 * PI
              : long2
                ? i < n
                  ? PI / 2
                  : -PI / 2
                : ((i / n) | 0) * (PI / 2),
          x = round === true ? 0 : ((i % n) + (long2 ? 0.25 + (k % 2) / 2 : 0.5)) * w - half;
        o.position.set(Math.sin(a) * r + Math.cos(a) * x, h * u, Math.cos(a) * r - Math.sin(a) * x);
        o.rotation.set(tilt - 0.07, a, 0);
        o.scale.set(w * 1.04, 0.06, long * 1.9);
        o.updateMatrix();
        L[(i * 7 + k * 5) % 3 ? 0 : 1].push(o.matrix.clone());
      }
    }
    return L.map((q) => {
      if (!q.length) return null;
      const p = one.attributes.position,
        n = one.attributes.normal,
        ix = one.index.array,
        c = p.count,
        P = new Float32Array(c * 3 * q.length),
        N = new Float32Array(c * 3 * q.length),
        X = new Uint32Array(ix.length * q.length),
        v = V(0, 0, 0),
        nm = new T.Matrix3();
      q.forEach((m, i) => {
        nm.getNormalMatrix(m);
        for (let j = 0; j < c; j++) {
          v.fromBufferAttribute(p, j)
            .applyMatrix4(m)
            .toArray(P, (i * c + j) * 3);
          v.fromBufferAttribute(n, j)
            .applyMatrix3(nm)
            .normalize()
            .toArray(N, (i * c + j) * 3);
        }
        for (let j = 0; j < ix.length; j++) X[i * ix.length + j] = ix[j] + i * c;
      });
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(P, 3));
      g.setAttribute("normal", new T.BufferAttribute(N, 3));
      g.setIndex(new T.BufferAttribute(X, 1));
      return g;
    });
  });
const tiled = (p, y, cs, line, ...a) =>
  scales(...a).forEach((g, i) => g && M(g, cs[i], line, 0.018, p, 0, y, 0));
const HOMES = {};
const FALL = [];
const gc = {},
  memo = (k, f) => (gc[k] ??= f());
const box = (w, h, d, r = 0.12) =>
  memo("b" + [w, h, d, r], () =>
    softBox(w, h, d, r < 0.16 ? 1 : 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)),
  );
/* small balls need fewer facets to look round */
const ell = (a, b, c) =>
  memo("e" + [a, b, c, furry], () => {
    const q = Math.max(a, b, c),
      n = furry
        ? q < 0.06
          ? 12
          : q < 0.3
            ? 20
            : 32
        : q < 0.06
          ? 8
          : q < 0.13
            ? 12
            : q < 0.3
              ? 16
              : q < 0.9
                ? 24
                : 30;
    return new T.SphereGeometry(1, n, Math.round(n * 0.67)).scale(a, b, c);
  });
const cyl = (a, b, h, n = Math.max(a, b) < 0.13 ? 12 : 24) =>
  memo("c" + [a, b, h, n], () => new T.CylinderGeometry(a, b, h, n));
const cone = (r, h, sz = 1, n = 20) =>
  memo("k" + [r, h, sz, n], () => new T.ConeGeometry(r, h, n).scale(1, 1, sz));
const cap = (r, l) =>
  memo("p" + [r, l], () => new T.CapsuleGeometry(r, l, r < 0.07 ? 3 : 4, r < 0.07 ? 8 : 10));
/* the ends get a ball each, or you could look inside */
const tube = (pts, r) =>
  pipe(pts, r < 0.06 ? 16 : 24, r, r < 0.06 ? 6 : 8, [
    [pts[0], r],
    [pts.at(-1), r],
  ]);
const G = (p, x = 0, y = 0, z = 0, ry = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  p?.add(g);
  return g;
};
/* a shape as shared points plus an index: a fraction of the size of loose triangles */
const lean = new WeakMap(),
  slim = (g) => {
    let q = lean.get(g);
    if (q) return q;
    let k = g;
    if (!g.index)
      k = weld(
        g,
        Object.keys(g.attributes).filter((n) => ["position", "normal", "color"].includes(n)),
        1e-4,
      );
    if (!k.attributes.normal) k.computeVertexNormals();
    q = {
      p: k.attributes.position,
      n: k.attributes.normal,
      c: g.userData.inked && k.attributes.color,
      ix: k.index.array,
    };
    lean.set(g, q);
    return q;
  };
/* the graphics card has its own copy after the first draw */
function letGo() {
  this.array = null;
}
/* a flag on its pole */
const waving = (p, x, y, z, far) => {
  const g = G(p, x, y, z);
  g.userData.sway = [0, (((x * 0.7 + z * 0.3 + y) % 1) + 1) % 1];
  g.userData.flap = far;
  return g;
};
/* what the wind does to each point of o: a tree leans more toward its top, a tuft bobs more toward its edge */
function bends(o, p, tree, tuft, inv) {
  const B = new Uint8Array(p.count * 4),
    [lean, turn] = tree.userData.sway,
    up = new T.Matrix4().copy(tree.matrixWorld).invert().multiply(o.matrixWorld),
    out = tuft && new T.Matrix4().copy(tuft.matrixWorld).invert().multiply(o.matrixWorld),
    size = new T.Matrix4().multiplyMatrices(inv, tree.matrixWorld).getMaxScaleOnAxis() * 510,
    v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    const h = Math.max(0, v.fromBufferAttribute(p, i).applyMatrix4(up).y);
    B[i * 4] = Math.min(255, h * h * lean * size);
    if (out) {
      v.fromBufferAttribute(p, i).applyMatrix4(out);
      B[i * 4 + 1] = Math.min(255, Math.hypot(v.x, v.z) ** 1.5 * tuft.userData.flap * size);
    }
    B[i * 4 + 2] = turn * 255;
  }
  return B;
}
/* join everything under root that never moves on its own */
function bake(root, skip) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(),
    by = new Map(),
    dead = [];
  (function walk(o, tree, tuft) {
    if (skip.has(o) || o.isInstancedMesh) return;
    if (o.userData.sway) tree = o;
    if (o.userData.flap) tuft = o;
    if (o.isMesh && o.visible) {
      const mt0 = o.material.userData.to?.() || o.material,
        /* joined before, with its wind already worked out */
        had = o.geometry.attributes.sway,
        mt = tree || had ? swayed(mt0) : mt0,
        k = mt.uuid + o.castShadow + o.receiveShadow + o.renderOrder + !!(tree || had);
      if (!by.has(k)) by.set(k, { o, mt, L: [], np: 0, ni: 0 });
      const e = by.get(k),
        g = slim(o.geometry);
      e.L.push([
        g,
        new T.Matrix4().multiplyMatrices(inv, o.matrixWorld),
        o.material.userData.ink || [255, 255, 255, 255],
        had ? had.array : tree && bends(o, g.p, tree, tuft, inv),
      ]);
      e.np += g.p.count;
      e.ni += g.ix.length;
      dead.push(o);
    }
    for (const c of o.children) walk(c, tree, tuft);
  })(root);
  const nm = new T.Matrix3();
  by.forEach(({ o, mt, L, np, ni }) => {
    const P = new Float32Array(np * 3),
      N = new Int8Array(np * 4),
      C = mt.vertexColors ? new Uint8Array(np * 4) : null,
      /* four bytes are one colour, written in one go */
      C4 = C && new Uint32Array(C.buffer),
      B = L[0][3] && new Uint8Array(np * 4),
      X = np > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v0 = 0,
      i0 = 0;
    for (const [g, m, c, b] of L) {
      if (B) B.set(b, v0 * 4);
      const { p, n } = g;
      moveIn(
        P,
        N,
        v0,
        p.array,
        p.itemSize,
        n.array,
        n.itemSize,
        p.count,
        m.elements,
        nm.getNormalMatrix(m).elements,
      );
      if (C)
        if (g.c) C.set(g.c.array.subarray(0, g.p.count * 4), v0 * 4);
        else C4.fill(new Uint32Array(Uint8Array.from(c).buffer)[0], v0, v0 + g.p.count);
      renumber(X, i0, g.ix, v0);
      v0 += g.p.count;
      i0 += g.ix.length;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(P, 3));
    g.setAttribute("normal", new T.BufferAttribute(N, 4, true));
    if (C) g.setAttribute("color", new T.BufferAttribute(C, 4, true));
    if (B) g.setAttribute("sway", new T.BufferAttribute(B, 4, true));
    g.setIndex(new T.BufferAttribute(X, 1));
    g.computeBoundingSphere();
    g.userData.inked = !!C;
    for (const q of [...Object.values(g.attributes), g.index]) q.onUpload(letGo);
    const m = new T.Mesh(g, mt);
    m.castShadow = o.castShadow;
    m.receiveShadow = o.receiveShadow;
    m.renderOrder = o.renderOrder;
    root.add(m);
  });
  dead.forEach((o) => o.removeFromParent());
}
const BL = "#00a2f2",
  BD = "#0072b5",
  PK = "#e97fb4",
  PD = "#b9507f",
  OR = "#ff9600",
  OD = "#c46a00",
  WD = "#c99a6b",
  WDD = "#7d5636",
  GR = TH.grass,
  GD = TH.line;
/* wood that gets thinner along its length */
const taper = (pts, r0, r1, pw = 1, n = r0 < 0.12 ? 14 : 22, rs = r0 < 0.12 ? 7 : 10) =>
  pipe(pts, n, (u) => r0 + (r1 - r0) * Math.pow(u, pw), rs, r1 > 0.03 ? [[pts.at(-1), r1]] : []);
/* leafy canopies: hundreds of real leaves over a dark core, outlined only around the edge */
const sil = (c, w, push, tag = "") =>
  (hc["s" + c + w + tag] ??= (() => {
    const m = new T.MeshBasicMaterial({ color: c, side: T.BackSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.uW = { value: w };
      s.uniforms.uP = { value: push };
      s.vertexShader =
        "uniform float uW;uniform float uP;\n" +
        s.vertexShader
          .replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\ntransformed+=normalize(normal)*uW;",
          )
          .replace("#include <project_vertex>", "#include <project_vertex>\ngl_Position.z+=uP;");
    };
    const f0 = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      f0(s);
      nightLine(s, c);
    };
    m.customProgramCacheKey = () => "s" + BRIGHT.has(c);
    return m;
  })());
const leafG = (() => {
  const g = new T.SphereGeometry(1, 7, 4),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i),
      k = 1 - 0.55 * Math.max(0, z) ** 2;
    p.setX(i, p.getX(i) * 0.56 * k);
    p.setY(i, p.getY(i) * 0.17 - 0.16 * z * z);
  }
  g.computeVertexNormals();
  return g;
})();
const GOLD = ["#c9640f", "#ee8a1b", "#ffab3d", "#ffcf73"];
/* wind, each thing in its own time. Leaves flap, and those on hanging strings (uS = 1) also swing, more the
   lower they are; grass bends from the ground up. One shader for all leaves: every extra one slows the start */
const WIND = {
    leaf: "transformed.y+=(position.z*.5+.5)*.3*(sin(uT*1.7+a.x*1.3+a.y*.9+a.z*1.6)*.6+sin(uT*3.1+a.x*3.3-a.z*2.7)*.4);vec3 o=vec3(sin(uT*.9+a.x*.8),0.,cos(uT*.75+a.z*.8))*max(0.,2.8-a.y)*.075*uS;transformed+=o*mat3(instanceMatrix)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);",
    grass:
      "transformed.xz+=position.y*position.y*vec2(sin(uT*1.4+a.x*.7+a.z*.5),cos(uT*1.1+a.x*.5-a.z*.6))*.55;",
  },
  windy = (m, how, swing) => {
    const base = m.onBeforeCompile,
      key = m.customProgramCacheKey();
    m.onBeforeCompile = (s) => {
      base(s);
      s.uniforms.uT = uT;
      s.uniforms.uS = { value: swing ? 1 : 0 };
      s.vertexShader =
        "uniform float uT,uS;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\n{vec3 a=instanceMatrix[3].xyz;${WIND[how]}}`,
        );
    };
    m.customProgramCacheKey = () => key + how;
    return m;
  };
const leafLine = (o, w, swing) =>
  (hc["leaf" + o + w + !!swing] ??= windy(sil(o, w, 0.02, "leaf" + !!swing), "leaf", swing));
function leafy(p, blobs, pal, o, ls = 0.42, more = []) {
  let L = [];
  const n = V(0, 0, 0),
    ux = V(0, 0, 0),
    uz = V(0, 0, 0),
    m4 = new T.Matrix4(),
    c = new T.Color(),
    c2 = new T.Color(),
    sunD = V(0.35, 0.85, 0.4).normalize(),
    /* a leaf where m4 stands, lighter where the sun comes from */
    put = (sun) => {
      const lit = Math.max(0, Math.min(2.99, sun + (R() - 0.5) * 0.8)),
        f = Math.floor(lit);
      L.push([
        m4.clone(),
        c
          .set(pal[f])
          .lerp(c2.set(pal[Math.min(3, f + 1)]), lit - f)
          .clone(),
      ]);
    };
  blobs.forEach(([x, y, z, q], bi) => {
    M(ell(q * 0.84, q * 0.74, q * 0.84), pal[0], null, 0, p, x, y, z);
    const N = Math.round((9.5 * q * q) / (ls * ls));
    for (let i = 0; i < N; i++) {
      const yy = 1 - (2 * (i + 0.5)) / N,
        a = i * 2.39996 + bi,
        s = Math.sqrt(1 - yy * yy);
      n.set(Math.cos(a) * s, yy, Math.sin(a) * s);
      const P = V(x + n.x * q * 0.92, y + n.y * q * 0.8, z + n.z * q * 0.92);
      if (
        blobs.some(
          (b, j) => j != bi && Math.hypot(P.x - b[0], (P.y - b[1]) / 0.87, P.z - b[2]) < b[3] * 0.8,
        )
      )
        continue;
      uz.set(n.x, n.y * 0.5 - 0.75, n.z).addScaledVector(V(R() - 0.5, R() - 0.5, R() - 0.5), 0.9);
      const N2 = n
        .clone()
        .add(V((R() - 0.5) * 0.6, 0.25, (R() - 0.5) * 0.6))
        .normalize();
      uz.addScaledVector(N2, -uz.dot(N2)).normalize();
      ux.crossVectors(N2, uz).normalize();
      m4.makeBasis(ux, N2, uz);
      const k = ls * (0.85 + R() * 0.4);
      m4.scale(V(k, k, k)).setPosition(P);
      put((n.dot(sunD) * 0.5 + 0.5) * 2.7 + 0.25);
    }
  });
  const show = (swing) => {
    const A = new T.InstancedMesh(leafG, windy(toon({ gradientMap: gm }), "leaf", swing), L.length),
      B = new T.InstancedMesh(leafG, leafLine(o, 0.05 / ls, swing), L.length);
    L.forEach(([m, k], i) => {
      A.setMatrixAt(i, m);
      A.setColorAt(i, k);
      B.setMatrixAt(i, m);
    });
    A.receiveShadow = true;
    p.add(A, B);
    L = [];
  };
  show();
  /* leaves that hang loose from the rest */
  for (const e of more) {
    uz.set(...e.tip).normalize();
    n.set(...e.out);
    n.addScaledVector(uz, -uz.dot(n)).normalize();
    ux.crossVectors(n, uz);
    m4.makeBasis(ux, n, uz)
      .scale(V(e.size, e.size, e.size))
      .setPosition(...e.at);
    put(e.lit);
  }
  if (more.length) show(true);
}
/* island */

/* one floating island per home and per project, plus a campfire island. u = right on screen, w = towards you; ox,oz = where its things were drawn */
const I = {},
  PJ = PID.map((_, i) => "p" + i),
  sq = Math.SQRT1_2,
  HOMEAT = {
    cat: { R: 6.5, ox: -11.2, oz: -11.2, door: [-7.3, -7.3], core: [-11.8, -11.8, 4.6] },
    cow: { R: 7.9, ox: -12.3, oz: 6, door: [-8.6, 4.5], core: [-14, 4.2, 4.3] },
    bird: { R: 7.2, ox: 6.4, oz: -13.6, door: [9, -9.6], core: [6, -14, 3.4] },
    dog: { R: 7.6, ox: 0, oz: 0, door: [3.3, 3.3], core: [-1.2, -1.2, 3.6] },
    bunny: { R: 7.4, ox: 0, oz: 0, door: [3.4, 3.4], core: [-0.9, -0.9, 3.8] },
    frog: { R: 7.8, ox: 0, oz: 0, door: [4.3, 4.3], core: [-0.6, -0.6, 4.7] },
    penguin: { R: 7.6, ox: 0, oz: 0, door: [3.5, 3.5], core: [-0.9, -0.9, 3.9] },
    fox: { R: 7.4, ox: 0, oz: 0, door: [3.4, 3.4], core: [-0.9, -0.9, 3.8] },
  };
KS.forEach((k) => (I[k] = { ...HOMEAT[k], cell: SLOTS[MAP.homes[k].slot] }));
PID.forEach((id, i) => {
  const { type, slot } = MAP.projects[id],
    t = TYPES[type];
  I["p" + i] = { R: t.R, ox: t.ox, oz: t.oz, door: t.door, core: t.core, type, cell: SLOTS[slot] };
});
/* the fire is the hub's middle; paths end at the ring around it */
I.hub = { R: 8, ox: 11.4, oz: 7.3, door: [8.5, 8.5], core: [8.5, 8.5, 1.2], cell: [0, 0] };
for (const k in I) {
  Object.assign(I[k], cellPlace(I[k].cell));
  /* in the sea theme the islands lie in the water instead of floating */
  if (TH.sea) I[k].y *= 0.35;
}
const SEA = -2.7;
let isd = 0;
for (const k in I) {
  const q = I[k];
  q.k = k;
  q.x = (q.w + q.u) * sq;
  q.z = (q.w - q.u) * sq;
  q.s = 1.7 * isd++ + 0.6;
  q.c = 1;
  q.grow = PJ.includes(k);
  q.g = G(sc, q.x - q.ox, q.y, q.z - q.oz);
  q.land = G(q.g, q.ox, 0, q.oz);
  q.door = [q.x - q.ox + q.door[0], q.z - q.oz + q.door[1]];
  q.core = [q.x - q.ox + q.core[0], q.z - q.oz + q.core[1], q.core[2]];
}
/* how far the farm reaches: the view, the light and the panning all follow from it */
const FAR = Object.values(I).reduce(
    (b, q) => {
      const up = q.y * 0.81 - q.w * 0.58;
      return {
        l: Math.min(b.l, q.u - q.R),
        r: Math.max(b.r, q.u + q.R),
        d: Math.min(b.d, up - q.R * 0.58 - 2.5),
        t: Math.max(
          b.t,
          up + ({ hub: 5, bird: 12.5, cat: 12 }[q.k] ?? (q.type == BIG ? 14.5 : 9.5)),
        ),
      };
    },
    { l: 1e9, r: -1e9, d: 1e9, t: -1e9 },
  ),
  MID = (() => {
    const u = (FAR.l + FAR.r) / 2,
      w = -(FAR.d + FAR.t) / 2 / 0.58;
    return new T.Vector3((w + u) * sq, 0, (w - u) * sq);
  })(),
  REACH = Math.max(...Object.values(I).map((q) => Math.hypot(q.x - MID.x, q.z - MID.z) + q.R));
const SUN = V(19.6, 70.6, 41.2),
  LZ = SUN.clone().normalize(),
  LX = V(0, 1, 0).cross(LZ).normalize(),
  LY = LZ.clone().cross(LX);
sc.add(sun.target);
let lightRoom = 1;
/* The shadow picture covers what is on screen and nothing else, so it can be small and still sharp up close.
   It moves in whole dots and grows in steps, so edges do not crawl. */
const lit = V(0, 0, 0),
  ray0 = V(0, 0, 0);
function shine() {
  const e = (REACH + 3) * lightRoom,
    b = [e, -e, e, -e];
  ray0.set(0, 0, -1).transformDirection(cam.matrixWorld);
  for (const x of [cam.left, cam.right])
    for (const y of [cam.bottom, cam.top])
      for (const h of [-3.5, 11]) {
        lit.set(x, y, 0).applyMatrix4(cam.matrixWorld);
        lit.addScaledVector(ray0, (h - lit.y) / ray0.y).sub(MID);
        const u = lit.dot(LX),
          w = lit.dot(LY);
        b[0] = Math.min(b[0], u);
        b[1] = Math.max(b[1], u);
        b[2] = Math.min(b[2], w);
        b[3] = Math.max(b[3], w);
      }
  for (let i = 0; i < 4; i++) b[i] = Math.max(-e, Math.min(e, b[i]));
  const need = Math.max(24, b[1] - b[0], b[3] - b[2]) / 2,
    half = Math.min(e, 1.19 ** Math.ceil(Math.log(need) / Math.log(1.19))),
    dot = (half * 2) / sun.shadow.mapSize.x,
    c = sun.shadow.camera;
  if (c.right != half) {
    Object.assign(c, { left: -half, right: half, top: half, bottom: -half });
    c.updateProjectionMatrix();
  }
  sun.target.position
    .copy(MID)
    .addScaledVector(LX, Math.round((b[0] + b[1]) / 2 / dot) * dot)
    .addScaledVector(LY, Math.round((b[2] + b[3]) / 2 / dot) * dot);
  sun.position.copy(sun.target.position).add(SUN);
}
const rad = (q, a) =>
    q.R *
    (q.c ?? 1) *
    (1 +
      0.055 * Math.sin(2 * a + q.s) +
      0.035 * Math.sin(3 * a + q.s * 2.1) +
      0.016 * Math.sin(5 * a + q.s)),
  W2L = (k, x, z) => [x + I[k].x - I[k].ox, z + I[k].z - I[k].oz];
const hash = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5;
  return s - Math.floor(s);
};
function loft(p, q, rings, n, c, o, jit = 0, yf) {
  const a = [],
    ix = [];
  rings.forEach(([s, y], j) => {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * PI * 2,
        k = rad(q, t) * s * (1 + jit * (hash(i, j + q.s) - 0.5) * 2);
      a.push(
        q.ox + Math.cos(t) * k,
        y + (yf ? yf(t, j) : 0) + (jit && j ? (hash(i + 9, j + q.s) - 0.5) * jit * 4 : 0),
        q.oz + Math.sin(t) * k,
      );
    }
  });
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const A = j * n + i,
        B = j * n + ((i + 1) % n),
        C = A + n,
        E = B + n;
      ix.push(A, B, C, B, E, C);
    }
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(a, 3));
  g.setIndex(ix);
  if (jit) g = g.toNonIndexed();
  g.computeVertexNormals();
  return M(g, c, o, 0.07, p);
}
function isle(q, p = q.g) {
  const n = 96,
    a = [q.ox, 0.15, q.oz],
    ix = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * PI * 2,
      k = rad(q, t) * 0.986;
    a.push(q.ox + Math.cos(t) * k, 0.15, q.oz + Math.sin(t) * k);
    ix.push(0, 1 + ((i + 1) % n), 1 + i);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(a, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  M(g, GR, null, 0, p);
  const drip = (t, j) =>
    j < 3
      ? 0
      : -(
          0.3 * Math.pow(0.5 + 0.5 * Math.sin(t * 13 + q.s * 3), 1.5) +
          0.22 * (0.5 + 0.5 * Math.sin(t * 7 + q.s))
        );
  loft(
    p,
    q,
    [
      [0.986, 0.15],
      [1.004, 0.04],
      [1.006, -0.2],
      [0.99, -0.42],
      [0.95, -0.4],
    ],
    144,
    TH.edge,
    GD,
    0,
    drip,
  );
  loft(
    p,
    q,
    [
      [0.962, -0.2],
      [0.955, -1],
      [0.925, -1.7],
      [0.86, -2.05],
    ],
    72,
    TH.soil[0],
    TH.soilLine,
  );
  loft(
    p,
    q,
    [
      [0.9, -1.75],
      [0.84, -2.5],
      [0.74, -3],
    ],
    72,
    TH.soil[1],
    TH.soilLine,
  );
  loft(
    p,
    q,
    [
      [0.8, -2.6],
      [0.7, -3.5],
      [0.5, -4.7],
      [0.27, -5.9],
      [0.02, -7],
    ],
    20,
    TH.soil[2],
    TH.soilLine,
    0.085,
  );
  for (let i = 0; i < 13; i++) {
    const t = PI * 0.25 + (i / 12 - 0.5) * 3.5 + hash(i, q.s) * 0.2,
      y = -0.95 - hash(i, 3 + q.s) * 0.75,
      k = rad(q, t) * (0.957 - 0.03 * (y < -1.3 ? 1 : 0)),
      z = 0.12 + hash(i, 7) * 0.16;
    M(
      ell(z * 1.35, z * 0.8, z * 0.6),
      i % 3 ? TH.stone[0] : TH.stone[1],
      null,
      0,
      p,
      q.ox + Math.cos(t) * k,
      y,
      q.oz + Math.sin(t) * k,
      0,
      PI / 2 - t,
      0,
    );
  }
}
for (const k in I) isle({ ...I[k], ox: 0, oz: 0 }, I[k].land);
/* rope bridges: everything is instanced and re-laid whenever an island changes size */
const DECK = 0.235,
  LAND = 1.2,
  di = new T.Object3D(),
  UP = V(0, 1, 0),
  BRG = [],
  HALP = [];
const inst = (geo, c, o, w, N) => {
  const A = new T.InstancedMesh(geo, toon({ color: c, gradientMap: gm }), N),
    B = o && new T.InstancedMesh(hullGeo(geo), hull(o, w), N),
    q = {
      A,
      B,
      n: 0,
      put() {
        di.updateMatrix();
        A.setMatrixAt(q.n, di.matrix);
        B?.setMatrixAt(q.n, di.matrix);
        q.n++;
      },
      end() {
        A.count = q.n;
        A.instanceMatrix.needsUpdate = true;
        if (B) {
          B.count = q.n;
          B.instanceMatrix.needsUpdate = true;
        }
        q.n = 0;
      },
    };
  A.castShadow = A.receiveShadow = true;
  A.frustumCulled = false;
  sc.add(A);
  if (B) {
    B.frustumCulled = false;
    sc.add(B);
  }
  return q;
};
let KIT;
/* the path from a bridge to the front of a place, going around whatever stands in the middle */
function trail(q, E, O, L) {
  const [cx, cz, cr] = q.core,
    hub = q.k == "hub",
    head = [
      [E.x + ((O.x - E.x) * 0.6) / L, E.z + ((O.z - E.z) * 0.6) / L],
      [E.x + (q.x - E.x) * 0.12, E.z + (q.z - E.z) * 0.12],
    ],
    a0 = Math.atan2(E.z - cz, E.x - cx),
    d = hub ? [cx + Math.cos(a0) * 1.9, cz + Math.sin(a0) * 1.9] : q.door,
    a1 = Math.atan2(d[1] - cz, d[0] - cx),
    da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)),
    r0 = Math.hypot(head[1][0] - cx, head[1][1] - cz),
    r1 = Math.hypot(d[0] - cx, d[1] - cz);
  if (hub || Math.abs(da) < 0.6)
    return [...head, [(head[1][0] + d[0]) / 2, (head[1][1] + d[1]) / 2], d];
  const n = Math.max(2, Math.round(Math.abs(da) / 0.42)),
    out = [...head];
  for (let i = 1; i < n; i++) {
    const u = i / n,
      a = a0 + da * u,
      x = Math.cos(a),
      z = Math.sin(a);
    let k = Math.max(cr + 1.05, r0 + (r1 - r0) * u);
    /* stay on the grass */
    while (k > cr + 0.6) {
      const X = cx + x * k - q.x,
        Z = cz + z * k - q.z;
      if (Math.hypot(X, Z) < rad(q, Math.atan2(Z, X)) - 1.15) break;
      k -= 0.15;
    }
    out.push([cx + x * k, cz + z * k]);
  }
  return [...out, d];
}
function layB() {
  const NB = BRG.length;
  KIT ??= {
    pl: inst(box(0.35, 0.11, 1.75, 0.03), "#e3b98a", WDD, 0.035, NB * 34),
    rp: inst(cyl(0.05, 0.05, 1, 6), "#f3dcb0", WDD, 0.025, NB * 22),
    ti: inst(cyl(0.025, 0.025, 1, 5), "#e3c691", null, 0, NB * 16),
    po: inst(cyl(0.12, 0.15, 1.5, 12), WD, WDD, 0.045, NB * 4),
    kn: inst(ell(0.17, 0.13, 0.17), "#e9c493", WDD, 0.035, NB * 4),
    cp: inst(cone(0.32, 0.26), "#7d5636", "#4a2f1a", 0.03, NB * 4),
    la: (() => {
      const q = inst(box(0.34, 0.42, 0.34, 0.1), "#fff", OD, 0.04, NB * 4);
      q.A.material = glow;
      return q;
    })(),
  };
  const K = KIT;
  let hi = 0;
  for (const b of BRG) {
    const a = I[b.a],
      e = I[b.b],
      t = Math.atan2(e.z - a.z, e.x - a.x),
      ra = rad(a, t) - 0.75,
      rb = rad(e, t + PI) - 0.75;
    b.A.set(a.x + Math.cos(t) * ra, a.y + DECK, a.z + Math.sin(t) * ra);
    b.B.set(e.x - Math.cos(t) * rb, e.y + DECK, e.z - Math.sin(t) * rb);
    const bk2 = Math.min(
      ...[a, e].map((q) => (q.grow ? Math.max(0, Math.min(1, (q.c - 0.6) / 0.165)) : 1)),
    );
    b.st.forEach((s) => (s.m.visible = bk2 > 0.02));
    b.k = bk2;
    if (bk2 < 0.02) {
      b.L = 1e-3;
      hi += 2;
      for (const h of [hi - 2, hi - 1]) if (HALP[h]) HALP[h].visible = false;
      continue;
    }
    const { A, B } = b,
      L = (b.L = Math.hypot(B.x - A.x, B.z - A.z)),
      n = Math.round(L / 0.43),
      nx = -Math.sin(t),
      nz = Math.cos(t);
    di.scale.setScalar(1);
    for (let i = 0; i <= n * bk2; i++) {
      const u = i / n,
        p = b.f(u);
      di.position.copy(p);
      di.rotation.set(0, -t, Math.atan2(b.f(u + 0.01).y - b.f(u - 0.01).y, L * 0.02));
      di.scale.set(1, 1, 1 + (i % 3) * 0.05);
      K.pl.put();
    }
    for (const q of [-1, 1]) {
      let pv = null;
      for (let i = 0; i <= 10; i++) {
        const p = b.f(i / 10);
        p.x += nx * q * 0.86;
        p.z += nz * q * 0.86;
        p.y += 1.12 - Math.sin((i / 10) * PI) * 0.22;
        if (pv) {
          const d = p.clone().sub(pv),
            l = d.length();
          di.position.copy(pv).addScaledVector(d, 0.5);
          di.quaternion.setFromUnitVectors(UP, d.divideScalar(l));
          di.scale.set(1, l * 1.04, 1);
          K.rp.put();
        }
        pv = p;
      }
      di.rotation.set(0, 0, 0);
      di.scale.setScalar(1);
      for (let i = 1; i < 8; i++) {
        const p = b.f(i / 8);
        di.position.set(p.x + nx * q * 0.86, p.y + 0.5, p.z + nz * q * 0.86);
        K.ti.put();
      }
      for (const [P, e2] of [
        [A, 0],
        [B, 1],
      ]) {
        const x = P.x + nx * q * 0.86,
          z = P.z + nz * q * 0.86;
        di.position.set(x, P.y + 0.65, z);
        K.po.put();
        if (q > 0 == !e2) {
          di.position.y = P.y + 1.65;
          K.la.put();
          di.position.y = P.y + 1.98;
          K.cp.put();
          if (HALP[hi]) {
            HALP[hi].visible = true;
            HALP[hi].position.set(x + 0.4, P.y + 1.95, z + 0.4);
          }
          hi++;
        } else {
          di.position.y = P.y + 1.44;
          K.kn.put();
        }
      }
    }
    for (const s of b.st) {
      const q = I[s.k],
        E = s.e ? B : A,
        O = s.e ? A : B;
      s.pts = trail(q, E, O, L);
      fillStrip(s.m, s.pts, 1.75, s.y, 0.08);
    }
  }
  for (const k in K) K[k].end();
}
function bridge(ka, kb) {
  const b = { a: ka, b: kb, A: V(0, 0, 0), B: V(0, 0, 0), L: 1, sag: 0, st: [] };
  /* flat over the grass at both ends, so no plank dips underground before the edge */
  b.f = (u) => {
    const e = Math.min(0.3, LAND / b.L),
      v = Math.max(0, Math.min(1, (u - e) / (1 - 2 * e)));
    return V(
      b.A.x + (b.B.x - b.A.x) * u,
      b.A.y + (b.B.y - b.A.y) * v * v * (3 - 2 * v) - Math.sin(v * PI) ** 2 * b.sag,
      b.A.z + (b.B.z - b.A.z) * u,
    );
  };
  BRG.push(b);
}
const glow = new T.MeshBasicMaterial({ color: "#5b4a54" }),
  labels = [];
bridges(Object.fromEntries(Object.entries(I).map(([k, q]) => [k, q.cell]))).list.forEach((q) =>
  bridge(...q),
);
const ends = (k, j) => {
  const b = BRG.find((b) => (b.a == k && b.b == j) || (b.a == j && b.b == k));
  return b.a == k ? [b.A, b.B] : [b.B, b.A];
};
const groundY = (x, z) => {
  let best = 1e9,
    y = 0;
  for (const k in I) {
    const q = I[k],
      d = Math.hypot(x - q.x, z - q.z) - rad(q, Math.atan2(z - q.z, x - q.x)) + 0.75;
    if (d < 0) return q.y;
    if (d < best) {
      best = d;
      y = q.y;
    }
  }
  for (const b of BRG) {
    if (b.k < 0.98) continue;
    const dx = b.B.x - b.A.x,
      dz = b.B.z - b.A.z,
      u = ((x - b.A.x) * dx + (z - b.A.z) * dz) / (b.L * b.L);
    if (u >= 0 && u <= 1 && Math.abs((x - b.A.x) * dz - (z - b.A.z) * dx) / b.L < 1.3)
      return b.f(u).y - 0.12;
  }
  return y;
};
/* dirt paths from every bridge to the front of each place */
const PTH = [];
let py = 0;
const DIRT = TH.dirt;
const fillStrip = (m, pts, w, y, wob = 0.08) => {
  const p = m.geometry.attributes.position,
    cu = new T.CatmullRomCurve3(pts.map((p) => V(p[0], 0, p[1]))),
    q = V(0, 0, 0),
    t = V(0, 0, 0);
  for (let i = 0; i <= 40; i++) {
    cu.getPoint(i / 40, q);
    cu.getTangent(i / 40, t);
    const s = (w / 2) * (1 + wob * Math.sin(i * 1.7));
    p.setXYZ(i * 2, q.x - t.z * s, y, q.z + t.x * s);
    p.setXYZ(i * 2 + 1, q.x + t.z * s, y, q.z - t.x * s);
  }
  p.needsUpdate = true;
};
const strip = (pts, w, c, y, wob = 0.08, reg) => {
  const cu = new T.CatmullRomCurve3(pts.map((p) => V(p[0], 0, p[1]))),
    n = 40,
    a = [],
    ix = [];
  for (let i = 0; i <= n; i++) {
    const p = cu.getPoint(i / n),
      t = cu.getTangent(i / n),
      s = (w / 2) * (1 + wob * Math.sin(i * 1.7));
    if (reg) PTH.push([p.x, p.z, w / 2, reg, y]);
    a.push(p.x - t.z * s, y, p.z + t.x * s, p.x + t.z * s, y, p.z - t.x * s);
    if (i < n) {
      const k = i * 2;
      ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(a, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  for (let i = 0; i < g.attributes.normal.count; i++) g.attributes.normal.setXYZ(i, 0, 1, 0);
  const m = new T.Mesh(g, toon({ color: c, gradientMap: gm, side: T.DoubleSide }, true));
  m.receiveShadow = true;
  sc.add(m);
  return m;
};
layB();
for (const k in I) {
  const q = I[k],
    [x, z] = q.door,
    m = new T.Mesh(
      (() => {
        const s = new T.Shape(),
          R0 = k == "hub" ? 2.7 : 1.45;
        for (let i = 0; i <= 40; i++) {
          const u = (i / 40) * PI * 2,
            z = R0 * (1 + 0.06 * Math.sin(u * 3 + q.s) + 0.04 * Math.sin(u * 5));
          s[i ? "lineTo" : "moveTo"](Math.cos(u) * z * 1.1, Math.sin(u) * z);
        }
        return new T.ShapeGeometry(s).rotateX(-PI / 2);
      })(),
      toon({ color: DIRT, gradientMap: gm }, true),
    );
  m.position.set(x, q.y + 0.1652, z);
  m.receiveShadow = true;
  sc.add(m);
  PTH.push([x, z, k == "hub" ? 2.6 : 1.4, k, q.y + 0.166]);
  q.yard = m;
}
BRG.forEach((b) => {
  for (const [k, E, O, e] of [
    [b.a, b.A, b.B, 0],
    [b.b, b.B, b.A, 1],
  ]) {
    const q = I[k],
      y = q.y + 0.166 + (py++ % 5) * 0.0012,
      m = strip(trail(q, E, O, b.L), 1.75, DIRT, y, 0.08, k);
    m.frustumCulled = false;
    b.st.push({ k, e, y, m, pts: trail(q, E, O, b.L) });
  }
});
let gr = sc;
const disc = (x, z, r, c, o, y = 0.16, sx = 1) =>
  M(
    memo("d" + r + sx, () => new T.CylinderGeometry(r, r, 0.06, 40).scale(sx, 1, 1)),
    c,
    o,
    0.06,
    gr,
    x,
    y,
    z,
  );
const lab = (cls, html, pos, c) => {
  const e = document.createElement("div");
  e.className = "l";
  e.innerHTML = `<i class="${cls}" ${c ? `style="--c:${c}"` : ""}>${html}</i>`;
  $("lab").append(e);
  const o = { e, pos, on: true };
  labels.push(o);
  return o;
};
/* straw helpers */
const STR = ["#f0bd68", "#ffdf9f", "#e2a24e", "#f8cd80"],
  SO = "#a5641d";
function woven(p, rows, n, q) {
  const by = STR.map(() => []);
  rows.forEach(([Q, y], j) => {
    for (let i = 0; i < n; i++) {
      const a0 = ((i + j * 0.5) / n) * PI * 2,
        sp = ((PI * 2) / n) * 1.7,
        ph = R() * 0.05,
        ci = (i * 3 + j * 2 + (R() < 0.3 ? 1 : 0)) % 4;
      for (const d of [-1, 0, 1]) {
        const pts = [];
        for (let k = 0; k <= 10; k++) {
          const u = k / 10,
            a = a0 + sp * u + ph,
            w = Math.sin(u * PI),
            e = Q - 0.34 + Math.pow(w, 0.55) * 0.44 + Math.sin(u * PI * 3) * 0.05;
          pts.push([
            Math.cos(a) * e,
            y + d * q * 1.45 * (0.55 + 0.45 * w) + (u - 0.5) * 0.3,
            Math.sin(a) * e,
          ]);
        }
        by[(ci + (d > 0 ? 1 : 0)) % 4].push(pipe(pts, 14, q, 6, [], 200));
      }
    }
  });
  by.forEach((g, i) => g.length && M(mergeGeometries(g), STR[i], SO, 0.028, p));
}
function braid(p, Q, y, m, q) {
  for (let k = 0; k < 3; k++) {
    const pts = [],
      N = m * 8;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * PI * 2,
        f = a * m + (k * PI * 2) / 3;
      pts.push(
        V(
          Math.cos(a) * (Q + Math.sin(f) * q * 1.35),
          y + Math.sin(2 * f) * q * 0.75,
          Math.sin(a) * (Q + Math.sin(f) * q * 1.35),
        ),
      );
    }
    M(
      new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), N * 2, q, 7, true),
      STR[[0, 1, 3][k]],
      SO,
      0.04,
      p,
    );
  }
}
const wisp = (p, a, Q, y, l, up, c) => {
  const g = G(p, Math.cos(a) * Q, y, Math.sin(a) * Q, -a);
  g.rotation.y += 0.7 * Math.sin(a * 7);
  M(cone(0.075, l, 1, 7), c, SO, 0.03, g, l * 0.35, 0, 0, 0, 0, -PI / 2 + up);
};
function lining(p, Q, y, n) {
  for (const c of ["#fff0c4", "#ffe19a", "#f7cd7d"]) {
    const g = [];
    for (let i = 0; i < n; i++) {
      const a = R() * PI * 2,
        q = Math.sqrt(R()) * Q,
        h = R() * PI,
        l = 0.5 + R() * 0.5,
        x = Math.cos(a) * q,
        z = Math.sin(a) * q,
        yy = y + (q / Q) ** 3 * 0.35 + R() * 0.06;
      g.push(
        pipe(
          [
            [x - Math.cos(h) * l, yy, z - Math.sin(h) * l],
            [x + R() * 0.15, yy + 0.09, z],
            [x + Math.cos(h) * l, yy, z + Math.sin(h) * l],
          ],
          6,
          0.05,
          5,
          [],
          200,
        ),
      );
    }
    M(mergeGeometries(g), c, SO, 0.014, p);
  }
}
const plume = (p, x, y, z, ry, rx, c, s) => {
  const g = G(p, x, y, z, ry);
  g.rotation.x = rx;
  g.scale.setScalar(s);
  M(ell(0.26, 0.07, 0.8), c, OD, 0.04, g, 0, 0, 0);
  M(cap(0.03, 1.5), "#fff", OD, 0.015, g, 0, 0.05, -0.25, PI / 2);
};
/* barn */
if (I.cow) {
  const b = G(I.cow.g, -13.5, 0.15, 4.5, PI / 2),
    pr = [
      [-3, 0.85],
      [-3, 2.7],
      [-2.15, 4.3],
      [0, 5.3],
      [2.15, 4.3],
      [3, 2.7],
      [3, 0.85],
    ],
    BB = "#4cc2ff",
    IN2 = "#8fd8ff",
    parts = [],
    wl = [];
  const shp = (p) => {
    const s = new T.Shape();
    p.forEach((q, i) => (i ? s.lineTo(q[0], q[1] - 0.85) : s.moveTo(q[0], q[1] - 0.85)));
    return new T.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false }).translate(0, 0, -0.11);
  };
  const up = (x, z, n) => {
    const g = G(b, x, 0.85, z);
    parts.push(g);
    wl.push({ g, n });
    return g;
  };
  /* floor and low walls stay */
  M(box(6.1, 0.16, 6.1, 0.04), "#c99a6b", WDD, 0.05, b, 0, 0.06, 0);
  for (let i = 0; i < 9; i++)
    M(
      box(0.6, 0.03, 5.7, 0.01),
      i % 2 ? "#ecc899" : "#e0b886",
      null,
      0,
      b,
      -2.6 + i * 0.65,
      0.15,
      0,
    );
  for (const q of [-1, 1]) M(box(0.22, 0.85, 6.1, 0.03), BB, BD, 0.05, b, q * 2.92, 0.42, 0);
  M(box(6.1, 0.85, 0.22, 0.03), BB, BD, 0.05, b, 0, 0.42, -2.92);
  for (const q of [-1, 1]) M(box(1.5, 0.85, 0.22, 0.03), BB, BD, 0.05, b, q * 2.27, 0.42, 2.92);
  /* back wall with boards, loft shelf and a lantern */
  {
    const g = up(0, -2.92, [-1, 0]);
    M(shp(pr), BB, BD, 0.05, g);
    M(shp(pr.map(([x, y]) => [x * 0.93, y > 0.9 ? y - 0.14 : y])), IN2, null, 0, g, 0, 0, 0.03);
    for (let i = -3; i <= 3; i++)
      M(
        box(0.05, i % 3 ? 2.4 : 3, 0.04, 0.01),
        "#5fbdf0",
        null,
        0,
        g,
        i * 0.8,
        i % 3 ? 1.15 : 1.5,
        0.16,
      );
    M(box(1.5, 1.2, 0.14, 0.06), "#fff", BD, 0.04, g, 0, 2.9, 0.16);
    M(box(1.15, 0.88, 0.16, 0.05), glow, null, 0, g, 0, 2.9, 0.18);
    M(box(0.08, 0.9, 0.2, 0.02), "#fff", null, 0, g, 0, 2.9, 0.2);
    M(box(1.15, 0.08, 0.2, 0.02), "#fff", null, 0, g, 0, 2.9, 0.2);
  }
  /* side walls with windows, seen from both sides */
  for (const q of [-1, 1]) {
    const g = up(q * 2.92, 0, [0, -q]);
    M(box(0.22, 1.95, 6.1, 0.03), BB, BD, 0.05, g, 0, 0.95, 0);
    M(box(0.06, 1.8, 5.7, 0.02), IN2, null, 0, g, -q * 0.11, 0.95, 0);
    for (let i = -5; i <= 5; i++)
      M(box(0.03, 1.9, 0.035, 0.01), "#3fb1ec", null, 0, g, q * 0.112, 0.95, i * 0.53);
    for (const z of [-1.7, 0.1, 1.9]) {
      M(box(0.34, 1.1, 1.1, 0.05), "#fff", BD, 0.045, g, 0, 0.75, z);
      M(box(0.4, 0.8, 0.8, 0.05), glow, null, 0, g, 0, 0.75, z);
      M(box(0.44, 0.8, 0.07, 0.02), "#fff", null, 0, g, 0, 0.75, z);
      M(box(0.44, 0.07, 0.8, 0.02), "#fff", null, 0, g, 0, 0.75, z);
    }
  }
  /* front with the big doorway */
  {
    const g = up(0, 2.92, [1, 0]);
    M(shp([...pr, [1.5, 0.85], [1.5, 2.9], [-1.5, 2.9], [-1.5, 0.85]]), BB, BD, 0.05, g);
    for (const q of [-1, 1])
      for (const [x, y, h] of [
        [2.6, 0.95, 1.9],
        [2.15, 1.05, 2.1],
        [1.7, 1.05, 2.1],
        [1.2, 2.75, 1],
      ])
        M(box(0.035, h, 0.03, 0.01), "#3fb1ec", null, 0, g, q * x, y, 0.115);
    M(box(3.3, 0.2, 0.3, 0.04), "#fff", BD, 0.04, g, 0, 2.12, 0.02);
    M(box(1.5, 1.2, 0.14, 0.06), "#fff", BD, 0.05, g, 0, 3, 0.1);
    M(box(1.1, 0.85, 0.14, 0.05), glow, null, 0, g, 0, 3, 0.16);
    M(ell(0.55, 0.25, 0.3), "#ffd65c", OD, 0.04, g, 0, 2.7, 0.23);
    for (const q of [-1, 1]) {
      const d = G(g, q * 1.55, -0.85, 0.2, -q * 0.55);
      M(box(1.45, 2.75, 0.14, 0.06), "#fff", BD, 0.05, d, q * 0.72, 1.4, 0);
      const l = Math.hypot(1.05, 2.3);
      for (const k of [-1, 1])
        M(
          box(0.17, l, 0.08, 0.03),
          BB,
          null,
          0,
          d,
          q * 0.72,
          1.4,
          0.08,
          0,
          0,
          k * Math.atan2(1.05, 2.3),
        );
      M(box(1.2, 0.17, 0.08, 0.03), BB, null, 0, d, q * 0.72, 0.25, 0.08);
      M(box(1.2, 0.17, 0.08, 0.03), BB, null, 0, d, q * 0.72, 2.55, 0.08);
    }
  }
  /* roof lifts off */
  const lid = G(b);
  parts.push(lid);
  for (let i = 1; i < 5; i++) {
    const [a, c] = pr[i],
      [d, e] = pr[i + 1],
      l = Math.hypot(d - a, e - c);
    const rf = M(
      box(l + 0.3, 0.28, 6.9, 0.1),
      "#fff",
      BD,
      0.055,
      lid,
      (a + d) / 2 + (i < 3 ? -0.06 : 0.06),
      (c + e) / 2 + 0.12,
      0,
      0,
      0,
      Math.atan2(e - c, d - a),
    );
    [
      [-0.1, -2.2, 0.62, 0.8],
      [0.25, -1.5, 0.45, 0.5],
      [0.05, 0.7, 0.7, 0.95],
      [-0.35, 1.5, 0.4, 0.5],
      [0.2, 2.7, 0.5, 0.45],
    ].forEach(([x, z, u, w], j) => {
      if ((i + j) % 4)
        M(ell(u, 0.05, w), "#8fd8ff", null, 0, rf, x * (i % 2 ? 1 : -1), 0.13, i < 3 ? z : -z);
    });
  }
  M(cyl(0.08, 0.08, 1), "#fff", BD, 0.03, lid, 0, 5.9, 2);
  M(box(0.9, 0.12, 0.08, 0.03), OR, OD, 0.03, lid, 0, 6.3, 2);
  /* stalls: straw beds, dividers, buckets, bales */
  for (const [x, z] of [
    [-1.87, -1.75],
    [0, -1.75],
    [1.87, -1.75],
    [-1.75, 1.2],
    [1.75, 1.2],
  ]) {
    M(ell(0.8, 0.2, 0.92), "#ffd873", OD, 0.04, b, x, 0.2, z);
    const g = G(b, x, 0.1, z);
    g.scale.setScalar(0.5);
    lining(g, 0.7, 0.5, 5);
  }
  for (const x of [-0.94, 0.94]) {
    for (const z of [-2.6, -0.75]) M(box(0.16, 1.15, 0.16, 0.04), "#fff", BD, 0.035, b, x, 0.6, z);
    for (const y of [0.55, 0.95]) M(box(0.1, 0.14, 1.9, 0.03), "#fff", BD, 0.03, b, x, y, -1.68);
  }
  M(box(0.9, 0.55, 0.55, 0.12), "#ffd873", OD, 0.04, b, 2.3, 0.44, -0.33);
  M(cyl(0.26, 0.2, 0.42, 16), "#cfd6dc", "#46362b", 0.035, b, 0.6, 0.36, 2.4);
  M(cyl(0.22, 0.22, 0.03, 16), "#fff", null, 0, b, 0.6, 0.57, 2.4);
  const s2 = G(b, -4.5, 0, -2.6);
  M(cyl(1.15, 1.15, 5.4, 28), "#fff", BD, 0.06, s2, 0, 2.7, 0);
  [1.2, 2.7, 4.2].forEach((y) => M(cyl(1.19, 1.19, 0.2, 28), BB, null, 0, s2, 0, y, 0));
  M(
    memo("dome", () => new T.SphereGeometry(1.25, 28, 10, 0, PI * 2, 0, PI / 2)),
    BB,
    BD,
    0.06,
    s2,
    0,
    5.4,
    0,
  );
  HOMES.cow = {
    ext: b,
    parts,
    wl,
    lid,
    name: "Cow Barn",
    x: -13.5,
    z: 4.5,
    top: 7,
    hb: [7, 6, 7],
    zm: 14.5,
    vy: 1.7,
    face: -PI / 4,
    sp: [
      [1.8, 0.3, -1.95, -0.08],
      [-1.95, 0.3, -1.95, -0.08],
      [-0.07, 0.3, -1.95, -0.08],
      [-1.8, 0.3, 0.9, -0.12],
      [1.68, 0.3, 0.95, -0.12],
    ],
    sz: 0.82,
    st: [-0.1, 0.16, 1.1],
  };
}
const flag = (p, x, y, z, h, c, o, mark, ry = 0) => {
  const g = G(p, x, y, z, ry);
  M(cyl(0.08, 0.1, h, 10), WD, WDD, 0.035, g, 0, h / 2, 0);
  M(ell(0.16, 0.16, 0.16), "#ffd84d", OD, 0.035, g, 0, h + 0.08, 0);
  const s = new T.Shape();
  [
    [0, 0],
    [2.1, 0.12],
    [1.6, 0.62],
    [2.1, 1.12],
    [0, 1.25],
  ].forEach((q, i) => (i ? s.lineTo(...q) : s.moveTo(...q)));
  const f = M(
    new T.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }),
    c,
    o,
    0.05,
    waving(g, 0, 0, 0, 0.055),
    0.06,
    h - 1.35,
    -0.04,
  );
  for (const m of mark)
    for (const zz of [0.1, -0.02])
      M(
        tube(
          m.map((q) => [q[0], q[1], zz]),
          0.055,
        ),
        "#fff",
        null,
        0,
        f,
      );
};
/* thin things lying or standing about: sticks under the nest, the foot of its ladder */
const THIN = [];
/* cat tower: rope posts, plush levels and a turret on top */
if (I.cat) {
  const b = G(I.cat.g, -11.8, 0.15, -11.8, PI / 4),
    CR = "#fff4ea",
    P1 = "#e0588f",
    P2 = "#f7b3d1",
    PD = "#8e2458";
  const post = (x, z, y0, h, q = 0.5) => {
    M(cyl(q, q, h, 22), "#c79c5e", WDD, 0.07, b, x, y0 + h / 2, z);
    const n = Math.round(h / 0.2),
      p = [];
    for (let i = 0; i <= n * 14; i++) {
      const a = (i / 14) * PI * 2;
      p.push([
        Math.cos(a) * (q + 0.015),
        y0 + 0.08 + (i / (n * 14)) * (h - 0.16),
        Math.sin(a) * (q + 0.015),
      ]);
    }
    M(pipe(p, n * 14, 0.075, 5, [], 200), "#edd3a0", null, 0, b, x, 0, z);
  };
  const cush = (x, y, z, q, c = P1, top = CR) => {
    M(cyl(q, q, 0.36, 36), c, PD, 0.055, b, x, y, z);
    M(
      memo("cr" + q, () => new T.TorusGeometry(q - 0.08, 0.25, 12, 40).rotateX(PI / 2)),
      c,
      PD,
      0.055,
      b,
      x,
      y + 0.14,
      z,
    );
    M(cyl(q - 0.2, q - 0.2, 0.12, 36), top, null, 0, b, x, y + 0.2, z);
  };
  const hang = (x, y, z, l) => M(cyl(0.03, 0.03, l, 6), WDD, null, 0, b, x, y - l / 2, z);
  /* plush base with a paw print */
  M(
    memo("cb", () => new T.CylinderGeometry(4.25, 4.4, 0.5, 56).scale(1.08, 1, 0.92)),
    P1,
    PD,
    0.06,
    b,
    0,
    0.25,
    0.1,
  );
  M(
    memo("ct", () => new T.CylinderGeometry(3.95, 3.95, 0.1, 56).scale(1.08, 1, 0.92)),
    P2,
    null,
    0,
    b,
    0,
    0.5,
    0.1,
  );
  M(ell(0.52, 0.05, 0.42), P1, null, 0, b, -0.75, 0.57, 2.75);
  for (const [x, z] of [
    [-0.62, -0.3],
    [-0.24, -0.6],
    [0.24, -0.6],
    [0.62, -0.3],
  ])
    M(ell(0.17, 0.05, 0.22), P1, null, 0, b, -0.75 + x, 0.57, 2.75 + z);
  /* posts and levels */
  post(-0.3, -1.2, 0.5, 5.4, 0.62);
  post(-3, -0.5, 0.5, 2.7);
  post(2.9, -1.1, 0.5, 4, 0.46);
  post(-2.6, 2, 0.5, 0.8, 0.44);
  cush(-3, 3.3, -0.5, 1.45);
  cush(-2.6, 1.45, 2, 0.95, CR, P1);
  cush(-0.3, 6.05, -1.1, 2.25);
  M(
    memo(
      "ham",
      () =>
        new T.LatheGeometry(
          [
            [0, -0.75],
            [0.7, -0.62],
            [1.2, -0.2],
            [1.38, 0.2],
            [1.22, 0.22],
            [1, -0.05],
            [0.55, -0.42],
            [0, -0.52],
          ].map((p) => new T.Vector2(...p)),
          36,
        ),
    ),
    P1,
    PD,
    0.055,
    b,
    2.9,
    5.15,
    -1.1,
  );
  M(
    memo("hr", () => new T.TorusGeometry(1.34, 0.2, 12, 40).rotateX(PI / 2)),
    CR,
    PD,
    0.05,
    b,
    2.9,
    5.35,
    -1.1,
  );
  M(ell(0.85, 0.24, 0.85), P2, null, 0, b, 2.9, 4.92, -1.1);
  /* rope barrel den */
  M(cyl(1.55, 1.55, 2.1, 36), P2, PD, 0.055, b, 1.55, 1.55, 1.35);
  for (const y of [0.72, 2.42])
    M(
      memo("bb", () => new T.TorusGeometry(1.55, 0.15, 10, 40).rotateX(PI / 2)),
      CR,
      PD,
      0.045,
      b,
      1.55,
      y,
      1.35,
    );
  cush(1.55, 2.78, 1.35, 1.6);
  M(ell(0.86, 0.86, 0.26), CR, PD, 0.05, b, 1.55, 1.5, 2.82);
  M(ell(0.64, 0.64, 0.24), "#5e2a44", null, 0, b, 1.55, 1.5, 2.94);
  for (const q of [-1, 1])
    M(cone(0.26, 0.55, 0.5), CR, PD, 0.045, b, 1.55 + q * 0.55, 2.27, 2.82, 0, 0, -q * 0.55);
  /* turret */
  const g = G(b, -0.3, 6.2, -1.1);
  M(cyl(1.6, 1.72, 2.5, 36), CR, PD, 0.065, g, 0, 1.25, 0);
  M(cyl(1.68, 1.76, 0.42, 36), P1, PD, 0.05, g, 0, 0.25, 0);
  M(box(1.05, 1.45, 0.3, 0.4), P1, PD, 0.05, g, 0, 0.95, 1.56);
  M(box(0.74, 1.2, 0.34, 0.32), "#4a1531", null, 0, g, 0, 0.85, 1.6);
  for (const a of [-0.95, 0.95, 2.3, -2.3]) {
    const w = G(g, Math.sin(a) * 1.6, 1.5, Math.cos(a) * 1.6, a);
    M(ell(0.36, 0.42, 0.14), P1, PD, 0.04, w);
    M(ell(0.25, 0.31, 0.16), glow, null, 0, w, 0, 0, 0.03);
    M(ell(0.05, 0.26, 0.05), "#4a1531", null, 0, w, 0, 0, 0.18);
  }
  M(cone(2.25, 2.3, 1, 40), P1, PD, 0.07, g, 0, 3.55, 0);
  M(
    memo("rfr", () => new T.TorusGeometry(2.12, 0.17, 10, 44).rotateX(PI / 2)),
    CR,
    PD,
    0.05,
    g,
    0,
    2.5,
    0,
  );
  for (const q of [-1, 1]) {
    M(cone(0.72, 1.75, 0.5), P1, PD, 0.065, g, q * 1.42, 3.5, 0.55, -0.12, 0, -q * 0.38);
    M(cone(0.38, 1.05, 0.4), P2, null, 0, g, q * 1.4, 3.38, 0.83, -0.12, 0, -q * 0.38);
  }
  flag(
    b,
    -3.6,
    3.5,
    -0.5,
    3.3,
    P1,
    PD,
    [
      [
        [0.35, 0.95],
        [0.65, 0.6],
        [0.75, 0.3],
      ],
      [
        [0.7, 1],
        [1, 0.62],
        [1.1, 0.28],
      ],
      [
        [1.05, 1],
        [1.32, 0.66],
        [1.4, 0.34],
      ],
    ],
    PI,
  );
  /* claw marks: den wall and base */
  for (const k of [0, 1, 2])
    M(
      tube(
        [
          [0.35 + k * 0.2, 2.15 - k * 0.05, 2.33 + k * 0.17],
          [0.27 + k * 0.2, 1.75 - k * 0.05, 2.27 + k * 0.18],
          [0.25 + k * 0.2, 1.3 - k * 0.05, 2.25 + k * 0.19],
        ],
        0.05,
      ),
      PD,
      null,
      0,
      b,
    );
  /* plank bridge between levels, and a ladder up to the turret */
  {
    const a = V(-1.75, 3.5, 0.1),
      z = V(0.35, 3.02, 0.75),
      n = 6;
    for (let i = 0; i <= n; i++) {
      const p = a.clone().lerp(z, i / n);
      p.y -= Math.sin((i / n) * PI) * 0.35;
      M(box(0.3, 0.1, 0.85, 0.04), "#e9c493", WDD, 0.035, b, p.x, p.y, p.z, 0, -0.3, 0);
    }
    for (const q of [-0.4, 0.4])
      M(
        tube(
          [
            [a.x, a.y + 0.5, a.z + q],
            [-0.7, 2.95 + 0.45, 0.42 + q],
            [z.x, z.y + 0.5, z.z + q],
          ],
          0.045,
        ),
        "#edd3a0",
        WDD,
        0.02,
        b,
      );
  }
  for (const q of [-0.34, 0.34])
    M(cyl(0.06, 0.06, 3.3, 8), WD, WDD, 0.03, b, 0.75 + q, 4.5, 0.95, -0.17, 0, 0);
  for (let i = 0; i < 7; i++)
    M(
      cyl(0.05, 0.05, 0.68, 8),
      "#e9c493",
      WDD,
      0.025,
      b,
      0.75,
      3.2 + i * 0.44,
      1.17 - i * 0.075,
      0,
      0,
      PI / 2,
    );
  /* toys */
  hang(2.9, 4.45, 0.1, 1.1);
  M(ell(0.27, 0.27, 0.27), OR, OD, 0.045, b, 2.9, 3.25, 0.1);
  hang(-4.1, 3.2, 0.2, 1.1);
  {
    const f = G(b, -4.1, 1.9, 0.2);
    M(ell(0.38, 0.22, 0.13), "#8fd8ff", BD, 0.04, f);
    M(cone(0.2, 0.32, 0.5), "#8fd8ff", BD, 0.04, f, -0.44, 0, 0, 0, 0, -PI / 2);
    M(ell(0.04, 0.04, 0.03), "#46362b", null, 0, f, 0.2, 0.05, 0.12);
  }
  M(ell(0.52, 0.52, 0.52), OR, OD, 0.05, b, 3.5, 0.98, 2);
  for (const a of [0, 1, 2])
    M(
      memo("yn", () => new T.TorusGeometry(0.53, 0.035, 6, 28)),
      "#ffd592",
      null,
      0,
      b,
      3.5,
      0.98,
      2,
      a * 0.9,
      a * 1.1 + 0.3,
      0,
    );
  M(
    tube(
      [
        [3.5, 0.6, 2.4],
        [3, 0.58, 2.95],
        [2.3, 0.58, 3.1],
        [1.9, 0.58, 3.4],
        [1.2, 0.58, 3.45],
      ],
      0.05,
    ),
    OR,
    null,
    0,
    b,
  );
  HOMES.cat = {
    ext: b,
    zm: 19,
    vy: 4.2,
    face: 0,
    sp: [
      [-2.95, 3.52, -0.4],
      [1.55, 3.0, 1.4],
      [2.9, 4.98, -1.05],
      [0.45, 0.55, 3.45],
    ],
    st: [-1.45, 0.55, 3.2],
    name: "Cat Tower",
    x: -11.8,
    z: -11.8,
    top: 12.2,
    lx: -1.2,
    lz: -1.2,
    hb: [8, 11.4, 8],
  };
}
if (I.bird) {
  const b = G(I.bird.g, 6, 0.15, -14),
    br = (p, q, w = 0.065) => M(tube(p, q), WD, WDD, w, b);
  M(
    new T.LatheGeometry(
      [
        [2.35, -0.1],
        [1.95, 0.18],
        [1.66, 0.55],
        [1.47, 1.1],
        [1.36, 1.9],
        [1.34, 2.8],
        [1.5, 3.7],
      ].map((p) => new T.Vector2(...p)),
      32,
    ),
    WD,
    WDD,
    0.07,
    b,
  );
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + 0.2 + (i % 2) * 0.12,
      L = 3.5 + [0.9, 0, 1.3, 0.4, 1, 0.2, 1.5, 0.5, 0.8][i],
      w = [0.35, -0.3, 0.22, -0.42, 0.3, -0.2, 0.38, -0.34, 0.26][i],
      at = (q, y, d) => [Math.cos(a) * q - Math.sin(a) * d, y, Math.sin(a) * q + Math.cos(a) * d];
    M(
      taper(
        [
          at(0.9, 1.55, 0),
          at(1.55, 0.72, w * 0.2),
          at(2.25, 0.26, w),
          at(L * 0.8, 0.12, w * 0.35),
          at(L, -0.16, -w * 0.9),
        ],
        0.52,
        0.09,
        0.8,
      ),
      WD,
      WDD,
      0.055,
      b,
    );
    if (i % 2 == 0)
      M(
        taper(
          [at(2.1, 0.24, w * 0.9), at(2.7, 0.13, w * 2.2), at(3.3, -0.14, w * 3)],
          0.24,
          0.06,
          0.9,
        ),
        WD,
        WDD,
        0.045,
        b,
      );
  }
  M(ell(0.55, 0.75, 0.2), "#4a2f1a", WDD, 0.06, b, 0.82, 1.85, 1.13, 0, 0.62, 0);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.45,
      c = Math.cos(a),
      s = Math.sin(a);
    M(
      taper(
        [
          [c * 0.6, 2.5, s * 0.6],
          [c * 2.5, 3.15, s * 2.5],
          [c * 4, 4.6, s * 4],
          [c * 4.35, 6.4, s * 4.35],
          [c * 4.2, 7.5, s * 4.2],
          [c * 3.75, 8.5, s * 3.75],
        ],
        0.5,
        0.07,
        1,
        30,
      ),
      WD,
      WDD,
      0.065,
      b,
    );
  }
  br(
    [
      [-0.4, 2, -0.8],
      [-1.6, 4, -3.8],
      [-2.2, 7, -4.6],
      [-1.4, 9.8, -4.4],
    ],
    0.72,
    0.075,
  );
  br(
    [
      [-2.1, 6.6, -4.5],
      [-0.4, 8.2, -4.7],
      [2, 9, -4.4],
    ],
    0.4,
  );
  br(
    [
      [-2, 5.6, -4.3],
      [-4, 7, -3.9],
      [-4.9, 8.6, -3.4],
    ],
    0.36,
  );
  leafy(
    b,
    [
      [-1.4, 11.1, -4.6, 2.1],
      [0.6, 11.9, -4.8, 1.7],
      [2.4, 10.1, -4.5, 1.6],
      [-3.2, 10.3, -4.5, 1.5],
      [-5, 9.2, -3.5, 1.45],
      [3.6, 9.5, -4.2, 1.05],
      [-0.5, 10.1, -3.6, 1.5],
    ],
    GOLD,
    "#8f4708",
    0.56,
  );
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.45,
      c = Math.cos(a),
      s = Math.sin(a);
    M(
      taper(
        [
          [c * 4.3, 6.4, s * 4.3],
          [c * 4.75 - s * 0.25, 7, s * 4.75 + c * 0.25],
          [c * 4.8 - s * 0.5, 7.7, s * 4.8 + c * 0.5],
        ],
        0.18,
        0.05,
      ),
      WD,
      WDD,
      0.045,
      b,
    );
    [
      [4, 8.4, 0, 0.2],
      [4.35, 7.9, 0.25, 1.1],
      [3.75, 7.9, -0.3, 2.6],
      [4.8, 7.75, 0.55, 0.7],
      [5, 7.35, 0.7, 1.9],
      [4.55, 7.7, 0.3, 3.4],
    ].forEach(([q, y, d, w], k) => {
      const m = M(
        leafG,
        GOLD[1 + ((k + i) % 3)],
        "#8f4708",
        0.1,
        b,
        c * q - s * d,
        y,
        s * q + c * d,
        0.5 * Math.sin(w * 3),
        w + i,
        0.5 * Math.cos(w * 2),
      );
      m.scale.setScalar(0.42);
    });
  }
  for (let i = 0; i < 26; i++) {
    const a = R() * PI * 2,
      q = 2.8 + R() * 3.2,
      m = M(
        leafG,
        GOLD[1 + (i % 3)],
        "#8f4708",
        0.07,
        b,
        Math.cos(a) * q,
        0,
        Math.sin(a) * q,
        0,
        R() * 6,
        0,
      );
    m.scale.setScalar(0.26 + R() * 0.1);
    m.scale.y *= 0.4;
    /* rest on the grass, not in it */
    leafG.computeBoundingBox();
    m.position.y = 0.03 - leafG.boundingBox.min.y * m.scale.y;
  }
  for (let i = 0; i < 9; i++) {
    const m = M(leafG, GOLD[1 + (i % 3)], "#8f4708", 0.12, b);
    m.scale.setScalar(0.3);
    m.castShadow = false;
    FALL.push([m, i / 9, -3.5 + i * 0.85, -4 + ((i * 5) % 7)]);
  }
  const n = G(b, 0, 3.5, 0);
  n.scale.setScalar(0.9);
  M(
    memo(
      "nb",
      () =>
        new T.LatheGeometry(
          [
            [0, 0.02],
            [3.2, 0.05],
            [3.9, 0.7],
            [4.05, 1.6],
            [3.6, 2.2],
            [3.1, 1.9],
            [0, 1.7],
          ].map((p) => new T.Vector2(...p)),
          40,
        ),
    ),
    "#8d5a22",
    null,
    0,
    n,
  );
  woven(
    n,
    [
      [2.75, 0.08],
      [3.25, 0.32],
      [3.62, 0.62],
      [3.88, 0.94],
      [4.05, 1.27],
      [4.13, 1.6],
      [4.12, 1.93],
      [4.0, 2.24],
    ],
    9,
    0.115,
  );
  braid(n, 3.8, 2.56, 13, 0.23);
  for (let i = 0; i < 34; i++)
    wisp(
      n,
      i * 0.1848 + 0.1,
      4.02,
      0.45 + ((i * 7) % 9) * 0.24,
      0.9 + (i % 3) * 0.35,
      ((i % 5) - 1.4) * 0.3,
      STR[(i + 1) % 4],
    );
  for (let i = 0; i < 12; i++) wisp(n, i * 0.5236, 3.8, 2.75, 0.8, 1 + (i % 3) * 0.2, STR[i % 4]);
  M(
    memo(
      "lin",
      () =>
        new T.LatheGeometry(
          [
            [3.65, 2.5],
            [3.3, 2.2],
            [2.7, 1.98],
            [1.6, 1.86],
            [0, 1.82],
          ]
            .map((p) => new T.Vector2(...p))
            .reverse(),
          40,
        ),
    ),
    toon({ color: "#e9b65c", gradientMap: gm, side: T.DoubleSide }),
    null,
    0,
    n,
  );
  lining(n, 3, 1.95, 34);
  plume(n, -2.2, 2.3, 1.1, 0.7, -0.15, "#fff", 1);
  plume(n, 2.3, 2.35, -0.9, -1, -0.2, "#ffc061", 0.95);
  plume(n, 1.5, 2.25, 1.9, 1.9, -0.1, "#fff", 0.8);
  [
    [-1.95, 2.75, -1.05, 0.14, 0.92],
    [-0.55, 2.7, -1.95, -0.18, 0.88],
    [-0.75, 2.75, -0.45, 0.06, 0.96],
  ].forEach(([x, y, z, rz, s], i) => {
    const e = G(n, x, y, z, i * 2);
    e.rotation.z = rz;
    e.scale.setScalar(s);
    const eg = memo("egg", () => {
      const g = new T.SphereGeometry(1, 28, 20),
        p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const yy = p.getY(k),
          w = 0.8 * (1 - 0.16 * yy);
        p.setXYZ(k, p.getX(k) * w, yy * 1.04, p.getZ(k) * w);
      }
      g.computeVertexNormals();
      return g;
    });
    M(eg, i == 1 ? "#ffe9c2" : "#fffaf0", OD, 0.055, e);
    for (let k = 0; k < 30; k++) {
      const yy = 1 - (2 * (k + 0.5)) / 30,
        a = k * 2.4 + i,
        w = Math.sqrt(1 - yy * yy) * 0.8 * (1 - 0.16 * yy) * 0.985,
        d = 0.035 + (((k * 37) % 11) / 11) * 0.07;
      M(
        ell(1, 1, 1),
        i == 1 ? "#d98a2b" : "#eca24a",
        null,
        0,
        e,
        Math.cos(a) * w,
        yy * 1.025,
        Math.sin(a) * w,
      ).scale.set(d, d * 0.9, d);
    }
  });
  /* lookout, banner, lanterns, rope ladder */
  flag(
    b,
    -2.7,
    5.9,
    2.5,
    3.4,
    OR,
    OD,
    [
      [
        [0.75, 0.2],
        [0.75, 0.62],
        [0.75, 1.02],
      ],
      [
        [0.75, 0.55],
        [0.45, 0.75],
        [0.35, 0.98],
      ],
      [
        [0.75, 0.55],
        [1.05, 0.75],
        [1.15, 0.98],
      ],
    ],
    PI * 1.25,
  );
  const lamp = (x, y, z) => {
    M(cyl(0.03, 0.03, 0.7, 6), WDD, null, 0, b, x, y + 0.7, z);
    M(box(0.55, 0.7, 0.55, 0.14), glow, OD, 0.05, b, x, y, z);
    M(cone(0.48, 0.36), "#6b4527", SO, 0.04, b, x, y + 0.52, z);
  };
  lamp(2.4, 7.6, -4);
  lamp(-4.6, 6.6, -3.2);
  const lx = Math.sin(0.25) * 4.4,
    lz = Math.cos(0.25) * 4.4,
    thin = (x, z) => {
      const v = b.localToWorld(V(x, 0, z));
      THIN.push([v.x, v.z]);
    };
  b.updateWorldMatrix(true, false);
  for (const q of [-0.55, 0, 0.55]) thin(lx + q, lz + 0.5);
  for (const q of [-0.55, 0.55])
    M(
      tube(
        [
          [lx + q, 6.1, lz - 0.6],
          [lx + q, 5, lz + 0.05],
          [lx + q, 2.5, lz + 0.3],
          [lx + q, 0.05, lz + 0.5],
        ],
        0.075,
      ),
      "#ffdf9f",
      SO,
      0.03,
      b,
    );
  for (let i = 0; i < 9; i++)
    M(
      cap(0.09, 1.15),
      STR[i % 4],
      SO,
      0.035,
      b,
      lx,
      0.45 + i * 0.62,
      lz + 0.46 - i * 0.055,
      0,
      0,
      PI / 2,
    );
  for (let i = 0; i < 7; i++) {
    const a = 0.1 + i * 0.4;
    thin(Math.cos(a) * (4.3 + (i % 3) * 0.35), Math.sin(a) * (4.3 + (i % 3) * 0.35));
    M(
      cap(0.07, 0.8),
      STR[i % 4],
      SO,
      0.03,
      b,
      Math.cos(a) * (4.3 + (i % 3) * 0.35),
      0.1,
      Math.sin(a) * (4.3 + (i % 3) * 0.35),
      PI / 2,
      0,
      i * 1.9,
    );
  }
  HOMES.bird = {
    ext: b,
    zm: 15,
    vy: 5.6,
    face: PI / 4,
    sp: [
      [-1.25, 5.22, 1.5],
      [1.15, 5.24, -1.5],
      [1.2, 5.2, 1.5],
    ],
    st: [0.3, 5.2, -0.05],
    name: "Bird Nest",
    x: 6,
    z: -14,
    top: 9.6,
    lx: 0,
    lz: 0,
    hb: [9, 9.5, 9],
  };
}
const cvs = (w, h, f) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  f(c.getContext("2d"), w, h);
  const x = new T.CanvasTexture(c);
  x.colorSpace = T.SRGBColorSpace;
  x.anisotropy = 8;
  return x;
};
/* a soft dark patch where something heavy meets the grass */
const SOFT = [],
  soft = (p, x, z, r, y = 0.177) => {
    const m = new T.Mesh(
      memo("soft", () => new T.PlaneGeometry(2, 2).rotateX(-PI / 2)),
      (soft.m ??= new T.MeshBasicMaterial({
        color: new T.Color(TH.line).multiplyScalar(0.5),
        transparent: true,
        depthWrite: false,
        map: cvs(128, 128, (g) => {
          const q = g.createRadialGradient(64, 64, 26, 64, 64, 64);
          q.addColorStop(0, "rgba(255,255,255,.62)");
          q.addColorStop(0.45, "rgba(255,255,255,.34)");
          q.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = q;
          g.fillRect(0, 0, 128, 128);
        }),
      })),
    );
    m.position.set(x, y, z);
    m.scale.setScalar(r);
    m.renderOrder = 1;
    p.add(m);
    SOFT.push(m);
    return m;
  };
{
  const L = homes(
    kit({ T, M, G, box, ell, cyl, cone, cap, tube, taper, memo, glow, leafy, PI, TH, tiled }),
  );
  for (const k of KS)
    soft(
      I[k].g,
      k == "cow" ? -13.5 : HOMEAT[k].core[0],
      k == "cow" ? 4.5 : HOMEAT[k].core[1],
      HOMEAT[k].core[2] + (k == "bird" ? 0.4 : 1.3),
    );
  for (const k in L) if (I[k]) HOMES[k] = { ...L[k](I[k].g), name: ANIMALS[k].home };
}
/* scenery */
const DEC = [];
let tn = 0;
const NAT = nature(
  kit({ T, M, G, sc, box, ell, cyl, cone, cap, tube, taper, memo, toon, gm, glow, leafy, PI, TH }),
);
const TREES = [],
  found = [],
  WIDE = {
    parasol: 1.3,
    fort: 1.1,
    picnic: 1,
    log: 1,
    sandcastle: 1,
    heap: 0.9,
    leafpile: 0.9,
    koi: 0.9,
    pumpkins: 0.8,
    sled: 0.8,
    snowman: 0.7,
    shells: 0.4,
    mushrooms: 0.4,
  };
const tr = (k, x, z, s, kind) => {
  /* not on a path, not into the building, not into another tree */
  const X = () => I[k].x + x,
    Z = () => I[k].z + z,
    taken = () =>
      PTH.some((p) => Math.hypot(X() - p[0], Z() - p[1]) < p[2] + 1.15) ||
      Math.hypot(X() - I[k].core[0], Z() - I[k].core[1]) <
        I[k].core[2] + s * 0.95 + (k == "hub" ? 2 : 0) ||
      TREES.some((t) => Math.hypot(X() - t[0], Z() - t[1]) < (s + t[2]) * 1.02);
  let i = 0;
  for (; i < 44 && taken(); i++) {
    const a = (i % 2 ? -1 : 1) * 0.13 * (i + 1);
    [x, z] = [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];
  }
  if (i == 44) return;
  TREES.push([X(), Z(), s]);
  const g = G(I[k].g, I[k].ox + x, 0.15, I[k].oz + z, tn++ * 1.3);
  g.scale.setScalar(s);
  NAT.tree(g, tn, kind);
  if (I[k].grow)
    DEC.push({ g, s, q: I[k], need: (Math.hypot(x, z) + 0.75) / rad(I[k], Math.atan2(z, x)) });
};
/* The digger's own track in the garden of the big house, before anything else is planted there.
   Angles count from the front of the island, away from the stars. */
const STAR = [1.34, 1.62, 1.06],
  DIG = [];
for (const k of PJ) {
  const q = I[k],
    t = TYPES[q.type];
  if (!t.loose) continue;
  /* it follows the edge, so r counts as on an island that is exactly t.R round.
     Gold stars stretch the island, but the track stays where it is */
  const at = (a, r) => {
      const n = PI / 4 - a,
        d = rad(q, n) / q.c - t.R + r;
      return [q.x + Math.cos(n) * d, q.z + Math.sin(n) * d];
    },
    keep = [
      ...STAR.map((a) => [
        q.x + Math.cos(a) * (rad(q, a) - 0.9),
        q.z + Math.sin(a) * (rad(q, a) - 0.9),
        1.3,
      ]),
      ...[...t.spots.w, ...t.spots.b].map((p) => [...W2L(k, ...p), 1.25]),
      [...W2L(k, ...t.stack), 1.55],
      [...W2L(k, ...t.pile), 1.6],
      [q.core[0], q.core[1], q.core[2] + 0.9],
    ],
    track = findTrack(
      [1.1, 1.25, 1.4, 1.6].map((m) => t.R - m),
      at,
      (x, z) =>
        Math.hypot(x - q.x, z - q.z) < rad(q, Math.atan2(z - q.z, x - q.x)) - 1.05 &&
        !keep.some((p) => Math.hypot(x - p[0], z - p[1]) < p[2]) &&
        !PTH.some((p) => Math.hypot(x - p[0], z - p[1]) < p[2] + 0.75),
    );
  if (!track) continue;
  const bend = (off) =>
      [...Array(17)].map((_, i) =>
        at(track.from + ((track.to - track.from) * i) / 16, track.r + off),
      ),
    y = q.y + 0.1665,
    marks = [
      strip(bend(0), 1.5, DIRT, y, 0.1),
      ...[-0.46, 0.46].map((o) =>
        strip(bend(o), 0.26, new T.Color(DIRT).multiplyScalar(0.86), y + 0.002, 0.03),
      ),
    ];
  for (let a = track.from; a <= track.to; a += 0.05) PTH.push([...at(a, track.r), 0.95, k, y]);
  DIG.push({ q, track, at, marks });
}
/* where the homes and the campfire island have things of their own: x, z, how wide */
const YARD = [
  ["cow", -16.1, 9, 1.6],
  ["cow", -10.2, 10.2, 1.6],
  ["cow", -9.5, 7.1, 1.5],
  ["cow", -9.5, 1.9, 1.5],
  /* what stands in the yards of the newer homes */
  ["dog", 2.7, -1.75, 1],
  ["dog", -3.4, 2.9, 0.7],
  ["dog", 1, 3.1, 0.5],
  ["bunny", 3.2, -2.5, 1.4],
  ["penguin", 3, -2.1, 0.8],
  ["penguin", -2.3, 3.2, 1.2],
  ["hub", 15, 5.2, 3.9],
  ["hub", 18.6, 4.4, 1.5],
  ["hub", 8.5, 8.5, 3.7],
]
  .filter(([k]) => I[k])
  .map(([k, x, z, q]) => [...W2L(k, x, z), q]);
/* small scenes round the buildings, wherever the paths leave room */
const PROP = I.cow ? [W2L("cow", -9.4, 9.8), W2L("cow", -11.6, 10.6)] : [];
{
  const { make, of } = props(
    kit({ T, M, G, box, ell, cyl, cone, cap, tube, taper, memo, glow, PI, TH }),
  );
  for (const k of PJ) {
    const q = I[k],
      t = TYPES[q.type],
      [cx, cz] = [q.core[0] - q.x, q.core[1] - q.z],
      busy = [
        [...t.stack, 2],
        [...t.pile, 1.7],
        ...t.spots.w.map((p) => [...p, 1.15]),
        ...t.spots.b.map((p) => [...p, 0.95]),
      ]
        .map(([x, z, r]) => [x - q.ox, z - q.oz, r])
        .concat(
          STAR.map((a) => [Math.cos(a) * (rad(q, a) - 0.9), Math.sin(a) * (rad(q, a) - 0.9), 1.5]),
        ),
      mine = [];
    const at = [];
    for (let i = 0; i < 40; i++)
      for (let j = 0; j < 7; j++) {
        const a = (i / 40) * PI * 2,
          x = cx + Math.cos(a) * (q.core[2] + 1 + j * 0.55),
          z = cz + Math.sin(a) * (q.core[2] + 1 + j * 0.55),
          n = Math.atan2(z, x),
          d = Math.hypot(x, z),
          f = Math.abs(Math.atan2(Math.sin(a - PI / 4), Math.cos(a - PI / 4)));
        if (
          d > rad(q, n) - 1.3 ||
          f > 2.35 ||
          (f < 0.62 && j > 2) ||
          busy.some((b) => Math.hypot(x - b[0], z - b[1]) < b[2]) ||
          PTH.some((p) => Math.hypot(q.x + x - p[0], q.z + z - p[1]) < p[2] + 0.85)
        )
          continue;
        /* beside the building is best: seen, but not in the way */
        at.push([Math.abs(f - 1.35) + j * 0.12 + hash(i, q.s) * 0.35, x, z, d / rad(q, n)]);
      }
    at.sort((a, b) => a[0] - b[0]);
    for (const name of of[q.type] || []) {
      const p = at.find((p) => !mine.some((m) => Math.hypot(m[0] - p[1], m[1] - p[2]) < 2.3));
      if (!p) break;
      mine.push([p[1], p[2]]);
      PROP.push([q.x + p[1], q.z + p[2]]);
      const g = G(q.g, q.ox + p[1], 0.15, q.oz + p[2], PI / 4 + (hash(p[1], p[2]) - 0.5) * 0.5);
      const spin = make[name](g);
      DEC.push({ g, s: 1.12, q, need: p[3] + 0.13, spin });
    }
  }
}
{
  /* a few fixed ones where the homes and the fire leave room, the rest behind and beside the buildings */
  const L = [
    ["cow", -3.9, -5.6, 1.15],
    ["cow", -6.2, 0.9, 0.85],
    ["cat", 4.9, -2.8, 1],
    ["cat", -3.6, 4.4, 0.8],
    ["hub", -5.6, -3.7, 1.1, TH.byFire],
    ["hub", 2.2, -6.6, 1, TH.byPond],
    ["hub", -4.6, 5, 0.8],
  ].filter((q) => I[q[0]]);
  const more = Math.max(0, TH.trees - 2);
  for (const k in I) {
    const q = I[k],
      fixed = L.filter((t) => t[0] == k).length,
      want = fixed ? more : k == "bird" ? more : TH.trees + (q.grow ? 1 : 0);
    let n = 0;
    for (let i = 0; i < 60 && n < want; i++) {
      /* mostly at the back, so nobody is hidden behind a tree */
      const a = PI * 1.25 + (hash(i, q.s) - 0.5) * PI * (i < 30 ? 1.15 : 1.5),
        d = rad(q, a) - 1.25 - hash(i + 7, q.s) * 1.3,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        X = q.x + x,
        Z = q.z + z;
      if (
        Math.hypot(X - q.core[0], Z - q.core[1]) < q.core[2] + 1.3 ||
        PTH.some((p) => Math.hypot(X - p[0], Z - p[1]) < p[2] + 1) ||
        (q.grow &&
          [TYPES[q.type].stack, TYPES[q.type].pile].some(
            (p) => Math.hypot(X - q.x + q.ox - p[0], Z - q.z + q.oz - p[1]) < 2,
          )) ||
        PROP.some((p) => Math.hypot(X - p[0], Z - p[1]) < 1.9) ||
        (q.grow &&
          STAR.some(
            (e) =>
              Math.hypot(x - Math.cos(e) * (rad(q, e) - 0.9), z - Math.sin(e) * (rad(q, e) - 0.9)) <
              1.6,
          )) ||
        L.some((t) => t[0] == k && Math.hypot(t[1] - x, t[2] - z) < 2.3) ||
        (k == "hub" && (Math.hypot(x - 3.6, z + 2.1) < 5 || Math.hypot(x + 2.9, z - 1.2) < 4.1))
      )
        continue;
      L.push([k, x, z, 0.72 + hash(i, q.s + 3) * 0.4]);
      n++;
    }
  }
  L.forEach((a) => tr(...a));
  /* what else this look has standing around, where there is still room */
  for (const k in I)
    for (const [name, many] of TH.finds) {
      const q = I[k];
      let left = Math.floor(many + hash(q.s, name.length));
      for (let i = 0; i < 70 && left; i++) {
        const a = hash(i, q.s + name.length) * PI * 2,
          d = rad(q, a) - 1.1 - hash(i + 3, q.s) * 2.6,
          x = Math.cos(a) * d,
          z = Math.sin(a) * d,
          X = q.x + x,
          Z = q.z + z,
          w = WIDE[name] ?? 0.5;
        if (
          Math.hypot(X - q.core[0], Z - q.core[1]) < q.core[2] + 0.7 + w ||
          PTH.some((p) => Math.hypot(X - p[0], Z - p[1]) < p[2] + 0.35 + w) ||
          PROP.some((p) => Math.hypot(X - p[0], Z - p[1]) < Math.max(1, p[2] ?? 0) + w) ||
          TREES.some((t) => Math.hypot(X - t[0], Z - t[1]) < t[2] + w) ||
          (q.grow &&
            STAR.some(
              (e) =>
                Math.hypot(
                  x - Math.cos(e) * (rad(q, e) - 0.9),
                  z - Math.sin(e) * (rad(q, e) - 0.9),
                ) <
                0.55 + w,
            )) ||
          (k == "hub" && Math.hypot(x - 3.6, z + 2.1) < 4 + w) ||
          YARD.some((p) => Math.hypot(X - p[0], Z - p[1]) < p[2] - 0.3 + w) ||
          THIN.some((p) => Math.hypot(X - p[0], Z - p[1]) < 0.5 + w) ||
          /* the fence behind the barn */
          (k == "cow" && a > 0.7 && a < 2.7 && d > rad(q, a) - 0.75 - w) ||
          (q.grow &&
            [TYPES[q.type].stack, TYPES[q.type].pile].some(
              (p) => Math.hypot(x + q.ox - p[0], z + q.oz - p[1]) < 1.4 + w,
            ))
        )
          continue;
        const g = G(q.g, q.ox + x, 0.15, q.oz + z, PI / 4 + (hash(i, 9) - 0.5));
        NAT.find[name](g, found.length);
        PROP.push([X, Z, w + 0.25]);
        found.push([name, X, q.y, Z]);
        if (q.grow) DEC.push({ g, s: 1, q, need: (d + 0.6) / rad(q, a) });
        left--;
      }
    }
}
gr = I.hub.g;
/* pond: sandy edge, deeper middle, stones, reeds and lilies */
const blob = (q, sx, sz, seed, a = 0.09) => {
  const s = new T.Shape(),
    n = 48;
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * PI * 2,
      k =
        q *
        (1 +
          a * Math.sin(u * 2 + seed) +
          a * 0.6 * Math.sin(u * 3 + seed * 2.1) +
          a * 0.35 * Math.sin(u * 5 + seed));
    s[i ? "lineTo" : "moveTo"](Math.cos(u) * k * sx, Math.sin(u) * k * sz);
  }
  return new T.ShapeGeometry(s).rotateX(-PI / 2);
};
const PX = 15,
  PZ = 5.2;
{
  const lay = (q, c, y) => {
    const m = new T.Mesh(blob(q, 1.18, 0.95, 1.4), toon({ color: c, gradientMap: gm }, true));
    m.position.set(PX, y, PZ);
    m.receiveShadow = true;
    gr.add(m);
  };
  TH.water.forEach((c, i) => lay([2.95, 2.62, 2.3, 1.55][i], c, 0.158 + i * 0.008));
  for (let i = 0; i < 23; i++) {
    const u = (i / 23) * PI * 2 + 0.1,
      k = 2.85 * (1 + 0.03 * Math.sin(i * 5)),
      q = 0.2 + ((i * 7) % 5) * 0.055;
    if (i % 6 == 4 || i == 0 || i == 22) continue;
    M(
      ell(q * 1.25, q * 0.72, q),
      ["#c9ced3", "#b4bcc4", "#dde0e3"][i % 3],
      "#6d747c",
      0.035,
      gr,
      PX + Math.cos(u) * k * 1.18,
      0.2,
      PZ + Math.sin(u) * k * 0.95,
      0,
      i * 1.3,
      0,
    );
  }
  /* rocks a little on the water */
  const afloat = (x, z, a, far) => {
    const g = G(gr, PX + x, 0.2, PZ + z, a);
    g.userData.sway = [0, (((x + z * 1.7) % 1) + 1) % 1];
    g.userData.flap = far;
    return g;
  };
  const pad = (x, z, q, a, fl) => {
    const g = afloat(x, z, a, 0.11);
    M(
      memo(
        "pad" + q,
        () => new T.CylinderGeometry(q, q * 0.96, 0.05, 26, 1, false, 0.25, PI * 2 - 0.5),
      ),
      "#8fcf62",
      GD,
      0.03,
      g,
    );
    if (fl)
      for (let k = 0; k < 2; k++)
        for (let i = 0; i < 6; i++) {
          const u = (i * PI) / 3 + k * 0.5;
          M(
            ell(0.075, 0.05, 0.17),
            k ? "#fff" : "#ffb0d2",
            PK,
            0.018,
            g,
            Math.sin(u) * (0.17 - k * 0.07),
            0.09 + k * 0.06,
            Math.cos(u) * (0.17 - k * 0.07),
            -0.5 - k * 0.35,
            u,
            0,
            "YXZ",
          ).rotation.order = "YXZ";
        }
  };
  if (TH.falls != "snow") {
    pad(-1.1, 0.6, 0.44, 0.4, 1);
    pad(-0.4, 1.15, 0.3, 2, 0);
    pad(1.35, -0.35, 0.38, 4, 0);
    pad(0.95, 0.75, 0.26, 1, 1);
  } else
    /* the pond is nearly frozen over: sheets of ice along the sides, open water in the middle */
    for (const [x, z, q, n] of [
      [-2.15, 0.1, 0.72, 7],
      [-1.45, 1.35, 0.62, 6],
      [-0.05, 1.8, 0.56, 7],
      [-1.35, -1.35, 0.66, 6],
      [0.2, -1.85, 0.5, 5],
      [1.45, 1.35, 0.44, 5],
      [1.5, -1.3, 0.36, 6],
    ]) {
      const s = new T.Shape();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2 + x,
          k = q * (0.86 + ((i * 0.618 + n * 0.3) % 1) * 0.3);
        s[i ? "lineTo" : "moveTo"](Math.cos(a) * k, Math.sin(a) * k * 0.86);
      }
      M(
        new T.ExtrudeGeometry(s, {
          depth: 0.05,
          bevelSize: 0.03,
          bevelThickness: 0.02,
          bevelSegments: 1,
        }).rotateX(-PI / 2),
        "#dff1fb",
        "#86b6d6",
        0.028,
        afloat(x, z, 0, 0.05),
      );
    }
  /* reeds: dry in winter */
  const REED = SNOW ? ["#c2a15f", "#d9bd80", "#8a6b38"] : ["#7dab4c", "#9ccc62", GD];
  for (const [x, z, h] of [
    [-2.6, -1.4, 1.5],
    [-2.3, -1.75, 1.9],
    [-2.85, -1, 1.2],
    [2.75, -1.1, 1.5],
    [2.5, -1.5, 1.8],
  ]) {
    const g = G(gr, PX + x, 0.15, PZ + z);
    g.userData.sway = [0.04, (((x * 2.7) % 1) + 1) % 1];
    M(cyl(0.035, 0.05, h, 6), REED[0], REED[2], 0.02, g, 0, h / 2, 0, 0, 0, x * 0.03);
    M(cap(0.09, 0.3), "#8a5a34", "#5a3719", 0.025, g, -(x * 0.03 * h) / 2, h, 0);
    for (const q of [-1, 1])
      M(
        taper(
          [
            [0, 0, 0],
            [q * 0.12, h * 0.45, 0.05],
            [q * 0.42, h * 0.75, 0.1],
          ],
          0.055,
          0.01,
          1,
          8,
        ),
        REED[1],
        REED[2],
        0.018,
        g,
      );
  }
}
const rip = [0, 1, 2].map(() => {
  const m = new T.Mesh(
    memo("rip", () => new T.RingGeometry(0.92, 1, 40).rotateX(-PI / 2)),
    new T.MeshBasicMaterial({ color: "#fff", transparent: true, depthWrite: false }),
  );
  m.position.set(PX + 0.1, 0.192, PZ - 0.2);
  gr.add(m);
  return m;
});
const hay = (x, z, r, y = 0.75) => {
  M(cyl(0.65, 0.65, 1.1, 22), "#ffd873", OD, 0.05, gr, x, y, z, PI / 2, 0, r);
  M(cyl(0.36, 0.36, 1.14, 18), "#f5c04a", null, 0, gr, x, y, z, PI / 2, 0, r);
};
const fence = (x, z, x2, z2) => {
  const n = Math.round(Math.hypot(x2 - x, z2 - z) / 1.4),
    a = Math.atan2(-(z2 - z), x2 - x);
  for (let i = 0; i <= n; i++)
    M(
      box(0.2, 1, 0.2, 0.06),
      "#fff",
      WDD,
      0.035,
      gr,
      x + ((x2 - x) * i) / n,
      0.6,
      z + ((z2 - z) * i) / n,
    );
  for (const y of [0.5, 0.85])
    M(
      box(Math.hypot(x2 - x, z2 - z), 0.13, 0.1, 0.04),
      "#fff",
      WDD,
      0.03,
      gr,
      (x + x2) / 2,
      y,
      (z + z2) / 2,
      0,
      a,
    );
};
if (I.cow) {
  gr = I.cow.g;
  hay(-9.4, 9.8, 0.3);
  hay(-11.6, 10.6, 1.2);
  const q = I.cow;
  let P = null;
  /* starts past the bridge, so the way in stays open */
  for (let i = 0; i <= 7; i++) {
    const a = 0.96 + i * 0.21,
      k = rad(q, a) - 0.55,
      p = [q.ox + Math.cos(a) * k, q.oz + Math.sin(a) * k];
    /* and wherever another bridge comes in */
    const shut = (d) =>
      PTH.every((t) => {
        const u = P[0] + (p[0] - P[0]) * d - q.ox + q.x,
          v = P[1] + (p[1] - P[1]) * d - q.oz + q.z;
        return Math.hypot(u - t[0], v - t[1]) > t[2] + 0.35;
      });
    if (P && [0, 0.5, 1].every(shut)) fence(...P, ...p);
    P = p;
  }
}
/* meadow: soft patches, grass tufts, flowers in little groups, pebbles along the paths */
const KEEP = [
  ...THIN.map((p) => [...p, 0.4]),
  /* the stones where the pond runs over */
  ...[-0.4, -0.16].map((a) => {
    const k = rad(I.hub, a) * 0.95;
    return [I.hub.x + Math.cos(a) * k, I.hub.z + Math.sin(a) * k, 1.5];
  }),
  ...PROP.map(([x, z, r]) => [x, z, Math.max(0.95, r ?? 0)]),
  ...TREES.map(([x, z, s]) => [x, z, s * 0.62]),
  ...Object.values(I).map((q) => [q.core[0], q.core[1], q.core[2] + 0.4]),
  ...PJ.map((k) => [...W2L(k, ...TYPES[I[k].type].stack), 1.3]),
  ...YARD,
];
const free = (q, x, z, p = 0, m = 0.55) =>
    Math.hypot(x - q.x, z - q.z) < rad(q, Math.atan2(z - q.z, x - q.x)) - m - p &&
    !KEEP.some((k) => Math.hypot(x - k[0], z - k[1]) < k[2] + p) &&
    !PTH.some((k) => Math.hypot(x - k[0], z - k[1]) < k[2] + 0.2 + p),
  spot = (q) => {
    const a = R() * PI * 2,
      k = Math.sqrt(R()) * q.R;
    return [q.x + Math.cos(a) * k, q.z + Math.sin(a) * k];
  },
  IL = Object.values(I);
IL.forEach((q) => {
  for (let i = 0; i < 6; i++) {
    const [x, z] = spot(q),
      s = 0.8 + R() * 1.3;
    if (Math.hypot(x - q.x, z - q.z) > q.R * (q.grow ? 0.77 : 1) - s * 1.45 - 0.3) continue;
    const m = new T.Mesh(
      blob(s, 1.3, 0.8, i, 0.14),
      toon({ color: i % 3 ? TH.patch[1] : TH.patch[0], gradientMap: gm }, true),
    );
    if (q.grow) m.position.set(x - q.x + q.ox, 0.152 + i * 0.0004, z - q.z + q.oz);
    else m.position.set(x, q.y + 0.152 + i * 0.0004, z);
    m.rotation.y = i;
    m.receiveShadow = true;
    (q.grow ? q.g : sc).add(m);
  }
});
const scatter = (g, cols, L, cast) => {
    const look = windy(toon({ gradientMap: gm, side: T.DoubleSide }, true), "grass"),
      m = new T.InstancedMesh(g, look, L.length);
    L.forEach(([x, y, z, ry, s, q, ed], i) => {
      if (q && q.grow) {
        const a = Math.atan2(z - q.z, x - q.x),
          d = Math.hypot(x - q.x, z - q.z) / rad(q, a);
        DEC.push({ m, i, q, a, d, y, ry, s, ed, need: d + 0.04 });
      }
      dm0.position.set(x, y, z);
      dm0.rotation.set(0, ry, 0);
      dm0.scale.setScalar(s);
      dm0.updateMatrix();
      m.setMatrixAt(i, dm0.matrix);
      m.setColorAt(i, new T.Color(cols[i % cols.length]));
    });
    m.castShadow = !!cast;
    m.receiveShadow = true;
    m.frustumCulled = false;
    sc.add(m);
  },
  dm0 = new T.Object3D();
{
  const bl = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05,
      l = 0.32 + (i % 3) * 0.1;
    bl.push(
      taper(
        [
          [Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05],
          [Math.cos(a) * 0.11, l * 0.6, Math.sin(a) * 0.11],
          [Math.cos(a) * 0.27, l, Math.sin(a) * 0.27],
        ],
        0.055,
        0.006,
        1,
        4,
        3,
      ),
    );
  }
  const L = [];
  IL.forEach((q) => {
    for (let i = 0, n = 0; i < 220 && n < 30; i++) {
      const [x, z] = spot(q);
      if (free(q, x, z)) {
        L.push([x, q.y + 0.14, z, R() * 6, 0.7 + R() * 0.65, q]);
        n++;
      }
    }
    for (let i = 0; i < 16; i++) {
      const a = R() * 6.3,
        k = rad(q, a) - 0.2 - R() * 0.25,
        x = q.x + Math.cos(a) * k,
        z = q.z + Math.sin(a) * k;
      if (
        !PTH.some((p) => Math.hypot(x - p[0], z - p[1]) < p[2] + 0.2) &&
        !KEEP.some((k) => Math.hypot(x - k[0], z - k[1]) < k[2] * 0.8)
      )
        L.push([x, q.y + 0.12, z, R() * 6, 0.6 + R() * 0.5, q, 1]);
    }
  });
  scatter(mergeGeometries(bl), TH.tuft, L);
  const pt = [],
    ct = new T.SphereGeometry(0.075, 8, 6).translate(0, 0.36, 0);
  for (let i = 0; i < 5; i++) {
    const a = i * PI * 0.4;
    pt.push(
      new T.SphereGeometry(1, 8, 6).scale(0.1, 0.035, 0.13).translate(0, 0.35, 0.15).rotateY(a),
    );
  }
  const st = new T.CylinderGeometry(0.018, 0.022, 0.35, 5).translate(0, 0.17, 0),
    petals = mergeGeometries(pt);
  const F = [[], [], []];
  IL.forEach((q, j) => {
    for (let i = 0, n = 0; i < 160 && n < 4; i++) {
      const [x, z] = spot(q);
      if (!free(q, x, z, 0.4)) continue;
      n++;
      const c = { cow: 0, cat: 1, bird: 2 }[q.k] ?? (n + j) % 3;
      for (let k = 0; k < 4 + (n % 4); k++) {
        const a = k * 2.4,
          s = 0.25 + k * 0.13,
          X = x + Math.cos(a) * s,
          Z = z + Math.sin(a) * s;
        if (free(q, X, Z)) F[c].push([X, q.y + 0.15, Z, R() * 6, 0.85 + R() * 0.45, q]);
      }
    }
  });
  const all = F.flat();
  if (SNOW) {
    /* nothing blooms in the snow: holly with berries instead */
    const few = all.filter((_, i) => i % 3 == 0);
    scatter(
      mergeGeometries(
        [0, 1, 2, 3, 4, 5, 6].map((i) =>
          new T.SphereGeometry(1, 6, 5)
            .scale(0.09, 0.03, 0.2)
            .translate(0, 0, 0.17)
            .rotateX(i > 4 ? -1.1 : -0.35)
            .rotateY(i * 1.26 + (i > 4 ? 1 : 0))
            .translate(0, i > 4 ? 0.16 : 0.08, 0),
        ),
      ),
      ["#2f7d5b", "#3a8f66", "#276b4e"],
      few,
      1,
    );
    scatter(
      mergeGeometries(
        [0, 1, 2].map((i) =>
          new T.SphereGeometry(0.075, 8, 6).translate(
            Math.sin(i * 2.1) * 0.085,
            0.26 + (i % 2) * 0.04,
            Math.cos(i * 2.1) * 0.085,
          ),
        ),
      ),
      ["#e8483f", "#d93a3a"],
      few,
    );
  } else {
    TH.flowers.forEach((c, i) => F[i].length && scatter(petals, c, F[i]));
    scatter(ct, ["#ffb52e"], all);
    scatter(st, ["#6fa544"], all);
  }
  const pb = [],
    g2 = [];
  PTH.forEach(([x, z, w, k, y], i) => {
    const q = I[k],
      N = PTH[i + 1];
    if (R() < 0.55)
      g2.push([
        x + (R() - 0.5) * 1.1,
        y + 0.004,
        z + (R() - 0.5) * 1.1,
        R() * 6,
        0.35 + R() * 0.4,
        q,
      ]);
    if (i % 2 || !N) return;
    const dx = N[0] - x,
      dz = N[1] - z,
      l = Math.hypot(dx, dz) || 1;
    if (l > 1) return;
    const s = i % 4 ? 1 : -1,
      X = x - (dz / l) * (w + 0.02) * s,
      Z = z + (dx / l) * (w + 0.02) * s;
    if (
      Math.hypot(X - q.x, Z - q.z) < q.R - 1.3 &&
      !PTH.some((p) => Math.hypot(X - p[0], Z - p[1]) < p[2] * 0.8)
    )
      pb.push([X, q.y + 0.17, Z, i, 0.7 + ((i * 7) % 5) * 0.13, q]);
  });
  scatter(new T.SphereGeometry(1, 10, 7).scale(0.2, 0.1, 0.15), TH.pebble, pb, 1);
  scatter(new T.SphereGeometry(1, 8, 5).scale(0.16, 0.02, 0.12), TH.grit, g2);
}
/* the pond runs off the edge as a waterfall */
{
  const q = I.hub,
    a = -0.265,
    k = rad(q, a) * 0.99,
    ex = q.x + Math.cos(a) * k,
    ez = q.z + Math.sin(a) * k,
    [px, pz] = W2L("hub", PX, PZ),
    fd = V(ex - px - 1.6, 0, ez - pz).normalize(),
    cx = fd.x,
    cz = fd.z,
    on = (d) => [ex + cx * d, ez + cz * d];
  strip([on(-1), on(-0.65), on(-0.3)], 1.95, TH.water[0], q.y + 0.184, 0.05);
  /* ends under the falling sheet, and a little narrower, so its edge never shows */
  strip([on(-1.5), on(-0.8), on(-0.16)], 1.26, TH.water[2], q.y + 0.187, 0.02);
  /* stones on both sides of the lip */
  for (const [d, w, z] of [
    [-0.25, 0.92, 0.3],
    [-0.3, -0.94, 0.27],
    [-0.85, 1.08, 0.22],
    [-0.95, -1.08, 0.24],
  ])
    M(
      ell(z * 1.2, z * 0.8, z),
      w > 0 ? "#c9ced3" : "#dde0e3",
      "#6d747c",
      0.035,
      sc,
      ex + cx * d - cz * w,
      q.y + 0.2,
      ez + cz * d + cx * w,
      0,
      d * 5,
      0,
    );
  /* the sheet starts see-through on the stream and turns into the fall as it bends over */
  const cu = new T.CatmullRomCurve3(
      [
        [-1.7, 0.2],
        [-0.9, 0.2],
        [-0.2, 0.2],
        [0.12, 0.17],
        [0.36, 0.02],
        [0.52, -0.35],
        [0.64, -1.1],
        [0.74, -2.6],
        [0.8, -5],
        [0.84, -8.5],
      ].map((p) => V(p[0], p[1], 0)),
    ),
    NR = 60,
    P = [],
    U = [],
    X = [];
  let len = -1.7,
    pv = null;
  for (let j = 0; j <= NR; j++) {
    const p = cu.getPoint(j / NR);
    if (pv) len += p.distanceTo(pv);
    pv = p;
    const dn = Math.max(0, len),
      w = 1.36 + 0.03 * dn;
    for (let i = 0; i <= 8; i++) {
      const s = (i / 8 - 0.5) * w,
        bow = Math.cos((i / 8 - 0.5) * PI) * 0.16 * Math.min(1, dn / 1.5);
      P.push(ex + cx * (p.x + bow) - cz * s, q.y + p.y, ez + cz * (p.x + bow) + cx * s);
      U.push(i / 8, len);
      if (j < NR && i < 8) {
        const n = j * 9 + i;
        X.push(n, n + 1, n + 9, n + 1, n + 10, n + 9);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  g.setIndex(X);
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { uT, uN },
      vertexShader:
        "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 u;uniform float uT,uN;float h(float n){return fract(sin(n*91.7)*4375.5);}
 void main(){float c=floor(u.x*11.),y=u.y*.34-uT*(.8+h(c)*.4)+h(c+3.)*4.,d=fract(y),l=.3+h(floor(y)+c*7.)*.4;
 float s=smoothstep(l,l+.05,d)*(1.-smoothstep(.93,1.,d)),dn=smoothstep(-.3,1.6,u.y);
 vec3 w=vec3(.455,.804,.941),k=mix(w,mix(vec3(.36,.72,.91),vec3(.55,.85,.97),step(.5,h(c+1.))),dn);
 k=mix(k,vec3(.93,.985,1.),s*mix(.35,1.,dn));
 float e=min(u.x,1.-u.x);k=mix(vec3(.93,.985,1.),k,mix(1.,smoothstep(.03,.07,e),dn));
 k=mix(k,vec3(.93,.985,1.),.45*exp(-pow((u.y-.35)*3.2,2.)));
 float a=smoothstep(-1.6,-.1,u.y)*(1.-smoothstep(3.2,8.2,u.y+(h(c+5.)-.5)*.8+pow(abs(u.x-.5)*2.,2.)*1.2));
 k*=mix(vec3(1.),vec3(.3,.36,.62),uN);gl_FragColor=vec4(k,a);
 #include <colorspace_fragment>
 }`,
    }),
  );
  m.renderOrder = 4;
  m.frustumCulled = false;
  sc.add(m);
  m.userData.at = [ex + cx * 0.86, ez + cz * 0.86];
  HOMES._fall = m;
}
/* little loose islets that bob */
const ISLT = SLOTS.filter((c) => !Object.values(I).some((q) => q.cell == c))
  .slice(0, 6)
  .map((c, i) => {
    const { u, w, y } = cellPlace(c);
    return [u + (hash(i, 4) - 0.5) * 7, w + (hash(i, 8) - 0.5) * 6, y - 1, 0.2 + hash(i, 2) * 0.1];
  })
  .map(([u, w, y, s], i) => {
    if (TH.sea) y = SEA + 1.35 * s;
    const g = G(sc, (w + u) * sq, y, (w - u) * sq, i);
    g.scale.setScalar(s);
    isle({ R: 7, s: i * 2.3, ox: 0, oz: 0 }, g);
    const c = G(g, i % 2 ? 1 : -1.5, 0.12, i % 2 ? -1.5 : 0.5);
    c.scale.setScalar(2.3);
    NAT.tree(c, i * 2 + 1);
    for (let k = 0; k < 3; k++)
      M(
        ell(0.75 + k * 0.25, 0.7, 0.8),
        TH.pebble[k],
        "#6d747c",
        0.12,
        g,
        (i % 2 ? -3 : 2.6) + k * 0.9,
        0.4,
        2.4 - (k % 2) * 1.1,
      );
    g.userData.y = y;
    return g;
  });
const q3 = (c) => {
    const q = new T.Color(c);
    return `vec3(${[q.r, q.g, q.b].map((x) => x.toFixed(4)).join(",")})`;
  },
  clouds = [],
  /* white where the light lands, cool and soft underneath */
  CM = new T.ShaderMaterial({
    uniforms: { uN },
    vertexShader:
      "varying vec3 n;varying float h;void main(){n=normalMatrix*normal;h=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform float uN;varying vec3 n;varying float h;void main(){
float l=dot(normalize(n),vec3(-.34,.9,.27)),t=smoothstep(-.45,.8,l)*.8+smoothstep(-.6,1.5,h)*.3-.05;t=clamp(mix(t,floor(t*4.+.5)*.25,.45),0.,1.);
vec3 d=mix(${q3(TH.cloud[1])},${q3(TH.cloud[0])},t),k=mix(${q3("#2f3868")},${q3("#7381b8")},t);gl_FragColor=vec4(mix(d,k,uN*.92),1.);
#include <colorspace_fragment>
}`,
  });
[
  [-30, -5, -5, 1.2],
  [33, 2, -5, 1.1],
  [-12, -9, -1, 1],
  [12, -20, -3, 1],
  [-9, 2, -9, 1.2],
  [12, 30, -8, 1.3],
  [-28, 20, -7, 1.35],
  [29, 21, -7, 1.3],
  [-16, -29, 1, 1],
  [11, -24, -1, 1.1],
].forEach(([u0, w00, y0, s], i) => {
  const u = (FAR.l + FAR.r) / 2 + u0 * Math.max(1, (FAR.r - FAR.l) / 62),
    w0 = -(FAR.d + FAR.t) / 2 / 0.58 + (w00 + 2) * Math.max(1, (FAR.t - FAR.d) / 46);
  /* same place on screen, but deep below: nothing up here can touch them */
  const y = -12 - i * 0.2,
    w = w0 - (y0 - y) * 1.4,
    g = G(sc, (w + u) * sq, y, (w - u) * sq);
  g.scale.setScalar(s);
  g.rotation.y = PI / 4;
  g.userData.b = [g.position.x, y, g.position.z];
  /* a long flat-bottomed row, taller toward the middle, with small puffs along the front */
  const n = 4 + (i % 3),
    dice = (k) => (((Math.sin(i * 12.9 + k * 78.2) * 43758.5) % 1) + 1) % 1,
    lump = (x, y, z, r) => {
      const m = new T.Mesh(ell(r, r * 0.8, r), CM);
      m.position.set(x, y, z);
      g.add(m);
    };
  for (let k = 0; k < n; k++) {
    const u = (k / (n - 1)) * 2 - 1,
      r = Math.round((1.45 - Math.abs(u + 0.15) * 0.75 + dice(k) * 0.3) * 20) / 20,
      x = u * n * 0.55;
    lump(x, r * 0.42, (dice(k + 9) - 0.5) * 0.5, r);
    lump(x + 0.35, r * 0.18, 0.55 + dice(k + 20) * 0.4, Math.round(r * 13) / 20);
    if (k % 2) lump(x - 0.3, r * 1.02, -0.15, Math.round(r * 12) / 20);
  }
  bake(g, new Set());
  g.visible = !TH.sea;
  clouds.push(g);
});
const BOATS = NAT.boats(
  SLOTS.filter((c) => !Object.values(I).some((q) => q.cell == c))
    .slice(6, 9)
    .map((c) => {
      const { u, w } = cellPlace(c);
      return [(w + u) * sq, SEA, (w - u) * sq];
    }),
);
BOATS.forEach((g) => bake(g, new Set()));
/* campfire */
const FX = 8.5,
  FZ = 8.5,
  FW = W2L("hub", FX, FZ),
  fire = G((gr = I.hub.g), FX, 0.15, FZ);
disc(FX, FZ, 1.25, "#b7a07c", "#7d6a4c", 0.165);
disc(FX, FZ, 0.8, "#5b4a42", null, 0.18);
for (let i = 0; i < 11; i++) {
  const a = i * 0.571;
  M(
    ell(0.24 + (i % 3) * 0.03, 0.19, 0.2),
    ["#d5d9dc", "#bfc5ca", "#e6e8ea"][i % 3],
    "#6d747c",
    0.035,
    fire,
    Math.cos(a) * 1.02,
    0.12,
    Math.sin(a) * 1.02,
    0,
    -a,
    0,
  );
}
for (let i = 0; i < 6; i++) {
  const a = (i * PI) / 3 + 0.2;
  M(
    taper(
      [
        [Math.cos(a) * 0.72, 0.06, Math.sin(a) * 0.72],
        [Math.cos(a) * 0.35, 0.42, Math.sin(a) * 0.35],
        [Math.cos(a) * -0.06, 0.92, Math.sin(a) * -0.06],
      ],
      0.13,
      0.08,
    ),
    i % 2 ? WD : "#a8764a",
    WDD,
    0.035,
    fire,
  );
}
const flG = new T.LatheGeometry(
    [
      [0, -0.1],
      [0.3, 0.02],
      [0.42, 0.28],
      [0.34, 0.62],
      [0.17, 1],
      [0, 1.5],
    ].map((p) => new T.Vector2(...p)),
    14,
  ),
  FLM = [
    ["#ff7a1a", 1, 0, 0, 0],
    ["#ff9d2e", 0.72, 0.26, 0.02, 0.16],
    ["#ff9d2e", 0.66, -0.25, 0.02, 0.1],
    ["#ffc94d", 0.68, 0.02, 0.04, 0.26],
    ["#fff0a8", 0.42, 0.03, 0.06, 0.38],
  ].map(([c, s, x, y, z]) => {
    const m = new T.Mesh(flG, new T.MeshBasicMaterial({ color: c }));
    m.position.set(x, 0.25 + y, z);
    m.userData.s = s;
    fire.add(m);
    return m;
  });
const SPK = [...Array(10)].map((_, i) => {
  const m = new T.Mesh(
    memo("spk", () => new T.SphereGeometry(0.05, 6, 5)),
    new T.MeshBasicMaterial({ color: i % 2 ? "#ffb13d" : "#ffe07a" }),
  );
  fire.add(m);
  return m;
});
const pl = new T.PointLight("#ff9b3d", 0, 13, 1.4);
pl.position.set(FX, 1.8, FZ);
gr.add(pl);
uF.value.set(FW[0], I.hub.y + 0.8, FW[1]);
const LOGS = [0.65, 1.8, 2.85, 3.95, 5.1];
for (const a of LOGS) {
  const g = G(gr, FX + Math.cos(a) * 3, 0.5, FZ + Math.sin(a) * 3, -a + PI / 2);
  M(cyl(0.36, 0.36, 1.9, 18), "#b98a5e", WDD, 0.045, g, 0, 0, 0, 0, 0, PI / 2);
  for (const q of [-1, 1]) {
    M(cyl(0.33, 0.33, 0.04, 18), "#f0d3a4", null, 0, g, q * 0.96, 0, 0, 0, 0, PI / 2);
    M(
      memo("rg", () => new T.TorusGeometry(0.18, 0.02, 5, 18)),
      "#c99a6b",
      null,
      0,
      g,
      q * 0.985,
      0,
      0,
      0,
      PI / 2,
      0,
    );
  }
  for (const q of [-0.5, 0.5]) M(box(0.2, 0.3, 0.6, 0.05), WD, WDD, 0.035, g, q, -0.32, 0);
}
/* build sites: one finished step = one piece (a course of bricks, a card, a roof) */
const dm = new T.Object3D(),
  col = new T.Color(),
  gPre = new T.MeshBasicMaterial({ colorWrite: false }),
  /* what is still to be built: thin as glass, clearer along its edges */
  gMat = new T.MeshToonMaterial({
    color: "#d9f1ff",
    gradientMap: gm,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });
gMat.onBeforeCompile = (s) => {
  s.uniforms.uN = uN;
  s.fragmentShader =
    "uniform float uN;\n" +
    s.fragmentShader.replace(
      "#include <opaque_fragment>",
      "{float r=pow(1.-clamp(abs(normal.z),0.,1.),1.6);diffuseColor.a=mix(.26,.8,r);outgoingLight=mix(outgoingLight,mix(vec3(1.),vec3(.35,.55,1.),uN),r*.7);}\n#include <opaque_fragment>",
    );
};
function site(name, c, x, z, chunks, start, ly, load) {
  const by = new Map(),
    n = chunks.length,
    g0 = G(gr, x, 0.17, z),
    S = {
      root: g0,
      name,
      x: x + gr.position.x,
      y: gr.position.y,
      z: z + gr.position.z,
      c,
      load,
      max: n,
      n: Math.floor(n * start),
      last: -1,
      an: [],
      wait: 0,
      sets: [],
      obj: [],
    };
  chunks.forEach((ch, ci) =>
    ch.forEach((it) => {
      if (it.obj) {
        const real = G(g0),
          gh = G(g0);
        it.obj(real);
        real.traverse((o) => {
          if (o.isMesh && o.geometry.type != "PlaneGeometry" && o.material.side != T.BackSide) {
            const m = new T.Mesh(o.geometry, gMat);
            o.updateWorldMatrix(true, false);
            m.applyMatrix4(new T.Matrix4().copy(g0.matrixWorld).invert().multiply(o.matrixWorld));
            const p = new T.Mesh(o.geometry, gPre);
            p.applyMatrix4(m.matrix);
            p.renderOrder = 5;
            m.renderOrder = 6;
            gh.add(p, m);
          }
        });
        S.obj.push({ ci, real, gh });
      } else {
        if (!by.has(it.g)) by.set(it.g, []);
        dm.position.set(...it.p);
        dm.rotation.set(...(it.r || [0, 0, 0]));
        dm.scale.setScalar(1);
        dm.updateMatrix();
        by.get(it.g).push({ ci, m: dm.matrix.clone(), c: it.c });
      }
    }),
  );
  dm.rotation.set(0, 0, 0);
  by.forEach((L, g) => {
    const N = L.length,
      mk = (mt, geo = g) => {
        const m = new T.InstancedMesh(geo, mt, N);
        m.frustumCulled = false;
        g0.add(m);
        return m;
      },
      A = mk(toon({ gradientMap: gm })),
      B = mk(sil(c[2], 0.055, 0.012), hullGeo(g)),
      P = mk(gPre),
      Q = mk(gMat);
    A.castShadow = A.receiveShadow = true;
    P.renderOrder = 5;
    Q.renderOrder = 6;
    L.forEach((q, i) => {
      A.setMatrixAt(i, q.m);
      B.setMatrixAt(i, q.m);
      A.setColorAt(i, col.set(q.c));
      P.setMatrixAt(N - 1 - i, q.m);
      Q.setMatrixAt(N - 1 - i, q.m);
    });
    S.sets.push({ L, A, B, P, Q, N });
  });
  S.sync = (dt) => {
    if (S.last < 0 || S.n < S.last) {
      S.last = S.n;
      S.an = [];
      S.sets.forEach((s) =>
        s.L.forEach((q, i) => {
          s.A.setMatrixAt(i, q.m);
          s.B.setMatrixAt(i, q.m);
        }),
      );
      S.dirty = 1;
    }
    while (S.last < S.n) {
      S.an.push({ i: S.last++, t: 0 });
      S.dirty = 1;
    }
    S.an = S.an.filter((a) => {
      a.t = Math.min(1, a.t + dt * 2.6);
      const k = a.t,
        dy = Math.pow(1 - k, 2) * 1.5,
        sc1 = k < 0.5 ? 0.4 + k * 1.2 : 1 + Math.sin((k - 0.5) * 2 * PI) * 0.07;
      S.sets.forEach((s) =>
        s.L.forEach((q, i) => {
          if (q.ci != a.i) return;
          const m = q.m.clone();
          if (k < 1) {
            m.scale(V(sc1, sc1, sc1));
            m.elements[13] += dy;
          }
          s.A.setMatrixAt(i, m);
          s.B.setMatrixAt(i, m);
          s.d = 1;
        }),
      );
      S.obj.forEach((o) => {
        if (o.ci == a.i) {
          o.real.position.y = dy * 1.3;
          if (k >= 1) o.real.position.y = 0;
        }
      });
      return k < 1;
    });
    if (S.dirty) {
      S.sets.forEach((s) => {
        let k = 0;
        while (k < s.N && s.L[k].ci < S.n) k++;
        s.A.count = s.B.count = k;
        s.P.count = s.Q.count = s.N - k;
        s.d = 1;
      });
      S.obj.forEach((o) => {
        o.real.visible = o.ci < S.n;
        o.gh.visible = !o.real.visible;
      });
      S.dirty = 0;
      snowDue ||= 0.8;
    }
    S.sets.forEach((s) => {
      if (s.d) {
        s.A.instanceMatrix.needsUpdate = s.B.instanceMatrix.needsUpdate = true;
        s.d = 0;
      }
    });
  };
  S.lab = lab("pill pj", name, V(S.x, ly + S.y, S.z), c[0]);
  return S;
}
const pick1 = (a, i) => a[(i * 7 + (i >> 2) * 3) % a.length];
/* elevator: brick back walls, timber frame, winding wheel and a slate roof */
const BR = ["#8ccdf0", "#74bde6", "#aadff8", "#5fafdc", "#9bd6f4"],
  bk = box(0.57, 0.27, 0.32, 0.05),
  mo = box(2.86, 0.3, 0.22, 0.02),
  pst = box(0.24, 2.15, 0.24, 0.04),
  psf = box(0.15, 2.15, 0.15, 0.03),
  bm3 = box(3.3, 0.2, 0.4, 0.04),
  TW1 = "#c08c58",
  EL = [],
  W2 = 1.5;
EL.push(
  [...Array(12)]
    .map((_, i) => ({
      g: box(0.86, 0.34, 0.7, 0.1),
      c: pick1(["#cfd6dc", "#b9c3cb", "#dde3e7"], i),
      p: [[-1.3, -0.43, 0.43, 1.3][i % 4], 0.1, i < 4 ? -1.55 : i < 8 ? 1.55 : 0],
      r: [0, 0, 0],
    }))
    .filter((q, i) => i < 8)
    .concat(
      [-1, 1].flatMap((q) =>
        [-0.5, 0.5].map((d) => ({
          g: box(0.86, 0.34, 0.7, 0.1),
          c: "#c4cdd4",
          p: [q * 1.55, 0.1, d],
          r: [0, PI / 2, 0],
        })),
      ),
    )
    .concat({
      obj: (g) => {
        M(box(2.9, 0.12, 2.9, 0.04), "#efe3cb", "#a08a66", 0.03, g, 0, 0.1, 0);
        for (let i = 0; i < 9; i++)
          if (i % 2)
            M(
              box(0.86, 0.03, 0.86, 0.01),
              "#d3e9f6",
              null,
              0,
              g,
              ((i % 3) - 1) * 0.92,
              0.165,
              (Math.floor(i / 3) - 1) * 0.92,
            );
        M(box(1.3, 0.12, 0.5, 0.04), "#dde3e7", BD, 0.03, g, 0.2, 0.06, 1.98);
      },
    }),
);
const GLASS = new T.MeshBasicMaterial({
  color: "#c9f0ff",
  transparent: true,
  opacity: 0.2,
  depthWrite: false,
});
for (let f = 0; f < 3; f++) {
  const y0 = 0.27 + f * 2.15;
  EL.push(
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
    ].map(([a, b]) => ({
      g: a > 0 && b > 0 ? psf : pst,
      c: TW1,
      p: [a * W2, y0 + 1.03, b * W2],
    })),
  );
  for (let k = 0; k < 7; k++) {
    const y = y0 + 0.16 + k * 0.275,
      half = (k % 2) * 0.29,
      win = k >= 2 && k <= 5;
    for (const side of [0, 1]) {
      const L = [];
      for (let i = 0; i < 5; i++) {
        const u = -1.16 + i * 0.58 + half - 0.14;
        if (u > 1.3) continue;
        if (win && Math.abs(u) < 0.5) continue;
        L.push({
          g: bk,
          c: pick1(BR, i + k * 5 + side * 3 + f * 11),
          p: side ? [-W2, y, u] : [u, y, -W2],
          r: [0, side ? PI / 2 : 0, 0],
        });
      }
      if (!win)
        L.push({
          g: mo,
          c: "#4b8fb9",
          p: side ? [-W2, y, 0] : [0, y, -W2],
          r: [0, side ? PI / 2 : 0, 0],
        });
      EL.push(L);
    }
  }
  EL.push(
    [0, 1].map((side) => ({
      obj: (g) => {
        const w = G(g, side ? -W2 : 0, y0 + 1.13, side ? 0 : -W2, side ? PI / 2 : 0);
        M(box(1.12, 1.18, 0.36, 0.08), "#fff", BD, 0.045, w);
        M(box(0.86, 0.92, 0.4, 0.05), glow, null, 0, w);
        M(box(0.09, 0.92, 0.44, 0.02), "#fff", null, 0, w);
        M(box(0.86, 0.09, 0.44, 0.02), "#fff", null, 0, w);
        M(box(1.3, 0.14, 0.5, 0.04), TW1, WDD, 0.035, w, 0, -0.64, 0.03);
      },
    })),
  );
  EL.push([
    { g: bm3, c: "#a87343", p: [0, y0 + 2.02, -W2] },
    { g: bm3, c: "#a87343", p: [-W2, y0 + 2.03, 0], r: [0, PI / 2, 0] },
    ...[0, 1, 2].flatMap((i) => [
      { g: box(2.9, 0.1, 0.2, 0.03), c: "#e9c493", p: [0.1, y0 + 2.1, -1.18 + i * 0.22] },
      {
        g: box(2.3, 0.1, 0.2, 0.03),
        c: "#dfb67f",
        p: [-1.18 + i * 0.22, y0 + 2.1, 0.45],
        r: [0, PI / 2, 0],
      },
    ]),
  ]);
  EL.push(
    [0, 1].map((side) => ({
      obj: (g) => {
        const w = G(g, side ? W2 : 0, y0, side ? 0 : W2, side ? PI / 2 : 0);
        M(box(3.1, 0.2, 0.26, 0.05), "#ffc93f", OD, 0.035, w, 0, 2.03, 0);
        for (const x of [-0.52, 0.52])
          M(box(0.09, 1.95, 0.09, 0.02), "#ffc93f", OD, 0.024, w, x, 1, 0);
        const p = M(box(2.86, 1.9, 0.03, 0.01), GLASS, null, 0, w, 0, 1, 0);
        p.castShadow = p.receiveShadow = false;
        p.renderOrder = 3;
      },
    })),
  );
}
const RY = 6.72;
[
  [4.15, 3.2, 0.42],
  [3.3, 2.42, 0.43],
  [2.52, 1.7, 0.44],
  [1.8, 1.05, 0.45],
].reduce((y, [a, b, h], i) => {
  EL.push([
    {
      obj: (g) => {
        if (!i) M(box(3.85, 0.16, 3.85, 0.05), "#ffc93f", OD, 0.04, g, 0, y - 0.02, 0);
        M(
          memo("elr" + i, () =>
            new T.CylinderGeometry(b * Math.SQRT1_2, a * Math.SQRT1_2, h, 4)
              .rotateY(PI / 4)
              .toNonIndexed(),
          ),
          "#2f719c",
          BD,
          0.05,
          g,
          0,
          y + h / 2,
          0,
        );
        tiled(g, y, ["#4d9fd0", "#3d8cbd"], "#1f5f8c", "el" + i, a / 2, b / 2, h, 2, 0.44, false);
      },
    },
  ]);
  return y + h - 0.02;
}, RY);
EL.push([{ g: box(1.2, 0.24, 1.2, 0.07), c: "#ffc93f", p: [0, RY + 1.74, 0] }]);
EL.push([
  {
    obj: (g) => {
      const w = G(g, 0, RY + 2.25, 0, PI / 4);
      M(box(0.16, 1.1, 0.16, 0.04), WD, WDD, 0.04, w, -0.3, -0.2, 0);
      M(box(0.16, 1.1, 0.16, 0.04), WD, WDD, 0.04, w, 0.3, -0.2, 0);
      M(
        memo("whl", () => new T.TorusGeometry(0.62, 0.1, 10, 30)),
        "#ffd84d",
        OD,
        0.045,
        w,
        0,
        0.2,
        0,
        0,
        PI / 2,
      );
      for (let i = 0; i < 4; i++)
        M(cap(0.045, 1.1), "#ffd84d", null, 0, w, 0, 0.2, 0, (i * PI) / 4);
      M(ell(0.15, 0.15, 0.15), OR, OD, 0.04, w, 0, 0.2, 0);
    },
  },
]);
/* card game: a giant house of cards */
const suit = (g, k, x, y, s, c) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = c;
  g.beginPath();
  if (k == 0) {
    g.moveTo(0, 0.9);
    g.bezierCurveTo(-1.5, -0.1, -0.9, -1.1, 0, -0.4);
    g.bezierCurveTo(0.9, -1.1, 1.5, -0.1, 0, 0.9);
    g.fill();
  } else if (k == 1) {
    g.ellipse(0, 0.35, 0.62, 0.5, 0, 0, 7);
    g.fill();
    for (const [a, b, q] of [
      [-0.75, -0.2, -0.4],
      [-0.28, -0.65, -0.1],
      [0.28, -0.65, 0.1],
      [0.75, -0.2, 0.4],
    ]) {
      g.beginPath();
      g.ellipse(a, b, 0.2, 0.29, q, 0, 7);
      g.fill();
    }
  } else if (k == 2) {
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5 - PI / 2,
        q = i % 2 ? 0.45 : 1;
      g[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q);
    }
    g.fill();
  } else {
    g.moveTo(0, -1);
    g.quadraticCurveTo(0.3, -0.3, 0.8, 0);
    g.quadraticCurveTo(0.3, 0.3, 0, 1);
    g.quadraticCurveTo(-0.3, 0.3, -0.8, 0);
    g.quadraticCurveTo(-0.3, -0.3, 0, -1);
    g.fill();
  }
  g.restore();
};
const CF = [0, 1, 2, 3].map((k) => {
  const c = ["#e0457f", "#0a8fdb", "#f28a00", "#5b4bb5"][k];
  return new T.MeshBasicMaterial({
    transparent: true,
    map: cvs(300, 420, (g, w, h) => {
      g.strokeStyle = c;
      g.lineWidth = 8;
      g.beginPath();
      g.roundRect(20, 20, w - 40, h - 40, 22);
      g.stroke();
      suit(g, k, w / 2, h / 2, 86, c);
      for (const q of [0, 1]) {
        g.save();
        if (q) {
          g.translate(w, h);
          g.rotate(PI);
        }
        g.fillStyle = c;
        g.font = "bold 62px Fredoka, Arial Rounded MT Bold, Arial";
        g.textAlign = "center";
        g.fillText("AKQJ"[k], 62, 92);
        suit(g, k, 62, 124, 19, c);
        g.restore();
      }
    }),
  });
});
const CB = new T.MeshBasicMaterial({
  transparent: true,
  map: cvs(300, 420, (g, w, h) => {
    g.fillStyle = "#e0588f";
    g.beginPath();
    g.roundRect(20, 20, w - 40, h - 40, 22);
    g.fill();
    g.save();
    g.clip();
    g.strokeStyle = "#ffc4dc";
    g.lineWidth = 7;
    for (let i = -h; i < w + h; i += 44) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + h, h);
      g.moveTo(i, 0);
      g.lineTo(i - h, h);
      g.stroke();
    }
    g.restore();
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(w / 2, h / 2, 58, 0, 7);
    g.fill();
    suit(g, 1, w / 2, h / 2 + 2, 40, "#e0588f");
  }),
});
CF.concat(CB).forEach((m) => m.color.set("#f2ece6"));
const CH = 1.95,
  CW = 1.4,
  cardM = (p, k, h = CH, w = CW) => {
    M(box(0.07, h, w, 0.03), "#fffdf8", PD, 0.03, p);
    const pg = memo("pl" + h, () => new T.PlaneGeometry(w * 0.98, h * 0.98));
    for (const q of [-1, 1]) {
      const m = new T.Mesh(pg, q > 0 ? CF[k % 4] : CB);
      m.position.x = q * 0.042;
      m.rotation.y = (q * PI) / 2;
      p.add(m);
    }
  },
  CA = [],
  LEAN = 0.36,
  TW2 = ((2 * CH) / 2) * 2 * Math.sin(LEAN) * 1.02,
  LH = CH * Math.cos(LEAN) + 0.09;
let cn = 0;
/* the back row goes all the way up, the front one stops two floors earlier */
const rows = (l) => (l < 2 ? [-0.95, 0.75] : [-0.95]);
for (let l = 0; l < 4; l++) {
  const m = 4 - l;
  for (let i = 0; i < m; i++) {
    const cx = (i - (m - 1) / 2) * TW2;
    for (const q of [-1, 1]) {
      const k = cn++;
      CA.push(
        rows(l).map((z) => ({
          obj: (g) => {
            const c = G(
              g,
              cx + ((q * CH) / 2) * Math.sin(LEAN),
              0.13 + l * LH + (CH / 2) * Math.cos(LEAN),
              z,
            );
            c.rotation.set(0, 0, q * LEAN);
            cardM(c, (q > 0 ? k * 3 + l : k) + (z > 0 ? 2 : 0));
          },
        })),
      );
    }
  }
  for (let i = 0; i < m - 1; i++) {
    const k = cn++;
    CA.push(
      rows(l).map((z) => ({
        obj: (g) => {
          const c = G(g, (i - (m - 2) / 2) * TW2, 0.12 + (l + 1) * LH - 0.05, z);
          c.rotation.z = PI / 2;
          cardM(c, k, TW2 * 0.98);
        },
      })),
    );
  }
}
/* story: a castle standing up out of an open book */
const ST2 = ["#f7dcae", "#ffe9c8", "#eec88c", "#fbe2ba", "#e5b97a"],
  sb = box(0.52, 0.29, 0.34, 0.06),
  rb = box(0.47, 0.29, 0.3, 0.07),
  CS = [],
  tower = (cx, cz, q, y) => {
    const n = Math.round((q * 2 * PI) / 0.49),
      o = ((Math.round(y / 0.3) % 2) * PI) / n;
    return [...Array(n)]
      .map((_, i) => {
        const a = (i / n) * 2 * PI + o;
        return {
          g: rb,
          c: pick1(ST2, i + Math.round(y * 13) + Math.round(cx * 3)),
          p: [cx + Math.sin(a) * q, y, cz + Math.cos(a) * q],
          r: [0, a, 0],
        };
      })
      .concat([
        {
          g: memo("tc" + q, () => new T.CylinderGeometry(q - 0.02, q - 0.02, 0.3, 20)),
          c: "#b98b52",
          p: [cx, y, cz],
        },
      ]);
  };
const CLOTH = (() => {
  const s = new T.Shape();
  [
    [-0.2, 0],
    [0.2, 0],
    [0.2, -0.86],
    [0, -0.68],
    [-0.2, -0.86],
  ].forEach((p, i) => s[i ? "lineTo" : "moveTo"](...p));
  return new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false });
})();
const TWR = [
    [-2, -1.25, 12],
    [2, -1.25, 12],
    [-2, 1.25, 9],
    [2, 1.25, 9],
  ],
  Y0 = 0.78;
const wallR = (x0, z0, x1, z1, y, k, gate) => {
  const l = Math.hypot(x1 - x0, z1 - z0),
    n = Math.floor(l / 0.53),
    a = Math.atan2(-(z1 - z0), x1 - x0),
    L = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5 + (k % 2 ? 0.25 : -0.25)) / n;
    if (gate && Math.abs(u - 0.5) < 0.2) continue;
    L.push({
      g: sb,
      c: pick1(ST2, i + k * 5 + n),
      p: [x0 + (x1 - x0) * u, y, z0 + (z1 - z0) * u],
      r: [0, a, 0],
    });
  }
  return L;
};
for (let k = 0; k < 16; k++) {
  const y = Y0 + k * 0.3;
  TWR.forEach(([a, b, h]) => {
    if (k < h) CS.push(tower(a, b, 0.68, y));
    else if (k == h)
      CS.push(
        [...Array(6)].map((_, i) => ({
          g: rb,
          c: "#e5b97a",
          p: [a + Math.sin((i * PI) / 3) * 0.78, y, b + Math.cos((i * PI) / 3) * 0.78],
          r: [0, (i * PI) / 3, 0],
        })),
      );
    else if (k == h + 1)
      CS.push([
        {
          obj: (g) => {
            M(cone(0.98, 1.7, 1, 28), "#e57f14", OD, 0.055, g, a, y + 0.72, b);
            tiled(
              G(g, a, 0, b),
              y - 0.13,
              ["#f9a03c", "#ef8a1e"],
              OD,
              "ct",
              0.98,
              0.06,
              1.7,
              6,
              0.36,
            );
            /* a slit to look out of, on both sides you can see */
            for (const [t, d] of [
              [0.12, 0],
              [PI / 2 - 0.12, 1],
            ]) {
              const w = G(g, a, y - 1.15 - d * 0.55, b, t);
              M(box(0.4, 0.74, 0.14, 0.14), "#fff3dc", OD, 0.028, w, 0, 0, 0.83);
              M(box(0.2, 0.52, 0.14, 0.09), glow, null, 0, w, 0, 0, 0.86);
            }
            M(cyl(0.04, 0.04, 0.9, 8), WD, WDD, 0.025, g, a, y + 1.9, b);
            M(
              cone(0.2, 0.62, 0.25, 4),
              [BL, PK, OR, "#8fbf5f"][(a > 0) * 1 + (b > 0) * 2],
              "#46362b",
              0.03,
              waving(g, a, y + 2.15, b, 0.16),
              0.3,
              0,
              0,
              0,
              0,
              -PI / 2,
            );
          },
        },
      ]);
  });
  if (k < 6) {
    CS.push(wallR(-1.5, 1.35, 1.5, 1.35, y, k, k < 4));
    CS.push(wallR(-1.5, -1.35, 1.5, -1.35, y, k));
    CS.push(wallR(-2.1, -0.8, -2.1, 0.8, y, k));
    CS.push(wallR(2.1, -0.8, 2.1, 0.8, y, k));
  }
  if (k == 4)
    CS.push([
      {
        obj: (g) => {
          M(box(1.05, 1.25, 0.2, 0.3), "#a06a3c", WDD, 0.045, g, 0, Y0 + 0.45, 1.36);
          for (const q of [-0.26, 0, 0.26])
            M(box(0.05, 1.05, 0.04, 0.01), WDD, null, 0, g, q, Y0 + 0.42, 1.48);
          M(ell(0.07, 0.07, 0.05), "#ffd84d", null, 0, g, 0.34, Y0 + 0.4, 1.5);
          for (const [q, c, d] of [
            [-1, BL, BD],
            [1, PK, PD],
          ]) {
            const h = G(g, q * 0.93, Y0 + 1.18, 1.6);
            M(cyl(0.03, 0.03, 0.52, 8), WD, WDD, 0.02, h, 0, 0.02, 0, 0, 0, PI / 2);
            M(CLOTH, c, d, 0.025, h);
            M(ell(0.09, 0.09, 0.02), "#fff", null, 0, h, 0, -0.42, 0.03);
          }
        },
      },
    ]);
  if (k == 6)
    CS.push(
      [
        [0, 1.35, 0],
        [0, -1.35, 0],
        [-2.1, 0, 1],
        [2.1, 0, 1],
      ].flatMap(([a, b, s]) =>
        [-1, 0, 1].map((i) => ({
          g: sb,
          c: "#e5b97a",
          p: s ? [a, y, i * 0.62] : [i * 0.95, y, b],
          r: [0, s ? PI / 2 : 0, 0],
        })),
      ),
    );
  if (k < 11)
    CS.push(
      [
        [0, 0.62, 0],
        [0, -0.62, 0],
        [-0.72, 0, 1],
        [0.72, 0, 1],
      ].flatMap(([a, b, s]) =>
        [-1, 0, 1].map((i) => ({
          g: sb,
          c: pick1(ST2, i + k * 3 + 5),
          p: s ? [a, y, i * 0.4] : [i * 0.5, y, b - 0.2],
          r: [0, s ? PI / 2 : 0, 0],
        })),
      ),
    );
  if (k == 11)
    CS.push([
      {
        obj: (g) => {
          M(
            new T.ConeGeometry(1.35, 1.7, 4).rotateY(PI / 4),
            "#d96f0c",
            OD,
            0.06,
            g,
            0,
            y + 0.68,
            -0.2,
          );
          tiled(
            G(g, 0, 0, -0.2),
            y - 0.17,
            ["#e8811c", "#d8700f"],
            "#8f4600",
            "ck",
            0.95,
            0.03,
            1.7,
            6,
            0.34,
            false,
          );
          for (const t of [0, PI / 2])
            for (const x of [-0.27, 0.27]) {
              const w = G(g, 0, y - 1, -0.2, t);
              M(box(0.36, 0.78, 0.14, 0.16), "#fff3dc", OD, 0.028, w, x, 0, t ? 0.9 : 0.78);
              M(box(0.2, 0.58, 0.14, 0.09), glow, null, 0, w, x, 0, t ? 0.93 : 0.81);
            }
          M(ell(0.14, 0.14, 0.14), "#ffd84d", OD, 0.035, g, 0, y + 1.6, -0.2);
        },
      },
    ]);
}
const cap3 = (a, g) => (p) => {
  const q = G(p, 0, 2.45, 0.05);
  a.forEach((v) => M(g, v[3], v[4], 0.035, q, v[0], v[1], v[2]));
  return q;
};
/* space game: a rocket on a launch pad */
const RK = [],
  rq = box(0.62, 0.42, 0.2, 0.05),
  RC = ["#fff", "#eef6fb", "#dfeef7"];
RK.push([
  {
    obj: (g) => {
      M(cyl(2.3, 2.5, 0.3, 8), "#b9c3cb", "#4e5a66", 0.055, g, 0, 0.12, 0);
      M(cyl(1.9, 1.9, 0.06, 8), "#dde3e7", null, 0, g, 0, 0.29, 0);
      for (let i = 0; i < 8; i++)
        M(
          box(0.5, 0.05, 0.18, 0.01),
          i % 2 ? "#ffc93f" : "#46362b",
          null,
          0,
          g,
          Math.cos((i * PI) / 4 + 0.39) * 2.08,
          0.29,
          Math.sin((i * PI) / 4 + 0.39) * 2.08,
          0,
          (-i * PI) / 4 - 0.39 + PI / 2,
          0,
        );
    },
  },
]);
RK.push([
  {
    obj: (g) => {
      for (let i = 0; i < 3; i++) {
        const a = (i * PI * 2) / 3 + 0.3;
        M(
          cone(0.42, 0.8, 1, 18),
          "#6d7b88",
          "#36404a",
          0.045,
          g,
          Math.cos(a) * 0.55,
          0.75,
          Math.sin(a) * 0.55,
        );
      }
    },
  },
]);
const rkR = (y) => 1.16 + 0.16 * Math.sin(Math.min(1, (y - 1) / 4.4) * PI);
for (let k = 0; k < 12; k++) {
  const y = 1.25 + k * 0.41,
    q = rkR(y),
    n = 12;
  for (const h of [0, 1])
    RK.push(
      [...Array(n / 2)]
        .map((_, i) => {
          const a = ((i + (h * n) / 2 + (k % 2) * 0.5) / n) * PI * 2;
          return {
            g: rq,
            c: k == 3 || k == 10 ? "#4cc2ff" : pick1(RC, i + k * 3),
            p: [Math.sin(a) * q, y, Math.cos(a) * q],
            r: [0, a, 0],
          };
        })
        .concat(
          h
            ? []
            : [
                {
                  g: memo("rkc", () => new T.CylinderGeometry(1.06, 1.06, 0.42, 20)),
                  c: "#c4d3de",
                  p: [0, y, 0],
                },
              ],
        ),
    );
  if (k == 4)
    RK.push([
      {
        obj: (g) => {
          for (let i = 0; i < 4; i++) {
            const s = new T.Shape();
            [
              [0, 0],
              [1.25, -1.15],
              [1.35, -0.2],
              [0.75, 1.1],
              [0, 1.7],
            ].forEach((p, j) => (j ? s.lineTo(...p) : s.moveTo(...p)));
            const f = G(g, 0, 1.75, 0, (i * PI) / 2);
            M(
              new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }).translate(
                1.12,
                0,
                -0.08,
              ),
              PK,
              PD,
              0.05,
              f,
            );
          }
        },
      },
    ]);
  if (k == 8)
    RK.push([
      {
        obj: (g) => {
          const w = G(g, 0, 4.05, 0, PI / 4);
          M(ell(0.56, 0.56, 0.2), "#ffc93f", OD, 0.045, w, 0, 0, 1.27);
          M(ell(0.4, 0.4, 0.2), glow, null, 0, w, 0, 0, 1.36);
          M(ell(0.1, 0.14, 0.05), "#fff", null, 0, w, -0.13, 0.14, 1.54);
        },
      },
    ]);
}
RK.push([
  {
    obj: (g) => {
      M(
        memo(
          "nose",
          () =>
            new T.LatheGeometry(
              [
                [1.2, 0],
                [1.12, 0.5],
                [0.86, 1.1],
                [0.45, 1.7],
                [0.12, 2.05],
                [0, 2.1],
              ].map((p) => new T.Vector2(...p)),
              30,
            ),
        ),
        PK,
        PD,
        0.06,
        g,
        0,
        6.1,
        0,
      );
      M(cyl(1.27, 1.27, 0.2, 30), "#ffc93f", OD, 0.04, g, 0, 6.08, 0);
    },
  },
]);
RK.push([
  {
    obj: (g) => {
      M(cyl(0.04, 0.05, 1, 8), "#6d7b88", "#36404a", 0.025, g, 0, 8.6, 0);
      M(ell(0.17, 0.17, 0.17), "#ffc93f", OD, 0.04, g, 0, 9.15, 0);
    },
  },
]);
/* scaffolding and materials; the scaffolding comes down once the building stands */
const SCAFS = new Map();
const scaf = (x, z, w, h, ry = 0) => {
  const g = G(gr, x, 0.15, z, ry);
  SCAFS.set(gr, g);
  for (const a of [-w / 2, 0, w / 2])
    for (const b of [-0.45, 0.45]) M(cyl(0.065, 0.065, h, 8), WD, WDD, 0.03, g, a, h / 2, b);
  for (let y = 1.9; y < h; y += 2.1) {
    for (const b of [-0.24, 0.24])
      M(box(w + 0.5, 0.1, 0.42, 0.03), "#e9c493", WDD, 0.03, g, 0, y, b);
    M(cyl(0.045, 0.045, w + 0.3, 8), WD, WDD, 0.025, g, 0, y + 0.85, -0.45, 0, 0, PI / 2);
  }
  for (const q of [-1, 1])
    M(
      cyl(0.045, 0.045, Math.hypot(w / 2, 1.8), 8),
      WD,
      WDD,
      0.025,
      g,
      (q * w) / 4,
      0.95,
      0.47,
      0,
      0,
      q * Math.atan2(w / 2, 1.8),
    );
};
const pal = (x, z, ry) => {
  const g = G(gr, x, 0.15, z, ry);
  for (const q of [-0.55, 0, 0.55]) M(box(0.14, 0.16, 1.3, 0.03), WD, WDD, 0.03, g, q, 0.08, 0);
  for (let i = 0; i < 4; i++)
    M(box(1.5, 0.07, 0.26, 0.02), "#e9c493", WDD, 0.025, g, 0, 0.2, -0.51 + i * 0.34);
  return g;
};
const MAKE = {
  tower(q) {
    const s = site(
        q.name,
        [BL, "#8fd8ff", "#2a6f9c"],
        -0.8,
        -0.8,
        EL,
        0,
        9.6,
        cap3(
          [
            [-0.32, -0.15, 0, BR[0], BD],
            [0.32, -0.15, 0, BR[1], BD],
            [0, 0.16, 0, BR[2], BD],
          ],
          bk,
        ),
      ),
      cab = G(q.g, -0.12, 0.2, -0.12);
    cab.scale.setScalar(0.92);
    M(box(1.75, 0.16, 1.75, 0.05), "#a87343", WDD, 0.045, cab, 0, 0.1, 0);
    M(box(1.75, 0.18, 1.75, 0.06), "#ffc93f", OD, 0.045, cab, 0, 1.72, 0);
    for (const a of [-0.78, 0.78])
      for (const b of [-0.78, 0.78])
        M(box(0.13, 1.6, 0.13, 0.03), "#ffc93f", OD, 0.035, cab, a, 0.9, b);
    M(box(1.3, 1.4, 0.06, 0.02), glow, null, 0, cab, 0, 0.9, -0.74);
    M(box(0.06, 1.4, 1.3, 0.02), glow, null, 0, cab, -0.74, 0.9, 0);
    for (const q of [-0.4, 0, 0.4]) {
      M(cyl(0.03, 0.03, 1.5, 6), OD, null, 0, cab, q, 0.9, 0.78);
      M(cyl(0.03, 0.03, 1.5, 6), OD, null, 0, cab, 0.78, 0.9, q);
    }
    s.live = [cab];
    s.halo = [[cab, 1.2, 1.5, 1.2, 4]];
    s.via = [W2L(q.k, 2.1, 2.2)];
    /* the lift goes as high as the tower is built */
    s.tick = () => {
      const fl = Math.max(1, Math.min(3, Math.floor(s.n / 17))),
        k = ((time * 0.09) % 1) * 2,
        st = (k > 1 ? 2 - k : k) * (fl - 0.001),
        b = Math.floor(st),
        e = T.MathUtils.smoothstep(st - b, 0.25, 0.75);
      cab.scale.setScalar(0.92 * (q.u || 0.001));
      cab.visible = q.u > 0.01;
      cab.position.y = 0.42 + Math.min(fl - 1, b + e) * 2.15;
    };
    scaf(-3.35, -0.8, 3, 6.1, PI / 2);
    const g = pal(3.5, -2.2, 0.3);
    for (let y = 0; y < 4; y++)
      for (let i = 0; i < (y == 3 ? 2 : 4); i++)
        M(
          bk,
          pick1(BR, i + y * 4),
          BD,
          0.03,
          g,
          y % 2 ? ((i % 2) - 0.5) * 0.36 : ((i % 2) - 0.5) * 0.62,
          0.38 + y * 0.28,
          y % 2 ? (i >> 1) * 0.62 - 0.3 : (i >> 1) * 0.36 - 0.18,
          0,
          y % 2 ? PI / 2 : 0,
        );
    return s;
  },
  cards(q) {
    const s = site(q.name, [PK, "#f9c0da", PD], 9.5, -4, CA, 0, 8.6, (p) => {
      const q = G(p, 0, 2.5, 0.05),
        c = G(q);
      c.rotation.z = PI / 2 - 0.08;
      cardM(c, 1, 1.5, 1.05);
      return q;
    });
    {
      const t = G(q.g, 9.5, 0.15, -4.1);
      M(cyl(3.75, 3.95, 0.16, 48), "#a8683a", WDD, 0.05, t, 0, 0.06, 0);
      M(cyl(3.45, 3.45, 0.05, 48), "#3f9d78", null, 0, t, 0, 0.15, 0);
      M(
        memo("felt", () => new T.TorusGeometry(3.05, 0.035, 6, 60).rotateX(PI / 2)),
        "#8fd3b4",
        null,
        0,
        t,
        0,
        0.175,
        0,
      );
    }
    scaf(9.5, -6.5, 5.6, 5.8);
    const g = pal(14.5, -2.4, -0.2);
    for (let i = 0; i < 9; i++) {
      const c = G(g, 0, 0.28 + i * 0.075, 0, (R() - 0.5) * 0.25);
      c.rotation.z = PI / 2;
      const k = G(c);
      cardM(k, i, 1.4, 1);
    }
    return s;
  },
  castle(q) {
    const s = site(
      q.name,
      [OR, "#ffd08a", OD],
      -4.5,
      10,
      CS,
      0,
      6.6,
      cap3(
        [
          [-0.3, -0.15, 0, ST2[0], OD],
          [0.3, -0.15, 0, ST2[1], OD],
          [0, 0.17, 0, ST2[2], OD],
        ],
        sb,
      ),
    );
    {
      const b = G(q.g, -4.5, 0.15, 10);
      M(box(7.7, 0.2, 5.5, 0.09), "#d96f0c", OD, 0.06, b, 0, 0.1, 0);
      for (const q of [-1, 1]) {
        const p = G(b, q * 1.86, 0.36, 0);
        p.rotation.z = q * -0.035;
        M(box(3.62, 0.34, 5.05, 0.1), "#fffaf0", OD, 0.045, p);
        for (const y of [-0.08, 0.03])
          M(box(3.64, 0.02, 5.07, 0.01), "#e5d6bd", null, 0, p, 0, y, 0);
        for (let i = 0; i < 4; i++)
          M(
            box(i % 3 == 2 ? 1.7 : 2.7, 0.02, 0.09, 0.005),
            "#cdb898",
            null,
            0,
            p,
            q * 0.1 - (i % 3 == 2 ? 0.5 * q : 0),
            0.18,
            1.75 + i * 0.2,
          );
      }
      M(box(0.5, 0.05, 1.7, 0.02), "#e0457f", PD, 0.03, b, 0.9, 0.2, 3.1);
    }
    const g = pal(-7.7, 14, 0.5);
    for (let y = 0; y < 3; y++)
      for (let i = 0; i < (y == 2 ? 2 : 4); i++)
        M(
          sb,
          pick1(ST2, i + y * 3),
          OD,
          0.03,
          g,
          ((i % 2) - 0.5) * 0.58,
          0.39 + y * 0.3,
          (i >> 1) * 0.42 - 0.2 + (y == 2 ? 0.2 : 0),
          0,
          (R() - 0.5) * 0.15,
        );
    return s;
  },
  rocket(q) {
    const s = site(
      q.name,
      [BL, "#8fd8ff", "#4a6478"],
      0,
      0,
      RK,
      0,
      10.4,
      cap3(
        [
          [-0.33, -0.15, 0, "#fff", "#4a6478"],
          [0.33, -0.15, 0, "#eef6fb", "#4a6478"],
          [0, 0.26, 0, "#fff", "#4a6478"],
        ],
        rq,
      ),
    );
    const g = pal(3.3, -1.6, 0.2);
    for (let y = 0; y < 3; y++)
      for (let i = 0; i < (y == 2 ? 2 : 4); i++)
        M(
          rq,
          pick1(RC, i + y),
          "#4a6478",
          0.03,
          g,
          ((i % 2) - 0.5) * 0.68,
          0.44 + y * 0.43,
          (i >> 1) * 0.4 - 0.2 + (y == 2 ? 0.2 : 0),
        );
    return s;
  },
};
{
  const K = {
    T,
    tiled,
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
    pal,
    scaf,
    cap3,
    pick1,
    bake,
    glow,
    cvs,
    PI,
    now: () => time,
    dark: () => nT,
  };
  Object.assign(MAKE, models(K), models2(kit(K)), { mixup: mixup(kit(K)) });
  for (const d of DIG) {
    d.car = digger(K, d.track, d.at);
    d.car.g.position.y = d.q.y + 0.17;
    sc.add(d.car.g);
    for (const o of [d.car.g, ...d.marks]) d.q.g.attach(o);
  }
}
document.head.append(
  Object.assign(document.createElement("style"), {
    textContent: KINDS.map((k) => `.${k},#card.${k}{--c:${ANIMALS[k].c};--l:${ANIMALS[k].l}}`).join(
      "",
    ),
  }),
);
const S = PJ.map((k) => {
  const q = I[k];
  gr = q.g;
  q.name = "";
  return MAKE[MAKE[q.type] ? q.type : "rocket"](q);
});
S.forEach((s, j) => {
  s.type = I[PJ[j]].type;
  s.off = true;
  s.size ??= 1;
  s.scaf = SCAFS.get(I[PJ[j]].g);
  s.up = 0;
  {
    const q = I[PJ[j]],
      [cx, cz, cr] = TYPES[q.type].core;
    s.root.parent.updateMatrixWorld();
    soft(s.root, 0, 0, (cr + 1.1) / s.size, 0.008).position.add(
      V((cx - s.root.position.x) / s.size, 0, (cz - s.root.position.z) / s.size),
    );
  }
  s.lab.on = false;
  s.lab.pl = 1;
  s.steps = 0;
  s.pid = null;
  s.isP = 1;
  s.j = j;
  s.log = [];
  s.hit = new T.Mesh(
    new T.BoxGeometry(...TYPES[I[PJ[j]].type].hit),
    new T.MeshBasicMaterial({ visible: false }),
  );
  s.hit.position.set(s.x, s.y + Math.max(3.5, s.hit.geometry.parameters.height / 2 - 1), s.z);
  s.hit.userData.h = s;
  sc.add(s.hit);
  s.toast = lab("toast", "", V(s.x, 0, s.z));
  s.toast.on = false;
  s.tt = 9;
});
const ago = (t) => {
  const m = Math.floor((Date.now() - t) / 6e4),
    p = (n, w) => n + " " + w + (n > 1 ? "s" : "") + " ago";
  return m < 1
    ? "just now"
    : m < 60
      ? m + " min ago"
      : m < 1440
        ? p(Math.floor(m / 60), "hour")
        : p(Math.floor(m / 1440), "day");
};
const growTo = (s) => {
  const g = 0.77 + (0.23 * s.n) / s.max;
  return s.rp || !s.stars ? g : Math.max(g, 1 + 0.035 * Math.min(3, s.stars));
};
const starG = (() => {
  const s = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5 + PI / 2,
      q = i % 2 ? 0.27 : 0.6;
    s[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q);
  }
  return new T.ExtrudeGeometry(s, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 2,
  }).translate(0, 0, -0.07);
})();
S.forEach((s) => {
  s.stars = 0;
  s.fl = STAR.map((a) => {
    const g = G(sc);
    M(cyl(0.07, 0.1, 2.1, 10), WD, WDD, 0.035, g, 0, 1.05, 0);
    M(starG, "#ffd23f", OD, 0.05, g, 0, 2.5, 0, 0, PI / 4, 0);
    bake(g, new Set());
    g.userData = { a, k: 0 };
    g.visible = false;
    return g;
  });
});
const goal = (s) => (s.hold ? s.max : s.tn);
function starsUp(dt) {
  S.forEach((s, j) =>
    s.fl.forEach((g, i) => {
      const u = g.userData,
        on = s.stars > i && !s.off ? 1 : 0;
      u.k += (on - u.k) * Math.min(1, dt * 4);
      g.visible = u.k > 0.01;
      if (!g.visible) return;
      const q = I[PJ[j]],
        d = rad(q, u.a) - 0.9;
      g.position.set(q.x + Math.cos(u.a) * d, q.y + 0.1, q.z + Math.sin(u.a) * d);
      g.scale.setScalar(u.k * (1 + 0.25 * Math.sin(u.k * PI)));
    }),
  );
}
function grow(k) {
  let any = 0;
  S.forEach((s, j) => {
    const q = I[PJ[j]],
      d = (s.off ? 0.001 : growTo(s)) - q.c;
    if (Math.abs(d) < 0.0004 && q.set) return;
    q.c = q.set ? q.c + d * k : s.off ? 0.001 : growTo(s);
    q.land.visible = q.c > 0.01;
    {
      const u = (q.u = Math.max(0.001, Math.min(1, (q.c - 0.45) / 0.25))),
        on = u > 0.01;
      s.root.scale.setScalar(u * s.size);
      q.yard.scale.setScalar(u);
      s.root.visible = q.yard.visible = on;
      q.ex.forEach((m) => {
        m.scale.setScalar(u);
        m.position.set(q.ox * (1 - u), 0, q.oz * (1 - u));
        m.visible = on;
      });
    }
    q.set = any = 1;
    const sy = 0.72 + 0.28 * q.c;
    q.land.scale.set(q.c, sy, q.c);
    q.land.position.y = 0.15 * (1 - sy);
  });
  if (!any) return;
  DEC.forEach((e) => {
    const u = e.q.c < 0.02 ? 0 : Math.max(0, Math.min(1, (e.q.c - (e.ed ? 0 : e.need)) / 0.022)),
      z = e.s * (u < 1 ? u * (1 + 0.5 * Math.sin(u * PI)) : 1);
    if (e.g) {
      e.g.scale.setScalar(Math.max(0.001, z));
      e.g.visible = z > 0.01;
      return;
    }
    const w = rad(e.q, e.a) * e.d;
    if (e.ed) {
      dm.position.set(e.q.x + Math.cos(e.a) * w, e.y, e.q.z + Math.sin(e.a) * w);
    } else {
      const w1 = w / e.q.c;
      dm.position.set(e.q.x + Math.cos(e.a) * w1, e.y, e.q.z + Math.sin(e.a) * w1);
    }
    dm.rotation.set(0, e.ry, 0);
    dm.scale.setScalar(z);
    dm.updateMatrix();
    e.m.setMatrixAt(e.i, dm.matrix);
    e.m.instanceMatrix.needsUpdate = true;
  });
  dm.rotation.set(0, 0, 0);
  layB();
  snowDue ||= 0.4;
}
const PILE = PJ.map((k) => W2L(k, ...TYPES[I[k].type].pile));
const FALLW = HOMES._fall;
delete HOMES._fall;
for (const k in HOMES) {
  const H = HOMES[k];
  [H.x, H.z] = W2L(k, H.x, H.z);
  H.y = I[k].y;
}
{
  for (const e of DEC) {
    if (e.g) bake(e.g, new Set([e.spin]));
    if (e.spin) bake(e.spin, new Set());
  }
  for (const k in I) bake(I[k].land, new Set());
  for (const g of ISLT) bake(g, new Set());
  for (const g of SCAFS.values()) bake(g, new Set());
  const dyn = new Set([
    ...SOFT,
    FALLW,
    ...ISLT,
    ...BOATS,
    ...DEC.filter((e) => e.g).map((e) => e.g),
    ...DIG.flatMap((d) => [d.car.g, ...d.marks]),
    ...Object.values(I).map((q) => q.land),
    ...BRG.flatMap((b) => b.st.map((s) => s.m)),
    ...FALL.map((f) => f[0]),
    ...rip,
    ...clouds,
    ...FLM,
    ...SPK,
    ...S.flatMap((s) => s.live || []),
    ...SCAFS.values(),
    ...S.map((s) => s.root),
    ...S.flatMap((s) => s.fl),
    ...PJ.map((k) => I[k].yard),
  ]);
  for (const k of PJ) {
    const q = I[k],
      had = new Set(q.g.children);
    bake(q.g, dyn);
    q.ex = q.g.children.filter((o) => !had.has(o));
    dyn.add(q.g);
  }
  for (const k in HOMES) {
    for (const g of HOMES[k].parts || []) {
      bake(g, new Set());
      dyn.add(g);
    }
    bake(HOMES[k].ext, dyn);
    dyn.add(HOMES[k].ext);
  }
  /* each island keeps its own things, so it can be picked up and moved */
  for (const k in I)
    if (!PJ.includes(k)) {
      bake(I[k].g, dyn);
      dyn.add(I[k].g);
    }
  bake(sc, dyn);
}
/* animals */
const lathe = (k, pts) =>
  memo(
    k,
    () =>
      new T.LatheGeometry(new T.SplineCurve(pts.map((p) => new T.Vector2(...p))).getPoints(20), 20),
  );
/* a flat painted patch that follows an egg shape: d is where it sits, s how big it is */
const dab = (p, [a, b, c], [x, y, z], d, s, col, seed = 0) => {
  const g = memo("dab" + [a, b, c, d, s, seed], () => {
    const D = V(...d).normalize(),
      u = V(0, 1, 0.01).cross(D).normalize(),
      v = D.clone().cross(u),
      P = [0, 0, 0],
      N = [0, 0, 0],
      X = [],
      n = 26,
      at = (q, t, i) => {
        const e = D.clone()
          .multiplyScalar(Math.cos(q))
          .addScaledVector(u, Math.sin(q) * Math.cos(t))
          .addScaledVector(v, Math.sin(q) * Math.sin(t));
        P[i * 3] = e.x * a * 1.014;
        P[i * 3 + 1] = e.y * b * 1.014;
        P[i * 3 + 2] = e.z * c * 1.014;
        e.set(e.x / a, e.y / b, e.z / c).normalize();
        N[i * 3] = e.x;
        N[i * 3 + 1] = e.y;
        N[i * 3 + 2] = e.z;
      };
    at(0, 0, 0);
    for (let j = 1; j <= 5; j++)
      for (let i = 0; i < n; i++) {
        const t = (i / n) * PI * 2,
          w = seed ? 1 + 0.16 * Math.sin(2 * t + seed) + 0.1 * Math.sin(3 * t + seed * 2) : 1;
        at((s * w * j) / 5, t, 1 + (j - 1) * n + i);
        const k = (i + 1) % n,
          o = 1 + (j - 1) * n,
          m = o - n;
        if (j == 1) X.push(0, o + i, o + k);
        else X.push(m + i, o + i, o + k, m + i, o + k, m + k);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
    g.setIndex(X);
    return g;
  });
  const m = M(g, col, null, 0, p, x, y, z);
  m.castShadow = false;
  return m;
};
/* Faces are drawn on: x and y as seen from the front, laid onto the egg [size, middle], so a mouth follows
   the cheeks and can neither stick out nor sink in */
const onEgg = ([[a, b, c], [x, y, z]], px, py, lift) => {
  const u = (px - x) / a,
    v = (py - y) / b,
    w = Math.sqrt(Math.max(0.01, 1 - u * u - v * v)),
    n = V(u / a, v / b, w / c).normalize();
  return [V(px, py, z + c * w).addScaledVector(n, lift), n];
};
const skin = (p, col, P, N, X) => {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
  g.setIndex(X);
  const m = M(g, col, null, 0, p);
  m.castShadow = false;
  return m;
};
/* a brush line of half width w with round ends */
const stroke = (p, egg, pts, w, col, lift = 0.012) => {
  const L = pts.map(([x, y]) => onEgg(egg, x, y, lift)),
    P = [],
    N = [],
    X = [],
    row = ([q, n], t, k, far) => {
      const s = n.clone().cross(t).normalize();
      for (let j = -2; j <= 2; j++) {
        P.push(
          ...q
            .clone()
            .addScaledVector(t, far)
            .addScaledVector(s, (j / 2) * w * k)
            .addScaledVector(n, w * 0.5 * k * (1 - (j * j) / 4)),
        );
        N.push(...n);
      }
    };
  L.forEach((q, i) => {
    const t = L[Math.min(L.length - 1, i + 1)][0]
      .clone()
      .sub(L[Math.max(0, i - 1)][0])
      .normalize();
    if (!i) for (const e of [0, 0.4, 0.8, 1.2]) row(q, t, Math.sin(e), -w * Math.cos(e));
    row(q, t, 1, 0);
    if (i == L.length - 1)
      for (const e of [1.2, 0.8, 0.4, 0]) row(q, t, Math.sin(e), w * Math.cos(e));
  });
  for (let i = 0; i + 5 < P.length / 3; i += 5)
    for (let j = i; j < i + 4; j++) X.push(j, j + 5, j + 1, j + 1, j + 5, j + 6);
  return skin(p, col, P, N, X);
};
/* a filled shape; its edge runs against the clock */
const fill = (p, egg, pts, col, lift = 0.006) => {
  const n = pts.length,
    mid = [0, 1].map((k) => pts.reduce((q, e) => q + e[k], 0) / n),
    P = [],
    N = [],
    X = [],
    put = (x, y) => {
      const [q, e] = onEgg(egg, x, y, lift);
      P.push(...q);
      N.push(...e);
    };
  put(...mid);
  for (let j = 1; j <= 4; j++)
    pts.forEach(([x, y], i) => {
      put(mid[0] + ((x - mid[0]) * j) / 4, mid[1] + ((y - mid[1]) * j) / 4);
      const o = 1 + (j - 1) * n,
        k = (i + 1) % n;
      if (j == 1) X.push(0, o + i, o + k);
      else X.push(o - n + i, o + i, o + k, o - n + i, o + k, o - n + k);
    });
  return skin(p, col, P, N, X);
};
const span = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
/* Mouths. egg: the part of the face it is on, y: where, w: half as wide as the closed line, lip: how far it
   dips, two: a cat's double curve, open: half as wide as the open mouth, deep: how far that opens */
const MOUTH = {
  cow: {
    egg: [
      [0.42, 0.29, 0.24],
      [0, 1.22, 0.42],
    ],
    y: 1.215,
    w: 0.17,
    lip: 0.055,
    open: 0.115,
    deep: 0.13,
  },
  cat: {
    egg: [
      [0.58, 0.49, 0.5],
      [0, 1.34, 0],
    ],
    y: 1.27,
    w: 0.125,
    lip: 0.05,
    two: 1,
    open: 0.075,
    deep: 0.13,
  },
  dog: {
    egg: [
      [0.27, 0.19, 0.2],
      [0, 1.27, 0.45],
    ],
    y: 1.26,
    w: 0.125,
    lip: 0.045,
    two: 1,
    open: 0.08,
    deep: 0.12,
  },
  bunny: {
    egg: [
      [0.54, 0.48, 0.48],
      [0, 1.32, 0],
    ],
    y: 1.265,
    w: 0.105,
    lip: 0.04,
    two: 1,
    open: 0.09,
    deep: 0.15,
  },
  frog: {
    egg: [
      [0.66, 0.43, 0.53],
      [0, 1.28, 0],
    ],
    y: 1.29,
    w: 0.35,
    lip: 0.1,
    open: 0.2,
    deep: 0.14,
  },
  fox: {
    egg: [
      [0.195, 0.165, 0.33],
      [0, 1.25, 0.42],
    ],
    y: 1.305,
    w: 0.115,
    lip: 0.045,
    open: 0.08,
    deep: 0.1,
  },
};
const lipAt = (m, x) => {
  const u = Math.min(1, Math.abs(x) / m.w);
  return m.y - m.lip * (m.two ? Math.sin(PI * Math.min(1, u * 0.92 + 0.04)) : 1 - u * u);
};
function lips(p, k, c) {
  const m = MOUTH[k];
  /* the double curve is two lines that meet, so the point in the middle stays sharp */
  for (const [a, b] of m.two
    ? [
        [-1, 0],
        [0, 1],
      ]
    : [[-1, 1]])
    stroke(
      p,
      m.egg,
      span(m.two ? 12 : 22, (u) => {
        const x = m.w * (a + (b - a) * u);
        return [x, lipAt(m, x)];
      }),
      k == "frog" ? 0.024 : 0.019,
      c,
      0.014,
    );
}
/* how far a mouth is open, 1 to 3; beaks are also there at 0 */
function gape(p, k, c, n) {
  if (k == "bird" || k == "penguin") {
    const b = k == "bird",
      g = G(p, 0, b ? 1.235 : 1.2, b ? 0.42 : 0.42);
    g.rotation.x = 0.12 + n * 0.2;
    M(
      cone(b ? 0.115 : 0.1, b ? 0.33 : 0.26, 0.5),
      b ? "#ffb347" : "#ff9a2e",
      OD,
      0.02,
      g,
      0,
      0,
      b ? 0.085 : 0.05,
      PI / 2,
    );
    if (n)
      M(ell(b ? 0.062 : 0.05, 0.022, 0.09), "#ff8f9f", null, 0, g, 0, b ? 0.042 : 0.034, 0.08, 0.2);
    return;
  }
  const m = MOUTH[k],
    w = m.open * [0, 0.86, 0.94, 1.06][n],
    d = m.deep * [0, 0.62, 0.85, 1.15][n],
    low = (u, q = 1) => [
      -w * q * Math.cos(PI * u),
      lipAt(m, w) - (d - (1 - q) * 0.07) * Math.sin(PI * u) ** 0.8,
    ],
    edge = [
      ...span(20, (u) => low(u)),
      ...span(14, (u) => {
        const x = w * (1 - 2 * u);
        return [x, lipAt(m, x)];
      }).slice(1, -1),
    ],
    t = span(12, (u) => low(0.2 + 0.6 * u, 0.86)),
    [x0, y0] = t[0];
  fill(p, m.egg, edge, "#8a2f48");
  fill(
    p,
    m.egg,
    [...t, ...span(8, (u) => [-x0 * (1 - 2 * u), y0 + d * 0.16 * Math.sin(PI * u)]).slice(1, -1)],
    "#ff8f9f",
    0.01,
  );
  stroke(
    p,
    m.egg,
    span(20, (u) => low(u)),
    k == "bunny" ? 0.012 : 0.016,
    c,
    0.012,
  );
}
const TINT = Object.fromEntries(KINDS.map((k) => [k, ANIMALS[k].t])),
  /* fur, for the ones that are not white */
  FUR = { frog: "#c3ecae", penguin: "#7f9ed2", fox: "#ffab78" },
  LIKE = { dog: "cat", bunny: "cat", frog: "cat", fox: "cat", penguin: "bird" },
  BLUSH = "#ffbdd0";
const armG = (p, x, y, k, c) => {
  const a = G(p, x, y, 0.05),
    fur = FUR[k] || "#fff";
  if (k == "penguin") {
    M(ell(0.085, 0.33, 0.17), fur, c, 0.04, a, 0, -0.22, 0);
  } else if (k == "bird") {
    M(ell(0.1, 0.29, 0.2), "#fff", c, 0.04, a, 0, -0.18, -0.02);
    M(ell(0.085, 0.13, 0.15), TINT.bird, c, 0.03, a, x * 0.05, -0.36, -0.05);
  } else {
    M(
      lathe("arm", [
        [0.001, -0.4],
        [0.095, -0.37],
        [0.13, -0.28],
        [0.1, -0.19],
        [0.092, -0.1],
        [0.1, 0],
        [0.07, 0.05],
        [0.001, 0.06],
      ]),
      fur,
      c,
      0.04,
      a,
    );
    if (k == "fox") M(ell(0.118, 0.1, 0.118), "#7a3a20", c, 0.03, a, 0, -0.34, 0);
    if (k == "dog") M(ell(0.118, 0.085, 0.118), TINT.dog, c, 0.03, a, 0, -0.35, 0);
    if (k == "cow") M(ell(0.118, 0.075, 0.118), TINT.cow, c, 0.03, a, 0, -0.36, 0);
  }
  return a;
};
/* a strip of cloth lying on an egg: path and width go from its start (0) to its end (1) */
function strap(p, egg, path, wide, col, line, w = 0.022, thick = 0.045, n = 8) {
  const P = [],
    X = [],
    m = 10,
    at = (t) => onEgg(egg, ...path(t), 0.008 + thick / 2);
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      [q, up] = at(t),
      on = at(Math.min(1, t + 0.05))[0]
        .sub(at(Math.max(0, t - 0.05))[0])
        .normalize(),
      side = up.clone().cross(on).normalize();
    for (let j = 0; j < m; j++) {
      const a = (j / m) * 2 * PI,
        round = (x, e) => Math.sign(x) * Math.abs(x) ** e;
      P.push(
        ...q
          .clone()
          .addScaledVector(side, (round(Math.cos(a), 0.6) * wide(t)) / 2)
          .addScaledVector(up, (round(Math.sin(a), 0.8) * thick) / 2),
      );
      const o = i * m,
        k = (j + 1) % m;
      if (i < n) X.push(o + j, o + k, o + m + j, o + k, o + m + k, o + m + j);
      if (i == 0 && j > 1) X.push(0, j, j - 1);
      if (i == n && j > 1) X.push(o, o + j - 1, o + j);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setIndex(X);
  g.computeVertexNormals();
  return M(g, col, line, w, p);
}
/* A scarf: cloth with a fold in it, twice round the neck, a knot, and two ends with stripes and a fringe.
   egg: the body it hangs on, r: how wide the neck is, sideways and forward */
function scarf(b, egg, r, y, z, c, line, light) {
  const g = G(b, 0, y, z),
    round = (key, grow, high, tilt, turn) =>
      memo("wrap" + [key, r, grow], () => {
        const P = [],
          X = [],
          n = 40,
          m = 12;
        for (let i = 0; i < n; i++) {
          const t = (i / n) * 2 * PI,
            puff = 1 + 0.07 * Math.sin(3 * t + turn) + 0.05 * Math.sin(5 * t + turn * 2);
          for (let j = 0; j < m; j++) {
            const a = (j / m) * 2 * PI,
              /* the fold runs round the outside */
              q = puff * (j ? 1 : 0.76),
              far = grow + 0.07 * q * Math.cos(a);
            P.push(
              Math.sin(t) * (r[0] + far),
              high + tilt * Math.cos(t - turn) + 0.066 * puff * Math.sin(a),
              Math.cos(t) * (r[1] + far),
            );
            const o = i * m,
              e = ((i + 1) % n) * m,
              k = (j + 1) % m;
            X.push(o + j, e + j, o + k, o + k, e + j, e + k);
          }
        }
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
        g.setIndex(X);
        g.computeVertexNormals();
        return g;
      });
  /* it lies too flat for a normal line: the same shape in the dark, a touch lower and wider, draws it */
  for (const [key, ...a] of [
    ["low", 0.012, -0.025, 0.035, PI],
    ["top", 0, 0.052, 0.026, 3.4],
  ]) {
    const w = round(key, ...a);
    M(w, c, null, 0, g);
    M(w, line, null, 0, g, 0, -0.013).scale.set(1.016, 1, 1.016);
  }
  /* the ends start under the knot */
  const x = 0.15,
    top = y - 0.03,
    end = (x1, y1, w0, w1) => {
      const path = (t) => [x + (x1 - x) * t, top + (y1 - top) * t],
        wide = (t) => w0 + (w1 - w0) * t;
      strap(b, egg, path, wide, c, line);
      for (const t of [0.66, 0.82])
        strap(
          b,
          egg,
          (u) => path(t + 0.075 * u),
          (u) => wide(t + 0.075 * u) + 0.006,
          light,
          null,
          0,
          0.052,
          2,
        );
      for (const q of [-0.36, -0.12, 0.12, 0.36]) {
        const dx = q * w1;
        strap(
          b,
          egg,
          (t) => [x1 + dx * (1 + 0.25 * t), y1 + 0.012 - 0.055 * t],
          () => w1 * 0.17,
          c,
          line,
          0.014,
          0.03,
          2,
        );
      }
    };
  end(0.05, y - 0.3, 0.1, 0.135);
  end(0.24, y - 0.4, 0.105, 0.15);
  const far = Math.sqrt(1 - (x / r[0]) ** 2) * r[1];
  M(box(0.14, 0.19, 0.11, 0.045), c, line, 0.03, g, x, 0, far + 0.065, -0.12, 0.42, 0.16);
}
/* hats rest on the head, inside the ears: [up, forward, size, how much wider than long] */
const HAT = {
  cow: [1.775, 0, 0.26, 1.15],
  cat: [1.735, 0, 0.245, 1.16],
  bird: [1.58, 0.13, 0.23, 1],
  dog: [1.7, 0, 0.28, 1.16],
  bunny: [1.71, 0, 0.23, 1.12],
  frog: [1.63, -0.2, 0.2, 1],
  penguin: [1.6, 0.02, 0.275, 1.11],
  fox: [1.72, 0, 0.23, 1.12],
};
function helmet(h, y, z, q, wide, boss, c, back = 0) {
  const w = boss ? "#fff" : "#ffd84d",
    o = boss ? c : OD,
    g = G(h, 0, y, z);
  g.rotation.x = -back;
  g.scale.x = wide;
  M(
    memo("hat" + q, () => new T.SphereGeometry(q, 24, 10, 0, PI * 2, 0, PI / 2)),
    w,
    o,
    0.035,
    g,
  );
  M(
    memo("rdg" + q, () => new T.TorusGeometry(q, 0.045, 8, 18, PI).rotateY(PI / 2)),
    boss ? c : "#ffe98f",
    null,
    0,
    g,
  );
  /* so close to the head a normal line would come loose from the brim: a wider dark plate inside it does it */
  M(cyl(q - 0.01, q + 0.08, 0.1, 36), boss ? c : "#ffc933", null, 0, g, 0, 0.04, 0);
  M(cyl(q + 0.106, q + 0.106, 0.026, 36), o, null, 0, g, 0, 0.004, 0);
  M(ell(q * 0.8, 0.028, q * 0.62), boss ? c : "#ffc933", null, 0, g, 0, 0.008, q * 0.82, 0.12);
  M(ell(q * 0.8 + 0.03, 0.014, q * 0.62 + 0.03), o, null, 0, g, 0, 0, q * 0.82, 0.12);
}
/* The first of its kind is made part by part and kept aside. Everybody on the farm is a copy that shares its
   shapes: that opens faster and takes less memory */
const FIRST = {};
function twin(key, make) {
  const a = (FIRST[key] ??= (() => {
      furry = true;
      const a = make();
      furry = false;
      a.r.removeFromParent();
      a.r.traverse((o) => o.isMesh && (o.geometry.userData.keep = true));
      return a;
    })()),
    r = a.r.clone(),
    was = [],
    now = new Map();
  a.r.traverse((o) => was.push(o));
  let i = 0;
  r.traverse((o) => now.set(was[i++], o));
  sc.add(r);
  const q = {};
  for (const n in a) {
    const v = a[n];
    q[n] = Array.isArray(v)
      ? v.map((o) => now.get(o))
      : v.isVector3
        ? v.clone()
        : (now.get(v) ?? v);
  }
  for (const o of [q.ring, ...(q.zs || [])]) o.material = o.material.clone();
  return q;
}
const animal = (k, boss) => twin(k + !!boss, () => animal0(k, boss));
function animal0(k, boss, zz) {
  const r = G(sc),
    b = G(r),
    h = G(b),
    c = ANIMALS[k].c,
    d = ANIMALS[k].d,
    t = TINT[k],
    fur = FUR[k] || "#fff",
    o = 0.042,
    a = { r, b, h };
  /* both eyes in one piece, so a blink is one squash */
  const eyes = (x, y, z, s) => {
    const g = (a.eg = G(h, 0, y, z));
    for (const q of [-1, 1])
      M(ell(s * 0.78, s * 0.87, s * 0.45), k == "fox" ? "#6b2d16" : c, null, 0, g, q * x, 0, 0);
  };
  const collar = (q, y, z = 0) => {
    M(
      memo("col" + q, () => new T.TorusGeometry(q, 0.05, 8, 28).rotateX(PI / 2)),
      c,
      d,
      0.025,
      b,
      0,
      y,
      z,
    );
    M(ell(0.1, 0.1, 0.085), "#ffd23f", OD, 0.03, b, 0, y - 0.175, q + 0.07 + z);
    M(box(0.09, 0.022, 0.03, 0.01), OD, null, 0, b, 0, y - 0.21, q + 0.143 + z);
  };
  if (k != "bird" && k != "penguin") {
    const B = [0.43, 0.46, 0.38];
    M(ell(...B), fur, c, o, b, 0, 0.58, 0);
    if (k == "cow") {
      dab(b, B, [0, 0.58, 0], [-0.7, 0.05, 0.72], 0.42, t, 1);
      dab(b, B, [0, 0.58, 0], [0.8, -0.15, -0.6], 0.55, t, 2.6);
      dab(b, B, [0, 0.58, 0], [-0.45, 0.35, -0.85], 0.4, t, 4);
    } else if (k == "dog") {
      dab(b, B, [0, 0.58, 0], [0.7, 0.1, -0.6], 0.6, t, 2.2);
      dab(b, B, [0, 0.58, 0], [-0.8, -0.1, 0.5], 0.34, t, 1);
    } else
      dab(
        b,
        B,
        [0, 0.58, 0],
        [0, -0.12, 1],
        k == "cat" ? 0.62 : 0.74,
        { cat: "#ffeaf3", bunny: "#f1ecff" }[k] || "#fffdf4",
      );
    a.f = [-1, 1].map((q) => {
      const f = G(b, q * 0.2, 0.165, 0.05);
      M(
        ell(k == "frog" ? 0.19 : 0.16, 0.13, k == "bunny" ? 0.27 : 0.21),
        k == "fox" ? "#7a3a20" : fur,
        c,
        o,
        f,
      );
      if (k == "frog") {
        for (const x of [-0.13, 0, 0.13])
          M(ell(0.07, 0.055, 0.09), fur, c, 0.026, f, x, -0.06, 0.2);
        return f;
      }
      if (k == "cow") M(ell(0.15, 0.1, 0.11), t, c, 0.032, f, 0, -0.025, 0.12);
      else for (const x of [-0.05, 0.05]) M(cap(0.012, 0.05), c, null, 0, f, x, 0.015, 0.2, 0.3);
      return f;
    });
    collar(0.335, 0.92);
  }
  if (k == "cow") {
    const H = [0.6, 0.52, 0.52],
      C = [0, 1.36, 0];
    M(ell(...H), "#fff", c, o, h, ...C);
    dab(h, H, C, [0.52, 0.36, 0.72], 0.4, t, 1.4);
    dab(h, H, C, [-0.62, 0.42, -0.66], 0.6, t, 3);
    for (const q of [-1, 1]) dab(h, H, C, [q * 0.8, -0.22, 0.55], 0.17, BLUSH);
    M(ell(...MOUTH.cow.egg[0]), t, c, o, h, ...MOUTH.cow.egg[1]);
    lips(h, k, c);
    for (const q of [-1, 1]) {
      fill(
        h,
        MOUTH.cow.egg,
        span(15, (u) => [
          q * 0.14 + 0.036 * Math.cos((u * 15 * PI) / 8),
          1.315 + 0.052 * Math.sin((u * 15 * PI) / 8),
        ]),
        c,
      );
      M(ell(0.25, 0.13, 0.1), "#fff", c, o, h, q * 0.7, 1.42, -0.02, 0, 0, -q * 0.35);
      M(ell(0.16, 0.07, 0.06), BLUSH, null, 0, h, q * 0.72, 1.415, 0.045, 0, 0, -q * 0.35);
      M(
        memo("horn" + q, () =>
          taper(
            [
              [q * 0.44, 1.6, -0.02],
              [q * 0.55, 1.8, -0.01],
              [q * 0.62, 1.97, 0.01],
              [q * 0.58, 2.13, 0.04],
            ],
            0.12,
            0.035,
            1,
            14,
            12,
          ),
        ),
        t,
        c,
        o,
        h,
      );
    }
    eyes(0.27, 1.54, 0.445, 0.115);
    a.tl = G(b, 0, 0.5, -0.33);
    M(
      memo("cowt", () =>
        tube(
          [
            [0, 0, 0],
            [0, -0.08, -0.2],
            [0.05, 0.06, -0.36],
            [0.03, 0.26, -0.38],
          ],
          0.05,
        ),
      ),
      "#fff",
      c,
      0.035,
      a.tl,
    );
    M(ell(0.1, 0.15, 0.1), c, d, 0.03, a.tl, 0.02, 0.37, -0.38);
  }
  if (k == "cat") {
    const H = [0.58, 0.49, 0.5],
      C = [0, 1.34, 0];
    M(ell(...H), "#fff", c, o, h, ...C);
    for (const q of [-1, 1]) {
      dab(h, H, C, [q * 0.72, -0.16, 0.66], 0.18, BLUSH);
      M(cone(0.22, 0.72, 0.55), "#fff", c, o, h, q * 0.58, 1.73, 0, 0, 0, -q * 0.76);
      M(cone(0.13, 0.46, 0.4), BLUSH, null, 0, h, q * 0.58, 1.715, 0.08, 0, 0, -q * 0.76);
      for (const y of [0, 1])
        M(
          memo("whisk" + q + y, () =>
            taper(
              [
                [q * 0.46, 1.3 - y * 0.075, 0.27],
                [q * 0.6, 1.325 - y * 0.12, 0.29],
                [q * 0.77, 1.33 - y * 0.19, 0.24],
              ],
              0.02,
              0.009,
            ),
          ),
          c,
          null,
          0,
          h,
        );
    }
    M(ell(0.05, 0.036, 0.03), d, null, 0, h, 0, 1.325, 0.5);
    lips(h, k, c);
    eyes(0.23, 1.43, 0.465, 0.097);
    a.tl = G(b, 0, 0.45, -0.3);
    M(
      memo("catt", () =>
        tube(
          [
            [0, 0, 0],
            [0, -0.02, -0.3],
            [0, 0.25, -0.5],
            [0.05, 0.6, -0.45],
          ],
          0.095,
        ),
      ),
      "#fff",
      c,
      o,
      a.tl,
    );
    M(
      memo("catt2", () =>
        tube(
          [
            [0.02, 0.42, -0.5],
            [0.04, 0.52, -0.475],
            [0.05, 0.62, -0.445],
          ],
          0.106,
        ),
      ),
      t,
      c,
      0.036,
      a.tl,
    );
  }
  if (k == "dog") {
    const H = [0.58, 0.49, 0.5],
      C = [0, 1.34, 0];
    M(ell(...H), "#fff", c, o, h, ...C);
    dab(h, H, C, [0.5, 0.42, 0.72], 0.42, t, 1.7);
    for (const q of [-1, 1]) {
      dab(h, H, C, [q * 0.82, -0.2, 0.55], 0.16, BLUSH);
      /* floppy ears */
      M(ell(0.15, 0.36, 0.22), t, c, o, h, q * 0.6, 1.38, -0.02, 0.05, 0, q * 0.3);
    }
    M(ell(...MOUTH.dog.egg[0]), "#fff", c, 0.036, h, ...MOUTH.dog.egg[1]);
    M(ell(0.085, 0.058, 0.05), d, null, 0, h, 0, 1.36, 0.61);
    lips(h, k, c);
    eyes(0.255, 1.5, 0.44, 0.108);
    a.tl = G(b, 0, 0.55, -0.32);
    M(
      memo("dogt", () =>
        taper(
          [
            [0, 0, 0],
            [0, 0.12, -0.2],
            [0, 0.34, -0.28],
            [0, 0.5, -0.2],
          ],
          0.1,
          0.06,
          1,
          12,
          10,
        ),
      ),
      t,
      c,
      0.036,
      a.tl,
    );
  }
  if (k == "bunny") {
    const H = [0.54, 0.48, 0.48],
      C = [0, 1.32, 0];
    M(ell(...H), "#fff", c, o, h, ...C);
    for (const q of [-1, 1]) {
      dab(h, H, C, [q * 0.76, -0.12, 0.62], 0.19, BLUSH);
      const e = G(h, q * 0.44, 1.61, -0.04);
      e.rotation.z = -q * 0.34;
      M(ell(0.145, 0.46, 0.1), "#fff", c, o, e, 0, 0.4, 0);
      M(ell(0.075, 0.33, 0.04), "#ffc3da", null, 0, e, 0, 0.4, 0.085);
    }
    M(ell(0.05, 0.036, 0.03), "#f07fa6", null, 0, h, 0, 1.325, 0.48);
    {
      const e = MOUTH.bunny,
        low = span(12, (u) => [
          -0.044 * Math.sign(Math.cos(PI * u)) * Math.abs(Math.cos(PI * u)) ** 0.5,
          1.205 - 0.055 * Math.sin(PI * u) ** 0.5,
        ]);
      fill(
        h,
        e.egg,
        [...low, [0.03, lipAt(e, 0.03)], [0, lipAt(e, 0)], [-0.03, lipAt(e, 0.03)]],
        "#fff",
        0.013,
      );
      stroke(h, e.egg, [[-0.04, lipAt(e, 0.04)], ...low, [0.04, lipAt(e, 0.04)]], 0.011, c, 0.014);
      stroke(
        h,
        e.egg,
        [
          [0, 1.23],
          [0, 1.165],
        ],
        0.006,
        c,
        0.014,
      );
    }
    lips(h, k, c);
    eyes(0.23, 1.43, 0.435, 0.105);
    a.tl = G(b, 0, 0.42, -0.4);
    M(ell(0.17, 0.17, 0.16), "#fff", c, 0.036, a.tl);
  }
  if (k == "frog") {
    const H = [0.66, 0.43, 0.53],
      C = [0, 1.28, 0];
    M(ell(...H), fur, c, o, h, ...C);
    /* the pale chin starts at the lips */
    fill(
      h,
      [H, C],
      [
        ...span(24, (u) => [-0.35 * Math.cos(PI * u), 1.29 - 0.3 * Math.sin(PI * u) ** 0.8]),
        ...span(20, (u) => [0.35 * (1 - 2 * u), lipAt(MOUTH.frog, 0.35 * (1 - 2 * u))]).slice(
          1,
          -1,
        ),
      ],
      "#f5ffe6",
      0.005,
    );
    for (const q of [-1, 1]) {
      M(ell(0.21, 0.21, 0.2), fur, c, o, h, q * 0.4, 1.65, 0.1);
      if (!zz) dab(h, [0.21, 0.21, 0.2], [q * 0.4, 1.65, 0.1], [q * 0.08, 0.12, 1], 0.78, "#fff");
      dab(h, H, C, [q * 0.82, -0.12, 0.6], 0.15, BLUSH);
      M(ell(0.02, 0.025, 0.02), d, null, 0, h, q * 0.06, 1.35, 0.525);
    }
    lips(h, k, c);
    eyes(0.413, 1.672, 0.29, 0.1);
    a.tl = G(b, 0, 0.4, -0.36);
  }
  if (k == "fox") {
    const H = [0.6, 0.47, 0.49],
      C = [0, 1.33, 0];
    M(ell(...H), fur, c, o, h, ...C);
    for (const q of [-1, 1]) {
      dab(h, H, C, [q * 0.62, -0.42, 0.72], 0.4, "#fffdf4");
      M(cone(0.245, 0.76, 0.5), fur, c, o, h, q * 0.572, 1.73, 0, 0, 0, -q * 0.62);
      M(cone(0.125, 0.42, 0.4), "#7a3a20", null, 0, h, q * 0.595, 1.74, 0.075, 0, 0, -q * 0.62);
    }
    M(ell(...MOUTH.fox.egg[0]), "#fffdf4", c, 0.034, h, ...MOUTH.fox.egg[1]);
    M(ell(0.075, 0.06, 0.06), "#4a2212", null, 0, h, 0, 1.365, 0.66);
    lips(h, k, c);
    eyes(0.27, 1.44, 0.435, 0.1);
    a.tl = G(b, 0, 0.42, -0.32);
    M(
      memo(
        "foxt",
        () =>
          new T.LatheGeometry(
            [
              [0.07, 0],
              [0.2, 0.2],
              [0.27, 0.45],
              [0.24, 0.68],
            ].map((p) => new T.Vector2(...p)),
            18,
          ),
      ),
      fur,
      c,
      0.04,
      a.tl,
      0,
      0,
      0,
      -0.85,
    );
    M(
      memo(
        "foxt2",
        () =>
          new T.LatheGeometry(
            [
              [0.001, 0.66],
              [0.245, 0.67],
              [0.18, 0.88],
              [0.08, 1.02],
              [0.001, 1.06],
            ].map((p) => new T.Vector2(...p)),
            18,
          ),
      ),
      "#fffdf4",
      c,
      0.04,
      a.tl,
      0,
      0,
      0,
      -0.85,
    );
  }
  if (k == "penguin") {
    const B = [0.46, 0.52, 0.42],
      H = [0.5, 0.45, 0.45],
      C = [0, 1.3, 0.02];
    a.f = [-1, 1].map((q) => {
      const f = G(b, q * 0.2, 0.1, 0.1);
      M(ell(0.17, 0.07, 0.22), "#ffa53d", OD, 0.028, f);
      return f;
    });
    M(ell(...B), fur, d, o, b, 0, 0.6, 0);
    dab(b, B, [0, 0.6, 0], [0, -0.05, 1], 0.86, "#ffffff");
    a.tl = G(b, 0, 0.32, -0.38);
    M(cone(0.13, 0.28, 0.5), fur, d, 0.034, a.tl, 0, 0, -0.06, -1.9);
    M(ell(...H), fur, d, o, h, ...C);
    for (const q of [-1, 1]) {
      dab(h, H, C, [q * 0.36, -0.02, 0.9], 0.45, "#ffffff");
      dab(h, H, C, [q * 0.74, -0.3, 0.66], 0.14, BLUSH);
    }
    dab(h, H, C, [0, -0.35, 0.92], 0.42, "#ffffff");
    M(cone(0.135, 0.34, 0.6), "#ffa53d", OD, 0.028, h, 0, 1.27, 0.505, PI / 2 + 0.1);
    eyes(0.19, 1.39, 0.415, 0.09);
    scarf(b, [B, [0, 0.6, 0]], [0.365, 0.355], 0.95, 0.02, "#ff6f61", "#a83a30", "#ffe9dc");
  }
  if (k == "bird") {
    const H = [0.33, 0.52, 0.33],
      C = [0, 1.18, 0.14];
    a.f = [-1, 1].map((q) => {
      const f = G(b, q * 0.18, 0.085, 0.08);
      M(ell(0.14, 0.055, 0.19), OR, OD, 0.025, f);
      return f;
    });
    M(ell(0.47, 0.42, 0.55), "#fff", c, o, b, 0, 0.55, 0);
    a.tl = G(b, 0, 0.66, -0.44);
    M(cone(0.2, 0.68, 0.45), "#fff", c, o, a.tl, 0, 0.2, -0.17, -0.68);
    for (const q of [-1, 1])
      M(cone(0.14, 0.6, 0.45), "#fff", c, 0.034, a.tl, q * 0.15, 0.13, -0.12, -0.72, 0, -q * 0.58);
    M(ell(...H), "#fff", c, o, h, ...C);
    for (const q of [-1, 1]) dab(h, H, C, [q * 0.82, -0.02, 0.5], 0.2, BLUSH);
    M(cone(0.16, 0.45, 0.62), OR, OD, 0.03, h, 0, 1.31, 0.54, PI / 2 + 0.08);
    eyes(0.185, 1.43, 0.375, 0.075);
    scarf(
      b,
      [
        [0.47, 0.42, 0.55],
        [0, 0.55, 0],
      ],
      [0.335, 0.34],
      0.89,
      0.1,
      c,
      OD,
      "#fff3da",
    );
  }
  if (!zz) helmet(h, ...HAT[k], boss, c, k == "frog" ? 0.3 : 0);
  /* the open mouths, one of them shown at a time */
  a.mo = [];
  if (zz) {
    if (!MOUTH[k]) gape(h, k, c, 0);
  } else
    a.mo = [0, 1, 2, 3].map((n) => {
      const g = G(h);
      if (n || !MOUTH[k]) gape(g, k, c, n);
      bake(g, new Set());
      g.visible = false;
      return g;
    });
  const ax = k == "bird" ? 0.47 : k == "penguin" ? 0.46 : 0.42;
  a.al = armG(b, -ax, 0.8, k, c);
  a.ar = armG(b, ax, 0.8, k, c);
  const hm = G(a.ar, 0, -0.32, 0.05);
  M(cyl(0.045, 0.045, 0.6, 8), WD, WDD, 0.025, hm, 0, 0, 0.25, PI / 2);
  M(box(0.2, 0.36, 0.2, 0.05), "#cfd6dc", "#46362b", 0.03, hm, 0, 0, 0.55);
  a.hm = hm;
  {
    const q = (a.stk = G(a.ar, 0, -0.34, 0.05));
    M(cyl(0.022, 0.03, 1.15, 6), WD, WDD, 0.018, q, 0, -0.42, 0.3, -0.62);
    M(cap(0.085, 0.09), "#fff", "#c9ab8b", 0.022, q, 0, -0.87, 0.62, -0.62);
    q.visible = false;
  }
  if (boss) {
    const q = (a.clip = G(a.al, 0, { bird: -0.55, penguin: -0.61 }[k] ?? -0.47, 0.15));
    M(box(0.42, 0.05, 0.52, 0.02), "#fff", c, 0.035, q);
    M(box(0.18, 0.06, 0.1, 0.02), c, null, 0, q, 0, 0.03, -0.2);
    for (const z of [-0.05, 0.06, 0.17])
      M(box(0.26, 0.02, 0.03, 0.01), "#b9aea4", null, 0, q, 0, 0.035, z);
  }
  a.ring = M(
    memo("ring", () => new T.TorusGeometry(0.92, 0.07, 8, 40).rotateX(PI / 2)),
    new T.MeshBasicMaterial({ color: "#fff" }),
    c,
    0.05,
    r,
    0,
    0.06,
    0,
  );
  a.ring.castShadow = false;
  a.ring.visible = false;
  a.hit = new T.Mesh(
    memo("hit", () => new T.SphereGeometry(1.05, 8, 6)),
    new T.MeshBasicMaterial({ visible: false }),
  );
  a.hit.position.y = 1;
  r.add(a.hit);
  const none = new Set();
  if (zz) a.eg.removeFromParent();
  else bake(a.eg, none);
  bake(h, new Set([a.eg, ...a.mo]));
  bake(hm, none);
  bake(a.stk, none);
  if (a.clip) bake(a.clip, none);
  bake(a.al, new Set([a.clip]));
  bake(a.ar, new Set([hm, a.stk]));
  a.f.forEach((f) => bake(f, none));
  bake(a.tl, none);
  bake(b, new Set([h, a.al, a.ar, ...a.f, a.tl]));
  return a;
}
/* asleep: curled up, breathing, nightcap, nose bubble and drifting z's */
const zT3 = cvs(96, 96, (g) => {
  g.font = "600 78px Fredoka, Arial Rounded MT Bold, Arial";
  g.textAlign = "center";
  g.lineJoin = "round";
  g.lineWidth = 16;
  g.strokeStyle = "#46362b";
  g.strokeText("z", 48, 68);
  g.fillStyle = "#fff";
  g.fillText("z", 48, 68);
});
const sleeper = (k) =>
  twin(k + "asleep", () => {
    const a = animal0(k, 0, 1);
    curl(k, a);
    return a;
  });
function curl(k, a) {
  const /* the newer ones curl up like a cat or a bird */
    as = LIKE[k] || k,
    fur = FUR[k] || "#fff",
    d = k == "bird" ? OD : ANIMALS[k].d,
    c = k == "penguin" ? d : ANIMALS[k].c,
    o = 0.048,
    B = G(a.r),
    bd = G(B);
  a.b.visible = false;
  const [hc2, pv, tilt] = {
      cow: [
        [0, 1.3, 0.1],
        [-0.12, 0.62, 0.62],
        [0.1, 0, 0.1],
      ],
      cat: [
        [0, 1.3, 0.05],
        [-0.34, 0.56, 0.42],
        [0.12, 0, 0.3],
      ],
      bird: [
        [0, 1.12, 0.14],
        [0, 0.84, 0.26],
        [-0.12, 0.15, 0.1],
      ],
    }[as],
    P = G(B, ...pv);
  P.rotation.set(...tilt);
  a.h.position.set(-hc2[0], -hc2[1], -hc2[2]);
  P.add(a.h);
  /* closed eyes, drawn where the open ones are */
  const [ex, ey, er, ...egg] = {
    cow: [0.27, 1.55, 0.095, [0.6, 0.52, 0.52], [0, 1.36, 0]],
    cat: [0.23, 1.45, 0.085, [0.58, 0.49, 0.5], [0, 1.34, 0]],
    bird: [0.18, 1.45, 0.062, [0.33, 0.52, 0.33], [0, 1.18, 0.14]],
    dog: [0.255, 1.51, 0.09, [0.58, 0.49, 0.5], [0, 1.34, 0]],
    bunny: [0.23, 1.45, 0.085, [0.54, 0.48, 0.48], [0, 1.32, 0]],
    frog: [0.41, 1.66, 0.1, [0.21, 0.21, 0.2], [0.4, 1.65, 0.1]],
    penguin: [0.19, 1.41, 0.07, [0.5, 0.45, 0.45], [0, 1.3, 0.02]],
    fox: [0.27, 1.46, 0.085, [0.6, 0.47, 0.49], [0, 1.33, 0]],
  }[k];
  for (const q of [-1, 1])
    stroke(
      a.h,
      [egg[0], [q * egg[1][0], egg[1][1], egg[1][2]]],
      span(12, (u) => [q * ex - er * Math.cos(PI * u), ey - er * 0.75 * Math.sin(PI * u)]),
      0.021,
      k == "fox" ? "#6b2d16" : c,
      0.018,
    );
  if (k == "cow") {
    M(ell(0.86, 0.5, 0.66), "#fff", c, o, bd, 0.1, 0.42, -0.05);
    dab(bd, [0.86, 0.5, 0.66], [0.1, 0.42, -0.05], [0.62, 0.62, 0.45], 0.42, "#bfe6ff", 1);
    dab(bd, [0.86, 0.5, 0.66], [0.1, 0.42, -0.05], [-0.1, 0.8, -0.55], 0.4, "#bfe6ff", 3);
    for (const x of [-0.52, 0.3]) M(ell(0.2, 0.13, 0.27), "#fff", c, o, bd, x, 0.12, 0.72);
    a.tail = G(bd, 0.8, 0.36, -0.25);
    M(
      tube(
        [
          [0, 0, 0],
          [0.18, -0.1, 0.12],
          [0.2, -0.22, 0.38],
          [0.04, -0.24, 0.6],
        ],
        0.045,
      ),
      c,
      null,
      0,
      a.tail,
    );
    M(ell(0.11, 0.08, 0.13), c, d, 0.03, a.tail, 0, -0.23, 0.68);
  }
  if (as == "cat") {
    M(ell(0.8, 0.44, 0.66), fur, c, o, bd, 0.08, 0.4, -0.06);
    M(ell(0.46, 0.36, 0.4), fur, c, o, bd, 0.5, 0.34, 0.16);
    /* cats and foxes keep their paws under their tail */
    if (k != "cat" && k != "fox") M(ell(0.17, 0.11, 0.22), fur, c, o, bd, 0.12, 0.12, 0.66);
    if (k == "dog")
      dab(bd, [0.8, 0.44, 0.66], [0.08, 0.4, -0.06], [0.3, 0.8, 0.1], 0.55, TINT.dog, 2);
    a.tail = G(bd, 0.82, 0.18, -0.1);
    if (k == "dog")
      M(
        taper(
          [
            [-0.16, 0.04, 0],
            [0.16, -0.02, 0.3],
            [0.02, 0, 0.62],
            [-0.2, 0.02, 0.76],
          ],
          0.1,
          0.06,
          1,
          12,
          10,
        ),
        TINT.dog,
        c,
        0.04,
        a.tail,
      );
    if (k == "bunny") M(ell(0.2, 0.2, 0.19), "#fff", c, 0.04, a.tail, 0.04, 0.12, -0.1);
    if (k == "fox") {
      M(
        taper(
          [
            [-0.2, 0.06, 0],
            [0.2, 0.05, 0.42],
            [-0.02, 0.06, 0.9],
            [-0.36, 0.06, 1.05],
          ],
          0.14,
          0.27,
          1,
          16,
          12,
        ),
        fur,
        c,
        0.045,
        a.tail,
      );
      M(ell(0.42, 0.25, 0.25), "#fffdf4", c, 0.04, a.tail, -0.58, 0.06, 1.06, 0, 0.1);
    }
    if (k == "cat")
      M(
        tube(
          [
            [0, 0, 0],
            [0.12, -0.02, 0.42],
            [-0.2, 0, 0.82],
            [-0.72, 0.02, 0.92],
            [-1.05, 0.04, 0.8],
          ],
          0.12,
        ),
        "#fff",
        c,
        0.045,
        a.tail,
      );
  }
  if (as == "bird") {
    M(ell(0.72, 0.54, 0.74), fur, c, o, bd, 0, 0.47, -0.08);
    if (k == "penguin") dab(bd, [0.72, 0.54, 0.74], [0, 0.47, -0.08], [0, -0.15, 1], 0.8, "#fff");
    for (const q of [-1, 1])
      M(ell(0.13, 0.3, 0.42), fur, c, 0.035, bd, q * 0.68, 0.48, -0.1, 0.2, q * 0.12, 0);
    a.tail = G(bd, 0, 0.5, -0.72);
    M(cone(0.22, 0.56, 0.5), fur, c, o, a.tail, 0, 0.2, -0.08, -0.75);
  }
  /* the nightcap: its cuff stays put, the rest sways and hangs back between the ears */
  const [hy, hz, hq, wide] = HAT[k],
    cuff = G(a.h, 0, hy, hz);
  cuff.rotation.x = k == "frog" ? -0.3 : 0;
  cuff.scale.x = wide;
  M(
    memo("cuff" + k, () => new T.TorusGeometry(hq + 0.045, 0.075, 8, 28).rotateX(PI / 2)),
    "#fff",
    null,
    0,
    cuff,
    0,
    0.03,
    0,
  );
  M(
    memo("cuff2" + k, () => new T.TorusGeometry(hq + 0.057, 0.077, 8, 28).rotateX(PI / 2)),
    d,
    null,
    0,
    cuff,
    0,
    0.006,
    0,
  );
  const cp = (a.cap = G(a.h, 0, hy + 0.03, hz));
  cp.rotation.y = 1.1;
  cp.scale.setScalar((hq + 0.045) / 0.34);
  M(
    taper(
      [
        [0, -0.1, 0],
        [0.03, 0.26, 0],
        [0.22, 0.52, 0],
        [0.5, 0.5, 0.04],
        [0.68, 0.28, 0.08],
      ],
      0.34,
      0.07,
      1,
      16,
      16,
    ),
    c,
    d,
    0.035,
    cp,
  );
  M(ell(0.13, 0.13, 0.13), "#fff", d, 0.03, cp, 0.7, 0.2, 0.09);
  const nz = {
    cow: [0.16, 1.3, 0.67],
    cat: [0.05, 1.3, 0.53],
    bird: [0.04, 1.27, 0.76],
    dog: [0.05, 1.33, 0.66],
    bunny: [0.05, 1.3, 0.51],
    frog: [0.08, 1.33, 0.54],
    penguin: [0.04, 1.24, 0.68],
    fox: [0.05, 1.34, 0.71],
  }[k];
  a.bbl = G(a.h, ...nz);
  M(
    ell(0.2, 0.2, 0.2),
    new T.MeshBasicMaterial({
      color: "#bfeaff",
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
    null,
    0,
    a.bbl,
    0.1,
    -0.08,
    0.1,
  ).castShadow = false;
  M(
    ell(0.05, 0.06, 0.03),
    new T.MeshBasicMaterial({ color: "#fff" }),
    null,
    0,
    a.bbl,
    0.05,
    0.02,
    0.27,
  ).castShadow = false;
  a.zs = [0, 1, 2].map(() => {
    const m = new T.Sprite(
      new T.SpriteMaterial({ map: zT3, transparent: true, depthWrite: false }),
    );
    m.renderOrder = 8;
    a.r.add(m);
    return m;
  });
  a.B = B;
  a.bd = bd;
  a.P = P;
  a.pv = P.position.clone();
  a.tz = P.rotation.z;
  a.tx = P.rotation.x;
  a.hit.position.y = 0.6;
  const no = new Set([a.tail]);
  bake(a.tail, no);
  bake(cp, no);
  bake(bd, no);
  bake(a.h, new Set([cp, a.bbl]));
}
function doze(a) {
  const t = time * 0.27 + a.ph,
    p = t % 1,
    e = (x) => x * x * (3 - 2 * x),
    br = p < 0.38 ? e(p / 0.38) : p < 0.48 ? 1 : 1 - e((p - 0.48) / 0.52),
    tw = Math.max(0, Math.sin(time * 0.43 + a.ph * 5) - 0.93) * 14;
  a.bd.scale.set(1 + 0.03 * br, 1 + 0.1 * br, 1 + 0.035 * br);
  a.P.position.y = a.pv.y + 0.075 * br;
  a.P.rotation.x = a.tx - 0.07 * br;
  a.P.rotation.z = a.tz + Math.sin(time * 0.31 + a.ph) * 0.03 + Math.sin(time * 24) * 0.035 * tw;
  a.cap.rotation.z = -0.12 + 0.2 * br + tw * 0.05 * Math.sin(time * 20);
  a.tail.rotation.y = Math.sin(time * 0.8 + a.ph) * 0.1 + Math.sin(time * 9) * 0.12 * tw;
  const bs = p > 0.44 ? Math.min(1.15, (p - 0.44) * 2.6) : Math.max(0, 1 - p * 9) * 1.15;
  a.bbl.scale.setScalar(Math.max(0.001, bs));
  a.zs.forEach((m, i) => {
    const u = (time * 0.24 + i / 3 + a.ph) % 1;
    m.position.set(0.35 + u * 0.55 + Math.sin(u * 6 + i) * 0.13, 1.35 + u * 1.75, 0.3);
    m.scale.setScalar(0.28 + 0.5 * u);
    m.material.opacity = Math.min(1, u * 8) * Math.min(1, (1 - u) * 4);
    m.material.rotation = Math.sin(u * 5 + i) * 0.25;
  });
}
const CC = Object.fromEntries(KINDS.map((k) => [k, ANIMALS[k].c])),
  A = [],
  PN = {};
function place(a) {
  const k = PJ[a.p],
    t = a.hs == "work" ? "w" : "b",
    L = TYPES[I[k].type].spots[t];
  let i = 0;
  while (A.some((q) => q != a && q.p == a.p && q.at == t + i)) i++;
  a.at = t + i;
  const [lx, lz] = L[i % L.length],
    o = Math.floor(i / L.length) * 0.75;
  [a.x, a.z] = W2L(k, lx + o, lz + o * 0.4);
  a.lx = lx;
  const s = S[a.p];
  a.face = Math.atan2(s.x - a.x, s.z - a.z);
  const d = Math.atan2(Math.sin(PI / 4 - a.face), Math.cos(PI / 4 - a.face));
  a.face += Math.sign(d || 1) * 1.05;
}
function enlist(q, p) {
  const a = Object.assign(animal(q.kind, !q.parent), {
    id: q.id,
    par: q.parent,
    k: q.kind,
    p,
    ph: R() * 9,
    tm: R() * 2 + 0.5,
    step: 0,
    y: 0.17,
    sz: q.parent ? 0.64 : 1.1,
    gr: 1,
    st: "work",
    hs: "work",
  });
  a.hit.userData.a = a;
  a.blk = S[p].load(a.r);
  a.blk.visible = false;
  a.lb = lab("pill", "", V(0, 0, 0), CC[q.kind]);
  a.lb.on = false;
  a.lb.ag = 1;
  a.bub = lab("bub", "...", V(0, 0, 0));
  a.bub.on = false;
  A.push(a);
  return a;
}
function bang(a) {
  if (a.st != "need") {
    if (a.ex) {
      a.ex.removeFromParent();
      a.ex = null;
    }
    return;
  }
  if (a.ex) return;
  a.ex = G(sc);
  for (const [q, l] of [
    [-0.2, 0.32],
    [0.28, 0.32],
  ]) {
    const g = G(a.ex, q, 0, 0);
    g.rotation.z = q < 0 ? -0.25 : -0.7;
    M(cap(0.095, l), bangM, "#fff", 0.05, g, 0, 0.42, 0);
    M(ell(0.11, 0.11, 0.11), bangM, "#fff", 0.05, g, 0, 0, 0);
  }
}
const bangM = new T.MeshBasicMaterial({ color: OR }),
  unlab = (o) => {
    if (!o) return;
    o.e.remove();
    const i = labels.indexOf(o);
    if (i >= 0) labels.splice(i, 1);
  };
/* free what only this animal used; shared shapes stay */
const scrap = (r) => {
  const keep = new Set(Object.values(gc));
  r.traverse((o) => {
    if (o.isMesh && !keep.has(o.geometry) && !o.geometry.userData.keep) o.geometry.dispose();
  });
  r.removeFromParent();
};
function kill(a) {
  scrap(a.r);
  if (a.ex) a.ex.removeFromParent();
  unlab(a.lb);
  unlab(a.bub);
  A.splice(A.indexOf(a), 1);
  if (hov == a) hov = null;
  if (fol == a) fol = null;
  if (sel == a || hl == a) {
    sel = hl = null;
    light();
    if (!home) card();
  }
}
/* inside the homes */
const ST = {
  done: ["#0a6e3a", "Finished"],
  idle: ["#4a6980", "Idle"],
  err: ["#b3261a", "Hit an error"],
  limit: ["#855a00", "Paused"],
};
for (const k in HOMES) {
  const H = HOMES[k];
  H.k = k;
  H.o = 0;
  H.t = 0;
  H.in = [];
  H.hit = new T.Mesh(new T.BoxGeometry(...H.hb), new T.MeshBasicMaterial({ visible: false }));
  H.hit.position.set(H.x, H.y + H.hb[1] / 2, H.z);
  H.hit.userData.h = H;
  sc.add(H.hit);
}
const Z = [];
/* put the chats that are not working to bed: the newest ones get a bed, the rest are only in the list */
function bed(H, list) {
  H.all = list;
  const up1 = list.find((q) => q.st == "err"),
    beds = list.filter((q) => q != up1).slice(0, H.sp.length),
    want = [...(up1 ? [up1] : []), ...beds];
  for (const a of H.in.slice())
    if (!want.some((q) => q.id == a.id && (q == up1) == a.up)) {
      scrap(a.r);
      unlab(a.lb);
      H.in.splice(H.in.indexOf(a), 1);
      Z.splice(Z.indexOf(a), 1);
      if (hov == a) hov = null;
    }
  for (const q of want) {
    let a = H.in.find((a) => a.id == q.id);
    if (!a) {
      const up = q == up1,
        k = H.k,
        b = up ? -1 : H.sp.findIndex((_, i) => !H.in.some((z) => z.b1 == i));
      a = Object.assign(up ? animal(k) : sleeper(k), {
        id: q.id,
        k,
        up,
        b1: b,
        ph: hash(q.name.length, b + 2) * 3,
        H,
      });
      H.ext.add(a.r);
      a.r.position.set(...(up ? H.st : H.sp[b]).slice(0, 3));
      a.r.scale.setScalar(up ? 1 : (H.sz ?? (k == "bird" ? 1.12 : 1.02)));
      a.r.rotation.y =
        H.sp[b]?.[3] ??
        H.face + (up ? 0 : k == "bird" ? [0.2, -0.25][b % 2] : [0.35, -0.3, 0.15][b % 3]);
      if (up) {
        a.st = "idle";
      }
      H.ext.updateWorldMatrix(true, true);
      const g = a.r.getWorldPosition(V(0, 0, 0));
      a.lb = lab("pill", "", V(g.x, g.y + (up ? 2.7 : 2.05), g.z), CC[k]);
      a.lb.inn = H;
      a.hit.userData = { z: a };
      H.in.push(a);
      Z.push(a);
    }
    a.s = q.st;
    const h =
      esc(q.name) +
      (q.st == "err" ? "<s>error</s>" : q.st == "limit" ? '<s class="p">paused</s>' : "");
    if (a.h1 != h) {
      a.h1 = h;
      a.lb.e.firstChild.innerHTML = h;
    }
  }
  const e = list.filter((q) => q.st == "err").length,
    on = LS.machines.some((m) => m.kind == H.k),
    far = LS.machines.reduce(
      (n, m) => n + (m.kind == H.k ? Math.max(0, (m.rest || 0) - 60) : 0),
      0,
    ),
    h = `${head(H.k)}<div>${H.name}<small>${on ? `${list.length - e + far} resting${e ? `, <u>${e} error${e > 1 ? "s" : ""}</u>` : ""}` : "Not connected yet"}</small></div>`;
  if (H.h1 != h) {
    H.h1 = h;
    H.lab.e.firstChild.innerHTML = h;
    H.lab.e.firstChild.className = "sign " + H.k + (on ? "" : " no");
  }
}
for (const k in HOMES) {
  const H = HOMES[k];
  H.all = [];
  H.lab = lab("sign", H.name, V(H.x + (H.lx || 0), H.y + H.top, H.z + (H.lz || 0)));
  H.lab.sg = H.lab.pl = 1;
}
let home = null,
  hl = null,
  hk = 0;
const bossOf = (a) => (a.par && A.find((q) => q.id == a.par)) || a,
  kids = (a) => A.filter((q) => q.par == a.id && q != a);
/* crew spotlight: dim everything, then draw the crew on top */
[sun, hemi, pl].forEach((l) => l.layers.enableAll());
const dSc = new T.Scene(),
  dCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  dMat = new T.MeshBasicMaterial({
    color: "#123a5c",
    transparent: true,
    opacity: 0,
    depthTest: false,
    depthWrite: false,
  });
dSc.add(new T.Mesh(new T.PlaneGeometry(2, 2), dMat));
const DN = 9,
  dots = new T.InstancedMesh(
    new T.SphereGeometry(0.13, 10, 8),
    new T.MeshBasicMaterial({ color: "#fff" }),
    DN * 12,
  );
dots.frustumCulled = false;
dots.count = 0;
dots.layers.set(1);
sc.add(dots);
function paint(k) {
  hk += ((hl || fam ? 1 : 0) - hk) * k;
  ren.render(sc, cam);
  if (hk < 0.02) return;
  if (hl) {
    let n = 0;
    const p = hl.r.position;
    kids(hl)
      .slice(0, 12)
      .forEach((q) => {
        const e = q.r.position,
          H = 1.2 + Math.hypot(e.x - p.x, e.z - p.z) * 0.22;
        for (let i = 0; i < DN; i++) {
          const u = (i + ((time * 0.7) % 1)) / DN;
          dm.position.set(
            p.x + (e.x - p.x) * u,
            p.y + (e.y - p.y) * u + 0.4 + Math.sin(u * PI) * H,
            p.z + (e.z - p.z) * u,
          );
          dm.scale.setScalar(0.5 + Math.sin(u * PI) * 0.6);
          dm.updateMatrix();
          dots.setMatrixAt(n++, dm.matrix);
        }
      });
    dots.count = n;
    dots.instanceMatrix.needsUpdate = true;
  }
  const bg = sc.background;
  dMat.opacity = 0.46 * hk;
  ren.autoClear = false;
  ren.render(dSc, dCam);
  if (hl || fam) {
    ren.clearDepth();
    sc.background = null;
    cam.layers.set(1);
    ren.render(sc, cam);
    cam.layers.set(0);
    sc.background = bg;
  }
  ren.autoClear = true;
}
/* confetti */
const CN = 90,
  conf = new T.InstancedMesh(new T.BoxGeometry(0.16, 0.16, 0.04), new T.MeshBasicMaterial(), CN),
  cp = [];
conf.frustumCulled = false;
sc.add(conf);
for (let i = 0; i < CN; i++) {
  cp.push({ p: V(0, -99, 0), v: V(0, 0, 0), t: 0, f: 0 });
  conf.setColorAt(i, col.set([BL, PK, OR, "#ffd84d", "#fff"][i % 5]));
}
const pop = (x, y, z, n = CN) => {
  for (let i = 0; i < n; i++) {
    const c = cp[(pop.i = (pop.i || 0) + 1) % CN];
    c.p.set(x, y, z);
    c.v.set((R() - 0.5) * 6, R() * 6 + 3, (R() - 0.5) * 6);
    c.t = 2.2;
    c.f = groundY(x, z) + 0.2;
  }
};
/* movement */
const turn = (a, t, k) => {
  let d = (t - a.r.rotation.y) % (PI * 2);
  if (d > PI) d -= PI * 2;
  if (d < -PI) d += PI * 2;
  a.r.rotation.y += d * k;
};
function walk(a, x, z, dt, sp = 2.5) {
  const p = a.r.position,
    dx = x - p.x,
    dz = z - p.z,
    d = Math.hypot(dx, dz);
  if (d < 0.06) return true;
  const s = Math.min(d, sp * dt);
  p.x += (dx / d) * s;
  p.z += (dz / d) * s;
  turn(a, Math.atan2(dx, dz), Math.min(1, dt * 12));
  a.wk = 1;
  a.wv = sp;
  return false;
}
let meet = false,
  night = 0,
  nT = 0,
  time = 0,
  sel = null;
const xz = (p) => (Array.isArray(p) ? { x: p[0], z: p[1] } : p),
  /* on the logs first, then on the ground between them; the last number is how high they sit */
  SEAT = [
    ...LOGS.map((a) => [Math.cos(a) * 2.95, Math.sin(a) * 2.95, 0.44]),
    ...[0.05, 1.22, 2.3, -1.72].map((a) => [Math.cos(a) * 2.75, Math.sin(a) * 2.75, 0]),
  ].map(([x, z, h]) => [FW[0] + x, FW[1] + z, h]);
/* nobody walks through the fire */
function aroundFire(a, b) {
  const a0 = Math.atan2(a.z - FW[1], a.x - FW[0]),
    a1 = Math.atan2(b.z - FW[1], b.x - FW[0]),
    d = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)),
    n = Math.ceil(Math.abs(d) / 0.5),
    L = [];
  for (let i = 0; i <= n; i++) {
    const t = a0 + (d * i) / Math.max(1, n);
    L.push([FW[0] + Math.cos(t) * 2.05, FW[1] + Math.sin(t) * 2.05]);
  }
  return L;
}
/* the way from anywhere to a spot on an island, over whichever bridges are up */
function route(p, kb, to) {
  const up = (k) => !I[k].grow || I[k].c > 0.7;
  let ka = kb,
    bd = 1e9;
  for (const k in I) {
    if (!up(k)) continue;
    const q = I[k],
      d = Math.hypot(p.x - q.x, p.z - q.z) - rad(q, Math.atan2(p.z - q.z, p.x - q.x));
    if (d < bd) {
      bd = d;
      ka = k;
    }
  }
  if (ka == kb) return [xz(to)];
  const from = { [ka]: 0 },
    Q = [ka];
  while (Q.length && !(kb in from)) {
    const k = Q.shift();
    for (const b of BRG) {
      const n = b.a == k ? b.b : b.b == k ? b.a : null;
      if (n && up(n) && !(n in from)) {
        from[n] = k;
        Q.push(n);
      }
    }
  }
  if (!(kb in from)) return null;
  const hop = [];
  for (let k = kb; k; k = from[k]) hop.unshift(k);
  /* along the paths: from the door out to the bridge, over it, and in again */
  const L = [],
    way = (k, n) => {
      const b = BRG.find((b) => (b.a == k && b.b == n) || (b.a == n && b.b == k)),
        s = b.st.find((s) => s.k == k);
      return s.pts.slice(1);
    },
    go = (P) => {
      const l = L.at(-1),
        n = xz(P[0]);
      if (l && kNow == "hub") L.push(...aroundFire(xz(l), n));
      L.push(...P);
    };
  let kNow = hop[0];
  if (kNow == "hub") L.push([p.x, p.z]);
  hop.forEach((k, i) => {
    kNow = k;
    if (hop[i + 1]) {
      go([...way(k, hop[i + 1])].reverse());
      L.push(...ends(k, hop[i + 1]));
    }
    if (hop[i + 1]) L.push(...way(hop[i + 1], k));
  });
  if (kb == "hub") L.push(...aroundFire(xz(L.at(-1)), xz(to)));
  return [...L, to].map(xz);
}
/* headmen who are around take a seat at the fire */
function seats() {
  let i = 0;
  A.forEach((a) => {
    a.meet = false;
    if (a.par || a.out || a.go || a.st == "need" || i >= SEAT.length) return;
    const L = route(a.r.position, "hub", SEAT[i]);
    if (!L) return;
    i++;
    a.meet = true;
    a.seat = SEAT[i - 1];
    a.stick = i % 2 == 0;
    a.rt = [xz([a.x, a.z]), ...L];
    a.ri = 0;
    a.rd = -1;
  });
}
/* a chat stopped working: headmen walk home to bed, helpers pop away */
function goHome(a, now) {
  a.out = true;
  a.meet = false;
  if (a.st == "need") {
    a.st = "walk";
    bang(a);
  }
  if (a.par || now || a.k != (HOMES[a.k] || {}).k) {
    if (now) return kill(a);
    a.bye = true;
    pop(a.r.position.x, a.r.position.y + 1, a.r.position.z, 10);
    return;
  }
  const L = route(a.r.position, a.k, I[a.k].door);
  if (!L) return kill(a);
  a.blk.visible = false;
  a.st = "walk";
  a.go = { i: 0, p: L };
  pop(a.r.position.x, a.r.position.y + 2, a.r.position.z, 24);
}
function trip(a, d, dt) {
  if (a.rd != d) {
    a.rd = d;
    a.ri = Math.max(0, Math.min(a.rt.length - 1, a.ri + d));
  }
  if (!walk(a, a.rt[a.ri].x, a.rt[a.ri].z, dt, 4.2)) return false;
  const e = d > 0 ? a.rt.length - 1 : 0;
  if (a.ri == e) return true;
  a.ri += d;
  return false;
}
function step(a, dt) {
  const p = a.r.position;
  a.wk = 0;
  a.hmr = a.cr = a.jp = 0;
  if (a.bye) return;
  if (a.go) {
    if (a.go.w) {
      if (I[PJ[a.p]].c < 0.766) return;
      const L = route(p, PJ[a.p], [a.x, a.z]);
      if (!L) {
        p.x = a.x;
        p.z = a.z;
        a.go = null;
        a.st = a.hs;
        return;
      }
      a.go = { i: 0, p: L };
    }
    const q = a.go.p[a.go.i];
    if (walk(a, q.x, q.z, dt, 3.8) && ++a.go.i >= a.go.p.length) {
      a.go = null;
      if (a.out) {
        kill(a);
        beds();
        return;
      }
      a.st = a.hs;
      a.step = 0;
      bang(a);
    }
    return;
  }
  const s = S[a.p];
  if (meet && a.meet) {
    a.blk.visible = false;
    a.st = "walk";
    if (trip(a, 1, dt)) {
      a.st = "talk";
      turn(a, Math.atan2(FW[0] - p.x, FW[1] - p.z), 0.15);
    }
    return;
  }
  if (a.st == "talk" || a.st == "walk") {
    a.st = "walk";
    if (!a.rt || trip(a, -1, dt)) {
      a.st = a.hs;
      a.step = 0;
      a.rt = null;
      bang(a);
    }
    return;
  }
  if (a.st != "work" && !walk(a, a.x, a.z, dt, 2.6)) return;
  if (a.st == "need") {
    a.jp = 1;
    turn(a, yaw, 0.1);
    return;
  }
  if (a.st == "think" || a.st == "boss") {
    turn(a, a.face, 0.1);
    return;
  }
  if (s.wait > 0) {
    a.jp = 2;
    a.blk.visible = false;
    a.step = 0;
    turn(a, yaw, 0.1);
    return;
  }
  {
    const go = (x, z, sp) => {
        if (s.via && a.lx < 1.5 && !a.vd) {
          if (walk(a, s.via[0][0] + off * 0.3, s.via[0][1], dt, sp)) a.vd = 1;
          return false;
        }
        const d = walk(a, x, z, dt, sp);
        if (d) a.vd = 0;
        return d;
      },
      pi = PILE[a.p],
      off = ((a.ph % 1) - 0.5) * 0.9;
    if (a.step == 0) {
      if (go(pi[0] + off, pi[1] + off * 0.4, 2.5)) {
        a.step = 1;
        a.tm = 0.5;
      }
    } else if (a.step == 1) {
      if ((a.tm -= dt) < 0) {
        a.step = 2;
        a.blk.visible = true;
      }
    } else if (a.step == 2) {
      a.cr = 1;
      if (go(a.x, a.z, 2)) {
        a.step = 3;
        a.tm = 2.2 + R() * 2;
        a.blk.visible = false;
      }
    } else {
      turn(a, a.face, 0.15);
      a.hmr = 1;
      if ((a.tm -= dt) < 0) a.step = 0;
    }
  }
}
/* body language:
   every frame an animal gets a target pose, and its joints ease toward it, so one move melts into the next.
   arms: x lifts forward (-PI is straight up), z swings out. feet: [forward, up]. hx nods, hy turns, hz tilts */
const NECK = { cow: 0.98, cat: 0.96, bird: 0.86, frog: 0.94, penguin: 0.94 },
  ez = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x)),
  /* 0 to 1 and back, with soft ends */
  bump = (u, a, b, c, d) => ez((u - a) / (b - a)) * (1 - ez((u - c) / (d - c))),
  REST = () => ({
    y: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    sq: 1,
    hx: 0,
    hy: 0,
    hz: 0,
    hd: 0,
    lx: 0,
    lz: -0.22,
    wx: 0,
    wz: 0.22,
    f0: 0,
    f1: 0,
    u0: 0,
    u1: 0,
    ft: 0,
    eye: 1,
    tail: 1,
    mo: 0,
  });
/* sitting down, on the ground or on something h high */
const sit = (P, h = 0, k = 1) => {
  P.y += (h ? h - 0.14 : -0.1) * k;
  P.f0 = P.f1 = 0.27 * k;
  P.u0 = P.u1 = 0.07 * k;
  P.ft = -0.95 * k;
  P.rx -= 0.06 * k;
};
/* little things to do while waiting: [seconds, pose(P, progress, seconds in, animal)] */
const ACT = {
  look: [
    4.4,
    (P, u) => {
      P.hy = 0.75 * bump(u, 0.05, 0.16, 0.36, 0.48) - 0.75 * bump(u, 0.5, 0.62, 0.82, 0.95);
      P.ry = P.hy * 0.3;
      P.hz = P.hy * 0.12;
      P.rz = P.hy * 0.05;
    },
  ],
  stretch: [
    3.6,
    (P, u, t) => {
      const k = bump(u, 0.05, 0.32, 0.66, 0.86);
      P.lx = P.wx = -2.95 * k;
      P.lz = -0.22 - 0.78 * k;
      P.wz = 0.22 + 0.78 * k;
      P.sq = 1 + 0.11 * k - 0.07 * bump(u, 0, 0.08, 0.1, 0.24);
      P.rx = -0.1 * k;
      P.hx = -0.28 * k;
      P.rz = Math.sin(t * 13) * 0.018 * k;
      P.eye = 1 - 0.9 * k;
    },
  ],
  sit: [
    9,
    (P, u, t) => {
      const k = bump(u, 0, 0.07, 0.91, 1);
      sit(P, 0, k);
      P.lx = P.wx = 0.42 * k;
      P.lz = -0.22 - 0.22 * k;
      P.wz = 0.22 + 0.22 * k;
      P.u0 += Math.max(0, Math.sin(t * 3.1)) * 0.09 * k;
      P.u1 += Math.max(0, -Math.sin(t * 3.1)) * 0.09 * k;
      P.hz = Math.sin(t * 1.55) * 0.13 * k;
      P.hy = Math.sin(t * 0.6) * 0.3 * k;
      P.hx = -0.1 * k;
    },
  ],
  scratch: [
    2.9,
    (P, u, t) => {
      const k = bump(u, 0.04, 0.2, 0.78, 0.95);
      P.wx = -2.75 * k + Math.sin(t * 19) * 0.13 * k;
      P.wz = 0.22 + 0.85 * k;
      P.hz = -0.2 * k;
      P.hy = 0.16 * k;
      P.rz = 0.04 * k;
    },
  ],
  yawn: [
    3.2,
    (P, u) => {
      const k = bump(u, 0.05, 0.35, 0.62, 0.88);
      P.hx = -0.32 * k;
      P.lx = -1.72 * k;
      P.lz = -0.22 + 0.45 * k;
      P.sq = 1 + 0.06 * k;
      P.eye = 1 - 0.95 * bump(u, 0.12, 0.25, 0.75, 0.9);
      P.mo = 1.1 * bump(u, 0.1, 0.35, 0.62, 0.85);
    },
  ],
  tap: [
    3.8,
    (P, u, t) => {
      const k = bump(u, 0, 0.12, 0.86, 1);
      P.lx = P.wx = -0.12 * k;
      P.lz = -0.22 - 0.5 * k;
      P.wz = 0.22 + 0.5 * k;
      P.u1 = Math.max(0, Math.sin(t * 9)) * 0.11 * k;
      P.f1 = 0.08 * k;
      P.rz = -0.045 * k;
      P.hz = 0.12 * k;
      P.hx = Math.sin(t * 9) * 0.025 * k;
    },
  ],
  /* one happy hop: crouch, up, soft landing */
  hop: [
    1.5,
    (P, u) => {
      leap(P, (u - 0.1) / 0.6, 0.3);
      P.lx = P.wx = -1.1 * bump(u, 0.1, 0.25, 0.5, 0.7);
      P.mo = 0.6 * bump(u, 0.1, 0.25, 0.7, 0.95);
    },
  ],
  chew: [
    5,
    (P, u, t) => {
      const k = bump(u, 0, 0.16, 0.8, 0.97);
      P.rx = 0.2 * k;
      P.hx = 0.42 * k + Math.sin(t * 8.5) * 0.035 * k;
      P.hd = -0.16 * k;
      P.hz = Math.sin(t * 4.2) * 0.06 * k;
      P.lx = P.wx = -0.35 * k;
      P.tail = 1 + k;
      P.mo = Math.max(0, Math.sin(t * 8.5)) * 0.45 * k;
    },
  ],
  groom: [
    5.2,
    (P, u, t) => {
      const k = bump(u, 0, 0.12, 0.88, 1),
        w = Math.sin(t * 6.2),
        up = ez((u - 0.45) / 0.12);
      sit(P, 0, k);
      P.wx = (-1.9 - 0.35 * up + w * (0.13 + 0.12 * up)) * k;
      P.wz = 0.22 + 0.38 * k;
      P.hx = (0.16 + w * 0.07) * k;
      P.hz = (0.12 + 0.12 * up) * k;
      P.eye = 1 - 0.92 * k;
      P.lx = -0.3 * k;
    },
  ],
  peck: [
    4,
    (P, u, t) => {
      const k = bump(u, 0, 0.12, 0.8, 0.95),
        q = Math.max(0, Math.sin(t * 7.5)) ** 3;
      P.rx = (0.34 + 0.16 * q) * k;
      P.hx = (0.35 + 0.5 * q) * k;
      P.hd = -0.2 * k * (0.5 + q);
      P.lx = P.wx = 0.35 * k;
      P.hy = Math.sin(t * 1.3) * 0.25 * k;
    },
  ],
  /* so happy to see you */
  wag: [
    4.2,
    (P, u, t) => {
      const k = bump(u, 0, 0.1, 0.88, 1);
      P.tail = 1 + 5 * k;
      P.mo = 0.65 * k;
      P.ry = Math.sin(t * 11) * 0.09 * k;
      P.hx = -0.14 * k;
      P.hz = Math.sin(t * 2.4) * 0.16 * k;
      P.lx = P.wx = -0.45 * k;
      P.u0 = Math.max(0, Math.sin(t * 11)) * 0.05 * k;
      P.u1 = Math.max(0, -Math.sin(t * 11)) * 0.05 * k;
    },
  ],
  /* the twisty jump rabbits do */
  binky: [
    2,
    (P, u) => {
      leap(P, u / 0.42, 0.34);
      leap(P, (u - 0.42) / 0.5, 0.62);
      const f = bump(u, 0.52, 0.62, 0.72, 0.84);
      P.rz = 0.34 * f;
      P.ry = -0.5 * f;
      P.lx = P.wx = -1.2 * f;
      P.mo = 0.6 * f;
    },
  ],
  croak: [
    4.4,
    (P, u, t) => {
      const k = bump(u, 0, 0.12, 0.88, 1),
        q = Math.max(0, Math.sin(t * 5.2)) ** 2 * k;
      sit(P, 0, k);
      P.rx += 0.16 * k;
      P.lx = P.wx = -0.5 * k;
      P.sq = 1 - 0.05 * k + 0.09 * q;
      P.hx = -0.12 * q;
      P.eye = 1 - 0.85 * q;
      P.mo = q;
    },
  ],
  leapfrog: [
    1.7,
    (P, u) => {
      P.sq = 1 - 0.18 * bump(u, 0, 0.16, 0.2, 0.26);
      leap(P, (u - 0.12) / 0.7, 0.85);
      const f = bump(u, 0.26, 0.36, 0.55, 0.7);
      P.lx = P.wx = -2.4 * f;
      P.lz = -0.22 - 0.75 * f;
      P.wz = 0.22 + 0.75 * f;
      P.f0 = P.f1 = -0.22 * f;
    },
  ],
  waddle: [
    4,
    (P, u, t) => {
      const k = bump(u, 0, 0.1, 0.9, 1),
        w = Math.sin(t * 7);
      P.rz = w * 0.15 * k;
      P.hz = -w * 0.08 * k;
      P.u0 = Math.max(0, w) * 0.1 * k;
      P.u1 = Math.max(0, -w) * 0.1 * k;
      P.lz = -0.22 - 0.5 * k;
      P.wz = 0.22 + 0.5 * k;
      P.ry = Math.sin(t * 0.9) * 0.4 * k;
    },
  ],
  flap: [
    2.4,
    (P, u, t) => {
      const k = bump(u, 0.05, 0.18, 0.7, 0.9);
      P.lz = -0.22 - (1.15 + Math.sin(t * 26) * 0.5) * k;
      P.wz = 0.22 + (1.15 + Math.sin(t * 26) * 0.5) * k;
      P.y = 0.1 * k + Math.sin(t * 13) * 0.025 * k;
      P.hx = -0.16 * k;
      P.sq = 1 + 0.05 * k;
      P.mo = 0.7 * k;
    },
  ],
};
const OWN = {
    cow: ["chew", "chew", "yawn"],
    cat: ["groom", "groom", "stretch"],
    bird: ["peck", "peck", "flap"],
    dog: ["wag", "wag", "sit"],
    bunny: ["binky", "groom", "binky"],
    frog: ["croak", "leapfrog", "croak"],
    penguin: ["waddle", "flap", "waddle"],
    fox: ["groom", "wag", "look"],
  },
  ALL = ["look", "look", "sit", "sit", "scratch", "stretch", "yawn", "tap", "hop"];
/* a jump with weight: u runs 0 to 1 over crouch, flight and landing */
function leap(P, u, h) {
  if (u <= 0 || u >= 1) return;
  const f = (u - 0.22) / 0.5,
    air = f > 0 && f < 1;
  P.y += air ? 4 * f * (1 - f) * h : 0;
  P.sq = air
    ? 1 + 0.09 * Math.sin(f * PI)
    : 1 - 0.13 * (u < 0.22 ? Math.sin((u / 0.22) * PI) : Math.sin(((u - 0.72) / 0.28) * PI));
  if (air) P.u0 = P.u1 = 0.05 * Math.sin(f * PI);
}
function pastime(P, a, dt) {
  a.actT = (a.actT ?? 0) + dt;
  const now = a.act && ACT[a.act];
  if (!now || a.actT > now[0] + a.gap) {
    const L = [...ALL, ...(OWN[a.k] || []), ...(OWN[a.k] || [])].filter((n) => n != a.act);
    a.act = L[Math.floor(R() * L.length)];
    a.actT = 0;
    a.gap = 0.5 + R() * 1.6;
    return;
  }
  const u = a.actT / now[0];
  if (u < 1) now[1](P, u, a.actT, a);
}
/* a talking mouth: words, and a breath between them */
const chat = (t) => Math.max(0, Math.sin(t * 13) * 0.5 + Math.sin(t * 7.3) * 0.35 + 0.12);
/* round the fire: somebody talks, the rest listen, warm up, toast something or laugh */
function fireside(P, a) {
  const L = A.filter((q) => q.meet && q.st == "talk"),
    i = L.indexOf(a),
    turnN = Math.floor(time / 5),
    who = L[turnN % Math.max(1, L.length)],
    t = time + a.ph,
    u = (time / 5) % 1;
  sit(P, a.seat?.[2] || 0);
  P.hx = -0.04;
  if (who == a && L.length > 1) {
    const w = Math.sin(t * 4.1);
    P.wx = -1.25 + w * 0.5;
    P.wz = 0.5 + Math.sin(t * 2.7) * 0.25;
    P.lx = -0.7 - w * 0.35;
    P.lz = -0.45;
    P.hx = Math.sin(t * 5.2) * 0.07;
    P.hz = Math.sin(t * 2.3) * 0.1;
    P.hy = Math.sin(t * 1.1) * 0.45;
    P.rz = Math.sin(t * 2.05) * 0.03;
    P.mo = chat(t);
    return;
  }
  if (who && who != a) {
    const p = a.r.position,
      q = who.r.position;
    let d = Math.atan2(q.x - p.x, q.z - p.z) - a.r.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    P.hy = Math.max(-0.8, Math.min(0.8, d * 0.7));
  }
  const m = (i + turnN) % 3;
  if (a.stick) {
    P.wx = -1.18 + Math.sin(t * 0.9) * 0.05;
    P.wz = 0.02;
    P.lx = -0.25;
    P.hx += 0.06;
  } else if (m == 0) {
    /* warm hands */
    P.lx = P.wx = -1.3 + Math.sin(t * 7) * 0.05;
    P.lz = 0.05;
    P.wz = -0.05;
  } else {
    P.lx = P.wx = -0.45;
    P.u0 += Math.max(0, Math.sin(t * 2.6)) * 0.07;
    P.u1 += Math.max(0, -Math.sin(t * 2.6)) * 0.07;
    if (m == 1) P.hx += Math.max(0, Math.sin(t * 4)) * 0.12 * bump(u, 0.1, 0.2, 0.4, 0.5);
  }
  /* everybody laughs at the end of a story */
  const ha = bump(u, 0.8, 0.85, 0.95, 1);
  if (ha > 0.01 && L.length > 1) {
    P.y += Math.abs(Math.sin(t * 11)) * 0.045 * ha;
    P.hx -= 0.2 * ha;
    P.eye = 1 - 0.9 * ha;
    P.mo = 0.9 * ha;
  }
}
function pose(a, dt) {
  const t = time + a.ph,
    P = REST();
  let q = 11;
  P.sq = 1 + Math.sin(t * 2.1) * 0.012;
  if (a.wk) {
    const f = 5.2 + (a.wv || 2.5) * 1.55,
      w = Math.sin(time * f + a.ph);
    q = 26;
    P.y = Math.abs(Math.cos(time * f + a.ph)) * 0.1;
    P.rz = w * 0.075;
    P.rx = 0.05 + (a.wv || 2.5) * 0.012;
    P.hz = -w * 0.05;
    P.f0 = w * 0.22;
    P.f1 = -w * 0.22;
    P.u0 = Math.max(0, Math.cos(time * f + a.ph)) * 0.13;
    P.u1 = Math.max(0, -Math.cos(time * f + a.ph)) * 0.13;
    P.lx = -w * 0.7;
    P.wx = w * 0.7;
  } else if (a.st == "talk") fireside(P, a);
  else if (a.st == "think" || a.st == "idle") pastime(P, a, dt);
  else if (a.st == "boss") {
    /* reads the list, then points at who does what */
    const u = (t * 0.16) % 1,
      k = bump(u, 0.45, 0.52, 0.86, 0.94);
    P.lx = -1.2;
    P.lz = -0.05;
    P.hx = 0.2 * (1 - k);
    P.hy = -0.22 * (1 - k) + Math.sin(t * 1.7) * 0.5 * k;
    P.ry = P.hy * 0.25;
    P.wx = -1.5 * k + Math.sin(t * 8) * 0.12 * k;
    P.wz = 0.22 + 0.2 * k;
    P.mo = chat(t) * k;
    P.u1 = Math.max(0, Math.sin(t * 7)) * 0.07 * (1 - k);
  }
  if (a.cr) {
    P.lx = P.wx = -PI * 0.93;
    P.lz = -0.95;
    P.wz = 0.95;
    P.sq *= 0.985;
  }
  if (a.hmr) {
    /* slow lift, quick hit, short rest */
    const u = (t * 1.55) % 1,
      up = u < 0.55 ? ez(u / 0.55) : u < 0.66 ? 1 - (u - 0.55) / 0.11 : 0,
      hit = u >= 0.66 ? Math.exp(-(u - 0.66) * 16) : 0;
    q = 40;
    /* never so far back that the hammer meets an ear */
    P.wx = -0.5 - 1.05 * up;
    a.hm.rotation.y = 0.5 * up;
    P.wz = 0.3 + 0.62 * up;
    P.lx = -0.85;
    P.lz = -0.1;
    P.rx = 0.1 - 0.13 * up + 0.06 * hit;
    P.ry = -0.16 * up;
    P.hx = 0.12 + 0.07 * hit;
    P.sq = 1 + 0.03 * up - 0.05 * hit;
  }
  if (a.jp == 1) {
    /* over here! two hops and a wave, then a breather */
    const u = (t % 3) / 3;
    q = 24;
    leap(P, u / 0.24, 0.42);
    leap(P, (u - 0.24) / 0.24, 0.42);
    P.wx = -2.75;
    P.wz = 1.1 + Math.sin(t * 11) * 0.27;
    P.lx = u < 0.48 ? -1.4 : -0.1;
    P.lz = u < 0.48 ? -0.7 : -0.35;
    P.mo = 0.25 + 0.6 * Math.max(0, Math.sin(t * 8));
    P.hz = Math.sin(t * 2.1) * 0.09;
    P.hx = -0.1;
  }
  if (a.jp == 2) {
    /* hooray */
    q = 24;
    leap(P, (t * 1.35) % 1, 0.62);
    P.lx = P.wx = -2.8 + Math.sin(t * 15) * 0.2;
    P.lz = -0.95;
    P.wz = 0.95;
    P.hx = -0.15;
    P.eye = (t * 0.675) % 1 < 0.5 ? 0.1 : 1;
    P.mo = 0.8;
  }
  const C = (a.c ??= REST()),
    k = 1 - Math.exp(-dt * q);
  for (const n in P) C[n] += (P[n] - C[n]) * k;
  C.mo += (P.mo - C.mo) * (1 - Math.exp(-dt * 24));
  a.b.position.y = C.y;
  a.b.rotation.set(C.rx, C.ry, C.rz);
  a.b.scale.set(1 / Math.sqrt(C.sq), C.sq, 1 / Math.sqrt(C.sq));
  /* the head turns at the neck, not at the feet */
  const n = NECK[a.k] ?? 0.96;
  a.h.rotation.set(C.hx, C.hy, C.hz, "YXZ");
  v3.set(0, n, 0).applyEuler(a.h.rotation);
  a.h.position.set(-v3.x, n - v3.y + C.hd, -v3.z);
  a.al.rotation.set(C.lx, 0, C.lz);
  a.ar.rotation.set(C.wx, 0, C.wz);
  a.f.forEach((f, i) => {
    f.position.z = (a.f.z ??= f.position.z) + (i ? C.f1 : C.f0);
    f.position.y = (a.f.y ??= f.position.y) + (i ? C.u1 : C.u0);
    f.rotation.x = C.ft;
  });
  a.tl.rotation.y =
    Math.sin(t * (a.k == "bird" ? 5 : 2.2)) * (a.k == "bird" ? 0.16 : 0.45) * C.tail;
  a.eg.scale.y = Math.min(C.eye, (time * 0.31 + a.ph) % 1 < 0.035 ? 0.12 : 1);
  /* dogs always have their mouth a little open */
  const mo = Math.max(C.mo, a.k == "dog" ? 0.2 : 0),
    wide = mo < 0.12 ? 0 : mo < 0.4 ? 1 : mo < 0.75 ? 2 : 3;
  a.mo.forEach((g, i) => (g.visible = i == wide));
  a.hm.visible = !!a.hmr;
  if (a.clip) a.clip.visible = a.st == "boss";
  if (a.stk) a.stk.visible = a.st == "talk" && !!a.stick;
}
const v3 = V(0, 0, 0);
/* camera */
let sx = 0,
  sy = 0.05,
  yaw = PI / 4,
  yT = yaw;
/* the zoom that shows every island in a window of this shape, leaving room for the bars */
const wide = () =>
  Math.max(
    (FAR.t - FAR.d) * 1.22,
    ((FAR.r - FAR.l) * 1.06 * W.clientHeight) / Math.max(1, W.clientWidth),
  );
let zoom = wide(),
  zT = zoom,
  atWhole = true;
const tg = MID.clone(),
  pT = tg.clone(),
  within = () => {
    const far = REACH * (ED.on ? 1.6 : 1);
    pT.x = Math.max(MID.x - far, Math.min(MID.x + far, pT.x));
    pT.z = Math.max(MID.z - far, Math.min(MID.z + far, pT.z));
  },
  /* zooming out drifts back to the middle, so the farm is never lost off screen */
  drift = (from) => {
    if (zT < from) return;
    const k = Math.min(1, (zT - from) / (wide() * 0.4));
    pT.x += (MID.x - pT.x) * k;
    pT.z += (MID.z - pT.z) * k;
  };
function size() {
  const dots = W.clientWidth * W.clientHeight,
    most = Math.sqrt(4.6e6 / Math.max(1, dots));
  ren.setPixelRatio(Math.max(0.75, Math.min(sharp, most)));
  ren.setSize(W.clientWidth, W.clientHeight, false);
  if (atWhole && !home) zT = wide();
}
new ResizeObserver(() => {
  size();
  reach();
}).observe(W);
size();
function camera() {
  const a = W.clientWidth / W.clientHeight,
    h = zoom / 2;
  const X = sx * zoom * a,
    Y = sy * zoom;
  cam.left = -h * a - X;
  cam.right = h * a - X;
  cam.top = h - Y;
  cam.bottom = -h - Y;
  const pt = 0.62;
  cam.position.set(
    tg.x + Math.sin(yaw) * Math.cos(pt) * 90,
    tg.y + Math.sin(pt) * 90,
    tg.z + Math.cos(yaw) * Math.cos(pt) * 90,
  );
  cam.lookAt(tg);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  shine();
}
const move = (dx, dy) => {
  ret = null;
  atWhole = false;
  if (fol) {
    fol = null;
    card();
  }
  const u = zoom / W.clientHeight,
    s = Math.sin(yT),
    c = Math.cos(yT),
    f = (dy * u) / Math.sin(0.62);
  pT.x -= c * dx * u + s * f;
  pT.z -= -s * dx * u + c * f;
  within();
};
const zm = (k) => {
    atWhole = false;
    zT = Math.max(7, Math.min(wide() * 1.35, zT * k));
  },
  pts = new Map();
let mvd = 0,
  pd = 0;
const ray = new T.Raycaster(),
  mp = new T.Vector2();
/* the grass counts too, so a whole island is one big button */
const ground = () => {
  const { origin: o, direction: d } = ray.ray;
  for (const k in I) {
    const q = I[k],
      s = HOMES[k] || S[PJ.indexOf(k)],
      t = (q.y + 0.15 - o.y) / d.y;
    if (
      s &&
      !s.off &&
      Math.hypot(o.x + d.x * t - q.x, o.z + d.z * t - q.z) <
        rad(q, Math.atan2(o.z + d.z * t - q.z, o.x + d.x * t - q.x))
    )
      return s;
  }
  return null;
};
const pick = (ev) => {
  const r = cv.getBoundingClientRect();
  mp.set(((ev.clientX - r.left) / r.width) * 2 - 1, (-(ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mp, cam);
  if (home && !home.isP) {
    const h = ray.intersectObjects(home.in.filter((a) => a.r.visible).map((a) => a.hit))[0];
    if (h) return h.object.userData.z;
  }
  const sg = [...Object.values(HOMES), ...S].find((q) => {
    if (q == home || q.off || q.lab.e.style.display == "none") return;
    const b = q.lab.e.firstChild.getBoundingClientRect();
    return (
      ev.clientX > b.left && ev.clientX < b.right && ev.clientY > b.top && ev.clientY < b.bottom
    );
  });
  if (sg) return sg;
  const h =
    ray.intersectObjects(A.filter((a) => a.r.visible).map((a) => a.hit))[0] ||
    ray.intersectObjects(
      [...Object.values(HOMES), ...S.filter((s) => !s.off)].map((q) => q.hit),
    )[0];
  const to = h ? h.object.userData.a || h.object.userData.h : ground();
  return to == home ? null : to;
};
let hov = null;
cv.onpointerdown = (ev) => {
  cv.setPointerCapture(ev.pointerId);
  menu(null);
  if (!pts.size && ED.down(ev)) return;
  pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
  mvd = 0;
  pd = 0;
  cv.classList.add("drag");
};
cv.onpointermove = (ev) => {
  if (ED.move(ev)) return;
  const p = pts.get(ev.pointerId);
  if (!p) {
    if (ED.on) return;
    hov = pick(ev);
    cv.style.cursor = hov ? "pointer" : "";
    return;
  }
  const dx = ev.clientX - p[0],
    dy = ev.clientY - p[1];
  mvd += Math.abs(dx) + Math.abs(dy);
  p[0] = ev.clientX;
  p[1] = ev.clientY;
  if (pts.size == 1) move(dx, dy);
  else {
    const [a, b] = [...pts.values()],
      d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pd) zm(pd / d);
    pd = d;
  }
};
cv.onpointerup = cv.onpointercancel = (ev) => {
  if (ED.up()) return;
  if (!ED.on && mvd < 6 && ev.type == "pointerup") {
    const a = pick(ev);
    if (a) {
      if (a.isP) openP(a);
      else if (a.ext) enter(a);
      else if (a.H) {
        openRow(a.id);
      } else if (home) goTo(a);
      else {
        swap(a.id);
        choose(a);
      }
    } else if (!home && (hl || fam || sel)) {
      hl = fam = fol = sel = null;
      light();
      card();
    }
  }
  pts.delete(ev.pointerId);
  pd = 0;
  cv.classList.remove("drag");
};
const wpx = (ev, d) => d * (ev.deltaMode == 1 ? 33 : ev.deltaMode == 2 ? 400 : 1);
W.addEventListener(
  "wheel",
  (ev) => {
    const D = ev.target.closest("#hp") || $("dk");
    if (ev.target.closest("#card,#menu")) return;
    ev.preventDefault();
    if (ev.target.closest("#dk,#hp") && D.scrollWidth > D.clientWidth && !ev.ctrlKey) {
      D.scrollLeft += wpx(ev, Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY);
      return;
    }
    const z0 = zT;
    zm(Math.exp(Math.max(-240, Math.min(240, wpx(ev, ev.deltaY))) * (ev.ctrlKey ? 0.008 : 0.0016)));
    if (home && zT > z0) drift(30);
    if (home || fol) return;
    ret = null;
    const b = cv.getBoundingClientRect(),
      d = z0 - zT,
      X = ((((ev.clientX - b.left) / b.width - 0.5 - sx) * b.width) / b.height) * d,
      Y = ((0.5 - (ev.clientY - b.top) / b.height - sy) * d) / Math.sin(0.62),
      s = Math.sin(yT),
      c = Math.cos(yT);
    pT.x += c * X - s * Y;
    pT.z += -s * X - c * Y;
    if (d < 0) drift(wide() * 0.75);
    within();
  },
  { passive: false },
);
cv.onkeydown = (ev) => {
  const m = {
    ArrowLeft: [60, 0],
    ArrowRight: [-60, 0],
    ArrowUp: [0, 60],
    ArrowDown: [0, -60],
  }[ev.key];
  if (m) {
    ev.preventDefault();
    move(...m);
  }
};
$("zi").onclick = () => zm(0.78);
$("zo").onclick = () => zm(1.28);
$("ro").onclick = () => (yT += PI / 2);
const tog = (b, f) =>
  (b.onclick = () => {
    const v = b.getAttribute("aria-pressed") != "true";
    b.setAttribute("aria-pressed", v);
    f(v);
  });
tog($("bm"), (v) => {
  meet = v;
  if (v) seats();
  hl = null;
  light();
  if (v) {
    sel = null;
    fol = null;
    pT.set(FW[0] - 1, I.hub.y + 2, FW[1] - 1);
    zT = Math.min(zT, 24);
  } else whole();
  setTimeout(card, 50);
});
tog($("bn"), (v) => {
  nT = v ? 1 : 0;
  W.classList.toggle("night", v);
  if (fr) keep.drop("picture");
  try {
    localStorage.night = v ? 1 : "";
  } catch {}
});
try {
  if (localStorage.night) {
    $("bn").click();
    night = 1;
  }
} catch {}
const WD2 = {
  work: "Building",
  boss: "Running the crew",
  need: "Needs you",
  think: "Waiting",
  talk: "At the campfire",
  walk: "On the way",
};
let cst = "";
const crew = () => (hl ? [hl, ...kids(hl)] : fam ? A.filter((a) => a.k == fam) : []);
function light() {
  const c = crew();
  A.forEach((a) => {
    const on = c.includes(a);
    a.ring.visible = on;
    [a.r, a.ex].forEach(
      (g) => g && g.traverse((o) => (on ? o.layers.enable(1) : o.layers.disable(1))),
    );
  });
  dots.count = 0;
  fmS();
}

/* with a chat open next to the farm, picking someone else shows theirs instead */
const bare = (id) => id.slice(id.indexOf("/") + 1),
  swap = (id) => {
    if (LS.chat && bare(id) != LS.chat) farm.open(id);
  };
/* flying to someone remembers where you were; closing takes you back */
let ret = null;
const goTo = (a) => {
  swap(a.id);
  ret ??= back ? [back[0], back[1].clone()] : [zT, pT.clone()];
  if (home) leave(a);
  else {
    choose(a);
    fol = a;
    zT = Math.min(zT, 19);
    card();
  }
};
const head = (k) => `<img class="hd" src="./${k}.svg" alt="">`,
  proj = (i, k) => `<img class="hd pi" data-p="${esc(i || "")}" data-a="${k || ""}" alt="">`,
  /* the pictures are big strings, so they go in after the list is drawn */
  icons = () =>
    document.querySelectorAll("[data-p]").forEach((e) => {
      const u = LS.icons?.[e.dataset.p],
        to = u || (e.dataset.a ? `./${e.dataset.a}.svg` : "");
      e.classList.toggle("pi", !!u);
      e.hidden = !to;
      if (to && e.getAttribute("src") != to) e.src = to;
    }),
  put = (e, h) => {
    if (e.h1 != h) {
      e.h1 = h;
      e.innerHTML = h;
    }
  };
let fam = null,
  fol = null;
$("fs").innerHTML = KS.map(
  (k) => `<button class="${k}" data-k="${k}" aria-pressed="false">${head(k)}</button>`,
).join("");
/* while you are inside a place, the projects line up next to the animals */
function hops() {
  put(
    $("hp"),
    home
      ? S.filter((s) => !s.off)
          .map(
            (s) =>
              `<button data-s="${s.j}" aria-pressed="${s == home}" title="${esc(s.name)}" aria-label="Go to ${esc(s.name)}">${proj(s.icon)}</button>`,
          )
          .join("")
      : "",
  );
  icons();
}
$("hp").onclick = (ev) => {
  const b = ev.target.closest("button"),
    s = b && S[b.dataset.s];
  if (!s) return;
  if (s == home) leave();
  else openP(s);
};
/* how far the corner buttons reach in, plus half a name */
let edges = [330, 560];
const reach = () => {
  edges = [$("tl").offsetWidth + 90, $("tr").offsetWidth + 80];
  W.style.setProperty("--tr", $("tr").offsetWidth + "px");
};
function bars() {
  reach();
  $("bm").hidden = !!home || (!meet && !A.some((a) => !a.par && !a.out));
  $("fs")
    .querySelectorAll("button")
    .forEach((b) => {
      const M = LS.machines.filter((m) => m.kind == b.dataset.k),
        c = A.filter((a) => a.k == b.dataset.k && !a.out).length,
        t = home
          ? home.k == b.dataset.k
            ? "Back to the farm"
            : `Go to the ${ANIMALS[b.dataset.k].home}`
          : M.length
            ? `Show only the ${ANIMALS[b.dataset.k].many} (${M.map((m) => m.name).join(" and ")}, ${c} working)`
            : `No ${ANIMALS[b.dataset.k].many} connected yet`;
      b.disabled = !M.length && !home;
      if (b.title != t) {
        b.title = t;
        b.setAttribute("aria-label", t);
      }
    });
  hops();
  const on = LS.machines.filter((m) => m.ok),
    off = LS.machines.filter((m) => !m.ok),
    L = $("lv"),
    own = off.some((m) => m.name == LS.me),
    t =
      [
        on.length ? on.map((m) => m.name).join(", ") + " live" : "",
        own ? "open T3 to see your agents" : "",
        ...off
          .filter((m) => m.name != LS.me)
          .map(
            (m) =>
              m.name +
              " offline" +
              (m.seen
                ? " since " +
                  new Date(m.seen).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })
                : ""),
          ),
      ]
        .filter((q) => q && !LS.old)
        .join(", ") || "Connecting",
    T = t[0].toUpperCase() + t.slice(1);
  L.className = LS.old ? "" : own || (!on.length && off.length) ? "off" : "";
  if (L.lastChild.textContent != T) L.lastChild.textContent = L.title = T;
  dock();
}
/* one card per headman, the ones who need you first, then a card for each home with someone asleep */
function dock() {
  const L = A.filter((a) => bossOf(a) == a && !a.out).sort(
    (a, b) => (b.hs == "need") - (a.hs == "need") || a.t0 - b.t0,
  );
  put(
    $("dk"),
    L.map((a) => {
      const c = kids(a).length;
      return `<button class="st ${a.k} ${a.hs}" data-id="${esc(a.id)}"${sel == a || bare(a.id) == LS.chat ? ' aria-current="true"' : ""} title="${esc(a.n)}">${head(a.k)}${a.hs == "need" ? "<em>!</em>" : c ? `<em>+${c}</em>` : ""}<b>${esc(a.n)}</b><span>${esc(a.hs == "need" ? "Needs you" : a.hs == "think" ? "Waiting" : busy(a).replace("Working for", "Working"))}</span></button>`;
    }).join("") +
      Object.values(HOMES)
        .filter((H) => H.all.length)
        .map((H) => {
          const e = H.all.filter((q) => q.st == "err").length;
          return `<button class="st rest ${H.k}" data-h="${H.k}">${head(H.k)}<em>z</em><b>${H.all.length} resting</b><span>${e ? e + (e > 1 ? " errors" : " error") : H.name}</span></button>`;
        })
        .join(""),
  );
}
$("dk").onclick = (ev) => {
  const b = ev.target.closest(".st");
  if (!b) return;
  if (b.dataset.h) return enter(HOMES[b.dataset.h]);
  const a = A.find((a) => a.id == b.dataset.id);
  if (a) goTo(a);
};
const fmS = () => {
  $("fs").classList.toggle("pick", !!fam);
  $("fs")
    .querySelectorAll("button")
    .forEach((b) => b.setAttribute("aria-pressed", b.dataset.k == fam));
};
$("fs").onclick = (ev) => {
  const b = ev.target.closest("button");
  if (!b) return;
  const H = HOMES[b.dataset.k];
  if (home && home != H) return enter(H);
  if (home) return leave();
  fam = fam == b.dataset.k ? null : b.dataset.k;
  hl = sel = null;
  light();
  card();
};
function choose(a) {
  fam = null;
  sel = a;
  hl = bossOf(a);
  light();
  card();
}
const busy = (a) => {
  const m = Math.floor((Date.now() - a.t0) / 6e4);
  return m < 1
    ? "Just started"
    : "Working for " + (m < 60 ? m + " min" : Math.floor(m / 60) + " hr");
};
const say = (a) =>
  a.st == "talk"
    ? "Taking a break at the campfire. It keeps working in T3."
    : a.st == "walk"
      ? a.out
        ? "Done for now, heading home to rest."
        : meet && a.meet
          ? "Heading to the campfire."
          : "Heading over to work."
      : a.t || busy(a) + ".";
const top1 = (k, h, p, ic) =>
    `<div class="top${ic ? " h p" : k ? " h" : ""}">${ic ? proj(ic) : k ? head(k) : ""}<h2>${esc(h)}</h2><p>${p}</p><button class="x" data-x aria-label="Close"><svg class="ic" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`,
  plural = (n, w) => `${n.toLocaleString()} ${w}${n == 1 ? "" : "s"}`;
const sheet = (on, k) => {
  $("card").hidden = !on;
  $("card").className = k || "";
  W.classList.toggle("sheet", !!on);
};
function card() {
  if (home) return;
  const a = sel;
  if (!a) {
    sheet(0);
    $("card").h1 = "";
    dock();
    return;
  }
  cst = a.st;
  const b = bossOf(a),
    kd = kids(a);
  sheet(1, a.k);
  put(
    $("card"),
    top1(a.k, a.n, `${esc(a.m)}, ${esc(PN[a.pid] || "")}`) +
      `<div class="in"><p><b>${WD2[a.st]}.</b> ${esc(say(a))}</p><p class="nt">${plural(a.steps, "step")} so far</p>` +
      (b != a
        ? `<h3>Helping</h3>` + live(b)
        : kd.length
          ? `<h3>${plural(kd.length, "helper")}</h3>` +
            kd
              .slice(0, 8)
              .map((q) => live(q))
              .join("") +
            (kd.length > 8 ? `<p class="nt">and ${kd.length - 8} more</p>` : "")
          : "") +
      `<div class="bt">${chatBt(a.id)}<button class="al" data-f>${fol == a ? "Unfollow" : "Follow"}</button>${a.hs == "work" || a.hs == "boss" || a.hs == "think" ? `<button class="al" data-stop="${esc(a.id)}">Stop</button>` : ""}</div></div>`,
  );
  dock();
}
const chatBt = (id) =>
    bare(id) == LS.chat
      ? `<button class="go" data-full>Full chat</button><button class="al" data-shut>Close chat</button>`
      : `<button class="go" data-o="${esc(id)}">Open chat</button>`,
  /* one button per computer that has the project */
  chips = (p) =>
    `<div class="chips">${p.at
      .map(
        (m) =>
          `<button class="${m.kind}" data-n="${esc(m.id)}"${m.ok ? "" : " disabled"} title="${esc(m.ok ? "New chat on " + m.machine : m.machine + " is offline")}">${head(m.kind)}${esc(m.machine)}</button>`,
      )
      .join("")}</div>`;
const row = (i, k, n, s, x, cl, o, end) =>
    `<button class="rw ${cl || ""}" data-i="${esc(i)}"${x ? ' aria-expanded="false"' : ""}>${k}<b>${esc(n)}</b><span>${s}</span>${x ? `<em hidden>${esc(x)}</em>` : ""}</button>${o ? `<div class="ox" hidden><div class="bt">${chatBt(o)}${end ? `<button class="al" data-done="${esc(o)}" title="Move it out of the way">Done</button>` : ""}<button class="al" data-arch="${esc(o)}">Archive</button></div></div>` : ""}`,
  mark = (c, w) => `<i style="--k:${c}">${w}</i>`;
const live = (a, sub, pr) =>
  row(
    "a" + a.id,
    pr ? proj(a.ic, a.k) : head(a.k),
    a.n,
    `${mark(a.hs == "need" ? "#a35200" : "#0a6e3a", WD2[a.st])}${a.hs == "work" && a.now ? ", " + esc(a.now.toLowerCase()) : !sub && kids(a).length ? ", " + plural(kids(a).length, "helper") : ""}`,
    0,
    sub ? "sub" : "",
  );
const when = (q) =>
    q.st == "limit"
      ? "until " + new Date(q.until).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      : ago(q.since),
  rest1 = (q, pr) =>
    row(
      "z" + q.id,
      pr ? proj(q.icon, q.kind) : head(q.kind),
      q.name,
      `${mark(ST[q.st][0], ST[q.st][1])} ${when(q)}`,
      `${q.note} ${plural(q.steps, "step")}${pr ? ` in ${PN[q.project]}` : ""} on ${q.machine}.`,
      "",
      q.id,
      q.st == "done" || q.st == "err",
    );
let back = null;
function feed(s) {
  if (home != s || !$("pn")) return;
  const n = s.rp || s.wait || s.hold ? s.n : s.tn;
  $("pn").textContent = s.rp
    ? "Replaying the build"
    : s.wait
      ? "Build finished!"
      : s.hold
        ? "Finished. New work starts the next one."
        : `${plural(s.max - s.tn, "more piece")} until ${s.ts ? "the next" : "the first"} gold star`;
  const g = $("pb");
  g.style.width = (n / s.max) * 100 + "%";
  g.className = n ? "" : "z";
  $("rp").disabled = !!s.rp || !(s.tn || s.ts);
  put(
    $("fd"),
    s.log.map((l) => `<li>${esc(l.w)}<small>${ago(l.t)}, ${esc(l.n)}</small></li>`).join("") ||
      '<li class="nt">Nothing yet</li>',
  );
}
/* the list for a project or a home; redrawn when T3 changes, keeping your place */
let ph = "",
  pickB = false;
function panel(fresh) {
  const s = home;
  if (!s) return;
  let h;
  const pr = s.isP && LS.projects.find((p) => p.id == s.pid);
  if (s.isP && pickB) {
    h =
      top1("", s.name, "Pick what gets built here", s.icon) +
      `<div class="in"><div class="tiles">${Object.keys(TYPES)
        .filter((t) => t != BIG || MAP.projects[s.pid]?.loose)
        .sort((a, b) => (b == BIG) - (a == BIG))
        .map(
          (t) =>
            `<button data-b="${t}" aria-pressed="${t == s.type}"><img src="./pics/${t}.webp" alt="">${TYPES[t].name}</button>`,
        )
        .join("")}</div></div>`;
  } else if (s.isP) {
    const w = A.filter((a) => a.p == s.j && !a.out),
      bs = w.filter((a) => bossOf(a) == a),
      z = LS.agents
        .filter((q) => q.project == s.pid && !q.parent && ST[q.st] && !w.some((a) => a.id == q.id))
        .sort((a, b) => b.since - a.since);
    h =
      top1(
        "",
        s.name,
        `${plural(s.steps, "step")}${s.ts ? `, ${plural(s.ts, "gold star")}` : ""}`,
        s.icon,
      ) +
      `<div class="in"><h3>New chat with</h3>${pr ? chips(pr) : ""}<h3>Building</h3><div class="pg"><i id="pb"></i></div><p id="pn"></p><div class="bt" style="margin:10px 0 0"><button class="al" id="rp">Replay</button><button class="al" data-cb>Change building</button></div><h3>Working on it</h3>` +
      (bs.flatMap((a) => [live(a), ...kids(a).map((q) => live(q, 1))]).join("") ||
        '<p class="nt">Nobody right now.</p>') +
      (z.length
        ? "<h3>Resting</h3>" +
          z
            .slice(0, 40)
            .map((q) => rest1(q))
            .join("")
        : "") +
      '<h3>Latest news</h3><ul id="fd"></ul></div>';
  } else {
    const on = LS.machines.some((m) => m.kind == s.k),
      out = A.filter((a) => a.k == s.k && bossOf(a) == a && !a.out);
    h =
      top1(
        s.k,
        s.name,
        on ? `${s.all.length} at home, ${out.length} out working` : "Not connected yet",
      ) +
      '<div class="in">' +
      (on
        ? '<div class="bt" style="margin:0 0 18px"><button class="go" data-nw>New chat</button></div><h3>Resting</h3>' +
          (s.all
            .slice(0, 60)
            .map((q) => rest1(q, 1))
            .join("") || '<p class="nt">Everyone is out working.</p>') +
          "<h3>Out working</h3>" +
          (out.map((a) => live(a, 0, 1)).join("") || '<p class="nt">Nobody right now.</p>')
        : `<p>${LS.homes?.[s.k] ? `${esc(LS.homes[s.k].join(" and "))} ${LS.homes[s.k].length > 1 ? "live" : "lives"} here. Agents move in once that computer is connected.` : `The ${ANIMALS[s.k].many} move in once their computer is connected.`}</p><div class="bt"><button class="go" data-c>Connect a computer</button></div>`) +
      "</div>";
  }
  if (!fresh && h == ph) return s.isP && !pickB && feed(s);
  ph = h;
  const C = $("card"),
    y = C.querySelector(".in")?.scrollTop || 0,
    ex = fresh ? null : C.querySelector(".rw[aria-expanded=true]")?.dataset.i;
  sheet(1, s.isP ? "" : s.k);
  C.h1 = "";
  C.innerHTML = h;
  icons();
  C.querySelector(".in").scrollTop = fresh ? 0 : y;
  if (ex) {
    const b = [...C.querySelectorAll(".rw")].find((b) => b.dataset.i == ex);
    if (b) flip(b, true);
  }
  if (s.isP && !pickB) {
    $("rp").onclick = () => {
      const to = s.tn >= 5 || !s.ts ? s.tn : s.max;
      if (!to || s.rp || s.wait) return;
      s.rp = { to, a: 0 };
      s.n = 0;
      feed(s);
    };
    feed(s);
  }
}
function openP(s) {
  pickB = false;
  if (!back) back = [zT, pT.clone()];
  fol = sel = null;
  if (home) home.t = 0;
  home = s;
  s.t = 1;
  hl = fam = null;
  light();
  hov = null;
  const q = I[PJ[s.j]];
  pT.set(q.x, q.y + 2.6, q.z);
  zT = innerWidth < 600 ? 27 : 22;
  bars();
  panel(true);
}
function enter(H) {
  if (!back) back = [zT, pT.clone()];
  fol = sel = null;
  fam = null;
  if (home) home.t = 0;
  home = H;
  H.t = 1;
  hl = null;
  light();
  hov = null;
  pT.set(H.x, H.y + H.vy, H.z);
  zT = H.zm * (innerWidth < 600 ? 1.35 : 1.12);
  bars();
  panel(true);
}
function leave(a) {
  if (!home) return;
  home.t = 0;
  home = null;
  if (a) {
    sel = a;
    hl = bossOf(a);
    light();
    zT = 19;
    fol = a;
  } else {
    zT = back[0];
    pT.copy(back[1]);
  }
  back = null;
  $("card").h1 = "";
  card();
  bars();
}
function flip(b, on) {
  b.setAttribute("aria-expanded", on);
  b.querySelector("em").hidden = !on;
  const o = b.nextElementSibling;
  if (o?.className == "ox") o.hidden = !on;
}
function openRow(id) {
  let hit = null;
  $("card")
    .querySelectorAll(".rw[aria-expanded]")
    .forEach((b) => {
      const on = b.dataset.i == "z" + id && b.getAttribute("aria-expanded") != "true";
      flip(b, on);
      if (on) {
        hit = b;
        b.scrollIntoView({ block: "nearest" });
      }
    });
  if (hit) swap(id);
  const a = Z.find((a) => a.id == id && a.H == home);
  hov = (hit && a) || null;
  /* fly to the one you picked; someone who is only on the list leaves the view alone */
  if (!a) return;
  if (hit) {
    a.r.getWorldPosition(pT);
    pT.y += 0.7;
    zT = innerWidth < 600 ? 9.5 : 8;
  } else {
    pT.set(home.x, home.y + home.vy, home.z);
    zT = home.zm * (innerWidth < 600 ? 1.35 : 1.12);
  }
}
const openChat = (b) => farm.open(b.dataset.o);
const clear = () => {
    if (home) leave();
    else {
      if (ret) {
        zT = ret[0];
        pT.copy(ret[1]);
      }
      ret = null;
      hl = fam = fol = sel = null;
      light();
      card();
    }
  },
  whole = () => {
    ret = null;
    if (home) leave();
    hl = fam = fol = sel = null;
    light();
    card();
    zT = wide();
    atWhole = true;
    pT.copy(MID);
    yT = Math.round((yT - PI / 4) / (PI * 2)) * PI * 2 + PI / 4;
  };
$("wh").onclick = whole;
$("card").onclick = (ev) => {
  const q = (s) => ev.target.closest(s),
    oc = q("[data-o]");
  if (q("[data-x]")) {
    if (!pickB) return clear();
    pickB = false;
    return panel(true);
  }
  if (oc) return openChat(oc);
  const id1 = (k) => q(`[data-${k}]`)?.dataset[k];
  if (id1("n")) return farm.start(id1("n"));
  if (id1("stop")) return farm.stop(id1("stop"));
  if (id1("done")) return farm.settle(id1("done"));
  if (id1("arch")) return farm.archive(id1("arch"));
  if (q("[data-full]")) return farm.fullChat();
  if (q("[data-shut]")) return farm.closeChat();
  if (q("[data-nw]")) return menu("nw");
  if (q("[data-cb]")) {
    pickB = true;
    return panel(true);
  }
  if (id1("b")) {
    pickB = false;
    if (id1("b") == home.type) return panel(true);
    MAP.projects[home.pid].type = id1("b");
    return saveMap();
  }
  if (q("[data-c]")) return farm.connect();
  if (q("[data-f]")) {
    fol = fol ? null : sel;
    if (fol) zT = Math.min(zT, 19);
    return card();
  }
  const b = q(".rw");
  if (!b) return;
  const i = b.dataset.i,
    id = i.slice(1);
  if (i[0] == "z") return openRow(id);
  const a = A.find((a) => a.id == id);
  if (a) goTo(a);
};
addEventListener("keydown", (ev) => {
  if (ev.key != "Escape") return;
  if (ED.on) ED.cancel();
  else if (open1) menu(null);
  else if (home && pickB) {
    pickB = false;
    panel(true);
  } else clear();
});
/* the menus: start a chat, change the look */
let open1 = null,
  who1 = null;
function menu(id) {
  if (id == open1) id = null;
  open1 = id;
  $("menu").hidden = !id;
  for (const b of ["nw", "lk"]) $(b).setAttribute("aria-expanded", b == id);
  who1 = null;
  menus();
}
function menus() {
  if (!open1) return;
  $("mn").hidden = open1 != "nw";
  $("ml").hidden = open1 != "lk";
  if (open1 == "nw")
    put(
      $("mn"),
      `<h2>New chat</h2><p>${LS.projects.length ? "Pick who does it, in which project." : "Add a project in T3 first."}</p>` +
        LS.projects
          .map(
            (p) =>
              `<div class="np">${proj(p.icon, p.at[0]?.kind)}<b>${esc(p.name)}</b>${chips(p)}</div>`,
          )
          .join(""),
    );
  else {
    put(
      $("th"),
      Object.entries(THEMES)
        .map(
          ([k, t]) =>
            `<button data-t="${k}" aria-pressed="${k == THEME}"><img src="./pics/${k}.webp" alt="">${t.name}</button>`,
        )
        .join(""),
    );
    put(
      $("ww"),
      LS.machines
        .map(
          (m) =>
            `<button class="wo" data-w="${esc(m.env)}" aria-expanded="${who1 == m.env}">${head(m.kind)}${esc(m.name)}<u>Change</u></button>` +
            (who1 == m.env
              ? `<div class="zoo">${KINDS.map((k) => `<button class="${k}" data-a="${k}" aria-pressed="${k == m.kind}" title="${k[0].toUpperCase() + k.slice(1)}" aria-label="${k}">${head(k)}</button>`).join("")}</div>`
              : ""),
        )
        .join(""),
    );
  }
  icons();
}
$("nw").onclick = () => menu("nw");
$("lk").onclick = () => menu("lk");
$("menu").onclick = (ev) => {
  const q = (k) => ev.target.closest(`[data-${k}]`)?.dataset[k];
  if (q("n")) {
    farm.start(q("n"));
    menu(null);
  } else if (q("t")) {
    if (q("t") == THEME) return;
    keep.set("theme", q("t"));
    rebuild();
  } else if (q("w")) {
    who1 = who1 == q("w") ? null : q("w");
    menus();
  } else if (q("a")) {
    const m = LS.machines.find((m) => m.env == who1),
      to = q("a");
    if (!m || m.kind == to) return;
    /* the new animal takes over the old one's island */
    if (!LS.machines.some((o) => o != m && o.kind == m.kind)) {
      MAP.homes[to] ??= MAP.homes[m.kind];
      delete MAP.homes[m.kind];
    }
    farm.pick(m.env, to);
    saveMap();
  }
};
const OFF = {};
for (const k in I) {
  const l = HOMES[k]?.lab || S[PJ.indexOf(k)]?.lab;
  if (l) OFF[k] = l.off = V(0, 0, 0);
}
const BGd = new T.Color(TH.bg),
  glsl = (c) => {
    /* written as seen on screen; the shader's output gets converted once more */
    const q = new T.Color(c);
    return `vec3(${[q.r, q.g, q.b].map((x) => x.toFixed(4)).join(",")})`;
  },
  BGn = new T.Color("#232a4d"),
  v = V(0, 0, 0);
const sky = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { uN, uT, uA: { value: 1 }, uO: { value: new T.Vector2() } },
    vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 u;uniform float uN,uT,uA;uniform vec2 uO;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec3 d=mix(${glsl(TH.sky[1])},${glsl(TH.sky[0])},smoothstep(0.,.9,u.y)),n=mix(vec3(.052,.050,.150),vec3(.012,.018,.062),smoothstep(0.,1.,u.y));vec3 c=mix(d,n,uN);vec2 e=(u*vec2(uA,1.)+uO*.6)*vec2(1.5,3.4)+vec2(uT*.006,0.);float y=v(e)*.5+v(e*2.1+7.)*.3+v(e*4.3+3.)*.2;c=mix(c,mix(vec3(1.),vec3(.13,.13,.32),uN),smoothstep(.42,.8,y)*mix(.5,.34,uN));vec2 q=(u*vec2(uA,1.)+uO)*17.,i=floor(q),f=fract(q)-.5;float k=h(i);if(k>.62){vec2 o=vec2(h(i+3.),h(i+7.))*.3-.15;float s=.035+.05*h(i+11.),l=length(f-o),w=.65+.35*sin(uT*(1.+k*2.)+k*40.);c+=uN*w*(smoothstep(s,s*.35,l)*vec3(.9,.92,1.)*(.35+h(i+5.)*.6)+smoothstep(s*4.,0.,l)*.05);}gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -100;
sc.add(sky);
const SEAS = TH.sea && ocean({ T, M, G, ell, cone, memo, cvs, bake, PI, sc, uN, uT, uF, uZ, glsl }),
  WATER =
    SEAS &&
    SEAS.water(
      I,
      SEA,
      FALLW.userData.at,
      ISLT.map((g, i) => [g.position.x, g.position.z, 7 * g.scale.x, i * 2.3]),
    ),
  LIFE =
    SEAS &&
    SEAS.life(
      I,
      { l: FAR.l - 4, r: FAR.r + 4, t: -FAR.t / 0.58 + 6, b: -FAR.d / 0.58 + 3 },
      SEA,
      BRG.map((b) => [(b.A.x + b.B.x) / 2, (b.A.z + b.B.z) / 2]),
    ),
  AIR = NAT.weather(leafG);
if (WATER) sc.add(WATER.m);
if (AIR) sc.add(AIR.m);
const ED = editor({
  T,
  sc,
  I,
  W,
  cv,
  cam,
  cvs,
  flat: TH.sea ? 0.35 : 1,
  stay: [sky, WATER?.m, FALLW],
  light: (k) => (lightRoom = k),
  water: WATER?.shift,
  name: (k) => OFF[k],
  start() {
    WATER?.islets(false);
    whole();
    atWhole = false;
    zT = wide() * 1.32;
  },
  stop() {
    WATER?.islets(true);
    whole();
  },
  save(slots, mine) {
    for (const k in slots) (MAP.homes[k] || MAP.projects[PID[PJ.indexOf(k)]]).slot = slots[k];
    MAP.mine = mine;
    atWhole = true;
    saveMap();
  },
});
$("mv").onclick = () => {
  menu(null);
  ED.open();
};
$("et").onclick = ED.tidy;
$("ec").onclick = ED.cancel;
$("eo").onclick = ED.done;
const haloT = cvs(128, 128, (g, w) => {
    const q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    q.addColorStop(0, "rgba(255,214,130,1)");
    q.addColorStop(0.25, "rgba(255,186,90,.5)");
    q.addColorStop(1, "rgba(255,150,60,0)");
    g.fillStyle = q;
    g.fillRect(0, 0, w, w);
  }),
  haloM = new T.SpriteMaterial({
    map: haloT,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: 0,
  });
const halo = (p, x, y, z, s) => {
  const m = new T.Sprite(haloM);
  m.position.set(x, y, z);
  m.scale.setScalar(s);
  m.renderOrder = 7;
  p.add(m);
  return m;
};
for (let i = 0; i < BRG.length * 2; i++) HALP.push(halo(sc, 0, 0, 0, 2.6));
layB();
for (const [k, L] of Object.entries({
  cow: [[0, 3.9, 3.9, 3.4], ...[-1.7, 0.1, 1.9].map((z) => [3.8, 1.9, z, 2.4])],
  cat: [[0, 8, 1.5, 3]],
  bird: [
    [2.8, 7.9, -3.6, 3.2],
    [-4.2, 6.9, -2.8, 3],
  ],
}))
  if (HOMES[k]) L.forEach((q) => halo(HOMES[k].ext, ...q));
for (const k in HOMES) HOMES[k].halo?.forEach((q) => halo(HOMES[k].ext, ...q));
S.forEach((s) => (s.hl = (s.halo || []).map((q) => halo(...q))));
const FLY = IL.flatMap((q, j) =>
    [...Array(6)].map((_, i) => ({
      q,
      a: i * 1.05 + j,
      r: q.R * (0.35 + R() * 0.6),
      h: 0.9 + R() * 1.8,
      p: R() * 9,
    })),
  ),
  fly = new T.InstancedMesh(
    new T.SphereGeometry(0.075, 6, 5),
    new T.MeshBasicMaterial({ color: "#fff3a0" }),
    FLY.length,
  );
fly.frustumCulled = false;
fly.visible = false;
sc.add(fly);
const BF = [...Array(9)].map((_, i) => ({ q: IL[i % IL.length], p: i * 2.1 })),
  wing = new T.CircleGeometry(0.2, 10)
    .scale(1, 0.75, 1)
    .rotateX(-PI / 2)
    .translate(0.17, 0, 0),
  bf = new T.InstancedMesh(wing, new T.MeshBasicMaterial({ side: T.DoubleSide }), 18);
bf.frustumCulled = false;
BF.forEach((b, i) => {
  for (const k of [0, 1])
    bf.setColorAt(i * 2 + k, col.set(["#8fd8ff", "#ffa9cf", "#ffc14d", "#fff"][i % 4]));
});
sc.add(bf);
const dF = new T.Object3D();
dF.rotation.order = "YXZ";
function flit() {
  bf.visible = night < 0.5 && TH.butterflies;
  if (!bf.visible) return;
  BF.forEach((b, i) => {
    const t = time * 0.32 + b.p,
      k = b.q.R * b.q.c * 0.62,
      x = b.q.x + Math.sin(t * 1.3) * k,
      z = b.q.z + Math.cos(t * 0.9 + b.p) * k,
      y = b.q.y + 1.6 + Math.sin(time * 2.3 + b.p) * 0.35 + Math.sin(t * 2) * 0.5,
      h = Math.atan2(Math.cos(t * 1.3) * 1.3, -Math.sin(t * 0.9 + b.p) * 0.9),
      f = Math.sin(time * 13 + b.p) * 1.05 + 0.25,
      s = b.q.c > 0.5 ? 1 - night * 2 : 0;
    for (const e of [0, 1]) {
      dF.position.set(x, y, z);
      dF.rotation.set(0, h + (e ? PI : 0), f);
      dF.scale.set(s, s, s);
      dF.updateMatrix();
      bf.setMatrixAt(i * 2 + e, dF.matrix);
    }
  });
  bf.instanceMatrix.needsUpdate = true;
}
function nightBits() {
  flit();
  fly.visible = night > 0.05;
  if (fly.visible) {
    FLY.forEach((f, i) => {
      const a = f.a + Math.sin(time * 0.17 + f.p) * 0.8,
        k = f.r + Math.sin(time * 0.5 + f.p * 2) * 0.6;
      dm.position.set(
        f.q.x + Math.cos(a) * k,
        f.q.y + f.h + Math.sin(time * 0.9 + f.p) * 0.35,
        f.q.z + Math.sin(a) * k,
      );
      dm.scale.setScalar(
        (f.q.c > 0.5 ? 1 : 0) * night * Math.max(0, 0.55 + 0.6 * Math.sin(time * 1.8 + f.p * 3)),
      );
      dm.updateMatrix();
      fly.setMatrixAt(i, dm.matrix);
    });
    fly.instanceMatrix.needsUpdate = true;
  }
  AIR?.tick(time, tg, zoom, night);
  haloM.opacity = night * 0.62;
  uN.value = night;
  sky.material.uniforms.uA.value = W.clientWidth / W.clientHeight;
  sky.material.uniforms.uO.value.set((tg.x - tg.z) * 0.0025, -(tg.x + tg.z) * 0.0015 + 3);
  const cc = col.set("#f2ece6").lerp(col2.set("#5b659c"), night);
  for (const m of CF) m.color.copy(cc);
  CB.color.copy(cc);
}
const col2 = new T.Color();
function sim(dt) {
  time += dt;
  [...A].forEach((a) => {
    step(a, dt);
    if (!A.includes(a)) return;
    pose(a, dt);
    a.gr = Math.max(0, Math.min(1, a.gr + dt * (a.bye ? -3 : 2.2)));
    if (a.bye && !a.gr) return kill(a);
    a.r.scale.setScalar(1.36 * a.sz * Math.max(0.001, a.gr * (1 + 0.35 * Math.sin(a.gr * PI))));
    const g = groundY(a.r.position.x, a.r.position.z) + 0.17;
    a.r.position.y += (g - a.r.position.y) * Math.min(1, dt * 14);
  });
  S.forEach((s) => {
    if (s.rp) {
      s.rp.a += (dt * s.rp.to) / 6;
      s.n = Math.min(s.rp.to, Math.floor(s.rp.a));
      if (s.n >= s.rp.to) {
        s.rp = null;
        if (s.n < s.max) s.n = goal(s);
      }
      feed(s);
    }
    s.tt += dt;
    s.sync(dt);
    if (s.n >= s.max && !s.rp && !s.off && !(s.hold && s.stars == s.ts)) {
      if (!s.wait) {
        pop(s.x, s.y + 6, s.z);
        s.tt = -2.5;
        s.toast.e.firstChild.textContent = s.name + " finished!";
      }
      s.wait += dt;
      if (s.wait > 7) {
        s.wait = 0;
        s.stars = s.ts;
        s.n = goal(s);
        feed(s);
      }
    }
  });
  starsUp(dt);
  grow(Math.min(1, dt * (S.some((s) => s.rp) ? 5 : 1.6)));
  DIG.forEach((d) => {
    /* it only fits once the island has grown, and it waits for anyone in its way */
    const on = d.q.c > 0.97;
    d.car.g.visible = on;
    d.marks.forEach((m) => (m.visible = on));
    if (!on) return;
    d.car.tick(dt, (p, way, h) =>
      A.some(
        (a) =>
          !a.out &&
          [0.2, 1.3].some(
            (n) =>
              Math.hypot(a.x - p.x - Math.sin(h) * way * n, a.z - p.z - Math.cos(h) * way * n) <
              1.15,
          ),
      ),
    );
  });
  DEC.forEach((e) => {
    if (e.spin) e.spin.rotation.y = time * 1.6;
  });
  S.forEach((s) => {
    s.tick?.(dt);
    if (s.scaf) {
      const to = s.n < s.max ? 1 : 0;
      s.up = dt ? s.up + Math.max(-dt * 1.2, Math.min(dt * 1.2, to - s.up)) : to;
      s.scaf.visible = s.up > 0.01;
      s.scaf.scale.y = Math.max(0.01, s.up * s.up * (3 - 2 * s.up));
    }
    s.hl.forEach((h) => (h.visible = s.n > s.max * 0.8 || s.type == "tower"));
  });
  cp.forEach((c, i) => {
    if (c.t > 0) {
      c.t -= dt;
      c.v.y -= 11 * dt;
      c.v.multiplyScalar(1 - dt * 0.9);
      c.p.addScaledVector(c.v, dt);
      if (c.p.y < c.f) {
        c.p.y = c.f;
        c.v.set(0, 0, 0);
        c.t = Math.min(c.t, 0.5);
      }
    }
    dm.position.copy(c.p);
    dm.scale.setScalar(1.2 * Math.max(0, Math.min(1, c.t * 2.5)));
    dm.rotation.set(time * 5 + i, time * 4 + i, 0);
    dm.updateMatrix();
    conf.setMatrixAt(i, dm.matrix);
  });
  dm.rotation.set(0, 0, 0);
  conf.instanceMatrix.needsUpdate = true;
  FLM.forEach((m, i) => {
    const s = m.userData.s;
    m.scale.set(
      s * (1 + Math.sin(time * 9 + i * 2) * 0.08),
      s * (1 + Math.sin(time * 11 + i * 1.7) * 0.17),
      s * (1 + Math.cos(time * 8 + i) * 0.08),
    );
    m.rotation.z = Math.sin(time * 6 + i * 1.3) * 0.09;
  });
  SPK.forEach((m, i) => {
    const u = (time * 0.45 + i * 0.1) % 1;
    m.position.set(
      Math.sin(i * 2.4 + u * 3) * 0.35 * (0.4 + u),
      0.8 + u * 2.4,
      Math.cos(i * 1.9 + u * 2) * 0.35 * (0.4 + u),
    );
    m.scale.setScalar((1 - u) * 1.2);
  });
  FALL.forEach(([m, o, x, z], i) => {
    const u = (time * 0.07 + o) % 1;
    m.position.set(
      x + Math.sin(time * 0.9 + i * 2) * 0.7,
      9.5 * (1 - u) + 0.1,
      z + u * 4.5 + Math.cos(time * 0.8 + i) * 0.4,
    );
    /* gone just before it would sink into the grass */
    m.scale.setScalar(0.3 * Math.max(0.001, Math.min(1, (0.95 - u) * 12)));
    m.rotation.set(Math.sin(time * 1.6 + i) * 0.8, time * 0.8 + i, Math.cos(time * 1.3 + i) * 0.6);
  });
  clouds.forEach((c, i) => {
    const b = c.userData.b,
      d = Math.sin(time * 0.06 + i * 1.9) * 2.2;
    c.position.set(b[0] + d, b[1] + Math.sin(time * 0.4 + i) * 0.15, b[2] - d);
  });
  ISLT.forEach((g, i) => {
    g.position.y = g.userData.y + Math.sin(time * 0.7 + i * 1.4) * (TH.sea ? 0 : 0.25);
    g.rotation.y = i + Math.sin(time * 0.2 + i) * (TH.sea ? 0 : 0.12);
  });
  BOATS.forEach((g, i) => {
    const b = g.userData,
      a = time * 0.05 + i * 2.1;
    g.position.set(
      b.x + Math.cos(a) * 2.6,
      b.y + Math.sin(time * 1.1 + i) * 0.07,
      b.z + Math.sin(a) * 2.6,
    );
    g.rotation.set(Math.sin(time * 0.9 + i) * 0.05, -a - PI, Math.sin(time * 1.2 + i * 2) * 0.05);
  });
  uZ.value = Math.max(0, Math.min(1, (zoom - 16) / 34));
  WATER?.tick();
  LIFE?.tick(time, night);
  uT.value = time;
}
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
function draw(k) {
  ren.shadowMap.needsUpdate = fr++ % ((LITE ? 3 : 2) + QL * 2) == 0;
  $("lab").classList.toggle("far", zoom > 30);
  night += (nT - night) * k * 0.5;
  nightBits();
  sc.background.lerpColors(BGd, BGn, night);
  sun.intensity = 1.95 - 1.6 * night;
  hemi.intensity = 1.55 - 0.75 * night;
  hemi.color.set("#ffffff").lerp(col.set("#9fb0ff"), night);
  hemi.groundColor.set("#ffdcb8").lerp(col.set("#4a4f86"), night);
  sun.color.set("#fff3dc").lerp(col.set("#a9baff"), night);
  pl.intensity = night * 13 + 1.5;
  rip.forEach((m, i) => {
    const u = (time * 0.22 + i / 3) % 1;
    m.scale.setScalar(0.25 + u * 1.25);
    m.material.opacity = (1 - u) * 0.55 * (1 - night * 0.6);
  });
  glow.color.set("#5b4a54").lerp(col.set("#ffdf80"), night);
  if (fol) pT.set(fol.r.position.x, fol.r.position.y + 1.6, fol.r.position.z);
  yaw += (yT - yaw) * k;
  zoom += (zT - zoom) * k;
  tg.lerp(pT, k * 1.6 > 1 ? 1 : k * 1.6);
  const nr = W.clientWidth < 600;
  sx += ((home && !nr ? 0.185 : 0) - sx) * k;
  sy += (((home || sel) && nr ? 0.21 : nr ? 0.03 : home ? 0.03 : 0.052) - sy) * k;
  camera();
  if (sel && sel.st != cst) card();
  for (const q in HOMES) {
    const H = HOMES[q];
    H.o += (H.t - H.o) * k * 0.9;
    const o = H.o;
    H.ext.scale.setScalar(hov == H ? 1.025 : 1);
    if (H.lid) {
      H.lid.position.y = o * o * 5;
      H.lid.scale.setScalar(Math.max(0.001, 1 - o * o));
      H.lid.visible = o < 0.97;
      H.wl.forEach((w) => {
        const f = w.n[0] * Math.sin(yaw) + w.n[1] * Math.cos(yaw),
          to = f > 0.1 ? 1 - o : 1;
        w.g.scale.y += (Math.max(0.001, to) - w.g.scale.y) * Math.min(1, k * 1.5);
        w.g.visible = w.g.scale.y > 0.02;
      });
    }
    H.in.forEach((a) => {
      if (a.up) pose(a, k / 7);
      else doze(a);
    });
  }
  A.forEach((a) => {
    const p = a.r.position,
      h = a.k == "bird" ? 2.95 : 3.25;
    a.lb.prj = S[a.p];
    if (a.bub) a.bub.prj = S[a.p];
    a.lb.on =
      !a.bye &&
      (a == hov ||
        (home
          ? S[a.p] == home && !a.par
          : hl
            ? bossOf(a) == hl
            : fam
              ? a.k == fam
              : a == sel && zoom < 32));
    a.lb.pos.set(
      p.x,
      p.y +
        (a.st == "nap"
          ? 1.5
          : a.blk.visible
            ? 4.2 * a.sz + 0.2
            : a.st == "need"
              ? 4.9
              : h * a.sz + 0.1),
      p.z,
    );
    if (hl && !a.par) a.lb.pos.y = p.y - 2;
    if (a.bub) {
      a.bub.on = (a.st == "think" || a.st == "talk") && !a.lb.on;
      a.bub.pos.set(p.x, p.y + h + 0.1, p.z);
    }
    if (a.zz) {
      a.zz.on = !a.lb.on;
      a.zz.pos.set(p.x, p.y + 1.4 + Math.sin(time * 2) * 0.12, p.z);
    }
    if (a.ex) {
      a.ex.position.set(p.x, p.y + 3.5 + a.b.position.y * 1.36, p.z);
      a.ex.quaternion.copy(cam.quaternion);
    }
  });
  const w = W.clientWidth,
    h = W.clientHeight;
  S.forEach((s) => {
    const u = Math.max(0, s.tt) / 2.6;
    s.toast.on = u < 1 && (zoom < 32 || s.tt < 0 || s.wait > 0) && !hl && !fam && !s.rp;
    s.toast.prj = s;
    if (s.toast.on) {
      s.toast.pos.y =
        s.tt < 0 || s.wait > 0
          ? s.lab.pos.y + zoom * 0.052
          : s.y + TYPES[s.type].top * 0.75 + u * 1.1;
      s.toast.e.style.opacity = s.tt < 0 ? 1 : Math.min(1, s.wait > 0 ? 1 : u * 8, (1 - u) * 4);
    }
  });
  const used = [];
  labels.forEach((l) => {
    const on = ED.on
      ? l.pl && l.on
      : home
        ? home.isP
          ? (l.on && l.prj == home) ||
            (l.pl && l.on && l != home.lab && (zoom > 26 || hov?.lab == l))
          : (l.inn == home && home.o > 0.8 && zoom < 30) ||
            (l.pl && l.on && l != home.lab && (zoom > 26 || hov?.lab == l))
        : l.on && !l.inn && (!(hl || fam) || l.ag);
    l.e.style.display = on ? "" : "none";
    if (on) {
      v.copy(l.pos);
      if (ED.on && l.off) v.add(l.off);
      v.project(cam);
      let ly = ((1 - v.y) / 2) * h;
      const lx = ((v.x + 1) / 2) * w;
      /* names slide down a little rather than hide behind the buttons */
      if (l.pl && !home && !ED.on && ly > 0) {
        const tall = l.sg ? 26 : 0;
        if (lx > w - edges[1]) ly = Math.max(ly, 98 + tall);
        else if (lx < edges[0]) ly = Math.max(ly, 126 + tall);
        else ly = Math.max(ly, 40 + tall);
      }
      if (l.ag || l.inn) {
        const el = l.e.firstChild,
          tx = el.textContent;
        if (l.tx != tx) {
          l.tx = tx;
          l.w = el.offsetWidth / 2;
        }
        for (let i = 0; i < used.length; i++) {
          const u = used[i];
          if (Math.abs(u[0] - lx) < u[2] + l.w + 4 && Math.abs(u[1] - ly) < 30) {
            ly = u[1] - 31;
            i = -1;
          }
        }
        used.push([lx, ly, l.w]);
      }
      l.e.style.transform = `translate(${lx}px,${ly}px)`;
    }
  });
  paint(k);
}
/* drifts in when it opens, unless its picture was up already: then it takes over right where that is */
if (!still && !farm.pictured && !sessionStorage.getItem("cowcatbird:view")) zoom *= 1.35;
let last = performance.now();
let QL = 0,
  qa = 0,
  qn = 0;
grow(1);
/* slow device: drop sharpness first, then shadow refresh rate */
function tune(ms) {
  if (ms > 250) return;
  qa += ms;
  if (++qn < 60) return;
  const m = qa / qn;
  qa = qn = 0;
  if (m > 30 && QL < 3) {
    QL++;
    sharp = QL == 1 ? Math.min(1.25, sharp) : QL == 2 ? 1 : 0.8;
    size();
  }
}
/* T3 keeps the farm around while you are elsewhere, so coming back takes no time. It rests then: nothing
   moves and nothing is drawn, apart from one picture to have everything on the graphics card. */
let resting = !!farm.resting,
  ticking = true,
  woke = false;
farm.rest = (v) => {
  resting = v;
  if (v) {
    /* next time starts with the whole farm in view, like any visit */
    if (ED.on) return;
    menu(null);
    whole();
    zoom = zT;
    yaw = yT;
    tg.copy(pT);
    return;
  }
  woke = true;
  if (ticking) return;
  ticking = true;
  last = performance.now();
  requestAnimationFrame(loop);
};
function loop(t) {
  ticking = !resting || !fr;
  if (!ticking) return;
  requestAnimationFrame(loop);
  const idle = !parent.document.hasFocus();
  if (t - last < (idle ? 32 : 12.5)) return;
  if (!idle) tune(t - last);
  const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
  last = t;
  if (ED.on) ED.tick(dt);
  else if (!still) sim(dt);
  if (high && snowDue > 0 && !ED.on && (fr < 2 || (snowDue -= dt) <= 0)) {
    snowMap();
    snowDue = fr < 2 ? 0.5 : 0;
  }
  draw(Math.min(1, dt * 7) || 0.01);
  if (fr == 1) requestAnimationFrame(() => farm.stands?.());
}
/* the farm from straight above, for the snow */
const high =
  SNOW &&
  (() => {
    const w = FAR.r - FAR.l + 24,
      h = (FAR.t - FAR.d) / 0.58 + 24,
      m = Math.max(w, h) / 2,
      c = new T.OrthographicCamera(-m, m, m, -m, 0, 60),
      rt = new T.WebGLRenderTarget(LITE ? 1024 : 2048, LITE ? 1024 : 2048);
    rt.depthTexture = new T.DepthTexture(rt.width, rt.height, T.UnsignedIntType);
    c.position.set(MID.x, 40, MID.z);
    c.up.set(0, 0, -1);
    c.lookAt(MID.x, 0, MID.z);
    c.updateMatrixWorld();
    SNOW.uH.value = rt.depthTexture;
    SNOW.uHm.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(c.projectionMatrix)
      .multiply(c.matrixWorldInverse);
    return { c, rt, m: new T.MeshBasicMaterial({ side: T.DoubleSide }) };
  })();
function snowMap() {
  const away = [sky, AIR?.m, ...clouds, ...A.map((a) => a.r), ...S.flatMap((s) => s.live || [])];
  for (const k in HOMES) away.push(...HOMES[k].in.map((a) => a.r));
  const was = away.filter((o) => o?.visible);
  was.forEach((o) => (o.visible = false));
  gMat.visible = gPre.visible = false;
  sc.overrideMaterial = high.m;
  ren.setRenderTarget(high.rt);
  ren.render(sc, high.c);
  ren.setRenderTarget(null);
  sc.overrideMaterial = null;
  gMat.visible = gPre.visible = true;
  was.forEach((o) => (o.visible = true));
}
/* A picture of the whole farm, without its animals. T3 puts it up the next time it opens, until the
   real farm is built: see farmPicture.ts and opening.js. */
const PICTURE_DOTS = 2e6;
let shot = 0,
  shotNight = null;
function portrait() {
  if (!farm.front || resting || home || ED.on || first || LS.old || LS.chat || document.hidden)
    return;
  if (Math.abs(night - nT) > 0.01 || (shotNight == nT && Date.now() - shot < 6e5)) return;
  const at = window.frameElement.getBoundingClientRect(),
    k = Math.min(1, Math.sqrt(PICTURE_DOTS / (cv.width * cv.height)));
  if (at.width < 500 || at.height < 300) return;
  shot = Date.now();
  shotNight = nT;
  const was = [zoom, yaw, sx, sy],
    mid = tg.clone(),
    seen = A.filter((a) => a.r.visible),
    show = () => {
      camera();
      ren.shadowMap.needsUpdate = true;
      ren.render(sc, cam);
    };
  zoom = wide();
  yaw = PI / 4;
  sx = 0;
  sy = 0.052;
  tg.copy(MID);
  seen.forEach((a) => (a.r.visible = false));
  show();
  const c = new OffscreenCanvas(Math.round(cv.width * k), Math.round(cv.height * k));
  c.getContext("2d").drawImage(cv, 0, 0, c.width, c.height);
  [zoom, yaw, sx, sy] = was;
  tg.copy(mid);
  seen.forEach((a) => (a.r.visible = true));
  show();
  c.convertToBlob({ type: "image/webp", quality: 0.82 }).then((b) => {
    const r = new FileReader();
    r.onload = () => {
      if (!moving && shotNight == nT)
        keep.set("picture", { src: r.result, x: at.x, y: at.y, w: at.width, h: at.height });
    };
    r.readAsDataURL(b);
  });
}
setInterval(() => requestIdleCallback(portrait), 5000);
/* live from T3 */
const PER = 5;
let LS = { machines: [], projects: [], agents: [] },
  first = true;
/* who is resting right now; anyone still walking home is not in bed yet */
function beds() {
  for (const k in HOMES)
    bed(
      HOMES[k],
      LS.agents
        .filter((q) => q.kind == k && !q.parent && ST[q.st] && !A.some((a) => a.id == q.id))
        .sort((a, b) => b.since - a.since),
    );
  if (home) panel();
}
function apply(d) {
  const now = first || still || document.hidden || resting || woke;
  woke = false;
  LS = d;
  W.style.setProperty("--tile", d.tile || "#fff");
  d.projects.forEach((p) => (PN[p.id] = p.name));
  const top = d.projects;
  S.forEach((s) => {
    if (!s.pid) {
      s.pid = PID[s.j];
      s.fresh = true;
    }
    const p = top.find((p) => p.id == s.pid);
    if (!p) {
      s.off = true;
      s.lab.on = false;
      if (home == s) leave();
      return;
    }
    const pc = Math.floor(p.steps / PER);
    s.off = false;
    s.lab.on = true;
    s.icon = p.icon;
    s.steps = p.steps;
    s.ts = Math.floor(pc / s.max);
    s.tn = pc % s.max;
    /* a finished building stays up while its project is quiet; new work starts the next one */
    s.hold =
      s.ts > 0 &&
      Date.now() - p.last > 18e5 &&
      !d.agents.some((q) => q.project == p.id && !ST[q.st]);
    if (s.name != p.name || s.fresh) {
      s.name = p.name;
      s.lab.e.firstChild.textContent = p.name;
    }
    if (s.fresh || now) {
      s.rp = null;
      s.wait = 0;
      s.stars = s.ts;
      s.n = goal(s);
    } else if (s.ts > s.stars && !s.rp) {
      if (!s.wait) s.n = s.max;
    } else if (!s.wait && !s.rp) {
      s.stars = s.ts;
      s.n = goal(s);
    }
    const l = p.log[0],
      k = l && l.t + l.w;
    if (l && k != s.lk) {
      if (s.lk && !s.fresh && !s.wait) {
        s.toast.e.firstChild.textContent = l.w;
        s.tt = 0;
      }
      s.lk = k;
    }
    s.log = p.log;
    s.fresh = false;
    if (now) I[PJ[s.j]].set = 0;
  });
  /* who is working */
  const run = d.agents.filter((q) => !ST[q.st]),
    act = d.agents
      .map((q) => ({ q, p: S.findIndex((s) => s.pid == q.project) }))
      .filter(
        ({ q, p }) => p >= 0 && (!ST[q.st] || (!q.parent && run.some((c) => c.parent == q.id))),
      );
  for (const a of A.slice())
    if (!a.bye && !act.some(({ q }) => q.id == a.id)) {
      if (!a.out) goHome(a, now);
    }
  act.sort((x, y) => !!x.q.parent - !!y.q.parent);
  for (const { q, p } of act) {
    let a = A.find((a) => a.id == q.id && !a.bye),
      nw = !a;
    if (a && a.p != p) {
      kill(a);
      a = null;
      nw = true;
    }
    a ??= enlist(q, p);
    const hs =
      q.st == "need"
        ? "need"
        : run.some((c) => c.parent == q.id)
          ? "boss"
          : q.st == "wait"
            ? "think"
            : "work";
    if (a.n != q.name) {
      a.n = q.name;
      a.lb.e.firstChild.textContent = q.name;
    }
    a.m = q.machine;
    a.pid = q.project;
    a.ic = q.icon;
    a.steps = q.steps;
    a.t = q.st == "work" ? "" : q.note;
    a.now = q.now;
    a.t0 = q.since;
    if (nw || a.hs != hs) {
      a.hs = hs;
      place(a);
      a.blk.visible = false;
      a.step = 0;
      a.vd = 0;
      if (!a.go && !nw && !["talk", "walk"].includes(a.st)) a.st = hs;
    }
    if (a.out) {
      a.out = false;
      a.go = { w: 1 };
      a.st = "walk";
    }
    if (nw) {
      const b = q.parent && A.find((b) => b.id == q.parent && !b.out),
        r = a.r.position;
      if (now || b) {
        const f = b && !now ? b.r.position : { x: a.x, z: a.z };
        r.set(f.x + (b && !now ? 1 : 0), 0, f.z + (b && !now ? 0.6 : 0));
        a.st = hs;
        if (!now) {
          a.gr = 0;
          pop(r.x, b.r.position.y + 1, r.z, 8);
        }
      } else {
        const h = I[a.k].door;
        r.set(h[0], 0, h[1]);
        a.st = "walk";
        a.go = { w: 1 };
      }
      r.y = groundY(r.x, r.z) + 0.17;
      a.r.rotation.y = a.face;
    }
    bang(a);
  }
  beds();
  bars();
  light();
  if (home) panel();
  else card();
  if (now) {
    grow(1);
    for (let i = 0; i < (first ? 60 : 12); i++) sim(0.05);
  }
  menus();
  icons();
  first = false;
}
bars();
/* first run on a computer nobody recognises: pick an animal */
function setup(d) {
  const C = $("hi");
  C.hidden = !d;
  if (!d) return;
  C.querySelector("h2").textContent = `Which animal is ${d.name}?`;
  C.lastElementChild.innerHTML = KINDS.map(
    (k) =>
      `<button class="${k}" data-pick="${k}">${head(k)}<b>${esc(k[0].toUpperCase() + k.slice(1))}</b></button>`,
  ).join("");
  C.onclick = (ev) => {
    const b = ev.target.closest("[data-pick]");
    if (b) farm.pick(d.env, b.dataset.pick);
  };
}
/* a new animal or project needs new land: fade out, build again, come back to the same view */
const saveMap = () => {
  MAP.v = Date.now();
  keep.set("map", MAP);
  rebuild();
};
/* the farm can be open in two windows; a change in one shows in the other */
addEventListener("storage", (ev) => {
  if (ev.key == "cowcatbird:theme" && keep.get("theme", THEME) != THEME) rebuild();
  if (ev.key == "cowcatbird:map" && (keep.get("map", MAP).v || 0) > (MAP.v || 0)) rebuild();
});
let moving = false;
function rebuild() {
  if (moving) return;
  moving = true;
  keep.drop("picture");
  document.body.classList.add("off");
  sessionStorage.setItem(
    "cowcatbird:view",
    JSON.stringify({
      z: zT,
      p: atWhole ? null : pT.toArray(),
      y: yT,
      h: home && (home.isP ? home.pid : home.k),
      isP: !!home?.isP,
    }),
  );
  setTimeout(() => location.reload(), still ? 0 : 260);
}
function changed(d) {
  if (
    d.machines.some((m) => !KS.includes(m.kind)) ||
    Object.keys(d.homes || {}).some((k) => !KS.includes(k))
  )
    return true;
  if (PID.some((id) => !MAP.projects[id].loose && isLoose(id, d))) return true;
  return PID.length < MOST && d.projects.some((p) => !PID.includes(p.id));
}
let due = 0;
$("sv").hidden = !farm.simple;
$("sv").onclick = () => farm.simple();
$("po").hidden = !farm.popOut;
$("po").onclick = () => farm.popOut();
/* what stands here is kept for the next time, once every computer had a moment to connect */
let heard = 0,
  kept = Date.now();
function remember() {
  if (LS.old || !whole0(LS)) return;
  kept = Date.now();
  keep.set("last", { machines: LS.machines, projects: LS.projects, homes: LS.homes });
}
onNews = (d) => {
  setup(d.setup);
  if (LS.old) {
    /* T3 has not found its projects yet */
    heard ||= Date.now();
    if (!whole0(d) && Date.now() - heard < 6000) return;
    first = true;
  }
  /* computers connect one after another, so wait a moment and build once */
  if (changed(d)) due ||= setTimeout(rebuild, 1200);
  else due = clearTimeout(due) || 0;
  apply(d);
  if (Date.now() - kept >= 10000) remember();
};
/* also when nothing new comes in */
setTimeout(remember, 10000);
/* the graphics card gets its programs ready on the side while the animals take their places */
ren.compile(sc, cam);
onNews(news0);
/* whoever is gone for good gives up their place the next time the farm is built */
setTimeout(() => {
  if (LS.old || !whole0(LS)) return;
  const M2 = { ...MAP, homes: {}, projects: {} };
  for (const k in MAP.homes)
    if (LS.homes?.[k] || LS.machines.some((m) => m.kind == k)) M2.homes[k] = MAP.homes[k];
  for (const id in MAP.projects)
    if (LS.projects.some((p) => p.id == id)) M2.projects[id] = MAP.projects[id];
  keep.set("map", M2);
}, 25000);
{
  const v = JSON.parse(sessionStorage.getItem("cowcatbird:view") || "null");
  sessionStorage.removeItem("cowcatbird:view");
  if (v) {
    yT = yaw = v.y;
    const h = v.h && (v.isP ? S.find((s) => s.pid == v.h) : HOMES[v.h]);
    if (h?.isP) openP(h);
    else if (h) enter(h);
    else if (v.p) {
      pT.fromArray(v.p);
      zT = v.z;
      atWhole = false;
    }
    zoom = zT;
    tg.copy(pT);
  }
}

setInterval(() => {
  bars();
  if (home) panel();
}, 30000);

requestAnimationFrame(loop);

document.body.classList.remove("off");
if (farm.demo)
  window.farmDemo = {
    TYPES,
    plant: NAT.tree,
    found,
    THIN,
    make: NAT.find,
    ren,
    cam,
    ED,
    LIFE,
    T,
    sc,
    I,
    S,
    HOMES,
    A,
    Z,
    BRG,
    MAP,
    enter,
    openP,
    pop,
    look(x, y, z, zz, yy) {
      if (home) leave();
      fol = null;
      atWhole = false;
      pT.set(x, y, z);
      zT = zz;
      if (yy !== undefined) yT = yy;
    },
    snap() {
      zoom = zT;
      tg.copy(pT);
      sx = 0;
      sy = 0;
      camera();
    },
    at(t) {
      time = t;
    },
    night(v) {
      if (nT > 0.5 != v) $("bn").click();
      night = nT;
    },
    whole,
    act(a, n) {
      a.st = a.hs = "think";
      a.act = n;
      a.actT = 0;
      a.gap = 9;
    },
    get wide() {
      return wide();
    },
  };
