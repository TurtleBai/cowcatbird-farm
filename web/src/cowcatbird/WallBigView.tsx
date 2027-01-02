import { resolveMediaSource } from "@t3tools/client-runtime/media-source";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { msg, useMessages } from "gt-react";
import {
  ArrowLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HeartIcon,
  ImageOffIcon,
  MessageSquarePlusIcon,
  XIcon,
} from "lucide-react";
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";

import { type MediaActionSource, MediaActions } from "../components/media/MediaActions";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { Spinner } from "../components/ui/spinner";
import { Toggle } from "../components/ui/toggle";
import { cn } from "../lib/utils";
import { clock, filesInMessage, nameFor, type WallItem } from "./wall";
import { addNote, judge, removeNote, useWallMarks } from "./wallMarks";
import { letGo, useOpenMaker, usePutInMessage, useWallSource } from "./wallParts";

/** How wide the picture gets, and the spot you clicked as a part of it. */
interface Zoom {
  readonly width: number;
  readonly x: number;
  readonly y: number;
}

function zoomAt(event: MouseEvent<HTMLImageElement>): Zoom {
  const picture = event.currentTarget;
  const box = picture.getBoundingClientRect();
  return {
    width: Math.max(picture.naturalWidth, box.width * 2),
    x: (event.clientX - box.left) / box.width,
    y: (event.clientY - box.top) / box.height,
  };
}

/** Loads the picture next door, so the arrow keys show it at once. */
function Ahead({
  item,
  environmentId,
}: {
  readonly item: WallItem;
  readonly environmentId: ScopedThreadRef["environmentId"];
}) {
  const { src } = useWallSource(item, environmentId);
  return src === null ? null : <img src={src} alt="" className="hidden" />;
}

