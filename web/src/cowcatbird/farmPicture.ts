/**
 * The farm leaves a picture of itself behind (see portrait() in farm.js), which hangs in its place while
 * the real one is being built. opening.js does the same on T3's opening screen, before any of this loads.
 */
const PICTURE_KEY = "cowcatbird:picture";
const FADE_MS = 180;

interface FarmPicture {
  readonly src: string;
  readonly w: number;
  readonly h: number;
}

function readPicture(): FarmPicture | null {
  try {
    return JSON.parse(localStorage.getItem(PICTURE_KEY) ?? "null") as FarmPicture | null;
  } catch {
    return null;
  }
}

export const hasFarmPicture = () => localStorage.getItem(PICTURE_KEY) !== null;

/** Covers `slot` with the picture, if there is one of about its shape. Returns how to take it down. */
export function hangPicture(slot: HTMLElement): ((fade: boolean) => void) | null {
  const picture = readPicture();
  const { width, height } = slot.getBoundingClientRect();
  const shape = picture ? width / height / (picture.w / picture.h) : 0;
  if (!picture || !(shape > 0.8 && shape < 1.25)) return null;
  const img = slot.ownerDocument.createElement("img");
  img.alt = "";
  img.decoding = "sync";
  img.src = picture.src;
  img.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none";
  slot.append(img);
  return (fade) => {
    if (!fade || matchMedia("(prefers-reduced-motion: reduce)").matches) return img.remove();
    const fading = img.animate({ opacity: [1, 0] }, { duration: FADE_MS, fill: "forwards" });
    fading.addEventListener("finish", () => img.remove());
  };
}
