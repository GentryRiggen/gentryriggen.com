import type { PhotoFacts } from "@/lib/shipwreck/photo/facts";
import { postcardLayout } from "@/lib/shipwreck/photo/layout";

/**
 * The postcard (1.59), drawn on the device: the frame cropped into a
 * cream card, her name and the time on one line under it, the caption
 * under that, and the game's name in the corner. Text is drawn with
 * `fillText` (a typed name is never markup). Returns a JPEG.
 */

const FONT =
  "ui-rounded, 'SF Pro Rounded', system-ui, -apple-system, 'Segoe UI', sans-serif";
const CREAM = "#f6f0e1";
const INK = "#14213d";
const SOFT = "#51607a";
const JPEG_QUALITY = 0.9;

/** The biggest font size (down to `min`) at which `text` fits `maxW`. */
function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  size: number,
  min: number,
  maxW: number
): number {
  let s = size;
  for (; s > min; s -= 2) {
    ctx.font = `${weight} ${s}px ${FONT}`;
    if (ctx.measureText(text).width <= maxW) return s;
  }
  ctx.font = `${weight} ${min}px ${FONT}`;
  return min;
}

/** `text` cut with "…" to fit `maxW` at the context's font. */
function ellipsize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number
): string {
  if (ctx.measureText(text).width <= maxW) return text;
  const chars = Array.from(text);
  while (chars.length > 1) {
    chars.pop();
    const t = `${chars.join("").trimEnd()}…`;
    if (ctx.measureText(t).width <= maxW) return t;
  }
  return "…";
}

/** Draws the card for `frame` and `facts` onto a new canvas. */
export function drawPostcard(
  frame: HTMLCanvasElement,
  facts: PhotoFacts
): HTMLCanvasElement {
  const L = postcardLayout(frame.width, frame.height);
  const canvas = document.createElement("canvas");
  canvas.width = L.width;
  canvas.height = L.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No 2D canvas");

  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, L.width, L.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    frame,
    L.crop.x,
    L.crop.y,
    L.crop.w,
    L.crop.h,
    L.photo.x,
    L.photo.y,
    L.photo.w,
    L.photo.h
  );
  // A thin line round the photo, like a print.
  ctx.strokeStyle = "rgba(20,33,61,0.25)";
  ctx.lineWidth = 2;
  ctx.strokeRect(L.photo.x + 1, L.photo.y + 1, L.photo.w - 2, L.photo.h - 2);

  const { band } = L;
  const pad = 8;
  const left = band.x + pad;
  const right = band.x + band.w - pad;
  ctx.textBaseline = "alphabetic";

  // The time on the right of the first line, then her name in what is left.
  const timeSize = fitFont(ctx, facts.when, 700, 56, 34, band.w * 0.45);
  ctx.font = `700 ${timeSize}px ${FONT}`;
  const timeW = ctx.measureText(facts.when).width;
  const line1 = band.y + 104;
  ctx.fillStyle = SOFT;
  ctx.textAlign = "right";
  ctx.fillText(facts.when, right, line1);

  const nameMax = Math.max(120, band.w - timeW - 48 - pad * 2);
  fitFont(ctx, facts.name, 800, 84, 44, nameMax);
  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  ctx.fillText(ellipsize(ctx, facts.name, nameMax), left, line1);

  // The caption, then the game's name in the corner.
  const line2 = band.y + 186;
  const brand = "SHIPWRECK";
  ctx.font = `800 30px ${FONT}`;
  const brandW = ctx.measureText(brand).width + 40;
  const capMax = band.w - brandW - pad * 2;
  fitFont(ctx, facts.caption, 600, 56, 36, capMax);
  ctx.fillStyle = INK;
  ctx.fillText(ellipsize(ctx, facts.caption, capMax), left, line2);

  ctx.font = `800 30px ${FONT}`;
  ctx.fillStyle = "#b45309";
  ctx.textAlign = "right";
  ctx.fillText(brand, right, line2);
  return canvas;
}

/** The canvas as a JPEG. */
export function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("The photo was empty")),
      "image/jpeg",
      JPEG_QUALITY
    );
  });
}
