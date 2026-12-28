import type { ThreadRightPanelState } from "../rightPanelStore";

/**
 * Side panel state as it is saved. Farm tabs stay out of it: the official T3 build reads the same
 * storage and does not know them, and people switch back to it when something breaks.
 */
export function withoutFarm(
  byThreadKey: Readonly<Record<string, ThreadRightPanelState>>,
): Record<string, ThreadRightPanelState> {
  return Object.fromEntries(
    Object.entries(byThreadKey).map(([key, thread]) => {
      const surfaces = thread.surfaces.filter((surface) => surface.kind !== "farm");
      if (surfaces.length === thread.surfaces.length) return [key, thread];
      return [
        key,
        {
          ...thread,
          surfaces,
          isOpen: thread.isOpen && surfaces.length > 0,
          activeSurfaceId:
            thread.activeSurfaceId === "farm"
              ? (surfaces.at(-1)?.id ?? null)
              : thread.activeSurfaceId,
        },
      ];
    }),
  );
}
