import type { Animal } from "./animals";
import type { AgentState, FarmAgent, FarmIsland, FarmState } from "./farmState";

/** A chat with its helpers folded into it. */
export interface HayChat {
  readonly id: string;
  readonly name: string;
  readonly project: string;
  readonly computer: string;
  readonly kind: Animal;
  readonly st: AgentState;
  readonly question: boolean;
  readonly note: string;
  readonly since: number;
  readonly until: number;
  /** The animal of each helper at work. */
  readonly helpers: ReadonlyArray<Animal>;
}
export interface HayProject {
  readonly id: string;
  readonly name: string;
  /** The project on each computer that has it, to start a chat there. */
  readonly at: FarmIsland["at"];
  /** What its chats finished in the last day. */
  readonly today: number;
  readonly last: number;
  /** Everything worth a look, most urgent first. */
  readonly chats: ReadonlyArray<HayChat>;
  /** The chat used last, for a project where nothing is going on. */
  readonly latest: string | null;
}
export interface HayView {
  readonly projects: ReadonlyArray<HayProject>;
  readonly chats: ReadonlyArray<HayChat>;
  readonly machines: FarmState["machines"];
  readonly setup: FarmState["setup"];
}

const URGENCY: Readonly<Record<AgentState, number>> = {
  need: 0,
  err: 1,
  limit: 2,
  work: 3,
  wait: 3,
  done: 4,
  idle: 5,
};
const NEWEST_FIRST = new Set<AgentState>(["done", "idle"]);

function byUrgency(a: HayChat, b: HayChat) {
  return (
    URGENCY[a.st] - URGENCY[b.st] ||
    (NEWEST_FIRST.has(a.st) ? b.since - a.since : a.since - b.since) ||
    (a.id < b.id ? -1 : 1)
  );
}

/** What the simple home page and side panel show, out of the same news the 3D farm gets. */
export function hayView(state: FarmState): HayView {
  const names = new Map(state.projects.map((project) => [project.id, project.name]));
  const agents = new Map(state.agents.map((agent) => [agent.id, agent]));
  const helpers = new Map<string, FarmAgent[]>();
  for (const agent of state.agents) {
    if (agent.parent === null) continue;
    let head = agent;
    // Helpers can have helpers. They all stand with the chat that started it.
    for (const seen = new Set<string>(); head.parent !== null && !seen.has(head.id);) {
      seen.add(head.id);
      head = agents.get(head.parent) ?? head;
    }
    helpers.set(head.id, [...(helpers.get(head.id) ?? []), agent]);
  }

  const all: HayChat[] = state.agents
    .filter((agent) => agent.parent === null)
    .map((agent) => {
      const resting = agent.st === "done" || agent.st === "idle";
      // Its own turn can be over while a helper still works for it. One that only waits may be stuck for
      // good, so that does not count.
      const crew = (helpers.get(agent.id) ?? []).filter(
        (helper) => !resting || helper.st !== "wait",
      );
      const busy = resting && crew.length > 0;
      return {
        id: agent.id,
        name: agent.name,
        project: names.get(agent.project) ?? "",
        computer: agent.machine,
        kind: agent.kind,
        st: busy ? "work" : agent.st,
        question: agent.question,
        note: busy ? "" : agent.note,
        since: busy ? Math.min(...crew.map((helper) => helper.since)) : agent.since,
        until: agent.until,
        helpers: crew.map((helper) => helper.kind),
      };
    });
  all.sort(byUrgency);

  const inProject = new Map<string, HayChat[]>();
  for (const chat of all) {
    const project = agents.get(chat.id)?.project ?? "";
    inProject.set(project, [...(inProject.get(project) ?? []), chat]);
  }
  const projects = state.projects.map((project) => {
    const chats = inProject.get(project.id) ?? [];
    return {
      id: project.id,
      name: project.name,
      at: project.at,
      today: project.today,
      last: project.last,
      chats: chats.filter((chat) => chat.st !== "idle"),
      latest:
        chats.reduce<HayChat | null>(
          (best, chat) => (best === null || chat.since > best.since ? chat : best),
          null,
        )?.id ?? null,
    };
  });
  const urgency = (project: HayProject) => URGENCY[project.chats[0]?.st ?? "idle"];
  return {
    projects: projects.sort((a, b) => urgency(a) - urgency(b) || b.last - a.last),
    chats: all.filter((chat) => chat.st !== "idle"),
    machines: state.machines,
    setup: state.setup,
  };
}
