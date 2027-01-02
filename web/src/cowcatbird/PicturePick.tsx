import { resolveMediaSource } from "@t3tools/client-runtime/media-source";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { msg, useMessages } from "gt-react";
import { CheckIcon, ImageOffIcon, ImagesIcon, PencilIcon } from "lucide-react";
import { useState } from "react";

import { useAssetUrlState } from "../assets/assetUrls";
import { ComposerBanner } from "../components/chat/ComposerBanner";
import type { ExpandedImagePreview } from "../components/chat/ExpandedImagePreview";
import { type MediaActionSource, useMediaActions } from "../components/media/MediaActions";
import { resolveProtocolRelativeMediaUrl } from "../components/media/mediaContent";
import { Button } from "../components/ui/button";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "../components/ui/collapsible";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../components/ui/tooltip";
import type { ThreadStructureVisibleTurnItem } from "@t3tools/client-runtime/state/shell";
import { useAssistantMessageText, useQuietThreadVisibleTurnItemsValue } from "../state/entities";
import {
  asksToPick,
  optionPictures,
  optionText,
  pickedLine,
  picturesAreAway,
  putPicturesAway,
  replyPictures,
  type Picture,
} from "./pictures";

/** What the message box does for the pictures above it. */
export interface PickActions {
  /** Sends the pick, with whatever is typed or attached below. `options` answers a question. */
  readonly send: (line: string, options?: ReadonlyArray<string>) => void;
  readonly attach: (file: File) => Promise<boolean>;
  readonly expand: (preview: ExpandedImagePreview) => void;
}

interface Where {
  readonly threadRef: ScopedThreadRef;
  readonly cwd: string | undefined;
}

const lookIn = ({ threadRef, cwd }: Where) => ({
  threadId: threadRef.threadId,
  workspaceRoot: cwd,
});

// Only the last message counts: once you have answered, the pictures above are history.
const lastReplyId = (rows: ReadonlyArray<ThreadStructureVisibleTurnItem>): string => {
  const last = rows.findLast(
    ({ item }) => item.type === "assistant_message" || item.type === "user_message",
  );
  return last?.item.type === "assistant_message" ? last.item.id : "";
};

function useLastReply(threadRef: ScopedThreadRef) {
  const id = useQuietThreadVisibleTurnItemsValue(threadRef, lastReplyId);
  return { id, text: useAssistantMessageText(threadRef, id || undefined) };
}

/** The picture of each choice, or null when the question has none and T3's own list does fine. */
export function useQuestionPictures(
  options:
    | ReadonlyArray<{
        readonly label: string;
        readonly description?: string;
        readonly preview?: string | undefined;
      }>
    | undefined,
  where: Where,
): ReadonlyArray<Picture | null> | null {
  const { text } = useLastReply(where.threadRef);
  if (!options) return null;
  return optionPictures(options, replyPictures(text, lookIn(where)), lookIn(where));
}

function usePictureSource(picture: Picture, where: Where): MediaActionSource {
  const media = resolveMediaSource(picture.source, { ...lookIn(where), imageEmbed: true });
  const asset =
    media?.access === "environment"
      ? { environmentId: where.threadRef.environmentId, resource: media.resource }
      : undefined;
  const url = useAssetUrlState(asset?.environmentId ?? null, asset?.resource ?? null);
  const src =
    media?.access === "direct"
      ? resolveProtocolRelativeMediaUrl(media.uri)
      : url._tag === "Success"
        ? url.url
        : null;
  return {
    kind: "image",
    name: picture.caption || media?.name || picture.file,
    src,
    ...(media?.reference ? { reference: media.reference } : {}),
    ...(asset ? { asset } : {}),
  };
}

