import { isElectron } from "../env";
import type { Animal, Crew } from "./animals";
import { FARM_NAME } from "./CowcatbirdMark";
import { hangPicture, hasFarmPicture } from "./farmPicture";
import type { FarmState } from "./farmState";
import { LOOK_KEY } from "./farmView";
import type { FarmIcons } from "./ProjectIcons";

export type FarmFeed = FarmState &
  FarmIcons & { readonly chat: string | null; readonly homes: Crew["homes"] };

/** What public/farm reads off its own frame element. */
export interface FarmBridge {
  open: (id: string) => void;
  /** Starts a chat in a project, given as "environment/project". */
  start: (projectId: string) => void;
  stop: (id: string) => void;
  /** Moves a finished chat out of the way, like T3's own "Settle". */
  settle: (id: string) => void;
  archive: (id: string) => void;
  /** Closes the chat next to the farm, or gives it the whole window. */
  closeChat: () => void;
  fullChat: () => void;
  pick: (environmentId: string, animal: Animal) => void;
  connect: () => void;
  /** Swaps the 3D farm for the simple home page. */
  simple: () => void;
  /** Absent in the pop-out itself. */
  popOut?: () => void;
  /** The farm has the whole page, as it does when T3 opens on it. */
  front?: boolean;
}

type FrameSide = FarmBridge & {
  on: (listener: (state: FarmFeed) => void) => void;
  /** Whether it should start out resting. */
  resting: boolean;
  /** Set by the farm once it stands: stops and starts its drawing. */
  rest?: (resting: boolean) => void;
  /** Its picture is up while it is being built. */
  readonly pictured: boolean;
  /** Called by the farm once its first frame is on screen. */
  readonly stands: () => void;
};

export interface FarmHost {
  /** Points the farm's buttons at whoever shows it now. */
  readonly use: (bridge: FarmBridge) => void;
  readonly send: (state: FarmFeed) => void;
  /** Hands the frame back. */
  readonly release: () => void;
}

const nothing = () => {};
const UNUSED: FarmBridge = {
  open: nothing,
  start: nothing,
  stop: nothing,
  settle: nothing,
  archive: nothing,
  closeChat: nothing,
  fullChat: nothing,
  pick: nothing,
  connect: nothing,
  simple: nothing,
  popOut: nothing,
};

interface Farm {
  readonly frame: HTMLIFrameElement;
  readonly side: FrameSide;
  listener: ((state: FarmFeed) => void) | null;
  onReady: (() => void) | null;
  standing: boolean;
  seen: boolean;
  takeDown: ((fade: boolean) => void) | null;
}

function makeFarm(home: Document, resting: boolean): Farm {
  // oxlint-disable-next-line react/iframe-missing-sandbox -- our own page, which reads its data off this element
  const frame = home.createElement("iframe");
  const farm: Farm = {
    frame,
    listener: null,
    onReady: null,
    standing: false,
    seen: false,
    takeDown: null,
    side: {
      ...UNUSED,
      resting,
      pictured: home === document && hasFarmPicture(),
      stands: () => {
        farm.standing = true;
        farm.takeDown?.(true);
        farm.takeDown = null;
      },
      on: (listener) => {
        farm.listener = listener;
        farm.onReady?.();
      },
    },
  };
  Object.assign(frame, { farm: farm.side });
  frame.title = FARM_NAME;
  frame.src = "/farm/index.html";
  if (home === document) frame.addEventListener("load", () => forwardShortcuts(frame));
  frame.style.cssText = "display:block;width:100%;height:100%;border:0";
  return farm;
}

/** Keys pressed inside the frame never reach T3, so its shortcuts are passed up. */
function forwardShortcuts(frame: HTMLIFrameElement) {
  frame.contentWindow?.addEventListener("keydown", (event) => {
    if (!event.ctrlKey && !event.metaKey && !event.altKey && !/^F\d+$/.test(event.key)) return;
    const copy = new KeyboardEvent("keydown", {
      ...keyInit(event),
      bubbles: true,
      cancelable: true,
    });
    if (!document.body.dispatchEvent(copy)) event.preventDefault();
  });
}

const keyInit = ({ key, code, ctrlKey, metaKey, altKey, shiftKey, repeat }: KeyboardEvent) => ({
  key,
  code,
  ctrlKey,
  metaKey,
  altKey,
  shiftKey,
  repeat,
});

