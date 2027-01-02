import { create } from "zustand";
import { persist } from "zustand/middleware";

import { onThisComputer } from "./savedState";
import type { WallFilter, WallItem } from "./wall";

interface WallView {
  readonly filter: WallFilter;
  readonly search: string;
  /** The chats that show everything instead of the first few. */
  readonly whole: ReadonlyArray<string>;
  /** The list as it was when you opened one, so taking back a heart does not pull it away. */
  readonly opened: { readonly items: ReadonlyArray<WallItem>; readonly index: number } | null;
  readonly scroll: number;
}

const FRESH: WallView = { filter: "all", search: "", whole: [], opened: null, scroll: 0 };

// The panel goes away when you look at another tab or chat; this is where you were.
const useViews = create<{ readonly byProject: Readonly<Record<string, WallView>> }>(() => ({
  byProject: {},
}));

export const useWallView = (project: string): WallView =>
  useViews((state) => state.byProject[project] ?? FRESH);

export const readWallView = (project: string): WallView =>
  useViews.getState().byProject[project] ?? FRESH;

export const changeWallView = (project: string, change: Partial<WallView>) =>
  useViews.setState((state) => ({
    byProject: { ...state.byProject, [project]: { ...readWallView(project), ...change } },
  }));

/** When you last had the wall open, and since when things count as new. */
interface Visit {
  readonly last: number;
  readonly since: number;
}

const AWAY_MS = 30 * 60_000;

/** Coming back after a while makes what was added in between new. A quick look away does not. */
export function visited(before: Visit | undefined, now: number): Visit {
  if (before === undefined) return { last: now, since: now };
  return { last: now, since: now - before.last > AWAY_MS ? before.last : before.since };
}

const isVisit = (value: unknown): value is Visit => {
  const visit = value as Visit | null;
  return typeof visit?.last === "number" && typeof visit.since === "number";
};

interface WallHabits {
  readonly big: boolean;
  readonly visits: Readonly<Record<string, Visit>>;
}

export const useWallHabits = create<WallHabits>()(
  persist((): WallHabits => ({ big: false, visits: {} }), {
    name: "cowcatbird:wall-habits",
    storage: onThisComputer(),
    merge: (saved) => {
      const habits = saved as Partial<WallHabits> | null | undefined;
      return {
        big: habits?.big === true,
        visits: Object.fromEntries(
          Object.entries(habits?.visits ?? {}).filter(([, visit]) => isVisit(visit)),
        ),
      };
    },
  }),
);

export function visitWall(project: string) {
  useWallHabits.setState((state) => ({
    visits: { ...state.visits, [project]: visited(state.visits[project], Date.now()) },
  }));
}