function Shown({ src, className }: { readonly src: string | null; readonly className: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  if (src === null || broken === src) {
    return (
      <span className="flex size-full items-center justify-center text-muted-foreground">
        {broken === null ? null : <ImageOffIcon className="size-4" />}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      decoding="async"
      draggable={false}
      onError={() => setBroken(src)}
      className={className}
    />
  );
}

function Tiny({ picture, where }: { readonly picture: Picture; readonly where: Where }) {
  const { src } = usePictureSource(picture, where);
  return (
    <span className="h-5 w-8 flex-none overflow-hidden rounded-sm bg-foreground/8">
      <Shown src={src} className="size-full object-cover" />
    </span>
  );
}

const TILE =
  "group/pick relative flex min-w-0 flex-col overflow-hidden rounded-xl bg-foreground/5 text-start";
const TILE_BUTTON =
  "flex w-full min-w-0 flex-1 cursor-pointer flex-col text-start outline-hidden after:pointer-events-none after:absolute after:inset-0 after:rounded-xl after:border-2 after:border-transparent hover:bg-foreground/5 focus-visible:after:border-ring disabled:cursor-not-allowed aria-pressed:after:border-primary";

function Words({ title, text }: { readonly title: string; readonly text?: string | undefined }) {
  return (
    <span className="flex min-w-0 flex-col gap-0.5 px-2.5 py-2">
      <span dir="auto" className="line-clamp-2 text-sm leading-tight font-medium text-foreground">
        {title}
      </span>
      {text ? (
        <span dir="auto" className="line-clamp-3 text-2xs leading-snug text-secondary-label">
          {text}
        </span>
      ) : null}
    </span>
  );
}

function Tile({
  picture,
  title,
  text,
  picked,
  disabled,
  canDraw,
  where,
  onPick,
  onDrawn,
  actions,
}: {
  readonly picture: Picture;
  readonly title: string;
  readonly text?: string | undefined;
  readonly picked: boolean;
  readonly disabled: boolean;
  readonly canDraw: boolean;
  readonly where: Where;
  readonly onPick: () => void;
  readonly onDrawn: () => void;
  readonly actions: PickActions;
}) {
  const m = useMessages();
  const source = usePictureSource(picture, where);
  const { readAttachmentFile } = useMediaActions(source);
  const closer = canDraw
    ? m(msg`Look closer or draw on ${{ picture: title }}`)
    : m(msg`Look closer at ${{ picture: title }}`);
  const lookCloser = async () => {
    const file = canDraw ? await readAttachmentFile().catch(() => null) : null;
    actions.expand({
      index: 0,
      images: [
        {
          src: source.src,
          name: source.name,
          actionsSource: source,
          ...(file
            ? {
                mimeType: file.type,
                edit: {
                  file,
                  name: file.name,
                  mimeType: file.type,
                  save: async (drawn: File) => {
                    if (!(await actions.attach(drawn))) return null;
                    onDrawn();
                    const src = URL.createObjectURL(drawn);
                    // Long enough for the big view to have loaded it.
                    window.setTimeout(() => URL.revokeObjectURL(src), 60_000);
                    return { src, file: drawn };
                  },
                },
              }
            : {}),
        },
      ],
    });
  };
  return (
    <div className={TILE}>
      <button
        type="button"
        aria-pressed={picked}
        disabled={disabled}
        onClick={onPick}
        className={TILE_BUTTON}
      >
        <span className="block aspect-video w-full overflow-hidden bg-foreground/5">
          <Shown src={source.src} className="size-full object-contain" />
        </span>
        <Words title={title} text={text} />
      </button>
      {picked ? (
        <span className="pointer-events-none absolute start-2 top-2 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <CheckIcon className="size-3.5" strokeWidth={3} />
        </span>
      ) : null}
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              size="icon-xs"
              variant="secondary"
              aria-label={closer}
              disabled={disabled || source.src === null}
              onClick={() => void lookCloser()}
              className="absolute end-1.5 top-1.5"
            />
          }
        >
          <PencilIcon />
        </TooltipTrigger>
        <TooltipPopup>
          {canDraw ? m(msg("Look closer or draw on it")) : m(msg("Look closer"))}
        </TooltipPopup>
      </Tooltip>
    </div>
  );
}

function UseRow({
  names,
  hint,
  disabled,
  onUse,
}: {
  readonly names: ReadonlyArray<string>;
  readonly hint: string;
  readonly disabled: boolean;
  readonly onUse: () => void;
}) {
  const m = useMessages();
  const [first = ""] = names;
  const label =
    names.length === 0
      ? m(msg("Use it"))
      : names.length === 1
        ? m(msg`Use “${{ picture: first }}”`)
        : names.length === 2
          ? m(msg("Use both"))
          : m(msg`Use these ${{ count: names.length }}`);
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="min-w-0 flex-1 text-xs text-muted-foreground">{hint}</span>
      <Button
        size="sm"
        disabled={disabled || names.length === 0}
        onClick={onUse}
        className="max-w-3/5 min-w-0"
      >
        <span className="truncate">{label}</span>
      </Button>
    </div>
  );
}

