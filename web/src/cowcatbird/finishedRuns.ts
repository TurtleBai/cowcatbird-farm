import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";

import { agentId, parentOf } from "./farmState";

const KEY = "cowcatbird:finished";
const DAY_MS = 86_400_000;

/** When each finished run ended, and the project it was in. */
type Finished = Readonly<Record<string, readonly [project: string, ended: number]>>;

/**
 * Adds what `threads` finished in the last day and drops what is older. T3 only lists a chat's latest
 * run, so the ones before it are only known to whoever wrote them down. Helpers do not count.
 */
export function addFinished(
  known: Finished,
  threads: ReadonlyArray<EnvironmentThreadShell>,
  now: number,
): Finished {
  const recent = Object.entries(known).filter(([, [, ended]]) => now - ended < DAY_MS);
  const seen = new Set(recent.map(([runId]) => runId));
  for (const thread of threads) {
    const run = thread.latestRun;
    if (run?.status !== "completed" || !run.completedAt || parentOf(thread) !== null) continue;
    const ended = Date.parse(run.completedAt);
    const key = agentId(thread.environmentId, run.runId);
    if (now - ended >= DAY_MS || seen.has(key)) continue;
    recent.push([key, [agentId(thread.environmentId, thread.projectId), ended]]);
  }
  return Object.fromEntries(recent);
}

let finished: Finished | null = null;

function read(): Finished {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {}) as Finished;
  } catch {
    return {};
  }
}

/** How much each project finished in the last day, by `agentId` of the project. */
export function countFinished(
  threads: ReadonlyArray<EnvironmentThreadShell>,
  now: number,
): ReadonlyMap<string, number> {
  const before = finished ?? read();
  finished = addFinished(before, threads, now);
  const text = JSON.stringify(finished);
  if (text !== JSON.stringify(before)) localStorage.setItem(KEY, text);
  const counts = new Map<string, number>();
  for (const [project] of Object.values(finished)) {
    counts.set(project, (counts.get(project) ?? 0) + 1);
  }
  return counts;
}
