import { scopedThreadKey, scopeThreadRef } from "@t3tools/client-runtime/environment";
import { ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useNavigate } from "@tanstack/react-router";
import { msg, useMessages } from "gt-react";
import { Columns2Icon } from "lucide-react";
import { useLayoutEffect, useState, type CSSProperties } from "react";

import SideThreadPane from "../components/chat/SideThreadPane";
import { RightPanelResizeHandle } from "../components/preview/RightPanelResizeHandle";
import { resolveThreadStatusPill } from "../components/Sidebar.logic";
import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { Toggle } from "../components/ui/toggle";
import { RESIZABLE_WIDTH_PROPERTY, useResizableWidth } from "../hooks/useResizableWidth";
import { observeResize } from "../lib/observeResize";
import type { SideChatParentPanel } from "../lib/sideChatPane";
import { cn } from "../lib/utils";
import { requestWorkspaceFocus, workspaceAreaProps } from "../lib/workspaceFocus";
import { useRightPanelStore } from "../rightPanelStore";
import { useForks, useQuietThreadShell, useSideChats } from "../state/entities";
import { buildThreadRouteParams } from "../threadRoutes";
import { findBuddy, hasBuddyTitle, hideBuddy, showBuddy, useBuddyStore } from "./buddies";

const MIN_WIDTH = 360;

/** The buddy of a main chat, and whether it shows beside it. Null for a chat that takes none. */
export function useBuddy(mainRef: ScopedThreadRef | null) {
  const saved = useBuddyStore((state) =>
    mainRef === null ? undefined : state.byThread[scopedThreadKey(mainRef)],
  );
  const remembered = saved?.id ?? null;
  const chats = [...useForks(mainRef), ...useSideChats(mainRef)];
  // One that was settled long ago is not in the list, but it can still be opened.
  const id =
    findBuddy(chats, remembered)?.id ?? (remembered === null ? null : ThreadId.make(remembered));
  return { id, open: id !== null && saved?.open === true };
}

/** The main chat of a buddy that is open by itself. */
function useMainOf(ref: ScopedThreadRef): ScopedThreadRef | null {
  const chat = useQuietThreadShell(ref);
  const parentId = chat?.lineage.parentThreadId ?? null;
  const main = useQuietThreadShell(
    parentId === null ? null : scopeThreadRef(ref.environmentId, parentId),
  );
  const isBuddy = useBuddyStore(
    (state) =>
      main !== null &&
      chat !== null &&
      (hasBuddyTitle(chat.title) ||
        state.byThread[scopedThreadKey(scopeThreadRef(ref.environmentId, main.id))]?.id ===
          chat.id),
  );
  return isBuddy && main !== null ? scopeThreadRef(ref.environmentId, main.id) : null;
}

/** Shows a buddy beside its main chat, ready to type in. */
export function openBuddy(mainRef: ScopedThreadRef, id: ScopedThreadRef["threadId"]): void {
  const panels = useRightPanelStore.getState();
  // A panel over the whole window would hide it, and one chat in two places would be confusing.
  panels.setMaximized(mainRef, false);
  panels.closeSurface(mainRef, `thread:${id}`);
  showBuddy(mainRef, id);
  requestWorkspaceFocus({
    area: "buddy",
    selector: `[data-side-chat-pane="${CSS.escape(id)}"] [data-workspace-area="composer"] [contenteditable="true"]`,
  });
}