/** As big as they can be: 2 or 3 side by side, 4 when that fills the rows, fewer when it gets narrow. */
function gridStyle(count: number) {
  const across = count <= 2 ? 2 : count % 3 === 0 || count === 5 ? 3 : 4;
  return {
    gridTemplateColumns: `repeat(auto-fill, minmax(max(7.5rem, calc((100% - ${across - 1} * 0.5rem) / ${across})), 1fr))`,
  };
}

/** A question whose choices are pictures. Takes the place of T3's list of choices. */
export function PictureOptions({
  options,
  pictures,
  multiSelect,
  canType,
  disabled,
  where,
  actions,
}: {
  readonly options: ReadonlyArray<{
    readonly label: string;
    readonly value?: string | undefined;
    readonly description?: string;
    readonly preview?: string | undefined;
  }>;
  readonly pictures: ReadonlyArray<Picture | null>;
  readonly multiSelect: boolean;
  readonly canType: boolean;
  readonly disabled: boolean;
  readonly where: Where;
  readonly actions: PickActions;
}) {
  const m = useMessages();
  const [picked, setPicked] = useState<ReadonlyArray<number>>([]);
  const pick = (index: number, keep = false) =>
    setPicked((now) => {
      if (now.includes(index)) return keep ? now : now.filter((other) => other !== index);
      return multiSelect ? [...now, index].toSorted((a, b) => a - b) : [index];
    });
  return (
    <div className="my-2 flex flex-col gap-2.5">
      <div className="grid gap-2" style={gridStyle(options.length)}>
        {options.map((option, index) => {
          const picture = pictures[index];
          const key = option.value ?? option.label;
          return picture ? (
            <Tile
              key={key}
              picture={picture}
              title={option.label}
              text={optionText(option)}
              picked={picked.includes(index)}
              disabled={disabled}
              canDraw={canType}
              where={where}
              onPick={() => pick(index)}
              onDrawn={() => pick(index, true)}
              actions={actions}
            />
          ) : (
            <div key={key} className={TILE}>
              <button
                type="button"
                aria-pressed={picked.includes(index)}
                disabled={disabled}
                onClick={() => pick(index)}
                className={TILE_BUTTON}
              >
                <Words title={option.label} text={optionText(option)} />
              </button>
            </div>
          );
        })}
      </div>
      <UseRow
        names={picked.map((index) => options[index]!.label)}
        hint={canType ? m(msg("Want something changed? Type it below.")) : ""}
        disabled={disabled}
        onUse={() => {
          const chosen = picked.map((index) => options[index]!);
          actions.send(
            pickedLine(
              picked.map((index) => ({
                caption: options[index]!.label,
                file: pictures[index]?.file ?? "",
              })),
            ),
            chosen.map((option) => option.value ?? option.label),
          );
        }}
      />
    </div>
  );
}

