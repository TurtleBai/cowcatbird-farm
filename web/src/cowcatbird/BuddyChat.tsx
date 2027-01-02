import { scopedThreadKey, scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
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
import { useQuietThreadShell, useSideChats } from "../state/entities";
import { findBuddy, hideBuddy, showBuddy, useBuddyStore } from "./buddies";

const MIN_WIDTH = 360;

/** The buddy of a main chat, and whether it shows beside it. Null for a chat that takes none. */
export function useBuddy(mainRef: ScopedThreadRef | null) {
  const saved = useBuddyStore((state) =>
    mainRef === null ? undefined : state.byThread[scopedThreadKey(mainRef)],
  );
  const chat = findBuddy(useSideChats(mainRef), saved?.id ?? null);
  return { chat, open: chat !== null && saved?.open === true };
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
  const { chat, open } = useBuddy(mainRef);
  const shell = useQuietThreadShell(
    chat === null ? null : scopeThreadRef(mainRef.environmentId, chat.id),
  );
  const status = shell === null || open ? null : resolveThreadStatusPill({ thread: shell });
  const blocked = chat === null && disabledReason !== null;
  const label = open
    ? m(msg("Hide the buddy chat. It stays saved."))
    : chat !== null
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
          if (open) hideBuddy(mainRef);
          else if (chat !== null) openBuddy(mainRef, chat.id);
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
  const { chat, open } = useBuddy(mainRef);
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
  if (chat === null || !open) return null;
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
        key={chat.id}
        parentRef={mainRef}
        surface={{ id: `thread:${chat.id}`, kind: "thread", threadId: chat.id }}
        parentPanel={props.parentPanel}
        onClose={() => hideBuddy(mainRef)}
        onStartNewBuddy={props.onStartNew}
      />
    </div>
  );
}
