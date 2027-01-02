import { describe, expect, it } from "vite-plus/test";

import type { FarmAgent, FarmState } from "./farmState";
import { hayView } from "./hayView";

const agent = (id: string, over: Partial<FarmAgent> = {}): FarmAgent => ({
  id,
  parent: null,
  name: id,
  machine: "Barn PC",
  kind: "cow",
  model: "",
  project: "film",
  icon: "",
  st: "work",
  question: false,
  note: "",
  steps: 1,
  since: 100,
  until: 0,
  ...over,
});
const island = (id: string, last: number): FarmState["projects"][number] => ({
  id,
  icon: "",
  name: id,
  loose: false,
  at: [],
  steps: 0,
  today: 0,
  first: 0,
  last,
  n: 0,
  log: [],
});
const view = (agents: FarmAgent[]) =>
  hayView({
    machines: [],
    setup: null,
    projects: [island("film", 30), island("game", 20), island("taxes", 10)],
    agents,
  });

describe("hayView", () => {
  it("puts whatever needs you first, and leaves quiet chats out", () => {
    const { chats, projects } = view([
      agent("old", { st: "done", since: 5, project: "taxes" }),
      agent("fresh", { st: "done", since: 50, project: "taxes" }),
      agent("quiet", { st: "idle" }),
      agent("busy"),
      agent("asks", { st: "need", project: "game" }),
    ]);
    expect(chats.map((chat) => chat.id)).toEqual(["asks", "busy", "fresh", "old"]);
    expect(projects.map((project) => project.id)).toEqual(["game", "film", "taxes"]);
  });

  it("keeps the last chat of a quiet project at hand", () => {
    const { projects } = view([
      agent("a", { st: "idle", since: 1 }),
      agent("b", { st: "idle", since: 2 }),
    ]);
    expect(projects[0]).toMatchObject({ id: "film", chats: [], latest: "b" });
  });

  it("gathers helpers, and helpers of helpers, with the chat that started it", () => {
    const { chats } = view([
      agent("boss", { st: "done", since: 90 }),
      agent("one", { parent: "boss", since: 40 }),
      agent("two", { parent: "one", kind: "cat", since: 60 }),
    ]);
    expect(chats).toHaveLength(1);
    // Its own turn is over, but the work is not.
    expect(chats[0]).toMatchObject({ id: "boss", st: "work", since: 40, helpers: ["cow", "cat"] });
  });

  it("lets a chat be done while a helper hangs", () => {
    const { chats } = view([
      agent("boss", { st: "done", since: 90 }),
      agent("stuck", { parent: "boss", st: "wait", since: 1 }),
    ]);
    expect(chats).toMatchObject([{ id: "boss", st: "done", since: 90, helpers: [] }]);
  });
});
