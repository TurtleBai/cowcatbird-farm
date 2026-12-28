import { expect, it } from "vite-plus/test";

import { withoutFarm } from "./withoutFarm";

it("never saves a farm tab, and falls back to the tab beside it", () => {
  const farm = { id: "farm", kind: "farm" } as const;
  const diff = { id: "diff", kind: "diff" } as const;
  const saved = withoutFarm({
    alone: { isOpen: true, activeSurfaceId: "farm", surfaces: [farm] },
    beside: { isOpen: true, activeSurfaceId: "farm", surfaces: [diff, farm] },
    none: { isOpen: true, activeSurfaceId: "diff", surfaces: [diff] },
  });
  expect(saved).toEqual({
    alone: { isOpen: false, activeSurfaceId: null, surfaces: [] },
    beside: { isOpen: true, activeSurfaceId: "diff", surfaces: [diff] },
    none: { isOpen: true, activeSurfaceId: "diff", surfaces: [diff] },
  });
});
