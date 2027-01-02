import { scopedThreadKey } from "@t3tools/client-runtime/environment";
import { ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { createMemoryStorage, resolveStorage } from "../lib/storage";

/**
 * A buddy chat is T3's side chat under this name. The name is stored with the chat, so every
 * computer that opens the main chat finds the same buddy; each one remembers only whether it shows.
 */
export const BUDDY_TITLE = "Buddy chat";

const KEEP = 300;

interface Buddy {
  /** The buddy this computer last showed, so renaming it does not lose it. */
  readonly id: string | null;
  readonly open: boolean;
}

type Buddies = Readonly<Record<string, Buddy>>;

interface ChildChat {
  readonly id: ThreadId;
  readonly title: string;
  readonly createdAt: string;
}

/** The newest buddy among a main chat's side chats: starting a new one replaces the old one. */
export function findBuddy<Chat extends ChildChat>(
  sideChats: ReadonlyArray<Chat>,
  rememberedId: string | null,
): Chat | null {
  return sideChats
    .filter((chat) => chat.title === BUDDY_TITLE || chat.id === rememberedId)
    .reduce<Chat | null>(
      (newest, chat) =>
        newest === null || Date.parse(chat.createdAt) > Date.parse(newest.createdAt)
          ? chat
          : newest,
      null,
    );
}

/** Puts `buddy` last and lets go of the chats nobody opened for the longest time. */
export function withBuddy(buddies: Buddies, key: string, buddy: Buddy): Buddies {
  const { [key]: _previous, ...others } = buddies;
  return Object.fromEntries([...Object.entries(others), [key, buddy] as const].slice(-KEEP));
}

const isBuddy = (value: unknown): value is Buddy => {
  const buddy = value as Buddy | null;
  return (
    typeof buddy === "object" &&
    buddy !== null &&
    typeof buddy.open === "boolean" &&
    (buddy.id === null || typeof buddy.id === "string")
  );
};

export const useBuddyStore = create<{ readonly byThread: Buddies }>()(
  persist(() => ({ byThread: {} as Buddies }), {
    name: "cowcatbird:buddies",
    storage: createJSONStorage(() => {
      try {
        return resolveStorage(typeof window !== "undefined" ? window.localStorage : undefined);
      } catch {
        return createMemoryStorage();
      }
    }),
    merge: (saved, current) => {
      const byThread = (saved as { byThread?: unknown } | null)?.byThread;
      if (typeof byThread !== "object" || byThread === null) return current;
      return {
        byThread: Object.fromEntries(
          Object.entries(byThread).filter(([, value]) => isBuddy(value)),
        ),
      };
    },
  }),
);

const save = (mainRef: ScopedThreadRef, buddy: Buddy) =>
  useBuddyStore.setState((state) => ({
    byThread: withBuddy(state.byThread, scopedThreadKey(mainRef), buddy),
  }));

export function showBuddy(mainRef: ScopedThreadRef, id: ThreadId): void {
  save(mainRef, { id, open: true });
}

/** The chat stays; only its half of the screen closes. */
export function hideBuddy(mainRef: ScopedThreadRef): void {
  const buddy = useBuddyStore.getState().byThread[scopedThreadKey(mainRef)];
  save(mainRef, { id: buddy?.id ?? null, open: false });
}

/** Shows `id` beside its main chat when it is that chat's buddy, so it never opens as a tab too. */
export function showIfBuddy(mainRef: ScopedThreadRef, id: ThreadId): boolean {
  if (useBuddyStore.getState().byThread[scopedThreadKey(mainRef)]?.id !== id) return false;
  showBuddy(mainRef, id);
  return true;
}
