import { expect, it } from "vite-plus/test";

import { withoutOurTabs } from "./withoutOurTabs";

it("never saves our own tabs, and falls back to the tab beside it", () => {
  const farm = { id: "farm", kind: "farm" } as const;
  const wall = { id: "wall", kind: "wall" } as const;
  const diff = { id: "diff", kind: "diff" } as const;
  const saved = withoutOurTabs({
    alone: { isOpen: true, activeSurfaceId: "farm", surfaces: [farm] },
    beside: { isOpen: true, activeSurfaceId: "farm", surfaces: [diff, farm] },
    both: { isOpen: true, activeSurfaceId: "wall", surfaces: [farm, diff, wall] },
    none: { isOpen: true, activeSurfaceId: "diff", surfaces: [diff] },
  });
  expect(saved).toEqual({
    alone: { isOpen: false, activeSurfaceId: null, surfaces: [] },
    beside: { isOpen: true, activeSurfaceId: "diff", surfaces: [diff] },
    both: { isOpen: true, activeSurfaceId: "diff", surfaces: [diff] },
    none: { isOpen: true, activeSurfaceId: "diff", surfaces: [diff] },
  });
});
