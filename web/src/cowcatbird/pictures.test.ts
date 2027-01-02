import { describe, expect, it } from "vite-plus/test";

import {
  asksToPick,
  optionPictures,
  optionText,
  pickedLine,
  picturesIn,
  replyPictures,
  withPick,
} from "./pictures";

const where = { threadId: undefined, workspaceRoot: "C:/work" };
const reply = [
  "Two looks for Roxie.",
  "![Get up](C:/work/out/a_1.png)",
  "![Don't duck](<C:/work/my pictures/b (2).png>)",
].join("\n\n");

describe("picturesIn", () => {
  it("finds pictures with their captions, spaces and brackets in paths included", () => {
    expect(picturesIn(reply, where)).toEqual([
      { source: "C:/work/out/a_1.png", caption: "Get up", file: "a_1.png" },
      { source: "C:/work/my pictures/b (2).png", caption: "Don't duck", file: "b (2).png" },
    ]);
  });
  it("leaves out sounds, videos, repeats and code", () => {
    const text =
      "![v](C:/work/v.mp3) ![f](C:/work/f.mp4) ![a](C:/work/a.png) ![a](C:/work/a.png) `![x](C:/work/x.png)`\n```\n![y](C:/work/y.png)\n```";
    expect(picturesIn(text, where).map((picture) => picture.file)).toEqual(["a.png"]);
  });
  it("tells files with the same name apart", () => {
    const text = "![](C:/work/one/a.png) ![](C:/work/two/a.png)";
    expect(picturesIn(text, where).map((picture) => picture.file)).toEqual([
      "C:/work/one/a.png",
      "C:/work/two/a.png",
    ]);
  });
});

describe("replyPictures", () => {
  it("needs something to choose between, but not a contact sheet", () => {
    const some = (count: number) =>
      Array.from({ length: count }, (_, i) => `![](C:/work/${i}.png)`).join("\n");
    expect(replyPictures(some(1), where)).toHaveLength(0);
    expect(replyPictures(some(2), where)).toHaveLength(2);
    expect(replyPictures(some(13), where)).toHaveLength(0);
    expect(replyPictures(null, where)).toHaveLength(0);
  });
});

describe("asksToPick", () => {
  it("knows a choice from an update", () => {
    expect(asksToPick(`${reply}\n\nWhich one do you want?`)).toBe(true);
    expect(asksToPick(`${reply}\n\nPick one and I'll finish it.`)).toBe(true);
    expect(asksToPick(`${reply}\n\n18 of 22 scenes are animated.`)).toBe(false);
    expect(asksToPick("![Pick me](C:/work/a.png) Done, which took an hour.")).toBe(false);
  });
});

describe("optionPictures", () => {
  const shown = picturesIn(reply, where);
  it("uses a choice's own picture", () => {
    const options = [
      { label: "A", description: "Sly", preview: "![](C:/work/1.png)" },
      { label: "B", description: "Open", preview: "![](C:/work/2.png)" },
      { label: "Neither", description: "Start over" },
    ];
    expect(optionPictures(options, [], where)?.map((picture) => picture?.file)).toEqual([
      "1.png",
      "2.png",
      undefined,
    ]);
    expect(optionText(options[0]!)).toBe("Sly");
  });
  it("finds the picture with the same name in the reply", () => {
    const options = [{ label: "Get up (Recommended)" }, { label: "Don’t duck" }];
    expect(optionPictures(options, shown, where)?.map((picture) => picture?.file)).toEqual([
      "a_1.png",
      "b (2).png",
    ]);
  });
  it("never guesses by order", () => {
    expect(optionPictures([{ label: "Yes" }, { label: "No" }], shown, where)).toBeNull();
  });
});

describe("what gets sent", () => {
  const [a, b] = picturesIn(reply, where);
  it("names what you picked", () => {
    expect(pickedLine([a!])).toBe("Use “Get up” (a_1.png).");
    expect(pickedLine([a!, b!])).toBe("Use “Get up” (a_1.png) and “Don't duck” (b (2).png).");
    expect(pickedLine([{ caption: "", file: "x.png" }])).toBe("Use x.png.");
    expect(pickedLine([a!, b!, a!])).toContain("Use these:\n- “Get up”");
  });
  it("puts the note below, and the pick only once", () => {
    expect(withPick("Use A.", "  but brighter ")).toBe("Use A.\n\nbut brighter");
    expect(withPick("Use A.", "Use A.\n\nbut brighter")).toBe("Use A.\n\nbut brighter");
    expect(withPick("Use A.", "")).toBe("Use A.");
  });
});
