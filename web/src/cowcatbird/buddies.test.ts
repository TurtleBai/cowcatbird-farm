import { EnvironmentId, ThreadId } from "@t3tools/contracts/baseSchemas";
import { beforeEach, describe, expect, it } from "vite-plus/test";

import {
  buddyTitle,
  findBuddy,
  hideBuddy,
  isBuddyShown,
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
    const buddy = chat("b", buddyTitle("Video 2", []), "2027-01-02T10:00:00Z");
    expect(findBuddy([chat("a", "Side chat", "2027-01-02T11:00:00Z"), buddy], null)).toBe(buddy);
  });

  it("keeps a renamed buddy", () => {
    const buddy = chat("b", "Thumbnails", "2027-01-02T10:00:00Z");
    expect(findBuddy([buddy], "b")).toBe(buddy);
  });

  it("prefers the newest one", () => {
    const newer = chat("c", buddyTitle("Video 2", []), "2027-01-02T12:00:00Z");
    expect(findBuddy([newer, chat("b", "Buddy chat", "2027-01-02T10:00:00Z")], "b")).toBe(newer);
  });

  it("still finds a buddy from when they were side chats", () => {
    const old = chat("b", "Buddy chat", "2027-01-02T10:00:00Z");
    expect(findBuddy([old], null)).toBe(old);
  });
});

describe("buddyTitle", () => {
  it("numbers a later buddy and still finds it", () => {
    const first = { title: buddyTitle("Video 2", [{ title: "Some copy" }]) };
    const second = buddyTitle("Video 2", [first]);
    expect([first.title, second]).toEqual(["Buddy: Video 2", "Buddy 2: Video 2"]);
    expect(buddyTitle("Video 2", [{ title: second }])).toBe("Buddy 3: Video 2");
    expect(findBuddy([chat("b", second, "2027-01-02T10:00:00Z")], null)?.id).toBe("b");
  });
});

describe("the remembered buddies", () => {
  beforeEach(() => useBuddyStore.setState({ byThread: {} }));

  it("remembers the chat while it is hidden", () => {
    showBuddy(main, ThreadId.make("b"));
    expect(isBuddyShown(main, ThreadId.make("b"))).toBe(true);
    hideBuddy(main);
    expect(isBuddyShown(main, ThreadId.make("b"))).toBe(false);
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
