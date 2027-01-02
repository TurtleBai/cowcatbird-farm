import { scopedThreadKey } from "@t3tools/client-runtime/environment";
import { ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { onThisComputer } from "./savedState";

/**
 * A buddy is a normal chat copied from its main chat, under a name that starts like this. The name
 * is stored with the chat, so every computer that opens the main chat finds the same buddy; each one
 * remembers only whether it shows.
 */
const BUDDY_NAME = /^Buddy(?: (\d+))?: /;
/** Buddies used to be side chats under this name. They keep working. */
const OLD_BUDDY_TITLE = "Buddy chat";

/** A later buddy of the same chat gets a number, to tell them apart in the chat list. */
export function buddyTitle(
  mainTitle: string,
  earlier: ReadonlyArray<{ readonly title: string }>,
): string {
  const numbers = earlier.flatMap(({ title }) => {
    const name = BUDDY_NAME.exec(title);
    return name === null ? [] : [Number(name[1] ?? 1)];
  });
  // Stored on the server as the title and found again by it, so it is never translated.
  const name = numbers.length === 0 ? "Buddy" : `Buddy ${Math.max(...numbers) + 1}`;
  return [name, mainTitle].join(": ");
}

export const hasBuddyTitle = (title: string) => BUDDY_NAME.test(title) || title === OLD_BUDDY_TITLE;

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

/** The newest buddy among the chats made from a main chat: a new one takes the old one's place. */
export function findBuddy<Chat extends ChildChat>(
  chats: ReadonlyArray<Chat>,
  rememberedId: string | null,
): Chat | null {
  return chats
    .filter((chat) => hasBuddyTitle(chat.title) || chat.id === rememberedId)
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
    storage: onThisComputer(),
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

/** Whether `id` is on screen beside its main chat. */
export function isBuddyShown(mainRef: ScopedThreadRef, id: ThreadId): boolean {
  const buddy = useBuddyStore.getState().byThread[scopedThreadKey(mainRef)];
  return buddy?.open === true && buddy.id === id;
}

/** Shows `id` beside its main chat when it is that chat's buddy, so it never opens as a tab too. */
export function showIfBuddy(mainRef: ScopedThreadRef, id: ThreadId): boolean {
  if (useBuddyStore.getState().byThread[scopedThreadKey(mainRef)]?.id !== id) return false;
  showBuddy(mainRef, id);
  return true;
}
