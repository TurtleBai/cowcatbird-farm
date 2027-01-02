import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { msg, useMessages } from "gt-react";
import { ArrowLeftIcon, CheckIcon, ImageOffIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import { Button } from "../components/ui/button";
import { observeResize } from "../lib/observeResize";
import { cn } from "../lib/utils";
import { nameFor, type WallItem } from "./wall";
import { keepOne } from "./wallMarks";
import { letGo, useWallSource } from "./wallParts";

/** More than this is the wall again. */
export const MOST_COMPARED = 4;

/** Two to four next to each other, as big as they fit. Keeping one crosses out the others. */
export function WallCompare({
  items,
  project,
  environmentId,
  onKept,
  onBack,
}: {
  readonly items: ReadonlyArray<WallItem>;
  readonly project: string;
  readonly environmentId: ScopedThreadRef["environmentId"];
  readonly onKept: () => void;
  readonly onBack: () => void;
}) {
  const m = useMessages();
  const view = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- takes the keyboard, and follows the panel's shape to lay the pictures out
  useLayoutEffect(() => {
    const element = view.current;
    if (element === null) return;
    element.focus({ preventScroll: true });
    const measure = () => setWide(element.clientWidth > element.clientHeight * 1.1);
    measure();
    return observeResize(element, measure);
  }, []);
  return (
    <div
      ref={view}
      role="group"
      aria-label={m(msg("Compare"))}
      data-wall-compare
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        onBack();
      }}
      className="absolute inset-0 z-10 flex min-h-0 flex-col bg-background outline-hidden"
    >
      <div className="flex items-center gap-2 px-2 pt-2">
        <Button size="sm" variant="ghost" onClick={onBack}>
          <ArrowLeftIcon />
          {m(msg("Back"))}
        </Button>
        <span className="text-xs text-muted-foreground">
          {m(msg("Keeping one hearts it and crosses out the others."))}
        </span>
      </div>
      <div
        className={cn(
          "grid min-h-0 flex-1 auto-rows-fr gap-3 p-3",
          (wide || items.length > 3) && "grid-cols-2",
          wide && items.length === 3 && "grid-cols-3",
        )}
      >
        {items.map((item) => (
          <Side
            key={item.id}
            item={item}
            environmentId={environmentId}
            onKeep={() => {
              keepOne(project, item, items);
              onKept();
            }}
          />
        ))}
      </div>
    </div>
  );
}

function Side({
  item,
  environmentId,
  onKeep,
}: {
  readonly item: WallItem;
  readonly environmentId: ScopedThreadRef["environmentId"];
  readonly onKeep: () => void;
}) {
  const m = useMessages();
  const { src, gone } = useWallSource(item, environmentId);
  const [broken, setBroken] = useState(false);
  const shape = "max-h-full max-w-full rounded-lg object-contain";
  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-1.5">
      <div className="flex min-h-0 flex-1 items-center justify-center">
        {gone || broken ? (
          <ImageOffIcon className="size-5 text-muted-foreground" />
        ) : src === null ? null : item.kind === "video" ? (
          <video
            ref={letGo}
            src={src}
            controls
            playsInline
            preload="metadata"
            onError={() => setBroken(true)}
            className={shape}
          />
        ) : (
          <img
            src={src}
            alt={nameFor(item)}
            draggable={false}
            onError={() => setBroken(true)}
            className={shape}
          />
        )}
      </div>
      <div className="flex min-w-0 items-center justify-center gap-2">
        {nameFor(item) ? (
          <span dir="auto" className="min-w-0 truncate text-xs text-muted-foreground">
            {nameFor(item)}
          </span>
        ) : null}
        <Button size="sm" variant="secondary" onClick={onKeep}>
          <CheckIcon />
          {m(msg("Keep this one"))}
        </Button>
      </div>
    </div>
  );
}
