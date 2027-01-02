import { classifyMarkdownImageSource } from "@t3tools/client-runtime/markdown-images";
import type { ThreadId } from "@t3tools/contracts/baseSchemas";
import { serializeComposerFileLink } from "@t3tools/shared/composerTrigger";
import { mediaKindFromPath } from "@t3tools/shared/mediaPreview";

import { CODE, IMAGE } from "./pictures";

/** A picture, video or sound an agent showed in a chat. */
export interface WallItem {
  /** Where the file is. The same file shown in two chats has the same id. */
  readonly id: string;
  readonly kind: "image" | "video" | "audio";
  readonly local: boolean;
  readonly name: string;
  readonly caption: string;
  readonly threadId: ThreadId;
  readonly at: number;
}

/** What one chat showed, in order. */
export interface WallChat {
  readonly threadId: ThreadId;
  readonly title: string;
  readonly items: ReadonlyArray<WallItem>;
}

export type WallFilter = "all" | "new" | "thumbnails" | "image" | "video" | "audio" | "liked";

const LINK = /(?<!!)\[((?:\\.|[^\]\\])*)\]\(\s*(?:<([^>\n]*)>|((?:[^()\n]|\([^()\n]*\))*?))\s*\)/g;

const withoutSlashes = (text: string) => text.replace(/\\(.)/g, "$1").replace(/\s+/g, " ").trim();

const nameOf = (path: string) =>
  path
    .split(/[?#]/, 1)[0]!
    .split(/[\\/]/)
    .findLast((part) => part !== "") ?? path;

/** `C:\a\b.png` and `c:/a/b.png` are one file. */
const sameFile = (path: string) =>
  /^[a-z]:[\\/]/i.test(path) ? path.replaceAll("\\", "/").toLowerCase() : path;

/**
 * The media in one reply. A file that is only linked counts when it is on the computer: a link to a
 * picture on a website is a source, not something the agent made.
 */
export function mediaIn(
  text: string,
  where: {
    readonly threadId: ThreadId;
    readonly workspaceRoot: string | null;
    readonly at: number;
  },
): ReadonlyArray<WallItem> {
  if (!text.includes("](")) return [];
  const plain = text.replace(CODE, "");
  const found: WallItem[] = [];
  for (const [pattern, embedded] of [
    [IMAGE, true],
    [LINK, false],
  ] as const) {
    for (const [, label = "", bracketed, bare] of plain.matchAll(pattern)) {
      const source = classifyMarkdownImageSource(
        (bracketed ?? bare ?? "").trim(),
        where.workspaceRoot,
      );
      if (source._tag === "Blocked" || (source._tag === "Direct" && !embedded)) continue;
      const local = source._tag === "WorkspaceFile";
      const id = local ? source.path : source.uri;
      // A picture written out in the message itself is too heavy to keep a list of.
      if (/^(?:data|blob):/i.test(id)) continue;
      const kind = mediaKindFromPath(id) ?? (embedded && !local ? "image" : null);
      if (kind === null) continue;
      const name = nameOf(id);
      const caption = withoutSlashes(label).replaceAll("`", "");
      found.push({
        id,
        kind,
        local,
        name,
        caption: caption === name || caption === id ? "" : caption,
        threadId: where.threadId,
        at: where.at,
      });
    }
  }
  return found;
}

/**
 * Newest chat first, and every file once: under the chat that showed it first, which is the one that
 * made it. A later chat that gave it a name lends that name.
 */
export function hangUp(chats: ReadonlyArray<WallChat>): ReadonlyArray<WallChat> {
  const first = new Map<string, WallItem>();
  for (const item of chats.flatMap((chat) => chat.items).toSorted((a, b) => a.at - b.at)) {
    const key = sameFile(item.id);
    const known = first.get(key);
    if (known === undefined) first.set(key, item);
    else if (known.caption === "" && item.caption !== "") {
      first.set(key, { ...known, caption: item.caption });
    }
  }
  const made = new Map<ThreadId, WallItem[]>();
  for (const item of first.values()) {
    made.set(item.threadId, [...(made.get(item.threadId) ?? []), item]);
  }
  const latest = (chat: WallChat) => chat.items.at(-1)!.at;
  return chats
    .flatMap((chat) => {
      const items = made.get(chat.threadId);
      return items === undefined ? [] : [{ ...chat, items }];
    })
    .toSorted((a, b) => latest(b) - latest(a));
}

/** What to call it, or nothing when the file's name is only a long number a program gave it. */
export const nameFor = (item: Pick<WallItem, "caption" | "name">): string =>
  item.caption || (/[0-9a-f]{8}-[0-9a-f]{4}-|[0-9a-f]{16}/i.test(item.name) ? "" : item.name);

const isThumbnail = (item: WallItem, title: string) =>
  item.kind === "image" && /thumb/i.test(`${item.id} ${item.caption} ${title}`);

/** What the chips need to know that is not on the wall itself. */
interface Marked {
  readonly liked: ReadonlySet<string>;
  /** What was shown after this moment is new. */
  readonly since: number;
}

/** The chips worth showing: one that would show nothing, or everything, is left out. */
export function filtersFor(
  wall: ReadonlyArray<WallChat>,
  marked: Marked,
): ReadonlyArray<WallFilter> {
  const count = (filter: WallFilter) =>
    look(wall, filter, "", marked).reduce((sum, chat) => sum + chat.items.length, 0);
  const all = count("all");
  return [
    "all",
    ...(["new", "thumbnails", "image", "video", "audio", "liked"] as const).filter((filter) => {
      const some = count(filter);
      return some > 0 && (some < all || filter === "liked" || filter === "new");
    }),
  ];
}

/** The part of the wall a chip and a search leave. Every word has to be somewhere. */
export function look(
  wall: ReadonlyArray<WallChat>,
  filter: WallFilter,
  search: string,
  { liked, since }: Marked,
): ReadonlyArray<WallChat> {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (filter === "all" && words.length === 0) return wall;
  return wall.flatMap((chat) => {
    const items = chat.items.filter((item) => {
      if (filter === "thumbnails" && !isThumbnail(item, chat.title)) return false;
      if (filter === "new" && item.at <= since) return false;
      if (filter === "liked" && !liked.has(item.id)) return false;
      if (
        (filter === "image" || filter === "video" || filter === "audio") &&
        item.kind !== filter
      ) {
        return false;
      }
      const text = `${item.caption} ${item.name} ${chat.title}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
    return items.length === 0 ? [] : [{ ...chat, items }];
  });
}

/** How a message names a file: the message box shows it as a small file chip. */
export const fileInMessage = (id: string) =>
  /^(?:https?:)?\/\//i.test(id) ? id : serializeComposerFileLink(id);

export const filesInMessage = (items: ReadonlyArray<WallItem>): string =>
  items.length === 1
    ? `${fileInMessage(items[0]!.id)} `
    : `${items.map((item) => `- ${item.caption ? `${item.caption}: ` : ""}${fileInMessage(item.id)}`).join("\n")}\n`;

/** `1:05` */
export function clock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const pad = (value: number) => String(value).padStart(2, "0");
  const minutes = Math.floor(whole / 60);
  return minutes < 60
    ? `${minutes}:${pad(whole % 60)}`
    : `${Math.floor(minutes / 60)}:${pad(minutes % 60)}:${pad(whole % 60)}`;
}
