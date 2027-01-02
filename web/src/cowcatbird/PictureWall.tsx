import { resolveMediaSource } from "@t3tools/client-runtime/media-source";
import { formatRelativeTimeLabel } from "@t3tools/client-runtime/relative-time";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { ProjectId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useNavigate } from "@tanstack/react-router";
import { msg, useMessages } from "gt-react";
import {
  ArrowLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  GalleryVerticalEndIcon,
  HeartIcon,
  ImageOffIcon,
  Music2Icon,
  PlayIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";

import { useAssetUrlState } from "../assets/assetUrls";
import { useComposerHandleContext } from "../composerHandleContext";
import { type MediaActionSource, MediaActions } from "../components/media/MediaActions";
import { resolveProtocolRelativeMediaUrl } from "../components/media/mediaContent";
import { Button } from "../components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../components/ui/empty";
import { Input } from "../components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "../components/ui/input-group";
import { ScrollArea } from "../components/ui/scroll-area";
import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { Spinner } from "../components/ui/spinner";
import { toastManager } from "../components/ui/toast";
import { Toggle } from "../components/ui/toggle";
import { ToggleGroup } from "../components/ui/toggle-group";
import { observeIntersection } from "../lib/observeIntersection";
import { cn } from "../lib/utils";
import { prepareVideoFirstFrame } from "../lib/videoFirstFrame";
import { selectActiveRightPanel, useRightPanelStore } from "../rightPanelStore";
import { useProject, useQuietThreadShell, useVisibleThreadShells } from "../state/entities";
import { useAtomCommand } from "../state/use-atom-command";
import { buildThreadRouteParams } from "../threadRoutes";
import { smallPicture } from "./smallPicture";
import {
  clock,
  filtersFor,
  look,
  nameFor,
  type WallChat,
  type WallFilter,
  type WallItem,
} from "./wall";
import {
  addNote,
  countNews,
  judge,
  markTold,
  newsIn,
  removeNote,
  tasteMessage,
  useWallMarks,
} from "./wallMarks";
import { readWall, useWalls, wallKey } from "./wallRead";

const FIRST = 9;
const SETTLE_MS = 2_500;

const FILTER_NAMES = {
  all: msg("All"),
  thumbnails: msg("Thumbnails"),
  image: msg("Pictures"),
  video: msg("Videos"),
  audio: msg("Sounds"),
  liked: msg("Liked"),
} as const satisfies Record<WallFilter, unknown>;

/** Shows and hides the wall, next to the buddy button. */
export function WallButton({ threadRef }: { readonly threadRef: ScopedThreadRef }) {
  const m = useMessages();
  const open = useRightPanelStore(
    (state) => selectActiveRightPanel(state.byThreadKey, threadRef) === "wall",
  );
  const label = open
    ? m(msg("Hide the pictures and videos"))
    : m(msg("Everything this project made: pictures, videos and sounds"));
  return (
    <SharedTooltipTrigger
      render={<span className="flex shrink-0 [-webkit-app-region:no-drag]" />}
      label={label}
      side="bottom"
    >
      <Toggle
        className="[-webkit-app-region:no-drag]"
        pressed={open}
        aria-label={label}
        data-wall-toggle
        variant="ghost"
        size="sm"
        onPressedChange={() => {
          const panels = useRightPanelStore.getState();
          if (open) panels.close(threadRef);
          else panels.open(threadRef, "wall");
        }}
      >
        <GalleryVerticalEndIcon className="size-4" />
      </Toggle>
    </SharedTooltipTrigger>
  );
}

/** Everything the project's chats made, in one place. */
export function PictureWall({
  threadRef,
  projectId,
}: {
  readonly threadRef: ScopedThreadRef;
  readonly projectId: ProjectId | undefined;
}) {
  if (projectId === undefined) return <NothingYet />;
  return (
    <ProjectWall
      key={wallKey(threadRef.environmentId, projectId)}
      threadRef={threadRef}
      projectId={projectId}
    />
  );
}

function ProjectWall({
  threadRef,
  projectId,
}: {
  readonly threadRef: ScopedThreadRef;
  readonly projectId: ProjectId;
}) {
  const m = useMessages();
  const project = wallKey(threadRef.environmentId, projectId);
  const wall = useWalls((state) => state.byProject[project]);
  const marks = useWallMarks(project);
  const [filter, setFilter] = useState<WallFilter>("all");
  const [search, setSearch] = useState("");
  const [failed, setFailed] = useState(false);
  const [whole, setWhole] = useState<ReadonlySet<string>>(new Set());
  // The list as it was when you opened one, so taking back a heart does not pull it away.
  const [opened, setOpened] = useState<{
    readonly items: ReadonlyArray<WallItem>;
    readonly index: number;
  } | null>(null);
  const lastOpened = useRef<HTMLElement | null>(null);

  const liked = new Set(
    Object.entries(marks).flatMap(([id, mark]) => (mark.verdict === "liked" ? [id] : [])),
  );
  const chats = wall?.chats ?? [];
  const filters = filtersFor(chats, liked);
  const chosen = filters.includes(filter) ? filter : "all";
  const shown = look(chats, chosen, search, liked);
  const items = shown.flatMap((chat) => chat.items);
  const loading = wall === undefined || wall.read < wall.total;
  const titles = new Map(chats.map((chat) => [chat.threadId, chat.title]));

  return (
    <div data-picture-wall className="relative flex size-full min-h-0 flex-col bg-background">
      <WallReader threadRef={threadRef} projectId={projectId} onFailed={setFailed} />
      {wall !== undefined && chats.length === 0 && !loading ? (
        <NothingYet />
      ) : failed && wall === undefined ? (
        <Empty size="compact">
          <EmptyHeader>
            <EmptyTitle>{m(msg("Could not look through the chats"))}</EmptyTitle>
            <EmptyDescription>
              {m(msg("Check that this computer is connected, then open this again."))}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="relative flex min-h-0 flex-1 flex-col">
            <div inert={opened !== null} className="flex min-h-0 flex-1 flex-col">
              <div className="flex flex-col gap-2 px-3 pt-3 pb-2">
                <InputGroup>
                  <InputGroupAddon>
                    <SearchIcon />
                  </InputGroupAddon>
                  <InputGroupInput
                    type="search"
                    value={search}
                    placeholder={m(msg("Search by name or chat"))}
                    aria-label={m(msg("Search the pictures and videos"))}
                    onChange={(event) => setSearch(event.currentTarget.value)}
                  />
                </InputGroup>
                {filters.length > 1 ? (
                  <div className="overflow-x-auto">
                    <ToggleGroup
                      aria-label={m(msg("Show"))}
                      value={[chosen]}
                      onValueChange={([value]) =>
                        setFilter((value as WallFilter | undefined) ?? "all")
                      }
                    >
                      {filters.map((value) => (
                        <Toggle key={value} value={value} variant="segmented" size="segmented">
                          {m(FILTER_NAMES[value])}
                        </Toggle>
                      ))}
                    </ToggleGroup>
                  </div>
                ) : null}
              </div>
              <ScrollArea radius="none" className="flex-1">
                <div className="flex flex-col gap-6 px-3 pt-1 pb-6">
                  {shown.map((chat) => {
                    const all = whole.has(chat.threadId) || chat.items.length <= FIRST + 1;
                    return (
                      <ChatShelf
                        key={chat.threadId}
                        chat={chat}
                        all={all}
                        onShowAll={() => setWhole((now) => new Set([...now, chat.threadId]))}
                      >
                        {(all ? chat.items : chat.items.slice(0, FIRST)).map((item) => (
                          <Tile
                            key={item.id}
                            item={item}
                            project={project}
                            environmentId={threadRef.environmentId}
                            verdict={marks[item.id]?.verdict ?? null}
                            notes={marks[item.id]?.notes.length ?? 0}
                            onOpen={(tile) => {
                              lastOpened.current = tile;
                              setOpened({ items, index: items.indexOf(item) });
                            }}
                          />
                        ))}
                      </ChatShelf>
                    );
                  })}
                  {loading ? (
                    <p
                      role="status"
                      className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground"
                    >
                      <Spinner className="size-4" />
                      {wall === undefined
                        ? m(msg("Looking through the chats"))
                        : m(
                            msg`Looking through the chats, ${{ read: wall.read }} of ${{ total: wall.total }}`,
                          )}
                    </p>
                  ) : shown.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      {m(msg("Nothing matches. Try another word."))}
                    </p>
                  ) : null}
                </div>
              </ScrollArea>
            </div>
            {opened === null ? null : (
              <BigView
                key={opened.items[opened.index]!.id}
                item={opened.items[opened.index]!}
                index={opened.index}
                count={opened.items.length}
                project={project}
                threadRef={threadRef}
                madeIn={titles.get(opened.items[opened.index]!.threadId) ?? ""}
                onGo={(index) => setOpened({ ...opened, index })}
                onBack={() => {
                  setOpened(null);
                  // After the grid takes the keyboard again.
                  requestAnimationFrame(() => lastOpened.current?.focus());
                }}
              />
            )}
          </div>
          <TellBar project={project} />
        </>
      )}
    </div>
  );
}

