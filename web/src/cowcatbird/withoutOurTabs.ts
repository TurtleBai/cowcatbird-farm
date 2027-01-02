import type { ThreadRightPanelState } from "../rightPanelStore";
import type { OurTab } from "./ourTabs";

const OURS: ReadonlySet<string> = new Set<OurTab>(["farm", "wall"]);

/**
 * Side panel state as it is saved. Our own tabs stay out of it: the official T3 build reads the same
 * storage and does not know them, and people switch back to it when something breaks.
 */
export function withoutOurTabs(
  byThreadKey: Readonly<Record<string, ThreadRightPanelState>>,
): Record<string, ThreadRightPanelState> {
  return Object.fromEntries(
    Object.entries(byThreadKey).map(([key, thread]) => {
      const surfaces = thread.surfaces.filter((surface) => !OURS.has(surface.kind));
      if (surfaces.length === thread.surfaces.length) return [key, thread];
      return [
        key,
        {
          ...thread,
          surfaces,
          isOpen: thread.isOpen && surfaces.length > 0,
          activeSurfaceId: OURS.has(thread.activeSurfaceId ?? "")
            ? (surfaces.at(-1)?.id ?? null)
            : thread.activeSurfaceId,
        },
      ];
    }),
  );
}
