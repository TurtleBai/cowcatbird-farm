import { presentThreadShell } from "@t3tools/client-runtime/state/shell";
import { EnvironmentId, ProjectId, ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useNavigate } from "@tanstack/react-router";
import { msg, useMessages } from "gt-react";
import { useEffect, useRef } from "react";

import { toastManager } from "../components/ui/toast";
import { useNewThreadHandler } from "../hooks/useHandleNewThread";
import { useStableCallback } from "../hooks/useStableCallback";
import { useThreadActions } from "../hooks/useThreadActions";
import { useArchivedThreadSnapshots } from "../lib/archivedThreadsState";
import { appAtomRegistry, subscribeAtomChanges } from "../rpc/atomRegistry";
import { useConnectedEnvironmentIds } from "../state/environments";
import { environmentPresentations } from "../state/presentation";
import { environmentProjects } from "../state/projects";
import { environmentThreadShells, threadEnvironment } from "../state/threads";
import { useOrchestrationCommand } from "../state/use-orchestration-command";
import { revealThreadPopout } from "../threadPopoutStore";
import { buildThreadRouteParams } from "../threadRoutes";
import { loadCrew, pickAnimal, readPicked, type Crew } from "./animals";
import type { FarmBridge } from "./farmHost";
import { farmState, parseAgentId, type FarmState } from "./farmState";
import { setHomeLook, useFarmView } from "./farmView";
import { openFarmWindow } from "./farmWindow";
import { countFinished } from "./finishedRuns";

const PUSH_EVERY_MS = 1_000;
const REFRESH_EVERY_MS = 30_000;
const NO_COMPUTERS: ReadonlyArray<EnvironmentId> = [];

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

/**
 * Every chat on every computer, at most once a second. `onNews` gets it without a render, and the
 * returned function asks for it right away.
 */
export function useLiveFarm(
  onNews: (state: FarmState, homes: Crew["homes"], now: number) => void,
  { withArchived }: { readonly withArchived: boolean },
): () => void {
  const connected = useConnectedEnvironmentIds();
  const { snapshots } = useArchivedThreadSnapshots(withArchived ? connected : NO_COMPUTERS);
  const report = useStableCallback(onNews);
  const pushNow = useRef<(() => void) | null>(null);
  const crew = useRef<Crew | null>(null);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- follows the live stores, at most once a second, without re-rendering
  useEffect(() => {
    const push = () => {
      // Without the agreed animals it would ask about computers it already knows.
      if (!crew.current) return;
      const now = Date.now();
      const threads = appAtomRegistry.get(environmentThreadShells.visibleThreadShellsAtom);
      const state = farmState({
        computers: readComputers(),
        projects: appAtomRegistry.get(environmentProjects.projectsAtom),
        threads,
        finished: countFinished(threads, now),
        archived: snapshots.flatMap(({ environmentId, snapshot }) =>
          snapshot.threads.map((thread) => presentThreadShell(environmentId, thread)),
        ),
        picked: readPicked(),
        crew: crew.current.animals,
        offlineSince,
        now,
      });
      report(state, crew.current.homes, now);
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
      pushNow.current?.();
    });
    return () => {
      pushNow.current = null;
      clearTimeout(timer);
      clearInterval(refresh);
      for (const stop of stops) stop();
    };
  }, [report, snapshots]);

  return useStableCallback(() => pushNow.current?.());
}

export interface FarmActionOptions {
  readonly onOpenChat?: ((ref: ScopedThreadRef) => void) | undefined;
  /** In the pop-out: whatever it opens shows in the main window, which comes forward. */
  readonly detached?: boolean | undefined;
  /** Set for the 3D farm in the main window only: whether a chat is open next to it. */
  readonly beside?: boolean | undefined;
  /** An animal was picked for a computer. */
  readonly onPicked: () => void;
}

/** Everything you can do from the farm, whichever way it is drawn. */
export function useFarmActions({
  onOpenChat,
  detached = false,
  beside,
  onPicked,
}: FarmActionOptions): FarmBridge {
  const navigate = useNavigate();
  const m = useMessages();
  const startChat = useNewThreadHandler();
  const { settleThread, archiveThread } = useThreadActions();
  const interruptTurn = useOrchestrationCommand(threadEnvironment.interruptTurn, {
    reportFailure: false,
  });
  const failed = (title: string) => toastManager.add({ type: "error", title });
  return {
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
      onPicked();
    },
    connect: () => {
      if (detached) void window.desktopBridge?.revealWindow();
      void navigate({ to: "/settings/connections" });
    },
    simple: () => {
      setHomeLook("simple");
      // With a chat open next to the 3D farm, the simple home page is a page away.
      if (beside) void navigate({ to: "/" });
    },
    ...(detached ? {} : { popOut: () => openFarmWindow(m) }),
    front: beside === false,
  };
}

function threadRefOf(id: string): ScopedThreadRef {
  const { environmentId, threadId } = parseAgentId(id);
  return {
    environmentId: EnvironmentId.make(environmentId),
    threadId: ThreadId.make(threadId),
  };
}
