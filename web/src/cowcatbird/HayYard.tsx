import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { formatRelativeElapsed } from "@t3tools/client-runtime/relative-time";
import { msg, useMessages } from "gt-react";
import { BoxIcon, PictureInPicture2Icon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "../components/ui/button";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "../components/ui/menu";
import { ScrollArea } from "../components/ui/scroll-area";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../components/ui/tooltip";
import "./hay.css";
import { ANIMALS, type Animal } from "./animals";
import type { FarmBridge } from "./farmHost";
import { setHomeLook } from "./farmView";
import { Logo, MOST_BALES, spotOnTile, TileArt, topOfStack } from "./hayArt";
import { AnswerButton, ChatStatus, PutAwayButton, useHay } from "./hayParts";
import type { HayChat, HayProject, HayView } from "./hayView";
import { useFarmActions } from "./liveFarm";

const CHATS_SHOWN = 3;
const HELPER_SIZE = "13%";
const ON_TOP = new Set<HayChat["st"]>(["need", "work", "wait"]);
/** Free spots on the floor in front of the bales, back to front. */
const FLOOR = [
  [2.2, 0, 0.45],
  [-2.15, 0, 2.05],
  [-0.5, 0, 2.05],
  [1.15, 0, 2.05],
] as const;

/** The home page: every project is a tile, and everything finished in the last day is a bale on it. */
export function HayYard({
  onOpenChat,
  detached = false,
}: {
  readonly onOpenChat?: (ref: ScopedThreadRef) => void;
  readonly detached?: boolean;
}) {
  const { news, refresh } = useHay("page");
  const actions = useFarmActions({ onOpenChat, detached, onPicked: refresh });
  return (
    <ScrollArea
      data-hay="root"
      className="min-h-0 flex-1"
      style={detached ? { flex: 1, minHeight: 0 } : undefined}
    >
      {news ? (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-5 pt-4 pb-14 sm:px-8">
          <YardHeader view={news.view} actions={actions} />
          {news.view.setup ? <WhoIsThis computer={news.view.setup} onPick={actions.pick} /> : null}
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-x-6 gap-y-8">
            {news.view.projects.map((project) => (
              <Tile key={project.id} project={project} now={news.now} actions={actions} />
            ))}
          </ul>
        </div>
      ) : null}
    </ScrollArea>
  );
}

function YardHeader({ view, actions }: { readonly view: HayView; readonly actions: FarmBridge }) {
  const m = useMessages();
  const count = (...states: ReadonlyArray<HayChat["st"]>) =>
    view.chats.filter((chat) => states.includes(chat.st)).length;
  const need = count("need");
  const working = count("work", "wait");
  const stopped = count("err", "limit");
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {need === 0
            ? m(msg("Nobody needs you"))
            : need === 1
              ? m(msg("1 chat needs you"))
              : m(msg`${{ count: need }} chats need you`)}
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {stopped > 0
            ? m(
                msg`${{ working }} working, ${{ stopped }} stopped, ${{ done: count("done") }} done`,
              )
            : m(msg`${{ working }} working, ${{ done: count("done") }} done`)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {view.machines.map((machine) => (
            <li key={machine.env} className="flex items-center gap-1.5">
              <Logo animal={machine.kind} style={{ height: 18 }} />
              <span>
                {machine.ok
                  ? machine.name
                  : m(msg({ context: "computer" })`${{ name: machine.name }}, offline`)}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost-muted" onClick={() => setHomeLook("farm")}>
            <BoxIcon />
            {m(msg("3D farm"))}
          </Button>
          {actions.popOut ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    size="icon-sm"
                    variant="ghost-muted"
                    aria-label={m(msg("Open in its own window"))}
                    onClick={actions.popOut}
                  />
                }
              >
                <PictureInPicture2Icon />
              </TooltipTrigger>
              <TooltipPopup>{m(msg("Open in its own window"))}</TooltipPopup>
            </Tooltip>
          ) : null}
        </div>
      </div>
    </header>
  );
}

/** Asks once who a new computer is. */
function WhoIsThis({
  computer,
  onPick,
}: {
  readonly computer: NonNullable<HayView["setup"]>;
  readonly onPick: (environmentId: string, animal: Animal) => void;
}) {
  const m = useMessages();
  const names: Readonly<Record<Animal, string>> = {
    cow: m(msg("Cow")),
    cat: m(msg("Cat")),
    bird: m(msg("Bird")),
    dog: m(msg("Dog")),
    bunny: m(msg("Bunny")),
    frog: m(msg("Frog")),
    penguin: m(msg("Penguin")),
    fox: m(msg("Fox")),
  };
  return (
    <section className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl bg-(--hay-floor) px-5 py-4">
      <h2 className="text-sm font-medium">
        {m(msg`Which animal is ${{ computer: computer.name }}?`)}
      </h2>
      <div className="flex flex-wrap gap-1">
        {ANIMALS.map((animal) => (
          <button
            key={animal}
            type="button"
            aria-label={names[animal]}
            onClick={() => onPick(computer.env, animal)}
            className="flex size-12 items-center justify-center rounded-xl outline-hidden hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <Logo animal={animal} style={{ height: 30 }} />
          </button>
        ))}
      </div>
    </section>
  );
}

function Tile({
  project,
  now,
  actions,
}: {
  readonly project: HayProject;
  readonly now: number;
  readonly actions: FarmBridge;
}) {
  const m = useMessages();
  const [open, setOpen] = useState(false);
  const { chats } = project;
  const first = chats[0];
  const need = first?.st === "need" ? first : null;
  // Somebody who needs you sits on a yellow bale of its own.
  const bales = Math.min(MOST_BALES, project.today + (need ? 1 : 0));
  const [settled] = useState(bales);
  const rows = need ? chats.slice(1) : chats;
  const shown = open ? rows : rows.slice(0, CHATS_SHOWN);
  const goTo = first?.id ?? project.latest;
  return (
    <li className="flex min-w-0 flex-col items-center">
      <div className="flex h-8 max-w-full items-start justify-center">
        {need ? <AnswerButton chat={need} label={need.name} onOpen={actions.open} /> : null}
      </div>
      <div className="relative aspect-[166/150] w-full max-w-56">
        <TileArt bales={bales} you={need !== null} settled={settled} />
        {goTo ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={m(msg`Open ${{ project: project.name }}`)}
                  className="absolute inset-0"
                  onClick={() => actions.open(goTo)}
                />
              }
            />
            <TooltipPopup>
              {project.today === 1
                ? m(msg("1 thing finished in the last day"))
                : m(msg`${{ count: project.today }} things finished in the last day`)}
            </TooltipPopup>
          </Tooltip>
        ) : null}
        <Crowd chats={chats} bales={bales} onOpen={actions.open} />
      </div>
      <div className="mt-2 flex max-w-full items-center gap-1 ps-6">
        <h2 className="truncate text-sm font-medium text-foreground">{project.name}</h2>
        <NewChatButton project={project} onStart={actions.start} />
      </div>
      {chats.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          {project.last > 0
            ? m(
                msg`Quiet, last used ${{ time: formatRelativeElapsed(now - project.last, m).label }}`,
              )
            : m(msg("No chats yet"))}
        </p>
      ) : null}
      {need ? (
        <p className="max-w-full truncate text-xs text-muted-foreground">{need.note}</p>
      ) : null}
      {shown.length > 0 ? (
        <ul className="mt-1 w-full max-w-64">
          {shown.map((chat) => (
            <li
              key={chat.id}
              className="relative flex h-7 items-center gap-2 rounded-lg px-2 text-xs hover:bg-accent/60"
            >
              <button
                type="button"
                onClick={() => actions.open(chat.id)}
                className="min-w-0 flex-1 truncate text-start text-foreground outline-hidden after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
              >
                {chat.name}
              </button>
              <span className="pointer-events-none shrink-0 text-muted-foreground tabular-nums">
                {chat.st === "need" ? (
                  <span className="rounded-full bg-(--you-a) text-(--you-ink) px-2 py-0.5 font-semibold">
                    {m(msg("Needs you"))}
                  </span>
                ) : (
                  <ChatStatus chat={chat} now={now} />
                )}
              </span>
              <span className="relative z-10 -me-1 flex empty:hidden">
                <PutAwayButton chat={chat} onSettle={actions.settle} />
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {rows.length > CHATS_SHOWN ? (
        <Button size="micro" variant="ghost-muted" onClick={() => setOpen(!open)}>
          {open ? m(msg("Show less")) : m(msg`${{ count: rows.length - CHATS_SHOWN }} more`)}
        </Button>
      ) : null}
    </li>
  );
}

/** Who is there: the most urgent one on top of the bales, the rest and the helpers on the floor. */
function Crowd({
  chats,
  bales,
  onOpen,
}: {
  readonly chats: ReadonlyArray<HayChat>;
  readonly bales: number;
  readonly onOpen: (id: string) => void;
}) {
  const climber = chats.find((chat) => ON_TOP.has(chat.st));
  const floor = [
    ...chats.filter((chat) => chat !== climber).map((chat) => ({ chat, helper: null })),
    ...chats.flatMap((chat) => chat.helpers.map((helper) => ({ chat, helper }))),
  ].slice(0, FLOOR.length);
  // With fewer than all spots taken, the ones in front fill up first.
  const spots = FLOOR.slice(FLOOR.length - Math.max(1, Math.min(floor.length, FLOOR.length)));
  return (
    <>
      {climber ? (
        <Stander chat={climber} at={topOfStack(bales)} height="28%" onOpen={onOpen} />
      ) : null}
      {floor.map(({ chat, helper }, index) => (
        <Stander
          // oxlint-disable-next-line react/no-array-index-key -- the spot is what stays, whoever stands on it
          key={index}
          chat={chat}
          helper={helper}
          at={spots[index] ?? FLOOR[0]}
          height={helper ? HELPER_SIZE : floor.length > 1 ? "18%" : "26%"}
          onOpen={onOpen}
        />
      ))}
    </>
  );
}

function Stander({
  chat,
  helper = null,
  at,
  height,
  onOpen,
}: {
  readonly chat: HayChat;
  readonly helper?: Animal | null;
  readonly at: readonly [number, number, number];
  readonly height: string;
  readonly onOpen: (id: string) => void;
}) {
  const m = useMessages();
  const moves = helper !== null || chat.st === "work";
  return (
    <div
      className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-[92%] items-end transition-[left,top] duration-500 motion-reduce:transition-none"
      style={{ ...spotOnTile(at), height }}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              tabIndex={-1}
              aria-label={m(msg`Open ${{ chat: chat.name }}`)}
              className="pointer-events-auto h-full"
              onClick={() => onOpen(chat.id)}
            />
          }
        >
          <Logo
            animal={helper ?? chat.kind}
            className="h-full"
            move={chat.st === "need" && helper === null ? "jump" : moves ? "bob" : undefined}
            style={{ animationDelay: `${(at[0] * 0.37).toFixed(2)}s` }}
          />
        </TooltipTrigger>
        <TooltipPopup>
          {helper
            ? m(msg`Helper of ${{ chat: chat.name }}`)
            : m(
                msg({
                  context: "chat on a computer",
                })`${{ chat: chat.name }} on ${{ computer: chat.computer }}`,
              )}
        </TooltipPopup>
      </Tooltip>
    </div>
  );
}

/** Starts a chat in the project, asking on which computer if there is a choice. */
function NewChatButton({
  project,
  onStart,
}: {
  readonly project: HayProject;
  readonly onStart: (projectId: string) => void;
}) {
  const m = useMessages();
  const places = project.at.filter((place) => place.ok);
  const [only] = places;
  const label = m(msg`New chat in ${{ project: project.name }}`);
  if (!only) return <span className="size-6 shrink-0" />;
  if (places.length === 1) {
    return (
      <Button
        size="icon-xs"
        variant="ghost-muted"
        aria-label={label}
        onClick={() => onStart(only.id)}
      >
        <PlusIcon />
      </Button>
    );
  }
  return (
    <Menu>
      <MenuTrigger render={<Button size="icon-xs" variant="ghost-muted" aria-label={label} />}>
        <PlusIcon />
      </MenuTrigger>
      <MenuPopup>
        {places.map((place) => (
          <MenuItem key={place.id} onClick={() => onStart(place.id)}>
            <Logo animal={place.kind} style={{ height: 16 }} />
            {m(msg`New chat on ${{ computer: place.machine }}`)}
          </MenuItem>
        ))}
      </MenuPopup>
    </Menu>
  );
}