/** Opens and hides the buddy. The dot tells what it is doing while it is hidden. */
export function BuddyButton(props: {
  readonly mainRef: ScopedThreadRef;
  readonly disabledReason: string | null;
  readonly onStart: () => void;
}) {
  const { mainRef, disabledReason } = props;
  const m = useMessages();
  const navigate = useNavigate();
  const { id, open } = useBuddy(mainRef);
  const mainOfThis = useMainOf(mainRef);
  const shell = useQuietThreadShell(id === null ? null : scopeThreadRef(mainRef.environmentId, id));
  const status = shell === null || open ? null : resolveThreadStatusPill({ thread: shell });
  const blocked = mainOfThis === null && id === null && disabledReason !== null;
  const label =
    mainOfThis !== null
      ? m(msg("Show this chat next to its main chat"))
      : open
        ? m(msg("Hide the buddy chat. It stays saved."))
        : id !== null
          ? status === null
            ? m(msg("Open the buddy chat"))
            : m(msg`Open the buddy chat (${{ status: m(status.label) }})`)
          : (disabledReason ?? m(msg("Start a second chat beside this one")));
  return (
    <SharedTooltipTrigger
      render={<span className="flex shrink-0 [-webkit-app-region:no-drag]" />}
      label={label}
      side="bottom"
    >
      <Toggle
        className="[-webkit-app-region:no-drag]"
        pressed={open}
        disabled={blocked}
        aria-label={label}
        data-buddy-toggle
        variant="ghost"
        size="sm"
        onPressedChange={() => {
          if (mainOfThis !== null) {
            openBuddy(mainOfThis, mainRef.threadId);
            void navigate({
              to: "/$environmentId/$threadId",
              params: buildThreadRouteParams(mainOfThis),
            });
          } else if (open) hideBuddy(mainRef);
          else if (id !== null) openBuddy(mainRef, id);
          else props.onStart();
        }}
      >
        <span className="flex items-center gap-1.5">
          <Columns2Icon className="size-4" />
          <span className="max-sm:hidden">{m(msg("Buddy"))}</span>
          {status === null ? null : (
            <span
              aria-hidden
              className={cn(
                "size-1.5 rounded-full",
                status.dotClass,
                status.pulse && "motion-safe:animate-pulse",
              )}
            />
          )}
        </span>
      </Toggle>
    </SharedTooltipTrigger>
  );
}

/**
 * The buddy's half of the chat area. Too narrow for two, it covers the main chat instead.
 * `BuddyPane` must be the main chat's next sibling.
 */
export function BuddyPane(props: {
  readonly mainRef: ScopedThreadRef;
  readonly parentPanel: SideChatParentPanel;
  readonly onStartNew: () => void;
}) {
  const { mainRef } = props;
  const m = useMessages();
  const { id, open } = useBuddy(mainRef);
  const [pane, setPane] = useState<HTMLDivElement | null>(null);
  const [room, setRoom] = useState(0);
  const covers = room > 0 && room < MIN_WIDTH * 2;
  const { width, handlers } = useResizableWidth({
    storageKey: "cowcatbird:buddy-width",
    defaultWidth: Math.round(room / 2),
    minWidth: MIN_WIDTH,
    maxWidth: Math.max(MIN_WIDTH, room - MIN_WIDTH),
    edge: "left",
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- measures the chat area before paint and follows its size
  useLayoutEffect(() => {
    const row = pane?.parentElement;
    if (!row) return;
    const measure = () => setRoom(row.clientWidth);
    measure();
    return observeResize(row, measure);
  }, [pane]);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- a covered main chat must not take the keyboard, and it is not this component's element
  useLayoutEffect(() => {
    const main = pane?.previousElementSibling;
    if (!covers || !main) return;
    main.toggleAttribute("inert", true);
    return () => main.removeAttribute("inert");
  }, [pane, covers]);
  if (id === null || !open) return null;
  return (
    <div
      ref={setPane}
      data-buddy-pane
      {...workspaceAreaProps("buddy", 3.5, m(msg("Buddy chat")))}
      className={cn(
        "z-10 min-h-0 min-w-0 bg-background outline-none",
        covers
          ? "absolute inset-0"
          : "relative w-(--resizable-width) shrink-0 border-l border-border",
      )}
      style={{ [RESIZABLE_WIDTH_PROPERTY]: `${width}px` } as CSSProperties}
    >
      {covers ? null : (
        <RightPanelResizeHandle handlers={handlers} label={m(msg("Resize the buddy chat"))} />
      )}
      <SideThreadPane
        key={id}
        parentRef={mainRef}
        surface={{ id: `thread:${id}`, kind: "thread", threadId: id }}
        parentPanel={props.parentPanel}
        onClose={() => hideBuddy(mainRef)}
        onStartNewBuddy={props.onStartNew}
      />
    </div>
  );
}
