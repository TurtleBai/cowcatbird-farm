import { ThreadId } from "@t3tools/contracts/baseSchemas";
import { describe, expect, it } from "vite-plus/test";

import { clock, filtersFor, hangUp, look, mediaIn, nameFor, type WallChat } from "./wall";
import { countNews, newsIn, readMarks, tasteMessage, type WallMark } from "./wallMarks";
import { visited } from "./wallView";

const thread = (id: string) => ThreadId.make(id);
const read = (text: string, id = "a", at = 1) =>
  mediaIn(text, { threadId: thread(id), workspaceRoot: "C:/work", at });
const chat = (id: string, text: string, at: number, title = id): WallChat => ({
  threadId: thread(id),
  title,
  items: read(text, id, at),
});
const none = { liked: new Set<string>(), since: 99 };

describe("mediaIn", () => {
  it("finds pictures, videos and sounds, with what was written under them", () => {
    expect(
      read("![Red one](C:/work/a.png) ![](<C:/my work/b.mp4>) ![x](song.mp3)").map((item) => [
        item.kind,
        item.id,
        item.caption,
      ]),
    ).toEqual([
      ["image", "C:/work/a.png", "Red one"],
      ["video", "C:/my work/b.mp4", ""],
      ["audio", "C:/work\\song.mp3", "x"],
    ]);
  });

  it("takes linked files on the computer, not links to websites, code or other files", () => {
    expect(
      read(
        "[final.mp4](C:/work/final.mp4) [src](https://x.com/a.png) [doc](C:/work/a.md) `![a](b.png)`",
      ).map((item) => [item.id, item.caption]),
    ).toEqual([["C:/work/final.mp4", ""]]);
  });

  it("leaves out pictures written into the message itself", () => {
    expect(read("![a](data:image/png;base64,AAAA)")).toEqual([]);
  });
});

describe("hangUp", () => {
  it("shows a file once, under the chat that made it, with the name a later chat gave it", () => {
    const wall = hangUp([
      chat("lead", "![Best](c:\\work\\A.png) ![](C:/work/lead.png)", 5),
      chat("maker", "![](C:/work/a.png)", 2),
      chat("empty", "nothing", 9),
    ]);
    expect(wall.map(({ threadId, items }) => [threadId, items.map((x) => x.caption)])).toEqual([
      ["lead", [""]],
      ["maker", ["Best"]],
    ]);
  });
});

describe("look", () => {
  const wall = hangUp([
    chat("one", "![Red](C:/work/thumb-1.png) ![](C:/work/cut.mp4)", 1, "Round one"),
    chat("two", "![Blue](C:/work/frame.png)", 2, "Frames"),
  ]);
  const ids = (chats: ReadonlyArray<WallChat>) => chats.flatMap((c) => c.items.map((i) => i.name));

  it("filters and searches over the caption, the file and the chat", () => {
    expect(ids(look(wall, "thumbnails", "", none))).toEqual(["thumb-1.png"]);
    expect(ids(look(wall, "video", "", none))).toEqual(["cut.mp4"]);
    expect(ids(look(wall, "all", "round RED", none))).toEqual(["thumb-1.png"]);
    expect(
      ids(look(wall, "liked", "", { ...none, liked: new Set(["C:/work/frame.png"]) })),
    ).toEqual(["frame.png"]);
  });

  it("finds what is new", () => {
    expect(ids(look(wall, "new", "", { ...none, since: 1 }))).toEqual(["frame.png"]);
    expect(filtersFor(wall, { ...none, since: 1 })).toContain("new");
  });

  it("only offers chips that change something", () => {
    expect(filtersFor(wall, none)).toEqual(["all", "thumbnails", "image", "video"]);
    expect(filtersFor([wall[0]!], none)).toEqual(["all"]);
    expect(filtersFor(hangUp([chat("x", "![](C:/work/q.png)", 1)]), none)).toEqual(["all"]);
  });
});

describe("marks", () => {
  const mark = (value: Partial<WallMark>): WallMark => ({
    verdict: null,
    notes: [],
    caption: "",
    told: false,
    ...value,
  });
  const marks = {
    "C:/a.png": mark({ verdict: "liked", caption: "Red" }),
    "C:/b.png": mark({ verdict: "crossed" }),
    "C:/c.mp4": mark({ notes: [{ id: "1", text: "too slow", at: 65.4 }] }),
    "C:/old.png": mark({ verdict: "liked", told: true }),
  };

  it("tells a chat only what is new", () => {
    const news = newsIn(marks);
    expect(countNews(news)).toEqual({ liked: 1, crossed: 1, notes: 1 });
    expect(tasteMessage(news)).toBe(
      "I like these, make more like them:\n- “Red” [a.png](C:/a.png)\n\nI don't like these, stay away from this:\n- [b.png](C:/b.png)\n\nMy notes:\n- [c.mp4](C:/c.mp4) at 1:05: too slow\n",
    );
  });

  it("drops saved things that are not marks", () => {
    expect(readMarks({ byProject: { p: { ...marks, bad: { verdict: "maybe" } } } })).toEqual({
      p: marks,
    });
    expect(readMarks(null)).toEqual({});
  });
});

it("leaves out names only a program would give", () => {
  const name = (file: string, caption = "") => nameFor({ name: file, caption });
  expect(name("exec-f11f59b6-111a-4e7e-88ab-51787a458772.png")).toBe("");
  expect(name("exec-f11f59b6-111a-4e7e-88ab-51787a458772.png", "Red")).toBe("Red");
  expect(name("thumb-12.png")).toBe("thumb-12.png");
});

it("counts what came while you were away as new, and a quick look away as nothing", () => {
  const minute = 60_000;
  const first = visited(undefined, 100 * minute);
  expect(first.since).toBe(100 * minute);
  const soon = visited(first, 110 * minute);
  expect(soon.since).toBe(100 * minute);
  expect(visited(soon, 200 * minute).since).toBe(110 * minute);
});

it("writes moments like a player does", () => {
  expect([clock(0), clock(65.9), clock(3725)]).toEqual(["0:00", "1:05", "1:02:05"]);
});
