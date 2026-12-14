/**
 * Taking the 3D frame (1.58): a request waits for the scene's next drawn
 * frame and copies the WebGL canvas into a 2D canvas right after it is
 * drawn, in the same frame (`PhotoCapture`, an R3F after-effect). That
 * needs no `preserveDrawingBuffer` (which would cost a buffer copy on
 * every frame on an iPad's GPU) and no second render: the frame on the
 * screen, as drawn, bloom and all, without the HUD (the HUD is DOM).
 */

/** How long a request waits for a frame before giving up (ms). */
export const CAPTURE_TIMEOUT_MS = 1500;

export interface PhotoPort {
  /** The next drawn frame, copied (rejects if no frame comes in time). */
  request(): Promise<HTMLCanvasElement>;
  /** Called by the scene right after each frame is drawn. */
  serve(source: HTMLCanvasElement): void;
  /** Whether a request is waiting (the scene asks for a frame then). */
  pending(): boolean;
}

/** Copies `source` (just drawn) into a new 2D canvas of the same size. */
export function copyCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  const copy = document.createElement("canvas");
  copy.width = source.width;
  copy.height = source.height;
  const ctx = copy.getContext("2d");
  if (!ctx) throw new Error("No 2D canvas");
  ctx.drawImage(source, 0, 0);
  return copy;
}

export function createPhotoPort(
  copy: (source: HTMLCanvasElement) => HTMLCanvasElement = copyCanvas
): PhotoPort {
  let waiting: {
    resolve: (c: HTMLCanvasElement) => void;
    reject: (e: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  } | null = null;
  return {
    request() {
      if (waiting) {
        clearTimeout(waiting.timer);
        waiting.reject(new Error("Replaced by a newer photo"));
      }
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          waiting = null;
          reject(new Error("No frame to take"));
        }, CAPTURE_TIMEOUT_MS);
        waiting = { resolve, reject, timer };
      });
    },
    serve(source) {
      const w = waiting;
      if (!w) return;
      waiting = null;
      clearTimeout(w.timer);
      try {
        w.resolve(copy(source));
      } catch (e) {
        w.reject(e instanceof Error ? e : new Error("Copy failed"));
      }
    },
    pending: () => waiting !== null,
  };
}