/** The pictures of the last reply, side by side above the message box. */
export function PickFromReply({
  disabled,
  where,
  actions,
}: {
  readonly disabled: boolean;
  readonly where: Where;
  readonly actions: PickActions;
}) {
  const { id, text } = useLastReply(where.threadRef);
  const pictures = replyPictures(text, lookIn(where));
  if (text === null || pictures.length === 0) return null;
  return (
    <ReplyPictures
      key={id}
      id={id}
      pictures={pictures}
      asked={asksToPick(text)}
      disabled={disabled}
      where={where}
      actions={actions}
    />
  );
}

function ReplyPictures({
  id,
  pictures,
  asked,
  disabled,
  where,
  actions,
}: {
  readonly id: string;
  readonly pictures: ReadonlyArray<Picture>;
  readonly asked: boolean;
  readonly disabled: boolean;
  readonly where: Where;
  readonly actions: PickActions;
}) {
  const m = useMessages();
  const [away, setAway] = useState(() => picturesAreAway(id));
  const [open, setOpen] = useState(asked);
  const [picked, setPicked] = useState<ReadonlyArray<string>>([]);
  if (away) return null;
  const titleOf = (picture: Picture, index: number) =>
    picture.caption || m(msg`Picture ${{ number: index + 1 }}`);
  const chosen = pictures.filter((picture) => picked.includes(picture.source));
  return (
    <ComposerBanner.Attachment>
      <ComposerBanner.Root variant="info">
        <Collapsible open={open} onOpenChange={setOpen}>
          <CollapsibleTrigger
            render={<ComposerBanner.Row render={<button type="button" />} />}
            className="py-0.5"
          >
            <ComposerBanner.Icon>
              <ImagesIcon />
            </ComposerBanner.Icon>
            <ComposerBanner.Content className="gap-2">
              <span className="truncate text-foreground">{m(msg("Pick a picture"))}</span>
              {open ? null : (
                <span className="flex min-w-0 gap-1 overflow-hidden">
                  {pictures.slice(0, 6).map((picture) => (
                    <Tiny key={picture.source} picture={picture} where={where} />
                  ))}
                </span>
              )}
            </ComposerBanner.Content>
            <ComposerBanner.Actions className="gap-0">
              <ComposerBanner.ToggleIcon expanded={open} />
              <ComposerBanner.Dismiss
                render={<span role="button" tabIndex={0} />}
                aria-label={m(msg("Close the pictures"))}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  putPicturesAway(id);
                  setAway(true);
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  event.stopPropagation();
                  putPicturesAway(id);
                  setAway(true);
                }}
              />
            </ComposerBanner.Actions>
          </CollapsibleTrigger>
          <CollapsiblePanel>
            <ComposerBanner.Scroll>
              <div className="mx-1.5 mt-1.5 grid gap-2" style={gridStyle(pictures.length)}>
                {pictures.map((picture, index) => (
                  <Tile
                    key={picture.source}
                    picture={picture}
                    title={titleOf(picture, index)}
                    picked={picked.includes(picture.source)}
                    disabled={disabled}
                    canDraw
                    where={where}
                    onPick={() =>
                      setPicked((now) =>
                        now.includes(picture.source)
                          ? now.filter((source) => source !== picture.source)
                          : [...now, picture.source],
                      )
                    }
                    onDrawn={() =>
                      setPicked((now) =>
                        now.includes(picture.source) ? now : [...now, picture.source],
                      )
                    }
                    actions={actions}
                  />
                ))}
              </div>
            </ComposerBanner.Scroll>
            <div className="px-1.5 pt-2.5 pb-1.5">
              <UseRow
                names={chosen.map((picture) => titleOf(picture, pictures.indexOf(picture)))}
                hint={m(msg("Pick one or more. Want something changed? Type it below."))}
                disabled={disabled}
                onUse={() => actions.send(pickedLine(chosen))}
              />
            </div>
          </CollapsiblePanel>
        </Collapsible>
      </ComposerBanner.Root>
    </ComposerBanner.Attachment>
  );
}
