import { formatRelativeElapsed } from "@t3tools/client-runtime/relative-time";
import { formatWorkingDurationLabel } from "@t3tools/client-runtime/state/models";
import { msg, useMessages } from "gt-react";
import { CheckIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "../components/ui/button";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../components/ui/tooltip";
import { useClientSettings } from "../hooks/useSettings";
import { formatShortTimestamp } from "../timestampFormat";
import { hayView, type HayChat, type HayView } from "./hayView";
import { useLiveFarm } from "./liveFarm";

interface HayNews {
  readonly view: HayView;
  readonly now: number;
}
const TIMES_EVERY_MS = 20_000;

// What was on screen last, so coming back to the page never starts empty.
const lastNews: { page: HayNews | null; panel: HayNews | null } = { page: null, panel: null };

/** The chats as they are now. Draws again only when something you can see changed. */
export function useHay(place: "page" | "panel"): {
  readonly news: HayNews | null;
  readonly refresh: () => void;
} {
  const [news, setNews] = useState(() => lastNews[place] ?? lastNews.page ?? lastNews.panel);
  const refresh = useLiveFarm(
    (state, _homes, now) => {
      const view = hayView(state);
      const last = lastNews[place];
      if (
        last &&
        now - last.now < TIMES_EVERY_MS &&
        JSON.stringify(last.view) === JSON.stringify(view)
      ) {
        return;
      }
      lastNews[place] = { view, now };
      setNews({ view, now });
    },
    { withArchived: place === "page" },
  );
  return { news, refresh };
}

/** How it is going, in a word or two. */
export function ChatStatus({ chat, now }: { readonly chat: HayChat; readonly now: number }) {
  const m = useMessages();
  const timestampFormat = useClientSettings((settings) => settings.timestampFormat);
  const passed = Math.max(0, now - chat.since);
  switch (chat.st) {
    case "work":
      return formatWorkingDurationLabel(passed, m);
    case "wait":
      return m(msg`Waiting ${{ time: formatWorkingDurationLabel(passed, m) }}`);
    case "limit":
      return m(
        msg`Back at ${{ time: formatShortTimestamp(new Date(chat.until).toISOString(), timestampFormat) }}`,
      );
    case "err":
      return <span className="text-destructive">{m(msg("Stopped"))}</span>;
    case "need":
      return m(msg("Needs you"));
    case "done":
      return m(msg`Done ${{ time: formatRelativeElapsed(passed, m).label }}`);
    case "idle":
      return null;
  }
}

/** The yellow button. It opens the chat, where the question is. */
export function AnswerButton({
  chat,
  label,
  onOpen,
}: {
  readonly chat: HayChat;
  readonly label?: string;
  readonly onOpen: (id: string) => void;
}) {
  const m = useMessages();
  return (
    <button
      type="button"
      onClick={() => onOpen(chat.id)}
      className="max-w-full min-w-0 truncate rounded-full bg-(--you-a) px-3 py-1.5 text-sm leading-none font-semibold text-(--you-ink) outline-hidden hover:bg-(--you-b) focus-visible:ring-2 focus-visible:ring-(--you-ink) focus-visible:ring-inset"
    >
      {label ?? (chat.question ? m(msg("Answer")) : m(msg("Look")))}
    </button>
  );
}

/** Puts away a chat that finished or stopped, like T3's own "Settle". */
export function PutAwayButton({
  chat,
  onSettle,
}: {
  readonly chat: HayChat;
  readonly onSettle: (id: string) => void;
}) {
  const m = useMessages();
  if (chat.st !== "done" && chat.st !== "err") return null;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size="icon-xs"
            variant="ghost-muted"
            aria-label={m(msg`Put away ${{ chat: chat.name }}`)}
            onClick={() => onSettle(chat.id)}
          />
        }
      >
        <CheckIcon />
      </TooltipTrigger>
      <TooltipPopup>{m(msg("Seen it, put it away"))}</TooltipPopup>
    </Tooltip>
  );
}
