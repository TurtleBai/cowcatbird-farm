import type { EnvironmentConnectionPhase } from "@t3tools/client-runtime/connection";
import {
  threadRuntimeIsActive,
  type EnvironmentThreadShell,
} from "@t3tools/client-runtime/state/models";
import { isListedThreadLineage } from "@t3tools/contracts/orchestrationV2";
import { backgroundWorkHoldsCompletion } from "@t3tools/shared/orchestrationV2PendingBackgroundWork";

import { crewName, type Animal } from "./animals";

export type AgentState = "work" | "wait" | "need" | "done" | "idle" | "err" | "limit";

export interface FarmComputer {
  readonly environmentId: string;
  readonly label: string;
  readonly phase: EnvironmentConnectionPhase;
}
export interface FarmProject {
  readonly environmentId: string;
  readonly id: string;
  readonly title: string;
  /** T3's own project for chats that have none. */
  readonly isScratch?: true;
}
interface FarmMachine {
  readonly env: string;
  readonly name: string;
  readonly kind: Animal;
  readonly ok: boolean;
  readonly seen: number;
}
export interface FarmAgent {
  readonly id: string;
  readonly parent: string | null;
  readonly name: string;
  readonly machine: string;
  readonly kind: Animal;
  readonly model: string;
  readonly project: string;
  /** Which of T3's projects it is in, to look up its icon. */
  readonly icon: string;
  readonly st: AgentState;
  /** It waits for an answer, not for a go-ahead. */
  readonly question: boolean;
  readonly note: string;
  readonly steps: number;
  readonly since: number;
  readonly until: number;
}
interface FarmNews {
  readonly t: number;
  readonly w: string;
  readonly n: string;
  readonly k: Animal;
}
export interface FarmIsland {
  id: string;
  icon: string;
  name: string;
  /** Where chats without a project go. */
  loose: boolean;
  /** The project on each computer that has it, to start a chat there. */
  at: {
    readonly id: string;
    readonly machine: string;
    readonly kind: Animal;
    readonly ok: boolean;
  }[];
  steps: number;
  /** What its chats finished in the last day. */
  today: number;
  first: number;
  last: number;
  n: number;
  log: FarmNews[];
}
export interface FarmState {
  readonly machines: ReadonlyArray<FarmMachine>;
  readonly projects: ReadonlyArray<FarmIsland>;
  readonly agents: ReadonlyArray<FarmAgent>;
  /** A connected computer nobody has picked an animal for. */
  readonly setup: { readonly env: string; readonly name: string } | null;
}

const DONE_FOR_MS = 3 * 86_400_000;
const RESTING_SHOWN = 60;
const BUSY = new Set<AgentState>(["work", "wait", "need"]);

export const agentId = (environmentId: string, threadId: string) => `${environmentId}/${threadId}`;
export function parseAgentId(id: string) {
  const cut = id.indexOf("/");
  return { environmentId: id.slice(0, cut), threadId: id.slice(cut + 1) };
}

const at = (iso: string | null | undefined) => (iso ? Date.parse(iso) : 0);

function agentState(thread: EnvironmentThreadShell, now: number): readonly [AgentState, string] {
  const { runtime, latestRun } = thread;
  if (thread.hasPendingApprovals) return ["need", "It wants your OK before it goes on."];
  if (thread.hasPendingUserInput) return ["need", "It asked you something."];
  if (thread.pendingSubagentRequest) return ["need", "One of its helpers needs you."];
  if (threadRuntimeIsActive(runtime) || thread.remoteWorking) {
    return runtime?.status === "waiting" || thread.blockedOnThreadWait
      ? ["wait", "Waiting for something to finish."]
      : ["work", ""];
  }
  if (backgroundWorkHoldsCompletion(thread.pendingBackgroundTasks)) {
    return ["wait", "Waiting for something in the background."];
  }
  if (at(runtime?.usageLimitResetAt) > now) {
    return ["limit", "It hit its usage limit and can go on after the reset."];
  }
  if (!thread.settledAt) {
    if (thread.hasActionableProposedPlan) return ["need", "Its plan is ready for you to check."];
    if (latestRun?.status === "failed") {
      return ["err", "It hit an error and stopped. Send it a message to get it going again."];
    }
    if (latestRun?.status === "completed" && now - at(latestRun.completedAt) < DONE_FOR_MS) {
      return ["done", "It finished. Ready for you to look at."];
    }
  }
  return latestRun?.status === "interrupted" || latestRun?.status === "cancelled"
    ? ["idle", "It was stopped."]
    : ["idle", "Nobody has sent it anything new."];
}

export function parentOf(thread: EnvironmentThreadShell): string | null {
  if (thread.delegatedFrom) {
    return agentId(thread.delegatedFrom.environmentId, thread.delegatedFrom.threadId);
  }
  return isListedThreadLineage(thread.lineage) || thread.lineage.parentThreadId === null
    ? null
    : agentId(thread.environmentId, thread.lineage.parentThreadId);
}

const ENDED: Readonly<Record<string, string>> = {
  completed: "Finished",
  failed: "Hit an error",
  interrupted: "Was stopped",
  cancelled: "Was stopped",
};

