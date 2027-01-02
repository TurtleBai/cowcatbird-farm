import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { msg, useMessages } from "gt-react";
import { useState } from "react";

import { Button } from "../components/ui/button";
import { ScrollArea } from "../components/ui/scroll-area";
import { cn } from "../lib/utils";
import "./hay.css";
import type { Animal } from "./animals";
import { agentId } from "./farmState";
import { Logo, RoundBale } from "./hayArt";
import { AnswerButton, ChatStatus, PutAwayButton, useHay } from "./hayParts";
import type { HayChat } from "./hayView";
import { useFarmActions } from "./liveFarm";

const DONE_SHOWN = 4;
const HELPERS_SHOWN = 3;
const FULL_LANE_MINUTES = 120;
const LOGO_HEIGHT: Readonly<Partial<Record<Animal, number>>> = { cow: 31, cat: 29, bird: 34 };

/** Every chat as a line: the longer it works, the bigger its bale and the further it has rolled. */
export function HayLanes({
  current,
  onOpenChat,
}: {
  readonly current: ScopedThreadRef;
  readonly onOpenChat: (ref: ScopedThreadRef) => void;
}) {
  const m = useMessages();
  const { news, refresh } = useHay("panel");
  const actions = useFarmActions({ onOpenChat, onPicked: refresh });
  const [allDone, setAllDone] = useState(false);
  if (!news) return null;
  const { chats } = news.view;
  const done = chats.filter((chat) => chat.st === "done");
  const hidden = allDone ? 0 : Math.max(0, done.length - DONE_SHOWN);
  const shown = hidden > 0 ? chats.slice(0, chats.length - hidden) : chats;
  const here = agentId(current.environmentId, current.threadId);
  return (
    <ScrollArea data-hay="root" className="min-h-0 flex-1">
      {chats.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-muted-foreground">
          {m(msg("Nobody is working right now."))}
        </p>
      ) : (
        <ul className="flex flex-col px-2 py-2">
          {shown.map((chat) => (
            <Lane
              key={chat.id}
              chat={chat}
              now={news.now}
              here={chat.id === here}
              onOpen={actions.open}
              onSettle={actions.settle}
            />
          ))}
        </ul>
      )}
      {hidden > 0 ? (
        <div className="flex justify-center pb-4">
          <Button size="sm" variant="ghost-muted" onClick={() => setAllDone(true)}>
            {m(msg`Show ${{ count: hidden }} more that are done`)}
          </Button>
        </div>
      ) : null}
    </ScrollArea>
  );
}

function Lane({
  chat,
  now,
  here,
  onOpen,
  onSettle,
}: {
  readonly chat: HayChat;
  readonly now: number;
  readonly here: boolean;
  readonly onOpen: (id: string) => void;
  readonly onSettle: (id: string) => void;
}) {
  const m = useMessages();
  const needsYou = chat.st === "need";
  const helpers = chat.helpers.length;
  return (
    <li
      className={cn(
        "relative flex flex-col rounded-xl px-2.5 py-2.5 hover:bg-accent/50",
        here && "bg-accent/60",
      )}
    >
      <div className="flex min-w-0 items-start gap-2">
        <button
          type="button"
          aria-current={here ? "page" : undefined}
          onClick={() => onOpen(chat.id)}
          // The whole line opens the chat; its other buttons lie on top of this.
          className="min-w-0 flex-1 text-start outline-hidden after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
        >
          <span className="block truncate text-sm font-medium text-foreground">{chat.name}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {helpers > 0
              ? helpers === 1
                ? m(msg`${{ project: chat.project }}, 1 helper`)
                : m(msg`${{ project: chat.project }}, ${{ count: helpers }} helpers`)
              : chat.project}
          </span>
        </button>
        <div className="relative z-10 flex shrink-0 items-center gap-1 text-xs text-muted-foreground tabular-nums">
          {needsYou ? (
            <AnswerButton chat={chat} onOpen={onOpen} />
          ) : (
            <span className="pointer-events-none">
              <ChatStatus chat={chat} now={now} />
            </span>
          )}
          <PutAwayButton chat={chat} onSettle={onSettle} />
        </div>
      </div>
      <Track chat={chat} now={now} />
    </li>
  );
}

function Track({ chat, now }: { readonly chat: HayChat; readonly now: number }) {
  // How long a finished chat took is not known here, so its bale is a middling one.
  const minutes =
    chat.st === "work" || chat.st === "wait" || chat.st === "need"
      ? Math.max(0, now - chat.since) / 60_000
      : FULL_LANE_MINUTES / 8;
  const far = Math.min(1, Math.sqrt(minutes / FULL_LANE_MINUTES));
  const size = Math.round(16 + 26 * far);
  const needsYou = chat.st === "need";
  const working = chat.st === "work";
  const riding = working || needsYou || chat.st === "wait";
  const height = LOGO_HEIGHT[chat.kind] ?? 30;
  const helpers = chat.helpers.slice(0, HELPERS_SHOWN);
  // Helpers come after it, so it starts far enough along to leave them room.
  const room = 34 + helpers.length * 34;
  return (
    <div
      aria-hidden
      className="pointer-events-none relative border-b-2 border-(--hay-edge)"
      style={{ height: riding ? height + size + 1 : height + 4 }}
    >
      <div
        className="absolute bottom-0"
        style={{
          left: `calc(${room}px + (100% - ${room + 34}px) * ${far.toFixed(3)})`,
        }}
      >
        {helpers.map((animal, index) => (
          <div
            // oxlint-disable-next-line react/no-array-index-key -- helpers of one kind are all alike
            key={index}
            className="absolute bottom-0 flex flex-col items-center"
            style={{ right: size / 2 + 6 + index * 34, width: 30 }}
          >
            <Logo
              animal={animal}
              move={working ? "bob" : undefined}
              style={{ height: 19, marginBottom: -2, animationDelay: `${-0.4 - index * 0.6}s` }}
            />
            <RoundBale size={12} rolling={working} />
          </div>
        ))}
        <div className="absolute bottom-0 left-0 flex -translate-x-1/2 flex-col items-center">
          {riding ? (
            <Logo
              animal={chat.kind}
              move={needsYou ? "jump" : working ? "bob" : undefined}
              style={{ height, marginBottom: -3 }}
            />
          ) : null}
          <RoundBale size={size} rolling={working} you={needsYou} />
        </div>
        {riding ? null : (
          <Logo
            animal={chat.kind}
            className="absolute bottom-0"
            style={{ height, left: size / 2 + 6 }}
          />
        )}
      </div>
    </div>
  );
}
