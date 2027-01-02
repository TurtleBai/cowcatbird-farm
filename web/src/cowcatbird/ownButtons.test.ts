import { beforeEach, describe, expect, it } from "vite-plus/test";

import {
  addButton,
  buttonsFor,
  changeButton,
  isReady,
  readButtons,
  removeButton,
  STARTERS,
  tidyButtons,
  useOwnButtons,
} from "./ownButtons";

const all = () => useOwnButtons.getState().buttons;

describe("own buttons", () => {
  beforeEach(() => useOwnButtons.setState({ buttons: STARTERS }));

  it("adds, changes and removes one", () => {
    const id = addButton();
    expect(isReady(all().at(-1)!)).toBe(false);
    changeButton(id, { name: "Thumbnail", message: "Make three thumbnails." });
    expect(isReady(all().at(-1)!)).toBe(true);
    removeButton(id);
    expect(all()).toEqual(STARTERS);
  });

  it("drops only the ones left empty", () => {
    addButton();
    changeButton(addButton(), { name: "Half done" });
    tidyButtons();
    expect(all().map((button) => button.name)).toEqual([
      ...STARTERS.map((button) => button.name),
      "Half done",
    ]);
  });

  it("shows a project's buttons only there", () => {
    const own = { id: "a", name: "A", message: "a", project: "here:films" };
    expect(buttonsFor([...STARTERS, own], "here:films")).toContain(own);
    expect(buttonsFor([...STARTERS, own], "here:taxes")).toEqual(STARTERS);
  });

  it("keeps an emptied list empty and skips broken entries", () => {
    expect(readButtons({ buttons: [] })).toEqual([]);
    expect(readButtons(undefined)).toBeNull();
    expect(readButtons({ buttons: [{ id: 1 }, STARTERS[0]] })).toEqual([STARTERS[0]]);
  });
});
