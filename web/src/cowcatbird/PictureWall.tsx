import { formatRelativeTimeLabel } from "@t3tools/client-runtime/relative-time";
import type { ProjectId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { msg, useMessages } from "gt-react";
import {
  GalleryVerticalEndIcon,
  HeartIcon,
  Grid2x2Icon,
  Grid3x3Icon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { Button } from "../components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "../components/ui/input-group";
import { ScrollArea } from "../components/ui/scroll-area";
import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { Spinner } from "../components/ui/spinner";
import { Toggle } from "../components/ui/toggle";
import { ToggleGroup } from "../components/ui/toggle-group";
import { cn } from "../lib/utils";
import { selectActiveRightPanel, useRightPanelStore } from "../rightPanelStore";
import { useProject, useVisibleThreadShells } from "../state/entities";
import { useAtomCommand } from "../state/use-atom-command";
import {
  filesInMessage,
  filtersFor,
  look,
  type WallChat,
  type WallFilter,
  type WallItem,
} from "./wall";
import { WallBigView } from "./WallBigView";
import { MOST_COMPARED, WallCompare } from "./WallCompare";
import { countNews, judgeAll, markTold, newsIn, tasteMessage, useWallMarks } from "./wallMarks";
import { useOpenMaker, usePutInMessage } from "./wallParts";
import { readWall, useWalls, wallKey } from "./wallRead";
import { WallTile } from "./WallTile";
import { changeWallView, readWallView, useWallHabits, useWallView, visitWall } from "./wallView";

const FIRST = 9;
const SETTLE_MS = 2_500;

const FILTER_NAMES = {
  all: msg("All"),
  new: msg("New"),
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
  const view = useWallView(project);
  const big = useWallHabits((habits) => habits.big);
  const since = useWallHabits((habits) => habits.visits[project]?.since ?? Number.MAX_VALUE);
  const openMaker = useOpenMaker(threadRef);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [comparing, setComparing] = useState(false);
  const [play, setPlay] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  const liked = new Set(
    Object.entries(marks).flatMap(([id, mark]) => (mark.verdict === "liked" ? [id] : [])),
  );
  const chats = wall?.chats ?? [];
  const marked = { liked, since };
  const filters = filtersFor(chats, marked);
  const filter = filters.includes(view.filter) ? view.filter : "all";
  const shown = look(chats, filter, view.search, marked);
  const items = shown.flatMap((chat) => chat.items);
  const loading = wall === undefined || wall.read < wall.total;
  const picked = chats.flatMap((chat) => chat.items).filter((item) => selected.has(item.id));
  const { opened } = view;
  const covered = opened !== null || comparing;

  const close = () => {
    const last = opened?.items[opened.index];
    const shelf = shown.find((chat) => chat.threadId === last?.threadId);
    const hidden =
      last !== undefined &&
      shelf !== undefined &&
      shelf.items.length > FIRST + 1 &&
      shelf.items.findIndex((item) => item.id === last.id) >= FIRST &&
      !view.whole.includes(shelf.threadId);
    changeWallView(project, {
      opened: null,
      ...(hidden ? { whole: [...view.whole, shelf.threadId] } : {}),
    });
    setComparing(false);
    // After the grid takes the keyboard again: go to the one you looked at last.
    requestAnimationFrame(() => {
      const tile = last && panel.current?.querySelector(`[data-wall-id="${CSS.escape(last.id)}"]`);
      (tile?.querySelector("button") ?? panel.current)?.focus();
    });
  };

  return (
    <div
      ref={panel}
      tabIndex={-1}
      data-picture-wall
      className="relative flex size-full min-h-0 flex-col bg-background outline-hidden"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        if (selected.size > 0) setSelected(new Set());
        else if (view.search !== "") changeWallView(project, { search: "" });
        // On a narrow window the panel is a sheet, which closes on Escape.
        else if (event.currentTarget.closest('[data-slot="sheet-popup"]')) return;
        // Escape also stops the agent of this chat, which nobody means from in here.
        event.preventDefault();
        event.stopPropagation();
      }}
    >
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
            <div inert={covered} className="flex min-h-0 flex-1 flex-col">
              <div className="flex flex-col gap-2 px-3 pt-3 pb-2">
                <div className="flex items-center gap-1.5">
                  <InputGroup>
                    <InputGroupAddon>
                      <SearchIcon />
                    </InputGroupAddon>
                    <InputGroupInput
                      type="search"
                      value={view.search}
                      placeholder={m(msg("Search by name or chat"))}
                      aria-label={m(msg("Search the pictures and videos"))}
                      onChange={(event) =>
                        changeWallView(project, { search: event.currentTarget.value })
                      }
                    />
                  </InputGroup>
                  <SizeButton big={big} />
                </div>
                {filters.length > 1 ? (
                  <div className="overflow-x-auto">
                    <ToggleGroup
                      aria-label={m(msg("Show"))}
                      value={[filter]}
                      onValueChange={([value]) =>
                        changeWallView(project, {
                          filter: (value as WallFilter | undefined) ?? "all",
                        })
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
              <Scroller project={project}>
                {shown.map((chat) => {
                  const few = chat.items.length <= FIRST + 1;
                  const all = few || view.whole.includes(chat.threadId);
                  return (
                    <ChatShelf
                      key={chat.threadId}
                      chat={chat}
                      big={big}
                      here={chat.threadId === threadRef.threadId}
                      more={few ? null : all ? "fewer" : "all"}
                      onMore={() =>
                        changeWallView(project, {
                          whole: all
                            ? view.whole.filter((id) => id !== chat.threadId)
                            : [...view.whole, chat.threadId],
                        })
                      }
                      onSelectAll={
                        selected.size === 0
                          ? null
                          : () =>
                              setSelected(
                                new Set([...selected, ...chat.items.map((item) => item.id)]),
                              )
                      }
                      onOpenChat={() => openMaker(chat.threadId)}
                    >
                      {(all ? chat.items : chat.items.slice(0, FIRST)).map((item) => (
                        <WallTile
                          key={item.id}
                          item={item}
                          project={project}
                          environmentId={threadRef.environmentId}
                          verdict={marks[item.id]?.verdict ?? null}
                          notes={marks[item.id]?.notes.length ?? 0}
                          fresh={item.at > since}
                          selected={selected.has(item.id)}
                          selecting={selected.size > 0}
                          onOpen={() => {
                            setPlay(true);
                            changeWallView(project, {
                              opened: { items, index: items.indexOf(item) },
                            });
                          }}
                          onSelect={() =>
                            setSelected((now) =>
                              now.has(item.id)
                                ? new Set([...now].filter((id) => id !== item.id))
                                : new Set([...now, item.id]),
                            )
                          }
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
              </Scroller>
            </div>
            {comparing && picked.length > 1 ? (
              <WallCompare
                items={picked}
                project={project}
                environmentId={threadRef.environmentId}
                onKept={() => {
                  setSelected(new Set());
                  close();
                }}
                onBack={close}
              />
            ) : opened !== null ? (
              <WallBigView
                key={opened.items[opened.index]!.id}
                items={opened.items}
                index={opened.index}
                project={project}
                threadRef={threadRef}
                madeIn={
                  chats.find((chat) => chat.threadId === opened.items[opened.index]!.threadId)
                    ?.title ?? ""
                }
                play={play}
                onGo={(index) => {
                  setPlay(true);
                  changeWallView(project, { opened: { ...opened, index } });
                }}
                onBack={close}
              />
            ) : null}
          </div>
          {picked.length > 0 && !covered ? (
            <SelectedBar
              items={picked}
              project={project}
              onCompare={() => setComparing(true)}
              onDone={() => setSelected(new Set())}
            />
          ) : (
            <TellBar project={project} />
          )}
        </>
      )}
    </div>
  );
}

function SizeButton({ big }: { readonly big: boolean }) {
  const m = useMessages();
  const label = big ? m(msg("Smaller pictures")) : m(msg("Bigger pictures"));
  return (
    <SharedTooltipTrigger render={<span className="flex flex-none" />} label={label}>
      <Button
        size="icon"
        variant="ghost"
        aria-label={label}
        onClick={() => useWallHabits.setState({ big: !big })}
      >
        {big ? <Grid3x3Icon /> : <Grid2x2Icon />}
      </Button>
    </SharedTooltipTrigger>
  );
}

/** Comes back where you left it, after you looked at another tab or chat. */
function Scroller({
  project,
  children,
}: {
  readonly project: string;
  readonly children: ReactNode;
}) {
  const list = useRef<HTMLDivElement>(null);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the scroll position lives in the page, so it is put back after mounting and read before leaving
  useLayoutEffect(() => {
    const viewport = list.current?.closest('[data-slot="scroll-area-viewport"]');
    if (!viewport) return;
    const { scroll } = readWallView(project);
    viewport.scrollTop = scroll;
    // T3 gives the keyboard back to the tile that had it, and scrolls there.
    const opened = performance.now();
    const stay = () => {
      if (performance.now() - opened < 1_000) {
        queueMicrotask(() => {
          viewport.scrollTop = scroll;
        });
      }
    };
    viewport.addEventListener("focusin", stay, { once: true });
    return () => {
      viewport.removeEventListener("focusin", stay);
      changeWallView(project, { scroll: viewport.scrollTop });
    };
  }, [project]);
  return (
    <ScrollArea radius="none" className="flex-1">
      <div ref={list} className="flex flex-col gap-5 px-3 pb-6">
        {children}
      </div>
    </ScrollArea>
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
  const project = wallKey(environmentId, projectId);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- notes on this computer when the wall was open, which tells what is new next time
  useEffect(() => {
    visitWall(project);
    return () => visitWall(project);
  }, [project]);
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
  big,
  here,
  more,
  onMore,
  onSelectAll,
  onOpenChat,
  children,
}: {
  readonly chat: WallChat;
  readonly big: boolean;
  readonly here: boolean;
  /** What the button under it does; null when everything fits. */
  readonly more: "all" | "fewer" | null;
  readonly onMore: () => void;
  /** Null while nothing is selected. */
  readonly onSelectAll: (() => void) | null;
  readonly onOpenChat: () => void;
  readonly children: ReactNode;
}) {
  const m = useMessages();
  return (
    <section aria-label={chat.title}>
      <div className="sticky top-0 z-[5] -mx-3 mb-1 flex min-w-0 items-baseline gap-2 bg-background px-3 py-1.5">
        <h3 dir="auto" className="flex min-w-0 text-sm font-medium text-foreground">
          {here ? (
            <span className="truncate">{chat.title}</span>
          ) : (
            <button
              type="button"
              onClick={onOpenChat}
              className="min-w-0 cursor-pointer truncate rounded-sm underline-offset-4 outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
              {chat.title}
            </button>
          )}
        </h3>
        <span className="flex-none text-xs text-muted-foreground">
          {here
            ? m(msg("This chat"))
            : formatRelativeTimeLabel(new Date(chat.items.at(-1)!.at).toISOString(), m)}
        </span>
        {onSelectAll === null ? null : (
          <span className="ms-auto flex flex-none self-center">
            <Button size="xs" variant="ghost-muted" onClick={onSelectAll}>
              {m(msg("Select all"))}
            </Button>
          </span>
        )}
      </div>
      <div
        className={cn(
          "grid gap-2",
          big
            ? "grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]"
            : "grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]",
        )}
      >
        {children}
      </div>
      {more === null ? null : (
        <Button size="sm" variant="ghost" className="mt-1.5" onClick={onMore}>
          {more === "all" ? m(msg`Show all ${{ count: chat.items.length }}`) : m(msg("Show fewer"))}
        </Button>
      )}
    </section>
  );
}

const BAR = "flex flex-none items-center gap-2 border-t border-border px-3 py-2.5";

/** What you can do with the ones you selected. */
function SelectedBar({
  items,
  project,
  onCompare,
  onDone,
}: {
  readonly items: ReadonlyArray<WallItem>;
  readonly project: string;
  readonly onCompare: () => void;
  readonly onDone: () => void;
}) {
  const m = useMessages();
  const putInMessage = usePutInMessage();
  const comparable =
    items.length > 1 &&
    items.length <= MOST_COMPARED &&
    items.every((item) => item.kind !== "audio");
  const all = (verdict: "liked" | "crossed") => {
    judgeAll(project, items, verdict);
    onDone();
  };
  return (
    <div data-wall-selected className={BAR}>
      <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
        {m(msg`${{ count: items.length }} selected`)}
      </span>
      <Button size="sm" variant="ghost" onClick={onDone}>
        {m(msg("Cancel"))}
      </Button>
      <Button
        size="icon-sm"
        variant="outline"
        aria-label={m(msg("Heart them"))}
        onClick={() => all("liked")}
      >
        <HeartIcon />
      </Button>
      <Button
        size="icon-sm"
        variant="outline"
        aria-label={m(msg("Cross them out"))}
        onClick={() => all("crossed")}
      >
        <XIcon />
      </Button>
      {comparable ? (
        <Button size="sm" variant="outline" onClick={onCompare}>
          {m(msg("Compare"))}
        </Button>
      ) : null}
      {putInMessage === null ? null : (
        <Button
          size="sm"
          onClick={() => {
            if (putInMessage(filesInMessage(items))) onDone();
          }}
        >
          {m(msg("Put in message"))}
        </Button>
      )}
    </div>
  );
}

/** What you marked since the last time, and the button that puts it in this chat's message box. */
function TellBar({ project }: { readonly project: string }) {
  const m = useMessages();
  const putInMessage = usePutInMessage();
  const news = newsIn(useWallMarks(project));
  const { liked, crossed, notes } = countNews(news);
  const parts = [
    liked === 0 ? null : m(msg`${{ count: liked }} liked`),
    crossed === 0 ? null : m(msg`${{ count: crossed }} crossed out`),
    notes === 0 ? null : notes === 1 ? m(msg("1 note")) : m(msg`${{ count: notes }} notes`),
  ].filter((part) => part !== null);
  if (parts.length === 0 || putInMessage === null) return null;
  return (
    <div data-wall-tell className={BAR}>
      <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
        {parts.join(", ")}
      </span>
      <Button
        size="sm"
        onClick={() => {
          if (putInMessage(tasteMessage(news))) markTold(project, news);
        }}
      >
        {m(msg("Tell this chat"))}
      </Button>
    </div>
  );
}
