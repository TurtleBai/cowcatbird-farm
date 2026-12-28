import { type M, msg } from "gt-react";
import { create } from "zustand";

import { toastManager } from "../components/ui/toast";
import { mirrorDocumentStyles, trackWindowButtons } from "../threadPopoutStore";

const PLACE_KEY = "cowcatbird:window";

interface FarmWindow {
  readonly name: string;
  readonly window: Window;
  /** Where React draws the farm. */
  readonly root: HTMLElement;
  readonly stop: () => void;
}
interface Place {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** The farm's own window, for a second monitor. The main window draws it, like T3's thread ones. */
export const useFarmWindow = create<{ readonly current: FarmWindow | null }>(() => ({
  current: null,
}));

let opened = 0;
let opening = false;

/** Where the window was last, unless that monitor is gone. */
async function lastPlace(): Promise<Place | null> {
  try {
    const place = JSON.parse(localStorage.getItem(PLACE_KEY) ?? "null") as Place | null;
    const view = window as Window & {
      getScreenDetails?: () => Promise<{ readonly screens: ReadonlyArray<Place> }>;
    };
    if (!place || !view.getScreenDetails) return null;
    const x = place.left + place.width / 2;
    const y = place.top + 20;
    // A permission question nobody answers must not keep the window from opening.
    const details = await Promise.race([
      view.getScreenDetails(),
      new Promise<null>((resolve) => setTimeout(resolve, 400, null)),
    ]);
    return details?.screens.some(
      (screen) =>
        x > screen.left &&
        x < screen.left + screen.width &&
        y > screen.top &&
        y < screen.top + screen.height,
    )
      ? place
      : null;
  } catch {
    return null;
  }
}

function rememberPlace(child: Window) {
  const place: Place = {
    left: child.screenX,
    top: child.screenY,
    width: child.outerWidth,
    height: child.outerHeight,
  };
  // A minimized window reports a place far off every screen.
  if (place.width > 0 && place.left > -30_000) {
    localStorage.setItem(PLACE_KEY, JSON.stringify(place));
  }
}

async function open(): Promise<boolean> {
  const place = await lastPlace();
  opened += 1;
  const name = `cowcatbird-farm:${opened}`;
  // The desktop app only lets through window names it was told about.
  await window.desktopBridge?.allowThreadPopout(name);
  const at = place
    ? `,left=${place.left},top=${place.top},width=${place.width},height=${place.height}`
    : ",width=1080,height=800";
  const child = window.open("about:blank", name, `popup${at}`);
  if (!child) return false;
  if (place) {
    child.moveTo(place.left, place.top);
    child.resizeTo(place.width, place.height);
  }
  // An empty document has no address of its own, so the farm and the styles would not be found.
  const base = child.document.createElement("base");
  base.href = document.baseURI;
  child.document.head.append(base);
  child.document.title = "cowcatbird";
  child.document.body.style.margin = "0";
  const root = child.document.createElement("div");
  child.document.body.append(root);
  const stops = [mirrorDocumentStyles(child.document), trackWindowButtons(child.document, name)];
  const stop = () => {
    for (const each of stops) each();
  };
  child.addEventListener("pagehide", () => {
    rememberPlace(child);
    closeFarmWindow();
  });
  useFarmWindow.setState({ current: { name, window: child, root, stop } });
  return true;
}

/** Opens the farm's window, or raises it. */
export function openFarmWindow(m: M): void {
  const { current } = useFarmWindow.getState();
  if (current) {
    current.window.focus();
    void window.desktopBridge?.revealThreadPopout(current.name);
    return;
  }
  if (opening) return;
  opening = true;
  const failed = () =>
    toastManager.add({ type: "error", title: m(msg("Could not open the farm window")) });
  void open()
    .then((ok) => {
      if (!ok) failed();
    }, failed)
    .finally(() => {
      opening = false;
    });
}

export function closeFarmWindow(): void {
  const { current } = useFarmWindow.getState();
  if (!current) return;
  useFarmWindow.setState({ current: null });
  current.stop();
  current.window.close();
}
