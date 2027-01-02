import type { ThreadId } from "@t3tools/contracts/baseSchemas";
import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { create } from "zustand";

import { useComposerDraftStore } from "../composerDraftStore";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useAllEnvironmentShellsBootstrapped, useProjects } from "../state/entities";
import type { ThreadRouteTarget } from "../threadRoutes";

export const LOOK_KEY = "cowcatbird:look";
const SHARE_KEY = "cowcatbird:share";
const SHARE_MIN = 0.3;
const SHARE_MAX = 0.75;

const clampShare = (share: number) => Math.min(SHARE_MAX, Math.max(SHARE_MIN, share));

/** The home page: the simple tiles, or the 3D farm. */
export type HomeLook = "simple" | "farm";

interface FarmView {
  readonly look: HomeLook;
  /** The chat the farm opened next to itself, which keeps the farm on screen. */
  readonly besideThreadId: ThreadId | null;
  /** A new chat is on its way, and its id is not known yet. */
  readonly opening: boolean;
  /** How much of the width the farm keeps. */
  readonly share: number;
}

/** Where the farm shows in the main window: alone, next to a chat it opened, or not at all. */
export const useFarmView = create<FarmView>(() => ({
  look: localStorage.getItem(LOOK_KEY) === "farm" ? "farm" : "simple",
  besideThreadId: null,
  opening: false,
  share: clampShare(Number(localStorage.getItem(SHARE_KEY)) || 0.56),
}));

export function setHomeLook(look: HomeLook) {
  localStorage.setItem(LOOK_KEY, look);
  useFarmView.setState({ look, besideThreadId: null });
}

export function setFarmShare(share: number) {
  const next = clampShare(share);
  localStorage.setItem(SHARE_KEY, String(next));
  useFarmView.setState({ share: next });
}

function useTargetThreadId(target: ThreadRouteTarget | null): ThreadId | null {
  const draftId = target?.kind === "draft" ? target.draftId : null;
  // A sent draft becomes a thread with the same id, so the farm stays through that.
  const draftThreadId = useComposerDraftStore((store) =>
    draftId === null
      ? null
      : (store.getDraftSession(draftId)?.threadId ??
        store.getPromotedDraftRedirect(draftId)?.threadId ??
        null),
  );
  return target?.kind === "server" ? target.threadRef.threadId : draftThreadId;
}

export type FarmPlace = "page" | "beside" | null;

export function useFarmPlace(target: ThreadRouteTarget | null): FarmPlace {
  const home = useRouterState({ select: (state) => state.location.pathname === "/" });
  const hasProjects = useProjects().length > 0;
  const bootstrapped = useAllEnvironmentShellsBootstrapped();
  const roomForBoth = useMediaQuery("(min-width: 900px)");
  const threadId = useTargetThreadId(target);
  // On the way to its chat the page still shows the last one, or none at all. The farm stays through
  // that, or it would load again.
  const beside = useFarmView((view) => view.opening || view.besideThreadId !== null);
  const place: FarmPlace =
    target === null && home
      ? hasProjects || !bootstrapped
        ? "page"
        : null
      : beside && roomForBoth
        ? "beside"
        : null;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- a chat opened later from the sidebar is not the farm's anymore
  useEffect(() => {
    if (threadId !== null && useFarmView.getState().besideThreadId !== threadId) {
      useFarmView.setState({ besideThreadId: null });
    }
  }, [threadId]);
  return place;
}
