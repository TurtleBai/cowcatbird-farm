import {
  resolveMediaSource,
  type ResolveMediaSourceInput,
} from "@t3tools/client-runtime/media-source";

/** A picture an agent showed, and what to call it when you pick it. */
export interface Picture {
  readonly source: string;
  /** What the agent wrote under it; empty when it wrote nothing. */
  readonly caption: string;
  /** The file's name, or where it is when two files share a name. */
  readonly file: string;
}

interface OptionLike {
  readonly label: string;
  readonly value?: string | undefined;
  readonly description?: string | undefined;
  readonly preview?: string | undefined;
}

/** More than this is a contact sheet, not a choice. */
const MOST = 12;
export const CODE = /(`{3,}|~{3,})[\s\S]*?(?:\1|$)|`[^`\n]*`/g;
export const IMAGE =
  /!\[((?:\\.|[^\]\\])*)\]\(\s*(?:<([^>\n]*)>|((?:[^()\n]|\([^()\n]*\))*?))(?:\s+"[^"\n]*")?\s*\)/g;

/** The different pictures in a piece of Markdown, in order. Sounds and videos are left out. */
export function picturesIn(text: string, where: ResolveMediaSourceInput): ReadonlyArray<Picture> {
  const found = new Map<string, { source: string; caption: string; name: string }>();
  for (const [, alt = "", bracketed, bare] of text.replace(CODE, "").matchAll(IMAGE)) {
    const source = (bracketed ?? bare ?? "").trim();
    if (source === "" || found.has(source)) continue;
    const media = resolveMediaSource(source, { ...where, imageEmbed: true });
    if (media?.kind !== "image") continue;
    const caption = alt.replace(/\\(.)/g, "$1").replace(/\s+/g, " ").trim();
    found.set(source, { source, caption, name: media.name });
  }
  const all = [...found.values()];
  return all.map(({ source, caption, name }) => ({
    source,
    caption,
    file: all.filter((other) => other.name === name).length > 1 ? source : name,
  }));
}

/** The pictures of a finished reply, when there is something to choose between. */
export function replyPictures(
  text: string | null,
  where: ResolveMediaSourceInput,
): ReadonlyArray<Picture> {
  if (!text?.includes("![")) return [];
  const pictures = picturesIn(text, where);
  return pictures.length >= 2 && pictures.length <= MOST ? pictures : [];
}

/** Whether the end of a reply asks you to choose, so the pictures should be out already. */
export function asksToPick(text: string): boolean {
  const end = text.replace(CODE, "").replace(IMAGE, "").trim().slice(-600);
  return /\b(which (?:one|of|picture|version|look|do|would|should)|pick|choose|prefer|favou?rite)\b/i.test(
    end,
  );
}

const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/\(recommended\)/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/**
 * The picture each choice of a question stands for, or null when it is not a question about pictures.
 * A choice brings its own picture, or has the same name as one in the reply above. Pictures are never
 * matched by order: "Yes" and "No" under two pictures are not about the first and the second.
 */
export function optionPictures(
  options: ReadonlyArray<OptionLike>,
  shown: ReadonlyArray<Picture>,
  where: ResolveMediaSourceInput,
): ReadonlyArray<Picture | null> | null {
  const matched = options.map((option) => {
    const own = picturesIn(`${option.preview ?? ""}\n${option.description ?? ""}`, where);
    if (own.length > 0) return own[0]!;
    const label = plain(option.label);
    const named = shown.filter(
      (picture) =>
        plain(picture.caption) === label || plain(picture.file.replace(/\.\w+$/, "")) === label,
    );
    return named.length === 1 ? named[0]! : null;
  });
  const sources = matched.flatMap((picture) => (picture ? [picture.source] : []));
  return sources.length >= 2 && new Set(sources).size === sources.length ? matched : null;
}

/** What a choice says besides its picture. */
export function optionText(option: OptionLike): string {
  const text = [option.description === option.label ? "" : option.description, option.preview]
    .map((part) => (part ?? "").replace(IMAGE, "").trim())
    .filter((part) => part !== "");
  return [...new Set(text)].join("\n");
}

/** The line that tells the agent what you picked. Names the files, since captions can repeat. */
export function pickedLine(picked: ReadonlyArray<Pick<Picture, "caption" | "file">>): string {
  const names = picked.map(({ caption, file }) =>
    caption ? `“${caption}”${file ? ` (${file})` : ""}` : file,
  );
  // oxlint-disable-next-line t3code/no-untranslated-copy -- part of the message to the agent, like anything you type
  if (names.length <= 2) return `Use ${names.join(" and ")}.`;
  return ["Use these:", ...names.map((name) => `- ${name}`)].join("\n");
}

/** Puts the pick above whatever was typed as a note, once. */
export function withPick(line: string, typed: string): string {
  const note = typed.trim();
  if (note === "") return line;
  return note.startsWith(line) ? note : `${line}\n\n${note}`;
}

const KEY = "cowcatbird:pictures-away";
const KEEP = 200;

function readAway(): ReadonlyArray<string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** Whether you closed the pictures of this reply. */
export function picturesAreAway(id: string): boolean {
  return readAway().includes(id);
}

export function putPicturesAway(id: string): void {
  localStorage.setItem(
    KEY,
    JSON.stringify([...readAway().filter((x) => x !== id), id].slice(-KEEP)),
  );
}