export function farmState(input: {
  readonly computers: ReadonlyArray<FarmComputer>;
  readonly projects: ReadonlyArray<FarmProject>;
  readonly threads: ReadonlyArray<EnvironmentThreadShell>;
  /** Archived chats still count toward what was built. */
  readonly archived: ReadonlyArray<EnvironmentThreadShell>;
  readonly picked: Readonly<Record<string, Animal>>;
  /** Animals agreed on beforehand, by `crewName` of the computer. */
  readonly crew: Readonly<Record<string, Animal>>;
  /** What each project finished in the last day, by `agentId` of the project. */
  readonly finished?: ReadonlyMap<string, number>;
  /** When each computer was last connected, or absent while it is. */
  readonly offlineSince: ReadonlyMap<string, number>;
  readonly now: number;
}): FarmState {
  const homes = new Map<string, FarmMachine>();
  let setup: FarmState["setup"] = null;
  for (const { environmentId, label } of input.computers) {
    const kind = input.picked[environmentId] ?? input.crew[crewName(label)];
    const seen = input.offlineSince.get(environmentId);
    if (kind) {
      const ok = seen === undefined;
      homes.set(environmentId, { env: environmentId, name: label, kind, ok, seen: seen ?? 0 });
    } else setup ??= { env: environmentId, name: label };
  }

  // The same project on two computers is one island, matched by name.
  const islands = new Map<string, FarmIsland>();
  const islandKeys = new Map<string, string>();
  for (const project of input.projects) {
    const home = homes.get(project.environmentId);
    if (!home) continue;
    const key = project.title.trim().toLowerCase();
    islandKeys.set(agentId(project.environmentId, project.id), key);
    if (!islands.has(key)) {
      islands.set(key, {
        id: key,
        icon: agentId(project.environmentId, project.id),
        name: project.title,
        loose: false,
        at: [],
        steps: 0,
        today: 0,
        first: Infinity,
        last: 0,
        n: 0,
        log: [],
      });
    }
    const island = islands.get(key);
    if (island && project.isScratch) island.loose = true;
    if (island) {
      island.today += input.finished?.get(agentId(project.environmentId, project.id)) ?? 0;
    }
    island?.at.push({
      id: agentId(project.environmentId, project.id),
      machine: home.name,
      kind: home.kind,
      ok: home.ok,
    });
  }

  const listed = new Set(input.threads.map((thread) => agentId(thread.environmentId, thread.id)));
  const agents: FarmAgent[] = [];
  const count = (thread: EnvironmentThreadShell, live: boolean) => {
    const home = homes.get(thread.environmentId);
    const project = islandKeys.get(agentId(thread.environmentId, thread.projectId));
    const island = project === undefined ? undefined : islands.get(project);
    if (!home || !island || project === undefined) return;
    const started = at(thread.latestRun?.startedAt);
    const ended = at(thread.latestRun?.completedAt);
    island.steps += thread.itemCount;
    island.n += 1;
    island.first = Math.min(island.first, at(thread.createdAt));
    island.last = Math.max(
      island.last,
      started || at(thread.latestUserMessageAt) || at(thread.createdAt),
    );
    if (!live) return;

    const link = parentOf(thread);
    const parent = link !== null && listed.has(link) ? link : null;
    const isHelper = link !== null && (parent !== null || !thread.delegatedFrom);
    let [st, note] = agentState(thread, input.now);
    if (!home.ok && BUSY.has(st)) [st, note] = ["idle", `${home.name} is offline right now.`];
    if (isHelper && !BUSY.has(st)) return;
    const news = { n: thread.title, k: home.kind };
    if (!isHelper && ended) {
      island.log.push({
        ...news,
        t: ended,
        w: ENDED[thread.latestRun?.status ?? ""] ?? "Finished",
      });
    } else if (!isHelper && started) {
      island.log.push({ ...news, t: started, w: "Started working" });
    }
    agents.push({
      id: agentId(thread.environmentId, thread.id),
      parent,
      name: thread.title || "Untitled chat",
      machine: home.name,
      kind: home.kind,
      model: thread.modelSelection?.model ?? "",
      project,
      icon: agentId(thread.environmentId, thread.projectId),
      st,
      question: st === "need" && !thread.hasPendingApprovals && thread.hasPendingUserInput,
      note,
      steps: thread.itemCount,
      since: BUSY.has(st)
        ? at(thread.runtime?.activityStartedAt) || started || at(thread.updatedAt)
        : ended || at(thread.updatedAt),
      until: st === "limit" ? at(thread.runtime?.usageLimitResetAt) : 0,
    });
  };
  for (const thread of input.threads) if (!thread.deletedAt) count(thread, !thread.archivedAt);
  for (const thread of input.archived) {
    if (!thread.deletedAt && !listed.has(agentId(thread.environmentId, thread.id)))
      count(thread, false);
  }

  const resting = agents.filter((agent) => !BUSY.has(agent.st)).sort((a, b) => b.since - a.since);
  const tooOld = new Set(resting.slice(RESTING_SHOWN * 3));
  const projects = [...islands.values()].sort((a, b) => b.last - a.last);
  for (const island of projects) island.log = island.log.sort((a, b) => b.t - a.t).slice(0, 6);
  return {
    machines: [...homes.values()],
    projects,
    agents: agents.filter((agent) => !tooOld.has(agent)),
    setup,
  };
}
