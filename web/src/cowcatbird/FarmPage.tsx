import { presentThreadShell } from "@t3tools/client-runtime/state/shell";
import { EnvironmentId, ProjectId, ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useNavigate } from "@tanstack/react-router";
import { msg, useMessages } from "gt-react";
import { useEffect, useRef, type ReactNode } from "react";

import { SidebarInset } from "../components/ui/sidebar";
import { toastManager } from "../components/ui/toast";
import { WorkspacePageHeader } from "../components/WorkspacePageHeader";
import { isElectron } from "../env";
import { useNewThreadHandler } from "../hooks/useHandleNewThread";
import { useThreadActions } from "../hooks/useThreadActions";
import { useArchivedThreadSnapshots } from "../lib/archivedThreadsState";
import { workspaceAreaProps } from "../lib/workspaceFocus";
import { useRightPanelStore } from "../rightPanelStore";
import { appAtomRegistry, subscribeAtomChanges } from "../rpc/atomRegistry";
import { useAllEnvironmentShellsBootstrapped, useProjects } from "../state/entities";
import { useConnectedEnvironmentIds } from "../state/environments";
import { environmentPresentations } from "../state/presentation";
import { environmentProjects } from "../state/projects";
import { environmentThreadShells, threadEnvironment } from "../state/threads";
import { useOrchestrationCommand } from "../state/use-orchestration-command";
import { revealThreadPopout } from "../threadPopoutStore";
import { buildThreadRouteParams } from "../threadRoutes";
import { FARM_NAME } from "./CowcatbirdMark";
import { loadCrew, pickAnimal, readPicked, type Animal, type Crew } from "./animals";
import { farmState, parseAgentId, type FarmState } from "./farmState";
import { setFarmShare, useFarmView, type FarmPlace } from "./farmView";
import { openFarmWindow } from "./farmWindow";
import { ProjectIcons, type FarmIcons } from "./ProjectIcons";

const PUSH_EVERY_MS = 1_000;
const REFRESH_EVERY_MS = 30_000;

type FarmFeed = FarmState &
  FarmIcons & { readonly chat: string | null; readonly homes: Crew["homes"] };

/** What public/farm/index.html reads off its own frame element. */
interface FarmBridge {
  on: (listener: (state: FarmFeed) => void) => void;
  open: (id: string) => void;
  /** Starts a chat in a project, given as "environment/project". */
  start: (projectId: string) => void;
  stop: (id: string) => void;
  /** Moves a finished chat out of the way, like T3's own "Settle". */
  settle: (id: string) => void;
  archive: (id: string) => void;
  /** Closes the chat next to the farm, or gives it the whole window. */
  closeChat: () => void;
  fullChat: () => void;
  pick: (environmentId: string, animal: Animal) => void;
  connect: () => void;
  /** Absent in the pop-out itself. */
  popOut?: () => void;
}

// Outlives the page, so an offline computer keeps its "since" time after a visit to a chat.
const offlineSince = new Map<string, number>();
const lastConnected = new Map<string, number>();

/** Offline only once an attempt fails: "connecting" keeps whatever the computer was before. */
function readComputers() {
  return [...appAtomRegistry.get(environmentPresentations.presentationsAtom)].map(
    ([environmentId, { connection, entry }]) => {
      if (connection.phase === "connected") {
        lastConnected.set(environmentId, Date.now());
        offlineSince.delete(environmentId);
      } else if (connection.phase !== "connecting" && !offlineSince.has(environmentId)) {
        offlineSince.set(environmentId, lastConnected.get(environmentId) ?? 0);
      }
      return { environmentId, label: entry.target.label, phase: connection.phase };
    },
  );
}

/** What T3's home route shows: nothing while the chat layout draws the farm there. */
export function FarmHome({ fallback }: { readonly fallback: ReactNode }) {
  const hasProjects = useProjects().length > 0;
  const bootstrapped = useAllEnvironmentShellsBootstrapped();
  return bootstrapped && !hasProjects ? fallback : null;
}

