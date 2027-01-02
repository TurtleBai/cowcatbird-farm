import { readMediaBlob } from "../components/media/mediaContent";

const WIDTH = 480;
const AT_ONCE = 3;
const KEEP = 400;

/** Small copies of big pictures, by address, oldest first. About 20 KB each instead of 8 MB drawn. */
const made = new Map<string, string>();
const waiting = new Set<{ readonly src: string; readonly show: (small: string) => void }>();
let busy = 0;

async function shrink(src: string): Promise<string> {
  const blob = await readMediaBlob(src);
  const bitmap = await createImageBitmap(blob, { resizeWidth: WIDTH, resizeQuality: "medium" });
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  return URL.createObjectURL(await canvas.convertToBlob({ type: "image/webp", quality: 0.82 }));
}

function next() {
  if (busy >= AT_ONCE) return;
  const [job] = waiting;
  if (job === undefined) return;
  waiting.delete(job);
  const ready = made.get(job.src);
  if (ready !== undefined) {
    job.show(ready);
    next();
    return;
  }
  busy += 1;
  shrink(job.src)
    .then((small) => {
      made.set(job.src, small);
      for (const [src, old] of made) {
        if (made.size <= KEEP) break;
        made.delete(src);
        URL.revokeObjectURL(old);
      }
      job.show(small);
    })
    // A drawing or a format the canvas cannot read: the browser may still show the file itself.
    .catch(() => job.show(job.src))
    .finally(() => {
      busy -= 1;
      next();
    });
  next();
}

/** Calls `show` with a small copy of the picture once there is one. Returns how to stop waiting. */
export function smallPicture(src: string, show: (small: string) => void): () => void {
  const ready = made.get(src);
  if (ready !== undefined) {
    made.delete(src);
    made.set(src, ready);
    show(ready);
    return () => {};
  }
  let wanted = true;
  const job = { src, show: (small: string) => void (wanted && show(small)) };
  waiting.add(job);
  next();
  return () => {
    wanted = false;
    waiting.delete(job);
  };
}
