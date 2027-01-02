import { create } from "zustand";
import { persist } from "zustand/middleware";

import { randomUUID } from "../lib/utils";
import { onThisComputer } from "./savedState";
import { clock, fileInMessage, type WallItem } from "./wall";

export interface WallNote {
  readonly id: string;
  readonly text: string;
  /** The moment in a video or sound, in seconds. */
  readonly at: number | null;
}

/** What you think of one picture, video or sound. */
export interface WallMark {
  readonly verdict: "liked" | "crossed" | null;
  readonly notes: ReadonlyArray<WallNote>;
  /** What to call it in the message to the chat. */
  readonly caption: string;
  /** Whether a chat was told. Any change makes it news again. */
  readonly told: boolean;
}

type Marks = Readonly<Record<string, WallMark>>;

const NONE: WallMark = { verdict: null, notes: [], caption: "", told: false };
const NO_MARKS: Marks = {};

const isMark = (value: unknown): value is WallMark => {
  const mark = value as WallMark | null;
  return (
    typeof mark === "object" &&
    mark !== null &&
    (mark.verdict === null || mark.verdict === "liked" || mark.verdict === "crossed") &&
    typeof mark.caption === "string" &&
    typeof mark.told === "boolean" &&
    Array.isArray(mark.notes) &&
    mark.notes.every(
      (note: WallNote | null) =>
        typeof note?.id === "string" &&
        typeof note.text === "string" &&
        (note.at === null || typeof note.at === "number"),
    )
  );
};

/** The saved marks of every project, without anything that is not one. */
export function readMarks(saved: unknown): Readonly<Record<string, Marks>> {
  const byProject = (saved as { byProject?: unknown } | null | undefined)?.byProject;
  if (typeof byProject !== "object" || byProject === null) return {};
  return Object.fromEntries(
    Object.entries(byProject).map(([project, marks]) => [
      project,
      Object.fromEntries(Object.entries(marks ?? {}).filter(([, mark]) => isMark(mark))) as Marks,
    ]),
  );
}

const useMarkStore = create<{ readonly byProject: Readonly<Record<string, Marks>> }>()(
  persist(() => ({ byProject: {} as Readonly<Record<string, Marks>> }), {
    name: "cowcatbird:wall",
    storage: onThisComputer(),
    merge: (saved) => ({ byProject: readMarks(saved) }),
  }),
);

export const useWallMarks = (project: string): Marks =>
  useMarkStore((state) => state.byProject[project] ?? NO_MARKS);

const edit = (project: string, next: (marks: Marks) => Marks) =>
  useMarkStore.setState((state) => ({
    byProject: { ...state.byProject, [project]: next(state.byProject[project] ?? NO_MARKS) },
  }));

function change(project: string, item: WallItem, next: (mark: WallMark) => Partial<WallMark>) {
  edit(project, (marks) => {
    const { [item.id]: known = NONE, ...others } = marks;
    const mark = { ...known, ...next(known), caption: item.caption, told: false };
    return mark.verdict === null && mark.notes.length === 0
      ? others
      : { ...others, [item.id]: mark };
  });
}

/** Hearts it or crosses it out. The same again takes it back. */
export const judge = (project: string, item: WallItem, verdict: "liked" | "crossed") =>
  change(project, item, (mark) => ({ verdict: mark.verdict === verdict ? null : verdict }));

/** Hearts or crosses out several at once. They end up that way, also the ones that already were. */
export const judgeAll = (
  project: string,
  items: ReadonlyArray<WallItem>,
  verdict: "liked" | "crossed",
) => items.forEach((item) => change(project, item, () => ({ verdict })));

/** Hearts one and crosses out the rest. */
export function keepOne(project: string, kept: WallItem, all: ReadonlyArray<WallItem>) {
  judgeAll(
    project,
    all.filter((item) => item !== kept),
    "crossed",
  );
  judgeAll(project, [kept], "liked");
}

export const addNote = (project: string, item: WallItem, text: string, at: number | null) =>
  change(project, item, (mark) => ({
    notes: [...mark.notes, { id: randomUUID(), text: text.trim(), at }].toSorted(
      (a, b) => (a.at ?? -1) - (b.at ?? -1),
    ),
  }));

export const removeNote = (project: string, item: WallItem, id: string) =>
  change(project, item, (mark) => ({ notes: mark.notes.filter((note) => note.id !== id) }));

/** After the message is in the chat: what was in it is no longer news. */
export const markTold = (project: string, told: Marks) =>
  edit(project, (marks) =>
    Object.fromEntries(
      Object.entries(marks).map(([id, mark]) => [
        id,
        mark === told[id] ? { ...mark, told: true } : mark,
      ]),
    ),
  );

/** What no chat was told yet. */
export const newsIn = (marks: Marks): Marks =>
  Object.fromEntries(Object.entries(marks).filter(([, mark]) => !mark.told));

export function countNews(news: Marks) {
  const marks = Object.values(news);
  return {
    liked: marks.filter((mark) => mark.verdict === "liked").length,
    crossed: marks.filter((mark) => mark.verdict === "crossed").length,
    notes: marks.reduce((sum, mark) => sum + mark.notes.length, 0),
  };
}

/** The message that tells a chat what you think. Paths let it find the files. */
export function tasteMessage(news: Marks): string {
  const named = (id: string, { caption }: WallMark) =>
    caption ? `“${caption}” ${fileInMessage(id)}` : fileInMessage(id);
  const entries = Object.entries(news);
  const list = (title: string, lines: ReadonlyArray<string>) =>
    lines.length === 0 ? [] : [[title, ...lines.map((line) => `- ${line}`)].join("\n")];
  const judged = (verdict: WallMark["verdict"]) =>
    entries.filter(([, mark]) => mark.verdict === verdict).map(([id, mark]) => named(id, mark));
  return (
    [
      ...list("I like these, make more like them:", judged("liked")),
      ...list("I don't like these, stay away from this:", judged("crossed")),
      ...list(
        "My notes:",
        entries.flatMap(([id, mark]) =>
          mark.notes.map(
            (note) =>
              `${named(id, mark)}${note.at === null ? "" : ` at ${clock(note.at)}`}: ${note.text}`,
          ),
        ),
      ),
    ]
      .join("\n\n")
      // The message box only turns a file into a chip when something follows it.
      .concat("\n")
  );
}