/** One of them as big as the panel, with what you think of it underneath. */
export function WallBigView({
  items,
  index,
  project,
  threadRef,
  madeIn,
  play,
  onGo,
  onBack,
}: {
  readonly items: ReadonlyArray<WallItem>;
  readonly index: number;
  readonly project: string;
  readonly threadRef: ScopedThreadRef;
  readonly madeIn: string;
  /** You just opened it, so it starts. Not when you come back from another tab. */
  readonly play: boolean;
  readonly onGo: (index: number) => void;
  readonly onBack: () => void;
}) {
  const m = useMessages();
  const openMaker = useOpenMaker(threadRef);
  const putInMessage = usePutInMessage();
  const item = items[index]!;
  const count = items.length;
  const view = useRef<HTMLDivElement>(null);
  const noteField = useRef<HTMLInputElement>(null);
  const player = useRef<HTMLMediaElement | null>(null);
  const goesOn = useRef(false);
  const mark = useWallMarks(project)[item.id];
  const { src, gone } = useWallSource(item, threadRef.environmentId);
  const [broken, setBroken] = useState(false);
  const [length, setLength] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [typed, setTyped] = useState("");
  const [zoom, setZoom] = useState<Zoom | null>(null);
  const here = item.threadId === threadRef.threadId;
  const plays = item.kind !== "image";
  const label =
    nameFor(item) ||
    (item.kind === "image"
      ? m(msg("Picture"))
      : item.kind === "video"
        ? m(msg("Video"))
        : m(msg("Sound")));
  const notes = mark?.notes ?? [];
  const media = item.local
    ? resolveMediaSource(item.id, { threadId: item.threadId, resolvedFilePath: item.id })
    : null;
  const source: MediaActionSource = {
    kind: item.kind === "video" ? "video" : "image",
    name: item.name,
    src,
    ...(media?.reference ? { reference: media.reference } : {}),
    ...(media?.access === "environment"
      ? { asset: { environmentId: threadRef.environmentId, resource: media.resource } }
      : {}),
  };

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- gives the big view the keyboard, so the arrow keys go through the pictures
  useLayoutEffect(() => view.current?.focus({ preventScroll: true }), []);

  const go = (step: number) => {
    const to = index + step;
    if (to >= 0 && to < count) onGo(to);
  };
  const playOrPause = () => {
    if (player.current?.paused) void player.current.play().catch(() => {});
    else player.current?.pause();
  };
  /** Gives the keys back to the view, and the video goes on if it was running. */
  const leaveNote = () => {
    view.current?.focus({ preventScroll: true });
    if (goesOn.current) playOrPause();
    goesOn.current = false;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    const key = event.key.toLowerCase();
    if (event.key === "Escape") {
      if (target === noteField.current) leaveNote();
      else if (zoom === null) onBack();
      else setZoom(null);
    }
    // In a player the arrows jump through the video, in the note they move the cursor.
    else if (target.closest("input, video, audio")) return;
    else if (event.key === "ArrowLeft") go(-1);
    else if (event.key === "ArrowRight") go(1);
    else if (key === "l") judge(project, item, "liked");
    else if (key === "x") judge(project, item, "crossed");
    else if (key === "n") noteField.current?.focus();
    else if (key === " " && plays && !target.closest("button")) playOrPause();
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  const jump = (to: number | null) => {
    if (player.current === null || to === null) return;
    player.current.currentTime = to;
    setNow(to);
  };
  const timing = {
    onLoadedMetadata: (event: React.SyntheticEvent<HTMLMediaElement>) =>
      setLength(event.currentTarget.duration),
    onTimeUpdate: (event: React.SyntheticEvent<HTMLMediaElement>) =>
      setNow(event.currentTarget.currentTime),
    onSeeked: (event: React.SyntheticEvent<HTMLMediaElement>) =>
      setNow(event.currentTarget.currentTime),
    onError: () => setBroken(true),
  };
  const attach = (element: HTMLMediaElement | null) => {
    player.current = element;
    const release = letGo(element);
    return () => {
      player.current = null;
      release?.();
    };
  };

  return (
    <div
      ref={view}
      role="group"
      aria-label={label}
      data-wall-view
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="absolute inset-0 z-10 flex min-h-0 flex-col bg-background outline-hidden"
    >
      <div className="flex items-center gap-1 px-2 pt-2">
        <Button size="sm" variant="ghost" onClick={onBack}>
          <ArrowLeftIcon />
          {m(msg("Back"))}
        </Button>
        <span className="flex-1" />
        <span className="text-xs text-muted-foreground tabular-nums">
          {m(msg`${{ number: index + 1 }} of ${{ count }}`)}
        </span>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={m(msg("Previous"))}
          disabled={index === 0}
          onClick={() => go(-1)}
        >
          <ChevronLeftIcon />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={m(msg("Next"))}
          disabled={index === count - 1}
          onClick={() => go(1)}
        >
          <ChevronRightIcon />
        </Button>
      </div>
      <div
        ref={(area) => {
          if (area === null || zoom === null) return;
          area.scrollLeft = zoom.x * area.scrollWidth - area.clientWidth / 2;
          area.scrollTop = zoom.y * area.scrollHeight - area.clientHeight / 2;
        }}
        className={cn(
          "scrollbar-gutter-both flex min-h-0 flex-1",
          zoom === null ? "items-center justify-center p-3" : "mt-2 overflow-auto",
        )}
      >
        {gone || broken ? (
          <span className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
            <ImageOffIcon className="size-5" />
            {m(msg("This file was moved or deleted."))}
          </span>
        ) : src === null ? (
          <span className="text-muted-foreground">
            <Spinner className="size-5" />
          </span>
        ) : item.kind === "audio" ? (
          <audio
            ref={attach}
            src={src}
            controls
            autoPlay={play}
            className="w-full max-w-md"
            {...timing}
          />
        ) : (
          <MediaActions source={source} showTooltip={false}>
            {item.kind === "video" ? (
              <video
                ref={attach}
                src={src}
                controls
                autoPlay={play}
                playsInline
                preload="auto"
                className="max-h-full max-w-full rounded-lg"
                {...timing}
              />
            ) : (
              <img
                src={src}
                alt={label}
                draggable={false}
                onError={() => setBroken(true)}
                onClick={(event) => setZoom(zoom === null ? zoomAt(event) : null)}
                style={zoom === null ? undefined : { width: zoom.width }}
                className={
                  zoom === null
                    ? "max-h-full max-w-full cursor-zoom-in rounded-lg object-contain"
                    : "m-auto max-w-none cursor-zoom-out"
                }
              />
            )}
          </MediaActions>
        )}
      </div>
      {plays && length !== null && length > 0 && notes.some((note) => note.at !== null) ? (
        <div className="relative mx-5 mb-2 h-4">
          <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-foreground/15" />
          {notes.map((note) =>
            note.at === null ? null : (
              <button
                key={note.id}
                type="button"
                aria-label={m(msg`Go to ${{ time: clock(note.at) }}: ${{ note: note.text }}`)}
                onClick={() => jump(note.at)}
                className="absolute top-0 flex size-4 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                style={{ left: `${Math.min(100, (note.at / length) * 100)}%` }}
              >
                <span className="size-2.5 rounded-full bg-primary" />
              </button>
            ),
          )}
        </div>
      ) : null}
      <div className="flex flex-none flex-col gap-2.5 border-t border-border px-3 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="min-w-0 flex-1">
            <p dir="auto" className="truncate text-sm font-medium text-foreground">
              {label}
            </p>
            {here ? (
              <p className="text-xs text-muted-foreground">{m(msg("Made in this chat"))}</p>
            ) : (
              <button
                type="button"
                onClick={() => openMaker(item.threadId)}
                className="block max-w-full cursor-pointer truncate rounded-sm text-start text-xs text-muted-foreground underline-offset-4 outline-hidden hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                {m(msg`Made in ${{ chat: madeIn }}`)}
              </button>
            )}
          </div>
          {putInMessage === null ? null : (
            <SharedTooltipTrigger
              render={<span className="flex flex-none" />}
              label={m(msg("Put it in your message"))}
            >
              <Button
                size="icon-sm"
                variant="outline"
                aria-label={m(msg("Put it in your message"))}
                onClick={() => putInMessage(filesInMessage([item]))}
              >
                <MessageSquarePlusIcon />
              </Button>
            </SharedTooltipTrigger>
          )}
          <SharedTooltipTrigger
            render={<span className="flex flex-none" />}
            label={m(msg("Key: L"))}
          >
            <Toggle
              variant="outline"
              size="sm"
              pressed={mark?.verdict === "liked"}
              onPressedChange={() => judge(project, item, "liked")}
            >
              <span className="flex items-center gap-1.5">
                <HeartIcon
                  className={cn(
                    "size-4",
                    mark?.verdict === "liked" && "fill-current text-destructive",
                  )}
                />
                {m(msg("Like"))}
              </span>
            </Toggle>
          </SharedTooltipTrigger>
          <SharedTooltipTrigger
            render={<span className="flex flex-none" />}
            label={m(msg("Key: X"))}
          >
            <Toggle
              variant="outline"
              size="sm"
              pressed={mark?.verdict === "crossed"}
              onPressedChange={() => judge(project, item, "crossed")}
            >
              <span className="flex items-center gap-1.5">
                <XIcon className="size-4" />
                {m(msg("Not this"))}
              </span>
            </Toggle>
          </SharedTooltipTrigger>
        </div>
        {notes.length === 0 ? null : (
          <ul className="flex max-h-32 flex-col gap-0.5 overflow-y-auto">
            {notes.map((note) => (
              <li key={note.id} className="flex items-center gap-2 text-sm">
                {note.at === null ? null : (
                  <Button size="xs" variant="secondary" onClick={() => jump(note.at)}>
                    <span className="tabular-nums">{clock(note.at)}</span>
                  </Button>
                )}
                <span dir="auto" className="min-w-0 flex-1 wrap-anywhere">
                  {note.text}
                </span>
                <Button
                  size="icon-xs"
                  variant="ghost-muted"
                  aria-label={m(msg`Remove the note ${{ note: note.text }}`)}
                  onClick={() => removeNote(project, item, note.id)}
                >
                  <XIcon />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (typed.trim() === "") return;
            addNote(project, item, typed, plays ? Math.round(now * 10) / 10 : null);
            setTyped("");
            leaveNote();
          }}
        >
          <Input
            ref={noteField}
            size="sm"
            value={typed}
            aria-label={m(msg("Note"))}
            placeholder={
              plays ? m(msg`Note for ${{ time: clock(now) }}`) : m(msg("What should change?"))
            }
            onFocus={() => {
              goesOn.current = player.current?.paused === false;
              player.current?.pause();
            }}
            onChange={(event) => setTyped(event.currentTarget.value)}
          />
          <Button type="submit" size="sm" variant="secondary" disabled={typed.trim() === ""}>
            {m(msg("Add note"))}
          </Button>
        </form>
      </div>
      {[items[index - 1], items[index + 1]].map((next) =>
        next?.kind === "image" ? (
          <Ahead key={next.id} item={next} environmentId={threadRef.environmentId} />
        ) : null,
      )}
    </div>
  );
}