function NothingYet() {
  const m = useMessages();
  return (
    <Empty size="compact">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <GalleryVerticalEndIcon />
        </EmptyMedia>
        <EmptyTitle>{m(msg("No pictures or videos yet"))}</EmptyTitle>
        <EmptyDescription>
          {m(msg("Everything the agents in this project show you ends up here."))}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

/**
 * Reads the wall when it opens, and again a moment after a chat or helper of the project finishes.
 * A component of its own, so a chat that is typing does not draw the whole wall again.
 */
function WallReader({
  threadRef: { environmentId },
  projectId,
  onFailed,
}: {
  readonly threadRef: ScopedThreadRef;
  readonly projectId: ProjectId;
  readonly onFailed: (failed: boolean) => void;
}) {
  const read = useAtomCommand(readWall, { reportFailure: false });
  const projectRoot = useProject({ environmentId, projectId })?.workspaceRoot ?? null;
  const finished = useVisibleThreadShells()
    .filter((shell) => shell.environmentId === environmentId && shell.projectId === projectId)
    .map((shell) => `${shell.id}${shell.latestRun?.completedAt ?? ""}`)
    .toSorted()
    .join();
  const readFor = useRef<string | null>(null);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- looks through the chats on the server when the panel opens and when one of them finished
  useEffect(() => {
    let current = true;
    const timer = window.setTimeout(
      () => {
        readFor.current = finished;
        void read({ environmentId, input: { projectId, projectRoot } }).then((result) => {
          if (current) onFailed(result._tag === "Failure");
        });
      },
      readFor.current === null ? 0 : SETTLE_MS,
    );
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [environmentId, projectId, projectRoot, finished, read, onFailed]);
  return null;
}

function ChatShelf({
  chat,
  all,
  onShowAll,
  children,
}: {
  readonly chat: WallChat;
  readonly all: boolean;
  readonly onShowAll: () => void;
  readonly children: React.ReactNode;
}) {
  const m = useMessages();
  return (
    <section aria-label={chat.title}>
      <div className="mb-2 flex min-w-0 items-baseline gap-2">
        <h3 dir="auto" className="min-w-0 truncate text-sm font-medium text-foreground">
          {chat.title}
        </h3>
        <span className="flex-none text-xs text-muted-foreground">
          {formatRelativeTimeLabel(new Date(chat.items.at(-1)!.at).toISOString(), m)}
        </span>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">{children}</div>
      {all ? null : (
        <Button size="sm" variant="ghost" className="mt-1.5" onClick={onShowAll}>
          {m(msg`Show all ${{ count: chat.items.length }}`)}
        </Button>
      )}
    </section>
  );
}

/** Where the file can be loaded from; null while the computer is asked, or when it is gone. */
function useWallSource(
  item: WallItem,
  environmentId: ScopedThreadRef["environmentId"],
  wanted = true,
): { readonly src: string | null; readonly gone: boolean } {
  const url = useAssetUrlState(
    environmentId,
    item.local && wanted ? { _tag: "media-file", threadId: item.threadId, path: item.id } : null,
  );
  if (!item.local) return { src: resolveProtocolRelativeMediaUrl(item.id), gone: false };
  return {
    src: url._tag === "Success" ? url.url : null,
    gone: wanted && url._tag === "Failure",
  };
}

const ICON_ON_PICTURE = "pointer-events-none absolute inset-0 flex items-center justify-center";

function Tile({
  item,
  project,
  environmentId,
  verdict,
  notes,
  onOpen,
}: {
  readonly item: WallItem;
  readonly project: string;
  readonly environmentId: ScopedThreadRef["environmentId"];
  readonly verdict: "liked" | "crossed" | null;
  readonly notes: number;
  readonly onOpen: (tile: HTMLElement) => void;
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
      className="group/tile relative min-w-0"
    >
      <button
        type="button"
        onClick={(event) => onOpen(event.currentTarget)}
        className="flex w-full min-w-0 cursor-pointer flex-col text-start outline-hidden"
      >
        <span
          className={cn(
            "relative block aspect-video w-full overflow-hidden rounded-lg bg-foreground/5 after:absolute after:inset-0 after:rounded-lg after:border-2 after:border-transparent group-focus-within/tile:after:border-ring",
            verdict === "crossed" && "opacity-35",
          )}
        >
          {near ? <TilePicture item={item} environmentId={environmentId} /> : null}
        </span>
        <span
          dir="auto"
          className={cn(
            "mt-1 block w-full truncate text-2xs text-secondary-label",
            verdict === "crossed" && "line-through opacity-60",
          )}
        >
          {label}
        </span>
      </button>
      <span className="absolute end-1 top-1 flex gap-1">
        {(["liked", "crossed"] as const).map((value) => (
          <span
            key={value}
            className={cn(
              "flex",
              verdict !== value &&
                "not-group-hover/tile:not-group-focus-within/tile:opacity-0 pointer-coarse:opacity-100",
            )}
          >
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
        <span className="pointer-events-none absolute start-1 top-1 rounded-full bg-black/70 px-1.5 py-0.5 text-2xs text-white">
          {notes === 1 ? m(msg("1 note")) : m(msg`${{ count: notes }} notes`)}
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
  if (gone || broken) {
    return (
      <span className={cn(ICON_ON_PICTURE, "text-muted-foreground")}>
        <ImageOffIcon className="size-4" />
      </span>
    );
  }
  if (item.kind === "audio") {
    return (
      <span className={cn(ICON_ON_PICTURE, "text-muted-foreground")}>
        <Music2Icon className="size-5" />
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
          playsInline
          preload="metadata"
          onLoadedMetadata={(event) => {
            prepareVideoFirstFrame(event.currentTarget);
            setLength(event.currentTarget.duration);
          }}
          onError={() => setBroken(true)}
          className="pointer-events-none size-full object-contain"
        />
      )}
      <span className={ICON_ON_PICTURE}>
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

/** Stops the download of a player that is gone. */
function letGo(player: HTMLMediaElement | null) {
  if (player === null) return undefined;
  return () => {
    player.pause();
    // React can put the same player back in the same moment.
    queueMicrotask(() => {
      if (player.isConnected) return;
      player.removeAttribute("src");
      player.load();
    });
  };
}

function BigView({
  item,
  index,
  count,
  project,
  threadRef,
  madeIn,
  onGo,
  onBack,
}: {
  readonly item: WallItem;
  readonly index: number;
  readonly count: number;
  readonly project: string;
  readonly threadRef: ScopedThreadRef;
  readonly madeIn: string;
  readonly onGo: (index: number) => void;
  readonly onBack: () => void;
}) {
  const m = useMessages();
  const navigate = useNavigate();
  const view = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLMediaElement | null>(null);
  const mark = useWallMarks(project)[item.id];
  const { src, gone } = useWallSource(item, threadRef.environmentId);
  const [broken, setBroken] = useState(false);
  const [length, setLength] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [typed, setTyped] = useState("");
  const makerRef = scopeThreadRef(threadRef.environmentId, item.threadId);
  const maker = useQuietThreadShell(makerRef);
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
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    if (event.key === "Escape") onBack();
    // In a player the arrows jump through the video, in the note they move the cursor.
    else if (target.closest("input, video, audio")) return;
    else if (event.key === "ArrowLeft") go(-1);
    else if (event.key === "ArrowRight") go(1);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  const jump = (to: number | null) => {
    if (player.current === null || to === null) return;
    player.current.currentTime = to;
    setNow(to);
  };
  const openMaker = () => {
    // A helper opens next to this chat, a main chat in its own right.
    if (maker !== null && maker.lineage.parentThreadId === null) {
      void navigate({
        to: "/$environmentId/$threadId",
        params: buildThreadRouteParams(makerRef),
      });
      return;
    }
    useRightPanelStore.getState().openThread(threadRef, item.threadId);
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
      <div className="flex min-h-0 flex-1 items-center justify-center p-3">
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
          <audio ref={attach} src={src} controls className="w-full max-w-md" {...timing} />
        ) : (
          <MediaActions source={source} showTooltip={false}>
            {item.kind === "video" ? (
              <video
                ref={attach}
                src={src}
                controls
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
                className="max-h-full max-w-full rounded-lg object-contain"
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
                onClick={openMaker}
                className="block max-w-full cursor-pointer truncate rounded-sm text-start text-xs text-muted-foreground underline-offset-4 outline-hidden hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                {m(msg`Made in ${{ chat: madeIn }}`)}
              </button>
            )}
          </div>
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
          }}
        >
          <Input
            size="sm"
            value={typed}
            aria-label={m(msg("Note"))}
            placeholder={
              plays ? m(msg`Note for ${{ time: clock(now) }}`) : m(msg("What should change?"))
            }
            onFocus={() => player.current?.pause()}
            onChange={(event) => setTyped(event.currentTarget.value)}
          />
          <Button type="submit" size="sm" variant="secondary" disabled={typed.trim() === ""}>
            {m(msg("Add note"))}
          </Button>
        </form>
      </div>
    </div>
  );
}

/** What you marked since the last time, and the button that puts it in this chat's message box. */
function TellBar({ project }: { readonly project: string }) {
  const m = useMessages();
  const composer = useComposerHandleContext();
  const news = newsIn(useWallMarks(project));
  const { liked, crossed, notes } = countNews(news);
  const parts = [
    liked === 0 ? null : m(msg`${{ count: liked }} liked`),
    crossed === 0 ? null : m(msg`${{ count: crossed }} crossed out`),
    notes === 0 ? null : notes === 1 ? m(msg("1 note")) : m(msg`${{ count: notes }} notes`),
  ].filter((part) => part !== null);
  if (parts.length === 0 || composer === null) return null;
  return (
    <div
      data-wall-tell
      className="flex flex-none items-center gap-3 border-t border-border px-3 py-2.5"
    >
      <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
        {parts.join(", ")}
      </span>
      <Button
        size="sm"
        onClick={() => {
          const added = composer.current?.insertTextAtEnd(tasteMessage(news), {
            ensureLeadingBoundary: true,
          });
          if (added) {
            markTold(project, news);
            composer.current?.focusAtEnd();
          } else {
            toastManager.add({
              type: "error",
              title: m(msg("The message box is busy. Answer its question first.")),
            });
          }
        }}
      >
        {m(msg("Tell this chat"))}
      </Button>
    </div>
  );
}
