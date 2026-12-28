/* Moving islands: everything but the land itself steps aside, you drag, and the farm is built again
   around the new places. */
import { bridges, place, settle, SLOTS, slotOf } from "./layout.js";

const HALF = Math.SQRT1_2;

export function editor({
  T,
  sc,
  I,
  W,
  cv,
  cam,
  sun,
  flat,
  water,
  name,
  stay,
  start,
  stop,
  save,
  cvs,
}) {
  let on = null;
  const ray = new T.Raycaster(),
    at = new T.Vector2(),
    spot = (i) => {
      const { u, w, y } = place(SLOTS[i]);
      return { x: (w + u) * HALF, z: (w - u) * HALF, y: y * flat };
    },
    movable = Object.keys(I).filter((k) => k != "hub"),
    cells = (slots) => ({
      hub: [0, 0],
      ...Object.fromEntries(movable.map((k) => [k, SLOTS[slots[k]]])),
    }),
    shoot = (ev) => {
      const b = cv.getBoundingClientRect();
      at.set(((ev.clientX - b.left) / b.width) * 2 - 1, (-(ev.clientY - b.top) / b.height) * 2 + 1);
      ray.setFromCamera(at, cam);
      return ray.ray;
    },
    level = ({ origin: o, direction: d }, y) => {
      const t = (y - o.y) / d.y;
      return [o.x + d.x * t, o.z + d.z * t];
    },
    /* the building counts too, so it is probed at a few heights */
    under = (ev) => {
      const r = shoot(ev);
      for (const h of [6, 4, 2, 0.2])
        for (const k of movable) {
          const p = on.now[k],
            [x, z] = level(r, p.y + h);
          if (Math.hypot(x - p.x, z - p.z) < I[k].R * (h > 1 ? 0.5 : 1)) return k;
        }
      return null;
    };

  const padArt = cvs(256, 256, (g) => {
      g.fillStyle = "rgba(255,255,255,.62)";
      g.strokeStyle = "#123a5c";
      g.lineWidth = 9;
      g.lineCap = "round";
      g.setLineDash([20, 23.9]);
      g.beginPath();
      g.arc(128, 128, 112, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }),
    disc = new T.PlaneGeometry(14, 14).rotateX(-Math.PI / 2),
    plank = new T.InstancedMesh(
      new T.BoxGeometry(1, 0.24, 2.1),
      new T.MeshBasicMaterial({ color: "#c98f5c" }),
      600,
    ),
    one = new T.Object3D();
  plank.frustumCulled = false;

  function open() {
    if (on) return;
    const slots = Object.fromEntries(movable.map((k) => [k, slotOf(I[k].cell)])),
      keep = new Set([...Object.values(I).map((q) => q.g), ...stay]),
      hidden = sc.children.filter((o) => o.visible && !o.isLight && !keep.has(o));
    hidden.forEach((o) => (o.visible = false));
    on = {
      slots,
      first: { ...slots },
      hidden,
      now: Object.fromEntries(Object.keys(I).map((k) => [k, { x: I[k].x, y: I[k].y, z: I[k].z }])),
      drag: null,
      to: null,
      tidy: false,
      pads: SLOTS.map((_, i) => {
        const m = new T.Mesh(
            disc,
            new T.MeshBasicMaterial({ map: padArt, transparent: true, depthWrite: false }),
          ),
          p = spot(i);
        m.position.set(p.x, p.y + 0.1, p.z);
        m.renderOrder = 3;
        m.visible = false;
        sc.add(m);
        return m;
      }),
    };
    sc.add(plank);
    const c = sun.shadow.camera;
    on.light = [c.left, c.right, c.top, c.bottom];
    light(on.light.map((v) => v * 1.4));
    W.classList.add("edit");
    start();
  }
  function light([l, r, t, b]) {
    const c = sun.shadow.camera;
    Object.assign(c, { left: l, right: r, top: t, bottom: b });
    c.updateProjectionMatrix();
  }
  function shut() {
    light(on.light);
    on.pads.forEach((m) => (m.removeFromParent(), m.material.dispose()));
    plank.removeFromParent();
    W.classList.remove("edit");
    cv.style.cursor = "";
  }
  function cancel() {
    if (!on) return;
    for (const k in I) put(k, I[k]);
    on.hidden.forEach((o) => (o.visible = true));
    shut();
    on = null;
    stop();
  }
  function done() {
    if (!on) return;
    if (movable.every((k) => on.slots[k] == on.first[k])) return cancel();
    /* the page builds itself again now, so what is hidden stays hidden */
    save(on.slots, !on.tidy);
  }
  function tidy() {
    const to = settle(movable);
    movable.forEach((k) => (on.slots[k] = slotOf(to[k])));
    on.tidy = true;
  }

  function put(k, p) {
    const q = I[k];
    q.g.position.set(p.x - q.ox, p.y, p.z - q.oz);
    name(k)?.set(p.x - q.x, p.y - q.y, p.z - q.z);
    water?.(k, p.x, p.z);
  }
  function tick(dt) {
    const s = Math.min(1, dt * 11);
    for (const k of movable) {
      const n = on.now[k],
        held = on.drag?.k == k,
        to = held ? on.drag : spot(on.slots[k]);
      n.x += (to.x - n.x) * (held ? Math.min(1, s * 2) : s);
      n.z += (to.z - n.z) * (held ? Math.min(1, s * 2) : s);
      n.y += (to.y + (held ? 2.2 : 0) - n.y) * s;
      put(k, n);
    }
    let i = 0;
    for (const [a, b] of bridges(cells(on.slots)).list) {
      if (on.drag && (a == on.drag.k || b == on.drag.k)) continue;
      const p = on.now[a],
        q = on.now[b],
        d = Math.hypot(q.x - p.x, q.z - p.z),
        ux = (q.x - p.x) / d,
        uz = (q.z - p.z) / d,
        from = I[a].R * 0.94,
        len = d - from - I[b].R * 0.94,
        n = Math.max(0, Math.round(len / 1.35));
      for (let j = 0; j <= n && i < 600; j++) {
        const t = (from + (len * j) / Math.max(1, n)) / d;
        one.position.set(
          p.x + (q.x - p.x) * t,
          p.y + (q.y - p.y) * t + 0.12 - Math.sin(t * Math.PI) * 0.5,
          p.z + (q.z - p.z) * t,
        );
        one.rotation.y = -Math.atan2(uz, ux);
        one.updateMatrix();
        plank.setMatrixAt(i++, one.matrix);
      }
    }
    plank.count = i;
    plank.instanceMatrix.needsUpdate = true;
  }

  const down = (ev) => {
      if (!on) return false;
      const k = under(ev);
      if (!k) return false;
      const [x, z] = level(shoot(ev), on.now[k].y),
        taken = new Set(Object.values(on.slots));
      on.drag = {
        k,
        x: on.now[k].x,
        z: on.now[k].z,
        y: on.now[k].y,
        dx: on.now[k].x - x,
        dz: on.now[k].z - z,
      };
      on.free = SLOTS.map((_, i) => i).filter(
        (i) => !taken.has(i) && bridges(cells({ ...on.slots, [k]: i })).whole,
      );
      on.free.forEach((i) => (on.pads[i].visible = true));
      cv.style.cursor = "grabbing";
      return true;
    },
    move = (ev) => {
      if (!on) return false;
      const g = on.drag;
      if (!g) {
        if (!ev.buttons) cv.style.cursor = under(ev) ? "grab" : "";
        return false;
      }
      const [x, z] = level(shoot(ev), g.y);
      g.x = x + g.dx;
      g.z = z + g.dz;
      let best = 16;
      on.to = null;
      for (const i of [...on.free, ...Object.values(on.slots)]) {
        const p = spot(i),
          d = Math.hypot(p.x - g.x, p.z - g.z);
        if (d < best) [best, on.to] = [d, i];
      }
      on.pads.forEach((m, i) => {
        m.material.color.set(i == on.to ? "#ffd23f" : "#ffffff");
        m.scale.setScalar(i == on.to ? 1.1 : 1);
      });
      return true;
    },
    up = () => {
      if (!on?.drag) return false;
      const { k } = on.drag;
      if (on.to !== null && on.to != on.slots[k]) {
        const other = movable.find((o) => on.slots[o] == on.to);
        if (other) on.slots[other] = on.slots[k];
        on.slots[k] = on.to;
        on.tidy = false;
      }
      on.drag = on.to = null;
      on.pads.forEach((m) => {
        m.visible = false;
        m.material.color.set("#ffffff");
      });
      cv.style.cursor = "grab";
      return true;
    };
  return {
    open,
    cancel,
    done,
    tidy,
    tick,
    down,
    move,
    up,
    get on() {
      return !!on;
    },
  };
}
