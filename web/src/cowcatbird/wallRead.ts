import { request, subscribe } from "@t3tools/client-runtime/rpc";
import { createEnvironmentCommand } from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId, ProjectId } from "@t3tools/contracts/baseSchemas";
import {
  ORCHESTRATION_V2_WS_METHODS,
  type OrchestrationV2ThreadShell,
} from "@t3tools/contracts/orchestrationV2";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Stream from "effect/Stream";
import { create } from "zustand";

import { connectionAtomRuntime } from "../connection/runtime";
import { hangUp, mediaIn, type WallChat, type WallItem } from "./wall";

const CHATS_AT_ONCE = 4;
const SHOW_EVERY = 6;

export interface Wall {
  readonly chats: ReadonlyArray<WallChat>;
  /** Chats looked through so far, out of all of them. */
  readonly read: number;
  readonly total: number;
}

/** The wall of each project, by `wallKey`. Read again when needed, never saved. */
export const useWalls = create<{ readonly byProject: Readonly<Record<string, Wall>> }>(() => ({
  byProject: {},
}));

export const wallKey = (environmentId: EnvironmentId, projectId: ProjectId) =>
  `${environmentId}:${projectId}`;

// A chat that did not change is not read twice.
const known = new Map<
  string,
  { readonly updated: number; readonly items: ReadonlyArray<WallItem> }
>();

/** Every chat and helper of the project, also the ones T3's lists leave out. */
const readShells = Effect.fnUntraced(function* (projectId: ProjectId) {
  const compact = { compactShell: true, compactIds: true } as const;
  const [active, archived] = yield* Effect.all(
    [
      subscribe(ORCHESTRATION_V2_WS_METHODS.subscribeShell, compact).pipe(
        Stream.filter((item) => item.kind === "snapshot"),
        Stream.runHead,
      ),
      request(ORCHESTRATION_V2_WS_METHODS.getArchivedShellSnapshot, compact).pipe(Effect.option),
    ],
    { concurrency: 2 },
  );
  const shells = new Map<string, OrchestrationV2ThreadShell>();
  for (const shell of [
    ...Option.match(active, { onNone: () => [], onSome: ({ snapshot }) => snapshot.threads }),
    ...Option.match(archived, { onNone: () => [], onSome: ({ threads }) => threads }),
  ]) {
    if (shell.projectId === projectId && shell.deletedAt === null) shells.set(shell.id, shell);
  }
  return [...shells.values()];
});

const readChat = Effect.fnUntraced(function* (
  environmentId: EnvironmentId,
  shell: OrchestrationV2ThreadShell,
  projectRoot: string | null,
) {
  const key = `${environmentId}:${shell.id}`;
  const updated = DateTime.toEpochMillis(shell.updatedAt);
  const before = known.get(key);
  if (before?.updated === updated) return before.items;
  const projection = yield* request(ORCHESTRATION_V2_WS_METHODS.getThreadProjection, {
    threadId: shell.id,
    fields: ["messages"],
  }).pipe(Effect.option);
  // Keeps what it knew when a chat cannot be read, such as one deleted a moment ago.
  if (Option.isNone(projection)) return before?.items ?? [];
  const where = { threadId: shell.id, workspaceRoot: shell.worktreePath ?? projectRoot };
  const items = projection.value.messages
    .filter((message) => message.role === "assistant")
    .flatMap((message) =>
      mediaIn(message.text, { ...where, at: DateTime.toEpochMillis(message.createdAt) }),
    );
  known.set(key, { updated, items });
  return items;
});

/** Looks through the project's chats and hangs up what they made, a few chats at a time. */
export const readWall = createEnvironmentCommand(connectionAtomRuntime, {
  label: "cowcatbird:wall:read",
  execute: Effect.fnUntraced(function* (
    input: { readonly projectId: ProjectId; readonly projectRoot: string | null },
    _registry,
    environmentId,
  ) {
    const key = wallKey(environmentId, input.projectId);
    const shells = yield* readShells(input.projectId);
    const chats: WallChat[] = [];
    let read = 0;
    const show = () => {
      useWalls.setState((state) => ({
        byProject: {
          ...state.byProject,
          [key]: { chats: hangUp(chats), read, total: shells.length },
        },
      }));
    };
    // The first time it fills up as you watch; after that the old wall stays until the new one is done.
    const first = useWalls.getState().byProject[key] === undefined;
    yield* Effect.forEach(
      shells,
      (shell) =>
        readChat(environmentId, shell, input.projectRoot).pipe(
          Effect.map((items) => {
            read += 1;
            if (items.length > 0) chats.push({ threadId: shell.id, title: shell.title, items });
            if (first && read % SHOW_EVERY === 0) show();
          }),
        ),
      { concurrency: CHATS_AT_ONCE, discard: true },
    );
    show();
  }),
});
