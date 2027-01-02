import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { msg, useMessages } from "gt-react";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

import { SidebarInset } from "../components/ui/sidebar";
import { WorkspacePageHeader } from "../components/WorkspacePageHeader";
import { isElectron } from "../env";
import { readRightPanelSheetLayout } from "../hooks/useRightPanelSheetLayout";
import { workspaceAreaProps } from "../lib/workspaceFocus";
import { selectActiveRightPanel, useRightPanelStore } from "../rightPanelStore";
import { useAllEnvironmentShellsBootstrapped, useProjects } from "../state/entities";
import { FARM_NAME } from "./CowcatbirdMark";
import { showFarm, type FarmHost } from "./farmHost";
import { setFarmShare, useFarmView, type FarmPlace } from "./farmView";
import { HayLanes } from "./HayLanes";
import { HayYard } from "./HayYard";
import { useFarmActions, useLiveFarm } from "./liveFarm";
import { ProjectIcons, type FarmIcons } from "./ProjectIcons";

/** What T3's home route shows: nothing while the chat layout draws the farm there. */
export function FarmHome({ fallback }: { readonly fallback: ReactNode }) {
  const hasProjects = useProjects().length > 0;
  const bootstrapped = useAllEnvironmentShellsBootstrapped();
  return bootstrapped && !hasProjects ? fallback : null;
}

/** The farm in the main window, by itself or to the left of the chat it opened. */
export function FarmPage({ place }: { readonly place: Exclude<FarmPlace, null> }) {
  const share = useFarmView((view) => view.share);
  const look = useFarmView((view) => view.look);
  const beside = place === "beside";
  return (
    <>
      <SidebarInset
        {...workspaceAreaProps("home", 1, FARM_NAME)}
        role={beside ? "complementary" : "main"}
        className="h-dvh min-h-0 overflow-hidden overscroll-y-none"
        style={beside ? { flex: `0 0 ${share * 100}%`, width: 0 } : undefined}
      >
        {isElectron ? <WorkspacePageHeader electron reserveNativeControls={!beside} /> : null}
        {look === "simple" ? (
          <HayYard onOpenChat={openBesideLanes} />
        ) : (
          <FarmFrame beside={beside} />
        )}
      </SidebarInset>
      {beside ? <FarmDivider /> : null}
    </>
  );
}

/** Drag it, or use the arrow keys, to give the farm or the chat more room. */
function FarmDivider() {
  const m = useMessages();
  const share = useFarmView((view) => view.share);
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={m(msg("Farm width"))}
      aria-valuenow={Math.round(share * 100)}
      tabIndex={0}
      className="relative z-10 w-px shrink-0 cursor-col-resize touch-none bg-border before:absolute before:inset-y-0 before:-inset-x-1.5 focus-visible:bg-ring focus-visible:outline-none"
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const row = event.currentTarget.parentElement?.getBoundingClientRect();
        const farm = event.currentTarget.previousElementSibling?.getBoundingClientRect();
        if (row && farm) setFarmShare((event.clientX - farm.left) / (row.right - farm.left));
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") setFarmShare(share - 0.03);
        if (event.key === "ArrowRight") setFarmShare(share + 0.03);
      }}
    />
  );
}

const openLanes = (ref: ScopedThreadRef) => useRightPanelStore.getState().open(ref, "farm");

/** A chat opened from the home page gets the lanes next to it, unless it already shows something there. */
function openBesideLanes(ref: ScopedThreadRef) {
  if (readRightPanelSheetLayout(window)) return;
  if (selectActiveRightPanel(useRightPanelStore.getState().byThreadKey, ref) === null) {
    openLanes(ref);
  }
}

/** The lanes in a chat's side panel. The chat you open from them gets them too. */
export function FarmPanel({ threadRef }: { readonly threadRef: ScopedThreadRef }) {
  return <HayLanes current={threadRef} onOpenChat={openLanes} />;
}

/** The farm in its own window. Whatever it opens shows in the main window, which comes forward. */
export function FarmWindowFrame() {
  const look = useFarmView((view) => view.look);
  return look === "simple" ? <HayYard detached /> : <FarmFrame detached />;
}

function FarmFrame({
  detached = false,
  beside,
}: {
  readonly detached?: boolean;
  /** Set in the main window only: whether a chat is open next to the farm. */
  readonly beside?: boolean;
}) {
  const slot = useRef<HTMLDivElement>(null);
  const host = useRef<FarmHost | null>(null);
  const icons = useRef<FarmIcons>({ icons: {}, tile: "" });
  const openChat = useFarmView((view) => (beside ? view.besideThreadId : null));
  const chatNow = useRef<string | null>(null);
  const push = useLiveFarm(
    (state, homes) =>
      host.current?.send({ ...icons.current, chat: chatNow.current, homes, ...state }),
    { withArchived: true },
  );
  const actions = useFarmActions({ detached, beside, onPicked: push });

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- tells the farm's frame which chat is open next to it
  useEffect(() => {
    chatNow.current = openChat;
    push();
  }, [openChat, push]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- puts the farm's frame, which outlives this component, in place and hands it back on unmount
  useLayoutEffect(() => {
    if (!slot.current) return;
    const shown = showFarm(slot.current, { onReady: push });
    host.current = shown;
    return () => {
      host.current = null;
      shown.release();
    };
  }, [push]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the farm's buttons live in its frame, so they are handed this render's actions
  useLayoutEffect(() => {
    host.current?.use(actions);
  });

  return (
    <>
      <ProjectIcons
        onChange={(next) => {
          icons.current = next;
          push();
        }}
      />
      <div
        ref={slot}
        className="relative min-h-0 w-full flex-1"
        // The pop-out can draw before its copy of the app's styles has loaded.
        style={detached ? { flex: 1, minHeight: 0, width: "100%" } : undefined}
      />
    </>
  );
}
