import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { isListedThreadLineage } from "@t3tools/contracts/orchestrationV2";
import { useNavigate } from "@tanstack/react-router";
import { msg, useMessages } from "gt-react";

import { useAssetUrlState } from "../assets/assetUrls";
import { resolveProtocolRelativeMediaUrl } from "../components/media/mediaContent";
import { toastManager } from "../components/ui/toast";
import { useComposerHandleContext } from "../composerHandleContext";
import { useRightPanelStore } from "../rightPanelStore";
import { readThreadShell } from "../state/entities";
import { buildThreadRouteParams } from "../threadRoutes";
import { showIfBuddy } from "./buddies";
import type { WallItem } from "./wall";

/** Where the file can be loaded from; null while the computer is asked, or when it is gone. */
export function useWallSource(
  item: WallItem,
  environmentId: ScopedThreadRef["environmentId"],
  wanted = true,
): { readonly src: string | null; readonly gone: boolean } {
  const url = useAssetUrlState(
    environmentId,
    item.local && wanted ? { _tag: "media-file", threadId: item.threadId, path: item.id } : null,
  );
  if (!item.local) return { src: resolveProtocolRelativeMediaUrl(item.id), gone: false };
  return {
    src: url._tag === "Success" ? url.url : null,
    gone: wanted && url._tag === "Failure",
  };
}

/** Stops the download of a player that is gone. */
export function letGo(player: HTMLMediaElement | null) {
  if (player === null) return undefined;
  return () => {
    // React can put the same player back in the same moment, and then it plays on.
    queueMicrotask(() => {
      if (player.isConnected) return;
      player.pause();
      player.removeAttribute("src");
      player.load();
    });
  };
}

let sounding: HTMLMediaElement | null = null;

/** One sound at a time. */
export function takeTurn(player: HTMLMediaElement) {
  if (sounding !== player) sounding?.pause();
  sounding = player;
}

/** Opens the chat that made something: a helper next to this chat, a main chat in its own right. */
export function useOpenMaker(threadRef: ScopedThreadRef) {
  const navigate = useNavigate();
  return (threadId: ThreadId) => {
    if (showIfBuddy(threadRef, threadId)) return;
    const ref = scopeThreadRef(threadRef.environmentId, threadId);
    const lineage = readThreadShell(ref)?.lineage;
    if (lineage !== undefined && isListedThreadLineage(lineage)) {
      void navigate({ to: "/$environmentId/$threadId", params: buildThreadRouteParams(ref) });
    } else {
      useRightPanelStore.getState().openThread(threadRef, threadId);
    }
  };
}

/** Adds text to this chat's message box. Null where there is no message box. */
export function usePutInMessage(): ((text: string) => boolean) | null {
  const m = useMessages();
  const composer = useComposerHandleContext();
  if (composer === null) return null;
  return (text) => {
    if (composer.current?.insertTextAtEnd(text, { ensureLeadingBoundary: true })) {
      composer.current.focusAtEnd();
      return true;
    }
    toastManager.add({
      type: "error",
      title: m(msg("The message box is busy. Answer its question first.")),
    });
    return false;
  };
}