/** Building the farm takes a moment, so the main window's one is kept when it leaves the screen. */
let kept: Farm | null = null;
let inUse = false;
let forget: ReturnType<typeof setTimeout> | undefined;
/** It holds on to graphics memory, so it goes after a long time without a visit. */
const FORGET_AFTER_MS = 30 * 60_000;

let lot: HTMLElement | null = null;
/** Out of sight but full size, so the farm can get ready there. */
function parkingLot() {
  if (!lot) {
    lot = document.createElement("div");
    lot.inert = true;
    lot.style.cssText = "position:fixed;inset:0;z-index:-1;visibility:hidden;pointer-events:none";
    document.body.append(lot);
  }
  return lot;
}

/** Moving a frame the ordinary way loads it again, so without this there is no point in keeping one. */
const CAN_KEEP = typeof Element !== "undefined" && "moveBefore" in Element.prototype;

function move(frame: HTMLIFrameElement, to: HTMLElement) {
  const target = to as HTMLElement & { moveBefore?: (node: Node, before: Node | null) => void };
  if (frame.isConnected && target.moveBefore) target.moveBefore(frame, null);
  else to.append(frame);
}

function setResting(farm: Farm, resting: boolean) {
  farm.side.resting = resting;
  farm.side.rest?.(resting);
}

function park(farm: Farm) {
  farm.frame.blur();
  setResting(farm, true);
  move(farm.frame, parkingLot());
  clearTimeout(forget);
  forget = setTimeout(() => {
    if (inUse) return;
    kept?.frame.remove();
    kept = null;
  }, FORGET_AFTER_MS);
}

/** Puts the farm in `slot`: the kept one if it is free, or else a new one. */
export function showFarm(slot: HTMLElement, options: { readonly onReady: () => void }): FarmHost {
  const shared = CAN_KEEP && slot.ownerDocument === document && !inUse;
  if (shared) kept ??= makeFarm(document, false);
  const farm = shared && kept ? kept : makeFarm(slot.ownerDocument, false);
  if (shared) {
    inUse = true;
    clearTimeout(forget);
  }
  farm.onReady = options.onReady;
  move(farm.frame, slot);
  if (shared && !farm.seen) farm.takeDown = hangPicture(slot);
  farm.seen = true;
  // A farm that was built out of sight still needs a moment to come on screen.
  if (farm.standing) requestAnimationFrame(() => requestAnimationFrame(farm.side.stands));
  setResting(farm, false);
  return {
    use: (bridge) => {
      delete farm.side.popOut;
      delete farm.side.front;
      Object.assign(farm.side, bridge);
    },
    send: (state) => farm.listener?.(state),
    release: () => {
      farm.onReady = null;
      farm.takeDown?.(false);
      farm.takeDown = null;
      Object.assign(farm.side, UNUSED);
      if (!shared) return farm.frame.remove();
      inUse = false;
      park(farm);
    },
  };
}

/** Builds the farm out of sight. Only once it has something to build from: see "last" in farm.js. */
function prepare() {
  if (!CAN_KEEP || kept || localStorage.getItem("cowcatbird:last") === null) return;
  kept = makeFarm(document, true);
  park(kept);
}

const AWAY_READY_MS = 6_000;
const QUIET_MS = 3_000;

/**
 * T3 opens on the farm: start on it while T3 is still finding its server. T3 opens on a chat: get it
 * ready later, at a moment nobody is typing or clicking.
 */
export function prepareFarm() {
  // Most people stay on the simple home page, which should not pay for a 3D one nobody looks at.
  if (localStorage.getItem(LOOK_KEY) !== "farm") return;
  const path = isElectron ? window.location.hash.slice(1) || "/" : window.location.pathname;
  if (path === "/") return prepare();
  let touched = 0;
  const touch = () => {
    touched = Date.now();
  };
  const signs = ["keydown", "pointerdown", "wheel"] as const;
  for (const sign of signs) window.addEventListener(sign, touch, { capture: true, passive: true });
  const attempt = () => {
    if (!kept && (Date.now() - touched < QUIET_MS || document.hidden)) {
      setTimeout(attempt, QUIET_MS);
      return;
    }
    for (const sign of signs) window.removeEventListener(sign, touch, { capture: true });
    prepare();
  };
  setTimeout(attempt, AWAY_READY_MS);
}
