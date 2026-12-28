/* A made-up farm, for trying the page without T3: open index.html from any web server.
   ?animals=cow,frog  ?projects=6  ?building=windmill  ?theme=winter  ?full  ?calm
   ?loose: the first project is the one for chats without a project */
import { KINDS } from "./animals.js";
import { TYPES } from "./buildings.js";

const NAMES = [
  "Space shooter",
  "Recipe book",
  "Garden planner",
  "Chess club",
  "Weather map",
  "Pixel editor",
  "Music box",
  "Trip planner",
  "Word game",
  "Budget helper",
  "Quiz night",
  "Star chart",
];
const TINTS = [
  "#5b7cfa",
  "#ef7b5a",
  "#48a868",
  "#8a63d2",
  "#2fa3c7",
  "#e0609a",
  "#d99a1c",
  "#3f8f83",
  "#c2534a",
  "#6b7a99",
  "#b0549f",
  "#40518c",
];
/* a plain square with the first letter, standing in for a real project's icon */
const ICON = (i) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${TINTS[i % 12]}"/><text x="16" y="23" font-family="Fredoka,sans-serif" font-weight="700" font-size="20" fill="#fff" text-anchor="middle">${NAMES[i % 12][0]}</text></svg>`,
  );
const JOBS = [
  "Fix the login page",
  "Draw the new icons",
  "Speed up search",
  "Write the tests",
  "Clean up settings",
  "Add dark mode",
  "Sort the photo list",
  "Plan the next release",
];

export function demo() {
  const q = new URLSearchParams(location.search),
    kinds = (q.get("animals") || "cow,cat,bird").split(",").filter((k) => KINDS.includes(k)),
    count = Number(q.get("projects") ?? 5),
    now = Date.now();
  /* only once per address, so what you change in the farm itself stays after it builds again */
  if ([...q].length && sessionStorage.getItem("cowcatbird:demo") != location.search) {
    sessionStorage.setItem("cowcatbird:demo", location.search);
    localStorage.setItem("cowcatbird:theme", JSON.stringify(q.get("theme") || "plains"));
    const all = q.get("building")?.split(",") || Object.keys(TYPES).filter((t) => !TYPES[t].loose);
    localStorage.setItem(
      "cowcatbird:map",
      JSON.stringify({
        homes: {},
        projects: Object.fromEntries(
          [...Array(count)].map((_, i) => ["demo" + i, { type: all[i % all.length] }]),
        ),
      }),
    );
  }
  const machines = kinds.map((kind, i) => ({
    env: "e" + i,
    name: `${kind[0].toUpperCase()}${kind.slice(1)} PC`,
    kind,
    ok: true,
    seen: 0,
  }));
  const projects = [...Array(count)].map((_, i) => ({
    id: "demo" + i,
    icon: "e0/demo" + i,
    name: q.has("loose") && !i ? "No project" : NAMES[i % NAMES.length],
    loose: q.has("loose") && !i,
    at: machines.map((m) => ({ id: `${m.env}/demo${i}`, machine: m.name, kind: m.kind, ok: true })),
    steps: q.has("full") ? 100000 : 60 + ((i * 97) % 260),
    first: now - 9e7 * (count - i),
    last: now - i * 6e5 - (q.has("full") ? 4e6 : 0),
    n: 3,
    log: [{ t: now - 6e5, w: "Finished", n: JOBS[i % JOBS.length], k: kinds[i % kinds.length] }],
  }));
  const agents = [],
    add = (kind, i, st, parent, note = "") =>
      agents.push({
        id: `e${kinds.indexOf(kind)}/t${agents.length}`,
        parent,
        name: JOBS[agents.length % JOBS.length],
        machine: machines[kinds.indexOf(kind)].name,
        kind,
        model: "demo",
        project: "demo" + (i % Math.max(1, count)),
        icon: "e0/demo" + (i % Math.max(1, count)),
        st,
        note,
        steps: 40,
        since: now - 6e4 * (agents.length + 2),
        until: 0,
      });
  if (count && !q.has("calm"))
    kinds.forEach((k, i) => {
      add(k, i, "work", null);
      add(k, i, "work", agents.at(-1).id);
      add(k, i + 1, "wait", null, "Waiting for something to finish.");
      if (i < 2) add(k, i + 2, "need", null, "It asked you something.");
    });
  if (count)
    kinds.forEach((k, i) => {
      for (let j = 0; j < 5; j++)
        add(
          k,
          i + j,
          j == 2 ? "err" : "done",
          null,
          j == 2 ? "It hit an error and stopped." : "It finished.",
        );
    });
  return {
    demo: true,
    on: (f) =>
      f({
        machines,
        projects,
        agents,
        setup: q.has("setup") ? { env: "new", name: "New PC" } : null,
        chat: null,
        tile: "#fff",
        icons: Object.fromEntries(projects.map((p, i) => [p.icon, ICON(i)])),
      }),
    open() {},
    start() {},
    stop() {},
    settle() {},
    archive() {},
    closeChat() {},
    fullChat() {},
    pick() {},
    connect() {},
  };
}
