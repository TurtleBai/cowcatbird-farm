import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import { describe, expect, it } from "vite-plus/test";

import { addFinished } from "./finishedRuns";

const NOW = Date.parse("2027-01-02T12:00:00Z");
const HOUR = 3_600_000;

const thread = (runId: string, hoursAgo: number, parentThreadId: string | null = null) =>
  ({
    environmentId: "pc",
    projectId: "p",
    lineage: {
      parentThreadId,
      relationshipToParent: parentThreadId ? "subagent" : null,
      rootThreadId: "a",
    },
    latestRun: {
      runId,
      status: "completed",
      completedAt: new Date(NOW - hoursAgo * HOUR).toISOString(),
    },
  }) as unknown as EnvironmentThreadShell;

describe("addFinished", () => {
  it("keeps the runs a chat finished before its latest one, for a day", () => {
    const first = addFinished({}, [thread("run1", 1)], NOW);
    const second = addFinished(first, [thread("run2", 0)], NOW);
    expect(Object.keys(second)).toEqual(["pc/run1", "pc/run2"]);
    expect(addFinished(second, [thread("run2", 0)], NOW)).toEqual(second);
    expect(Object.keys(addFinished(second, [], NOW + 23.5 * HOUR))).toEqual(["pc/run2"]);
  });

  it("skips old runs and helpers", () => {
    expect(addFinished({}, [thread("old", 25), thread("helper", 1, "a")], NOW)).toEqual({});
  });
});
