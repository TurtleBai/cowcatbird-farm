import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { msg, useMessages } from "gt-react";
import { HeartIcon, ImageOffIcon, Music2Icon, PauseIcon, PlayIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "../components/ui/button";
import { Checkbox } from "../components/ui/checkbox";
import { observeIntersection } from "../lib/observeIntersection";
import { cn } from "../lib/utils";
import { prepareVideoFirstFrame } from "../lib/videoFirstFrame";
import { smallPicture } from "./smallPicture";
import { clock, nameFor, type WallItem } from "./wall";
import { judge } from "./wallMarks";
import { letGo, takeTurn, useWallSource } from "./wallParts";

const CENTERED = "pointer-events-none absolute inset-0 flex items-center justify-center";
const ON_HOVER =
  "not-group-hover/tile:not-group-focus-within/tile:opacity-0 pointer-coarse:opacity-100";

const videoIn = (tile: HTMLElement) => tile.querySelector("video");

export function WallTile({
  item,
  project,
  environmentId,
  verdict,
  notes,
  fresh,
  selected,
  selecting,
  onOpen,
  onSelect,
}: {
  readonly item: WallItem;
  readonly project: string;
  readonly environmentId: ScopedThreadRef["environmentId"];
  readonly verdict: "liked" | "crossed" | null;
  readonly notes: number;
  readonly fresh: boolean;
  readonly selected: boolean;
  /** While some are selected, a click selects too. */
  readonly selecting: boolean;
  readonly onOpen: () => void;
  readonly onSelect: () => void;
}) {
  const m = useMessages();
  const [near, setNear] = useState(false);
  const label = nameFor(item);
  const name = label || item.name;
  return (
    <div
      ref={(tile) =>
        tile === null
          ? undefined
          : observeIntersection(tile, (entry) => setNear(entry.isIntersecting), {
              rootMargin: "300px",
            })
      }
      data-wall-tile={item.kind}
      data-wall-id={item.id}
      className="group/tile relative min-w-0"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse")
          videoIn(event.currentTarget)
            ?.play()
            .catch(() => {});
      }}
      onPointerLeave={(event) => {
        const video = videoIn(event.currentTarget);
        if (video === null) return;
        video.pause();
        video.currentTime = 0;
      }}
    >
      <button
        type="button"
        aria-pressed={selecting ? selected : undefined}
        onClick={selecting ? onSelect : onOpen}
        className="flex w-full min-w-0 scroll-my-10 cursor-pointer flex-col text-start outline-hidden"
      >
        <span
          className={cn(
            "relative block aspect-video w-full overflow-hidden rounded-lg bg-foreground/5 after:absolute after:inset-0 after:rounded-lg after:border-2 after:border-transparent group-focus-within/tile:after:border-ring",
            selected && "after:border-primary group-focus-within/tile:after:border-primary",
            verdict === "crossed" && "opacity-35",
          )}
        >
          {near ? <TilePicture item={item} environmentId={environmentId} /> : null}
        </span>
        <span className="mt-1 flex w-full min-w-0 items-center gap-1.5">
          {fresh ? (
            <span
              role="img"
              aria-label={m(msg("New"))}
              className="size-1.5 flex-none rounded-full bg-primary"
            />
          ) : null}
          <span
            dir="auto"
            className={cn(
              "min-w-0 truncate text-2xs text-secondary-label",
              verdict === "crossed" && "line-through opacity-60",
            )}
          >
            {label || (fresh ? m(msg("New")) : "")}
          </span>
        </span>
      </button>
      {item.kind === "audio" && near ? (
        <TileSound item={item} name={name} environmentId={environmentId} />
      ) : null}
      <span
        className={cn(
          "absolute start-1.5 top-1.5 flex rounded-sm bg-background",
          !selecting && ON_HOVER,
        )}
      >
        <Checkbox
          checked={selected}
          aria-label={m(msg`Select ${{ picture: name }}`)}
          onCheckedChange={onSelect}
        />
      </span>
      <span className="absolute end-1 top-1 flex gap-1">
        {(["liked", "crossed"] as const).map((value) => (
          <span key={value} className={cn("flex", verdict !== value && ON_HOVER)}>
            <Button
              size="icon-xs"
              variant="overlay"
              aria-pressed={verdict === value}
              aria-label={
                value === "liked"
                  ? m(msg`Heart ${{ picture: name }}`)
                  : m(msg`Cross out ${{ picture: name }}`)
              }
              onClick={() => judge(project, item, value)}
            >
              {value === "liked" ? (
                <HeartIcon className={cn(verdict === value && "fill-current text-destructive")} />
              ) : (
                <XIcon className={cn(verdict === value && "text-white")} />
              )}
            </Button>
          </span>
        ))}
      </span>
      {notes === 0 ? null : (
        <span className="pointer-events-none absolute inset-x-0 top-0 flex aspect-video items-end p-1">
          <span className="rounded-full bg-black/70 px-1.5 py-0.5 text-2xs text-white">
            {notes === 1 ? m(msg("1 note")) : m(msg`${{ count: notes }} notes`)}
          </span>
        </span>
      )}
    </div>
  );
}

