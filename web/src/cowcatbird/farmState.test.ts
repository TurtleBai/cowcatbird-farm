import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import { describe, expect, it } from "vite-plus/test";

import { agentId, farmState, parseAgentId } from "./farmState";

const NOW = Date.parse("2026-12-28T12:00:00Z");
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

function thread(over: Record<string, unknown>) {
  const status = (over.status as string | undefined) ?? "completed";
  const active = ["running", "waiting"].includes(status);
  return {
    environmentId: "pc",
    id: "a",
    projectId: "p",
    title: "Chat",
    lineage: { parentThreadId: null, relationshipToParent: null, rootThreadId: "a" },
    delegatedFrom: null,
    runtime: { status: active ? status : "idle", activityStartedAt: ago(5) },
    latestRun: { status, startedAt: ago(9), completedAt: active ? null : ago(2) },
    pendingBackgroundTasks: [],
    itemCount: 10,
    createdAt: ago(100),
    updatedAt: ago(1),
    settledAt: null,
    archivedAt: null,
    deletedAt: null,
    ...over,
  } as unknown as EnvironmentThreadShell;
}

function farm(
  threads: EnvironmentThreadShell[],
  over: Partial<Parameters<typeof farmState>[0]> = {},
) {
  return farmState({
    computers: [
      { environmentId: "pc", label: "Barn PC", phase: "connected" },
      { environmentId: "mittens", label: "Mittens", phase: "connected" },
    ],
    projects: [
      { environmentId: "pc", id: "p", title: "Farm" },
      { environmentId: "mittens", id: "q", title: "farm" },
    ],
    threads,
    archived: [],
    picked: {},
    crew: { barnpc: "cow", mittens: "cat" },
    offlineSince: new Map(),
    now: NOW,
    ...over,
  });
}

describe("farmState", () => {
  it("uses the agreed animals and asks about anyone else", () => {
    expect(farm([]).machines.map((machine) => machine.kind)).toEqual(["cow", "cat"]);
    const computers = [{ environmentId: "x", label: "Laptop", phase: "connected" as const }];
    expect(farm([], { computers }).setup).toEqual({ env: "x", name: "Laptop" });
    expect(farm([], { computers, picked: { x: "bird" } }).machines[0]?.kind).toBe("bird");
    expect(farm([], { picked: { pc: "frog" } }).machines[0]?.kind).toBe("frog");
  });

  it("lists every computer a project is on, even before its first chat", () => {
    const [island] = farm([]).projects;
    expect(island?.at.map((place) => [place.id, place.kind])).toEqual([
      ["pc/p", "cow"],
      ["mittens/q", "cat"],
    ]);
  });

  it("knows which island holds the chats without a project", () => {
    const projects = [
      { environmentId: "pc", id: "p", title: "Farm" },
      { environmentId: "pc", id: "s", title: "No project", isScratch: true as const },
      { environmentId: "mittens", id: "s", title: "No project" },
    ];
    const state = farm([], { projects });
    expect(state.projects.map((island) => [island.name, island.loose])).toEqual([
      ["Farm", false],
      ["No project", true],
    ]);
  });

  it("points each chat at its own project icon", () => {
    const state = farm([thread({}), thread({ id: "b", environmentId: "mittens", projectId: "q" })]);
    expect(state.agents.map((agent) => agent.icon)).toEqual(["pc/p", "mittens/q"]);
    expect(state.projects.map((island) => island.icon)).toEqual(["pc/p"]);
  });

  it("reads each chat's state", () => {
    const states = farm([
      thread({ id: "work", status: "running" }),
      thread({ id: "wait", status: "waiting" }),
      thread({ id: "need", status: "running", hasPendingApprovals: true }),
      thread({ id: "err", status: "failed" }),
      thread({ id: "done" }),
      thread({ id: "seen", settledAt: ago(1) }),
      thread({ id: "limit", runtime: { status: "idle", usageLimitResetAt: ago(-60) } }),
    ]).agents.map((agent) => [parseAgentId(agent.id).threadId, agent.st]);
    expect(Object.fromEntries(states)).toEqual({
      work: "work",
      wait: "wait",
      need: "need",
      err: "err",
      done: "done",
      seen: "idle",
      limit: "limit",
    });
  });

  it("joins one project across computers and counts archived chats", () => {
    const state = farm(
      [thread({}), thread({ environmentId: "mittens", projectId: "q", id: "b" })],
      {
        archived: [thread({ id: "old", itemCount: 7 }), thread({})],
      },
    );
    expect(state.projects.map((project) => [project.name, project.steps])).toEqual([["Farm", 27]]);
    expect(state.agents.map((agent) => agent.kind)).toEqual(["cow", "cat"]);
  });

  it("shows helpers only while they work, under the chat that sent them", () => {
    const helper = { parentThreadId: "a", relationshipToParent: "subagent", rootThreadId: "a" };
    const state = farm([
      thread({ status: "running" }),
      thread({ id: "h1", lineage: helper, status: "running" }),
      thread({ id: "h2", lineage: helper }),
      thread({
        id: "far",
        environmentId: "mittens",
        projectId: "q",
        status: "running",
        delegatedFrom: { environmentId: "pc", threadId: "a" },
      }),
    ]);
    expect(state.agents.map((agent) => [agent.id, agent.parent])).toEqual([
      ["pc/a", null],
      ["pc/h1", agentId("pc", "a")],
      ["mittens/far", agentId("pc", "a")],
    ]);
  });

  it("sends a computer's agents home when it goes offline", () => {
    const state = farm([thread({ status: "running" })], { offlineSince: new Map([["pc", NOW]]) });
    expect(state.machines[0]).toMatchObject({ ok: false, seen: NOW });
    expect(state.agents[0]).toMatchObject({ st: "idle", note: "Barn PC is offline right now." });
  });
});
