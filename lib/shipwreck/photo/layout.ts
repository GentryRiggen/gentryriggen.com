/**
 * The postcard's shape (1.59): the 3D frame cropped to 4:3 (or 3:4 when the
 * screen is upright), a cream border round it, and a band under it for her
 * name, the time and the caption. Pure numbers, so it is tested without a
 * canvas.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PostcardLayout {
  width: number;
  height: number;
  /** Where the photo sits on the card. */
  photo: Rect;
  /** The part of the frame that is drawn (centred, the card's aspect). */
  crop: Rect;
  /** The text band under the photo. */
  band: Rect;
  /** Landscape (4:3) or portrait (3:4). */
  landscape: boolean;
}

/** The photo's long side on the card (px): sharp on an iPad, small to keep. */
export const PHOTO_LONG = 1440;
/** Its short side. */
export const PHOTO_SHORT = 1080;
/** The cream border round it. */
export const BORDER = 48;
/** The text band under it. */
export const BAND = 260;

/** The centred crop of a `w` × `h` frame to the aspect `aw` : `ah`. */
export function centreCrop(w: number, h: number, aw: number, ah: number): Rect {
  const W = Math.max(1, Math.floor(w));
  const H = Math.max(1, Math.floor(h));
  const want = aw / ah;
  if (W / H > want) {
    const cw = Math.max(1, Math.round(H * want));
    return { x: Math.floor((W - cw) / 2), y: 0, w: cw, h: H };
  }
  const ch = Math.max(1, Math.round(W / want));
  return { x: 0, y: Math.floor((H - ch) / 2), w: W, h: ch };
}

/** The card for a frame of `frameW` × `frameH` device pixels. */
export function postcardLayout(frameW: number, frameH: number): PostcardLayout {
  const landscape = frameW >= frameH;
  const pw = landscape ? PHOTO_LONG : PHOTO_SHORT;
  const ph = landscape ? PHOTO_SHORT : PHOTO_LONG;
  const crop = centreCrop(frameW, frameH, pw, ph);
  const width = pw + 2 * BORDER;
  const height = BORDER + ph + BAND;
  return {
    width,
    height,
    photo: { x: BORDER, y: BORDER, w: pw, h: ph },
    crop,
    band: { x: BORDER, y: BORDER + ph, w: pw, h: BAND },
    landscape,
  };
}

/**
 * The file a photo is shared or saved as: the ship and a counter-free
 * stamp from the photo's own time (no names typed by the player).
 */
export function photoFileName(shipId: string, takenAtMs: number): string {
  const d = new Date(takenAtMs);
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const safe = shipId.replace(/[^a-z0-9-]/gi, "").toLowerCase() || "ship";
  return `shipwreck-${safe}-${stamp}.jpg`;
}