function TilePicture({
  item,
  environmentId,
}: {
  readonly item: WallItem;
  readonly environmentId: ScopedThreadRef["environmentId"];
}) {
  const { src, gone } = useWallSource(item, environmentId, item.kind !== "audio");
  const [small, setSmall] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);
  const [length, setLength] = useState<number | null>(null);
  const picture = item.kind === "image" ? src : null;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- waits in the queue that makes small copies, and leaves it when the tile scrolls away
  useEffect(() => (picture === null ? undefined : smallPicture(picture, setSmall)), [picture]);
  if (item.kind === "audio") return null;
  if (gone || broken) {
    return (
      <span className={cn(CENTERED, "text-muted-foreground")}>
        <ImageOffIcon className="size-4" />
      </span>
    );
  }
  if (item.kind === "image") {
    return small === null ? null : (
      <img
        src={small}
        alt=""
        decoding="async"
        draggable={false}
        onError={() => setBroken(true)}
        className="size-full object-contain"
      />
    );
  }
  return (
    <>
      {src === null ? null : (
        <video
          ref={letGo}
          src={src}
          muted
          loop
          playsInline
          preload="metadata"
          onLoadedMetadata={(event) => {
            prepareVideoFirstFrame(event.currentTarget);
            setLength(event.currentTarget.duration);
            // The pointer can already rest here when the tile scrolls in.
            if (event.currentTarget.closest("[data-wall-tile]:hover")) {
              event.currentTarget.play().catch(() => {});
            }
          }}
          onError={() => setBroken(true)}
          className="pointer-events-none size-full object-contain"
        />
      )}
      <span className={cn(CENTERED, "group-hover/tile:opacity-0")}>
        <span className="flex size-7 items-center justify-center rounded-full bg-black/60 text-white">
          <PlayIcon className="size-3.5 fill-current" />
        </span>
      </span>
      {length === null || !Number.isFinite(length) ? null : (
        <span className="absolute end-1 bottom-1 rounded-sm bg-black/70 px-1 text-2xs text-white tabular-nums">
          {clock(length)}
        </span>
      )}
    </>
  );
}

/** Plays a sound where it hangs, so you can go through voices without opening each one. */
function TileSound({
  item,
  name,
  environmentId,
}: {
  readonly item: WallItem;
  readonly name: string;
  readonly environmentId: ScopedThreadRef["environmentId"];
}) {
  const m = useMessages();
  const player = useRef<HTMLAudioElement>(null);
  const [wanted, setWanted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [broken, setBroken] = useState(false);
  const [at, setAt] = useState({ now: 0, length: 0 });
  const { src, gone } = useWallSource(item, environmentId, wanted);
  return (
    <span className="pointer-events-none absolute inset-x-0 top-0 flex aspect-video items-center justify-center overflow-hidden rounded-lg">
      <Music2Icon className="absolute start-2 bottom-2 size-3.5 text-muted-foreground" />
      {gone || broken ? (
        <ImageOffIcon className="size-4 text-muted-foreground" />
      ) : (
        <span className="pointer-events-auto flex">
          <Button
            size="icon-sm-pill"
            variant="secondary"
            aria-label={
              playing ? m(msg`Pause ${{ sound: name }}`) : m(msg`Play ${{ sound: name }}`)
            }
            onClick={() => {
              setWanted(true);
              if (playing) player.current?.pause();
              else player.current?.play().catch(() => setBroken(true));
            }}
          >
            {playing ? (
              <PauseIcon className="fill-current" />
            ) : (
              <PlayIcon className="fill-current" />
            )}
          </Button>
        </span>
      )}
      {src === null ? null : (
        <audio
          ref={(element) => {
            player.current = element;
            return letGo(element);
          }}
          src={src}
          autoPlay
          onPlay={(event) => {
            takeTurn(event.currentTarget);
            setPlaying(true);
          }}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(event) =>
            setAt({ now: event.currentTarget.currentTime, length: event.currentTarget.duration })
          }
          onError={() => setBroken(true)}
        />
      )}
      {at.length > 0 ? (
        <>
          <span className="absolute end-2 bottom-1.5 text-2xs text-muted-foreground tabular-nums">
            {clock(playing ? at.now : at.length)}
          </span>
          <span
            className="absolute start-0 bottom-0 h-0.5 bg-primary"
            style={{ width: `${(at.now / at.length) * 100}%` }}
          />
        </>
      ) : null}
    </span>
  );
}