/** The farm in the main window, by itself or to the left of the chat it opened. */
export function FarmPage({ place }: { readonly place: Exclude<FarmPlace, null> }) {
  const share = useFarmView((view) => view.share);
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
        <FarmFrame beside={beside} />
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

/** The farm in a chat's side panel. The chat you open from it gets the farm beside it too. */
export function FarmPanel() {
  return <FarmFrame onOpenChat={(ref) => useRightPanelStore.getState().open(ref, "farm")} />;
}

/** The farm in its own window. Whatever it opens shows in the main window, which comes forward. */
export function FarmWindowFrame() {
  return <FarmFrame detached />;
}

function FarmFrame({
  onOpenChat,
  detached = false,
  beside,
}: {
  readonly onOpenChat?: (ref: ScopedThreadRef) => void;
  readonly detached?: boolean;
  /** Set in the main window only: whether a chat is open next to the farm. */
  readonly beside?: boolean;
}) {
  const navigate = useNavigate();
  const m = useMessages();
  const startChat = useNewThreadHandler();
  const { settleThread, archiveThread } = useThreadActions();
  const interruptTurn = useOrchestrationCommand(threadEnvironment.interruptTurn, {
    reportFailure: false,
  });
  const { snapshots } = useArchivedThreadSnapshots(useConnectedEnvironmentIds());
  const listener = useRef<((state: FarmFeed) => void) | null>(null);
  const icons = useRef<FarmIcons>({ icons: {}, tile: "" });

  const pushNow = useRef<(() => void) | null>(null);
  const crew = useRef<Crew | null>(null);
  const openChat = useFarmView((view) => (beside ? view.besideThreadId : null));
  const chatNow = useRef<string | null>(null);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- tells the farm's frame which chat is open next to it
  useEffect(() => {
    chatNow.current = openChat;
    pushNow.current?.();
  }, [openChat]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- feeds the farm's frame from the live stores, at most once a second, without re-rendering
  useEffect(() => {
    const push = () => {
      // Without the agreed animals it would ask about computers it already knows.
      if (!crew.current) return;
      listener.current?.({
        ...icons.current,
        chat: chatNow.current,
        homes: crew.current.homes,
        ...farmState({
          computers: readComputers(),
          projects: appAtomRegistry.get(environmentProjects.projectsAtom),
          threads: appAtomRegistry.get(environmentThreadShells.visibleThreadShellsAtom),
          archived: snapshots.flatMap(({ environmentId, snapshot }) =>
            snapshot.threads.map((thread) => presentThreadShell(environmentId, thread)),
          ),
          picked: readPicked(),
          crew: crew.current.animals,
          offlineSince,
          now: Date.now(),
        }),
      });
    };
    pushNow.current = push;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const queue = () => {
      timer ??= setTimeout(() => {
        timer = undefined;
        push();
      }, PUSH_EVERY_MS);
    };
    const stops = [
      subscribeAtomChanges(environmentPresentations.presentationsAtom, queue),
      subscribeAtomChanges(environmentProjects.projectsAtom, queue),
      subscribeAtomChanges(environmentThreadShells.visibleThreadShellsAtom, queue),
    ];
    const refresh = setInterval(queue, REFRESH_EVERY_MS);
    void loadCrew().then((loaded) => {
      crew.current = loaded;
      push();
    });
    return () => {
      pushNow.current = null;
      clearTimeout(timer);
      clearInterval(refresh);
      for (const stop of stops) stop();
    };
  }, [snapshots]);

  const attach = (frame: HTMLIFrameElement | null) => {
    if (!frame) return;
    const failed = (title: string) => toastManager.add({ type: "error", title });
    const bridge: FarmBridge = {
      on: (next) => {
        listener.current = next;
        pushNow.current?.();
      },
      open: (id) => {
        const ref = threadRefOf(id);
        if (beside !== undefined) useFarmView.setState({ besideThreadId: ref.threadId });
        if (detached) {
          if (revealThreadPopout(ref)) return;
          void window.desktopBridge?.revealWindow();
        }
        onOpenChat?.(ref);
        void navigate({ to: "/$environmentId/$threadId", params: buildThreadRouteParams(ref) });
      },
      start: (id) => {
        const { environmentId, threadId: projectId } = parseAgentId(id);
        if (detached) void window.desktopBridge?.revealWindow();
        if (beside !== undefined) useFarmView.setState({ opening: true });
        void startChat({
          environmentId: EnvironmentId.make(environmentId),
          projectId: ProjectId.make(projectId),
        })
          .then((opened) => {
            if (beside !== undefined && opened) {
              useFarmView.setState({ besideThreadId: opened.threadId });
            }
          })
          .catch(() => failed(m(msg("Could not start a new chat"))))
          .finally(() => useFarmView.setState({ opening: false }));
      },
      stop: (id) => {
        const { environmentId, threadId } = threadRefOf(id);
        void interruptTurn({ environmentId, input: { threadId } }).then((result) => {
          if (result._tag === "Failure") failed(m(msg("Could not stop it")));
        });
      },
      settle: (id) => {
        void settleThread(threadRefOf(id)).then((result) => {
          if (result._tag === "Failure") failed(m(msg("Could not mark it as done")));
        });
      },
      archive: (id) => {
        void archiveThread(threadRefOf(id)).then((result) => {
          if (result._tag === "Failure") failed(m(msg("Could not archive it")));
        });
      },
      closeChat: () => {
        void navigate({ to: "/" }).then(() => useFarmView.setState({ besideThreadId: null }));
      },
      fullChat: () => useFarmView.setState({ besideThreadId: null }),
      pick: (environmentId, animal) => {
        pickAnimal(environmentId, animal);
        pushNow.current?.();
      },
      connect: () => {
        if (detached) void window.desktopBridge?.revealWindow();
        void navigate({ to: "/settings/connections" });
      },
      ...(detached ? {} : { popOut: () => openFarmWindow(m) }),
    };
    Object.assign(frame, { farm: bridge });
  };

  return (
    <>
      <ProjectIcons
        onChange={(next) => {
          icons.current = next;
          pushNow.current?.();
        }}
      />
      {/* oxlint-disable-next-line react/iframe-missing-sandbox -- our own page, which reads its data off this element */}
      <iframe
        ref={attach}
        title={FARM_NAME}
        src="/farm/index.html"
        className="min-h-0 w-full flex-1 border-0"
        // The pop-out can draw before its copy of the app's styles has loaded.
        style={detached ? { flex: 1, minHeight: 0, width: "100%", border: 0 } : undefined}
        onLoad={(event) => {
          if (!detached) forwardShortcuts(event.currentTarget);
        }}
      />
    </>
  );
}

function threadRefOf(id: string): ScopedThreadRef {
  const { environmentId, threadId } = parseAgentId(id);
  return {
    environmentId: EnvironmentId.make(environmentId),
    threadId: ThreadId.make(threadId),
  };
}

/** Keys pressed inside the frame never reach T3, so its shortcuts are passed up. */
function forwardShortcuts(frame: HTMLIFrameElement) {
  frame.contentWindow?.addEventListener("keydown", (event) => {
    if (!event.ctrlKey && !event.metaKey && !event.altKey && !/^F\d+$/.test(event.key)) return;
    const copy = new KeyboardEvent("keydown", {
      ...keyInit(event),
      bubbles: true,
      cancelable: true,
    });
    if (!document.body.dispatchEvent(copy)) event.preventDefault();
  });
}

const keyInit = ({ key, code, ctrlKey, metaKey, altKey, shiftKey, repeat }: KeyboardEvent) => ({
  key,
  code,
  ctrlKey,
  metaKey,
  altKey,
  shiftKey,
  repeat,
});
