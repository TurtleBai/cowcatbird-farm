import { EnvironmentId, ThreadId } from "@t3tools/contracts/baseSchemas";
import { beforeEach, describe, expect, it } from "vite-plus/test";

import {
  BUDDY_TITLE,
  findBuddy,
  hideBuddy,
  showBuddy,
  showIfBuddy,
  useBuddyStore,
  withBuddy,
} from "./buddies";

const chat = (id: string, title: string, createdAt: string) => ({
  id: ThreadId.make(id),
  title,
  createdAt,
});
const main = { environmentId: EnvironmentId.make("here"), threadId: ThreadId.make("main") };

describe("findBuddy", () => {
  it("leaves ordinary side chats alone", () => {
    expect(findBuddy([chat("a", "Side chat", "2027-01-02T10:00:00Z")], null)).toBeNull();
  });

  it("finds the buddy by its name on a computer that never showed it", () => {
    const buddy = chat("b", BUDDY_TITLE, "2027-01-02T10:00:00Z");
    expect(findBuddy([chat("a", "Side chat", "2027-01-02T11:00:00Z"), buddy], null)).toBe(buddy);
  });

  it("keeps a renamed buddy", () => {
    const buddy = chat("b", "Thumbnails", "2027-01-02T10:00:00Z");
    expect(findBuddy([buddy], "b")).toBe(buddy);
  });

  it("prefers the newest one", () => {
    const newer = chat("c", BUDDY_TITLE, "2027-01-02T12:00:00Z");
    expect(findBuddy([newer, chat("b", BUDDY_TITLE, "2027-01-02T10:00:00Z")], "b")).toBe(newer);
  });
});

describe("the remembered buddies", () => {
  beforeEach(() => useBuddyStore.setState({ byThread: {} }));

  it("remembers the chat while it is hidden", () => {
    showBuddy(main, ThreadId.make("b"));
    hideBuddy(main);
    expect(Object.values(useBuddyStore.getState().byThread)).toEqual([{ id: "b", open: false }]);
  });

  it("takes over only its own chat", () => {
    showBuddy(main, ThreadId.make("b"));
    hideBuddy(main);
    expect(showIfBuddy(main, ThreadId.make("other"))).toBe(false);
    expect(showIfBuddy(main, ThreadId.make("b"))).toBe(true);
    expect(Object.values(useBuddyStore.getState().byThread)).toEqual([{ id: "b", open: true }]);
  });

  it("lets go of the oldest", () => {
    let all = {};
    for (let i = 0; i < 305; i++) all = withBuddy(all, `k${i}`, { id: null, open: true });
    expect(Object.keys(all)).toHaveLength(300);
    expect(Object.keys(all)[0]).toBe("k5");
  });
});
