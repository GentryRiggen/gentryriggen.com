import {
  CanvasTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from "three";
import { schemeShapes, type DazzleSchemeId } from "./dazzle";
import { NAME_EMBLEM_PX, NAME_STACK_BOARD } from "./nameLayout";

/**
 * The model's procedural textures, drawn once into canvases (nothing is
 * downloaded): the hull plating's seams and rivets as a normal map, a
 * weathering map for the paint, deck planking and the ship's name.
 */

export interface ShipTextures {
  plateNormal: Texture;
  weathering: Texture;
  planks: Texture;
  names: Texture;
  dispose(): void;
}

function canvas(
  w: number,
  h: number
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2d canvas unavailable");
  return [c, ctx];
}

/** A small deterministic generator (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Plating, as a height field turned into a normal map: two strakes (6 ft)
 * by two plates (30 ft) per tile, the outer strakes standing proud of the
 * inner ones (the in-and-out plating), staggered butts, rivet rows along
 * every seam.
 */
function plateNormalMap(): Texture {
  const W = 1024;
  const H = 256;
  const [c, ctx] = canvas(W, H);
  const height = new Float32Array(W * H);
  const strake = H / 2;
  const plate = W / 2;
  for (let y = 0; y < H; y += 1) {
    const s = Math.floor(y / strake);
    const outer = s % 2 === 0;
    const ys = y % strake;
    // Soft lap edges on the outer strakes.
    const edge = Math.min(ys, strake - 1 - ys);
    const lap = outer ? Math.min(1, edge / 2.5) : 0;
    for (let x = 0; x < W; x += 1) {
      const shift = outer ? 0 : plate / 2;
      const xp = (x + shift) % plate;
      const butt = Math.min(xp, plate - 1 - xp) < 1 ? -0.6 : 0;
      height[y * W + x] = lap + butt;
    }
  }
  // Rivets: rows along the strake edges and the butts.
  const rivet = (cx: number, cy: number) => {
    for (let dy = -2; dy <= 2; dy += 1)
      for (let dx = -2; dx <= 2; dx += 1) {
        const d2 = dx * dx + dy * dy;
        if (d2 > 4.5) continue;
        const x = (cx + dx + W) % W;
        const y = (cy + dy + H) % H;
        height[y * W + x] += 0.9 * (1 - d2 / 5);
      }
  };
  for (let s = 0; s < 2; s += 1) {
    const top = s * strake;
    for (const off of [5, 11, strake - 6, strake - 12]) {
      for (let x = 2; x < W; x += 7) rivet(x, top + off);
    }
    const shift = s % 2 === 0 ? 0 : plate / 2;
    for (let p = 0; p < 2; p += 1) {
      const bx = (p * plate - shift + W) % W;
      for (const off of [-6, 6, -11, 11])
        for (let y = top + 4; y < top + strake - 4; y += 7) rivet(bx + off, y);
    }
  }
  const img = ctx.createImageData(W, H);
  const k = 2.2;
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) {
      const hx =
        height[y * W + ((x + 1) % W)] - height[y * W + ((x - 1 + W) % W)];
      const hy =
        height[((y + 1) % H) * W + x] - height[((y - 1 + H) % H) * W + x];
      let nx = -hx * k;
      // Canvas rows run down; texture v runs up.
      let ny = hy * k;
      let nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l;
      ny /= l;
      nz /= l;
      const i = (y * W + x) * 4;
      img.data[i] = (nx * 0.5 + 0.5) * 255;
      img.data[i + 1] = (ny * 0.5 + 0.5) * 255;
      img.data[i + 2] = (nz * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  const t = new CanvasTexture(c);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.colorSpace = NoColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * Weathering over the whole hull (u along the length, v down the girth):
 * faint mottling, rust weeping from the plate seams, a darker band where
 * the sea washes. A multiplier near white, so the paint stays true.
 */
function weatheringMap(): Texture {
  const W = 1024;
  const H = 128;
  const [c, ctx] = canvas(W, H);
  const rand = rng(1912);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i += 1) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 2 + rand() * 9;
    const g = 220 + Math.floor(rand() * 30);
    ctx.fillStyle = `rgba(${g},${g - 4},${g - 8},0.18)`;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.8, r, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rust streaks running down from seams and portholes.
  for (let i = 0; i < 260; i += 1) {
    const x = rand() * W;
    const y = rand() * H * 0.7;
    const len = 4 + rand() * 18;
    const grad = ctx.createLinearGradient(x, y, x, y + len);
    grad.addColorStop(0, "rgba(150,96,64,0.16)");
    grad.addColorStop(1, "rgba(150,96,64,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, 0.8 + rand() * 1.2, len);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Pale pine deck planks, 5 in wide, caulked seams, staggered butts. */
function plankMap(): Texture {
  const S = 512;
  const [c, ctx] = canvas(S, S);
  const rand = rng(1911);
  const plankPx = 16;
  for (let y = 0; y < S; y += plankPx) {
    let x = -Math.floor(rand() * 256);
    while (x < S) {
      const len = 280 + Math.floor(rand() * 200);
      const g = 196 + Math.floor(rand() * 34);
      ctx.fillStyle = `rgb(${g},${g - 10},${g - 28})`;
      ctx.fillRect(x, y, len, plankPx);
      // Grain.
      for (let k = 0; k < 6; k += 1) {
        ctx.fillStyle = `rgba(120,90,60,${0.05 + rand() * 0.06})`;
        ctx.fillRect(x, y + 2 + rand() * (plankPx - 4), len, 1);
      }
      ctx.fillStyle = "rgba(60,44,30,0.55)";
      ctx.fillRect(x + len - 1, y, 1, plankPx);
      x += len;
    }
    ctx.fillStyle = "rgba(40,30,22,0.75)";
    ctx.fillRect(0, y, S, 1.4);
  }
  const t = new CanvasTexture(c);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  t.minFilter = LinearMipmapLinearFilter;
  return t;
}

/**
 * The name: e.g. "TITANIC" for the bows (top half), "TITANIC / LIVERPOOL"
 * for the counter (bottom half), in gilt letters.
 */
function nameMap(name: string, style?: NameStyle): Texture {
  const W = 1024;
  const H = 512;
  const [c, ctx] = canvas(W, H);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = style ? hexCss(style.bow) : "#e2bf62";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const heavy = style?.weight === "heavy";
  const font = (px: number) =>
    heavy
      ? `900 ${px}px "Arial Black", "Helvetica Neue", Arial, Helvetica, sans-serif`
      : style?.font === "sans"
        ? `bold ${px}px "Helvetica Neue", Arial, Helvetica, sans-serif`
        : style?.font === "script"
          ? `italic bold ${px}px "Snell Roundhand", "Apple Chancery", "Brush Script MT", "Segoe Script", Georgia, cursive`
          : `bold ${px}px Georgia, "Times New Roman", serif`;
  const spaced = (
    text: string,
    x: number,
    y: number,
    px: number,
    track: number,
    room = W * 0.96
  ) => {
    // Joined-up letters sit close.
    if (style?.font === "script") track *= 0.1;
    ctx.font = font(px);
    let widths = Array.from(text).map((ch) => ctx.measureText(ch).width);
    let total = widths.reduce((a, b) => a + b, 0) + track * (text.length - 1);
    // A long name is set smaller to fit (the Titanic's always fits).
    if (total > room) {
      const k = room / total;
      px = Math.floor(px * k);
      track *= k;
      ctx.font = font(px);
      widths = Array.from(text).map((ch) => ctx.measureText(ch).width);
      total = widths.reduce((a, b) => a + b, 0) + track * (text.length - 1);
    }
    let at = x - total / 2;
    Array.from(text).forEach((ch, i) => {
      ctx.fillText(ch, at + widths[i] / 2, y);
      at += widths[i] + track;
    });
  };
  /**
   * Heavy painted capitals at full height, squeezed across to fit: the
   * boards are far wider than their half of the texture, so the letters
   * come out at their own proportions on the hull.
   */
  const condensed = (
    text: string,
    x: number,
    y: number,
    px: number,
    track: number
  ) => {
    if (style?.font === "script") track *= 0.1;
    ctx.font = font(px);
    const widths = Array.from(text).map((ch) => ctx.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + track * (text.length - 1);
    const k = Math.min(1, (W * 0.96) / total);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, 1);
    let at = -total / 2;
    Array.from(text).forEach((ch, i) => {
      ctx.fillText(ch, at + widths[i] / 2, 0);
      at += widths[i] + track;
    });
    ctx.restore();
  };
  /**
   * The first and last words big, nearly the board's full height, the
   * ones between small and stacked over the last word's baseline (the
   * Icon's "ICON of the SEAS"), squeezed across by her board's shape.
   */
  const stacked = (text: string, top: number, h: number) => {
    const words = text.split(" ");
    // One word (a player's own name): just that word, big.
    if (words.length === 1) {
      const cap1 = 0.7;
      const px = Math.floor((h * 0.88) / cap1);
      ctx.font = font(px);
      const w1 = ctx.measureText(text).width;
      const natural1 =
        W / h / (NAME_STACK_BOARD.width / NAME_STACK_BOARD.height);
      const k1 = w1 > 0 ? Math.min(natural1, (W * 0.97) / w1) : natural1;
      ctx.save();
      ctx.translate(W / 2, top + h / 2);
      ctx.scale(k1, 1);
      ctx.fillText(text, 0, 0);
      ctx.restore();
      return;
    }
    const small = words.slice(1, -1);
    const cap = 0.7; // capitals' height, of the em
    const bigCap = h * 0.88;
    const smallCap = h * 0.34;
    const bigPx = Math.floor(bigCap / cap);
    const smallPx = Math.floor(smallCap / cap);
    ctx.font = font(bigPx);
    const wFirst = ctx.measureText(words[0]).width;
    const wLast = ctx.measureText(words[words.length - 1]).width;
    ctx.font = font(smallPx);
    const wSmall = Math.max(0, ...small.map((w) => ctx.measureText(w).width));
    const gap = bigPx * 0.16;
    const total = wFirst + gap + (small.length ? wSmall + gap : 0) + wLast;
    const natural = W / h / (NAME_STACK_BOARD.width / NAME_STACK_BOARD.height);
    const k = total > 0 ? Math.min(natural, (W * 0.97) / total) : natural;
    const base = top + (h + bigCap) / 2;
    ctx.save();
    ctx.translate(W / 2, 0);
    ctx.scale(k, 1);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    let at = -total / 2;
    ctx.font = font(bigPx);
    ctx.fillText(words[0], at, base);
    at += wFirst + gap;
    if (small.length) {
      ctx.font = font(smallPx);
      small.forEach((w, i) => {
        const line = small.length - 1 - i;
        const y = base - line * (smallCap + h * 0.1);
        ctx.fillText(w, at + (wSmall - ctx.measureText(w).width) / 2, y);
      });
      at += wSmall + gap;
    }
    ctx.font = font(bigPx);
    ctx.fillText(words[words.length - 1], at, base);
    ctx.restore();
  };
  if (style?.panel !== undefined) {
    trailboard(ctx, W, H / 2, hexCss(style.panel), hexCss(style.bow));
    ctx.fillStyle = hexCss(style.bow);
  }
  if (style?.stack) {
    stacked(name, 0, H / 2);
    ctx.fillStyle = hexCss(style.stern);
    spaced(name, W / 2, H * 0.62, 104, 30);
  } else if (heavy && style) {
    condensed(name, W / 2, H * 0.25, 220, 16);
    ctx.fillStyle = hexCss(style.stern);
    condensed(name, W / 2, H * 0.6, 118, 12);
    condensed(style.port, W / 2, H * 0.85, 84, 10);
  } else if (style?.condensed) {
    condensed(name, W / 2, H * 0.25, 170, 34);
    ctx.fillStyle = hexCss(style.stern);
    condensed(name, W / 2, H * 0.62, 104, 30);
    spaced(style.port, W / 2, H * 0.86, 86, 22);
  } else {
    // Between a trailboard's scrolls when it has one.
    const room = style?.panel !== undefined ? W * 0.6 : W * 0.96;
    spaced(name, W / 2, H * 0.25, 170, 34, room);
    if (style) ctx.fillStyle = hexCss(style.stern);
    spaced(name, W / 2, H * 0.62, 104, 30);
    spaced(style?.port ?? "LIVERPOOL", W / 2, H * 0.86, 86, 22);
  }
  if (style?.emblem !== undefined) {
    ctx.fillStyle = hexCss(style.emblem);
    crownAnchor(ctx, W / 2, H - NAME_EMBLEM_PX / 2, NAME_EMBLEM_PX - 10);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearFilter;
  t.generateMipmaps = false;
  t.anisotropy = 4;
  nameTextures.add(t);
  return t;
}

/** Every name board texture made (a player's own name swaps them). */
const nameTextures = new WeakSet<Texture>();

/** Whether `t` is a name board texture (`nameMap`). */
export function isNameTexture(t: Texture | null | undefined): boolean {
  return !!t && nameTextures.has(t);
}

/**
 * Painted lettering, where it is not gilt serif: the bows' colour, the
 * counter's, the port under the name there and the face.
 */
export interface NameStyle {
  bow: number;
  stern: number;
  port: string;
  /** "script": joined-up italic letters (a player's own, "Fancy"). */
  font: "serif" | "sans" | "script";
  weight?: "heavy";
  /**
   * A long name squeezed across to fit at its full height, not set
   * smaller (the Empress of Ireland's).
   */
  condensed?: boolean;
  /** A crown-and-anchor emblem in this colour (`nameLayout.ts`). */
  emblem?: number;
  /**
   * The bow's name stacked: first and last words big, the rest small
   * between (`NAME_STACK_BOARD`, the Icon's).
   */
  stack?: boolean;
  /** A painted panel behind the bow's name, scrolls at its ends. */
  panel?: number;
}

/**
 * A trailboard (the Endurance's bows): a panel `w` × `h` px in `fill`
 * with a carved scroll curling in at each end and a fine border, in
 * `line`, drawn by hand (no image).
 */
function trailboard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fill: string,
  line: string
): void {
  const pad = h * 0.08;
  const r = h * 0.3;
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pad + r, pad);
  ctx.lineTo(w - pad - r, pad);
  ctx.quadraticCurveTo(w - pad, pad, w - pad, pad + r);
  ctx.lineTo(w - pad, h - pad - r);
  ctx.quadraticCurveTo(w - pad, h - pad, w - pad - r, h - pad);
  ctx.lineTo(pad + r, h - pad);
  ctx.quadraticCurveTo(pad, h - pad, pad, h - pad - r);
  ctx.lineTo(pad, pad + r);
  ctx.quadraticCurveTo(pad, pad, pad + r, pad);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = h * 0.025;
  ctx.stroke();
  // A scroll at each end: a spiral curling in toward the name.
  ctx.lineWidth = h * 0.035;
  for (const side of [-1, 1]) {
    const cx = side < 0 ? pad + h * 0.42 : w - pad - h * 0.42;
    const cy = h / 2;
    ctx.beginPath();
    for (let k = 0; k <= 60; k += 1) {
      const t = k / 60;
      const a = side * (t * Math.PI * 3.2) - Math.PI / 2;
      const rr = h * 0.32 * (1 - t * 0.85);
      const x = cx + side * rr * Math.cos(a);
      const y = cy + rr * Math.sin(a);
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * A crown over an anchor, flat, in `S` px about (cx, cy): drawn by hand
 * (no image), a plain sign for the Icon's sides and stern.
 */
function crownAnchor(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  S: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(S / 100, S / 100);
  // The crown: a band with three points, a ball on each.
  ctx.beginPath();
  ctx.moveTo(-30, -24);
  ctx.lineTo(30, -24);
  ctx.lineTo(34, -46);
  ctx.lineTo(16, -34);
  ctx.lineTo(0, -50);
  ctx.lineTo(-16, -34);
  ctx.lineTo(-34, -46);
  ctx.closePath();
  ctx.fill();
  for (const [x, y] of [
    [-34, -46],
    [0, -50],
    [34, -46],
  ])
    ctx.fillRect(x - 4, y - 4, 8, 8);
  // The anchor: ring, stock, shank, arms and flukes.
  ctx.lineWidth = 7;
  ctx.strokeStyle = ctx.fillStyle;
  ctx.beginPath();
  ctx.arc(0, -13, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillRect(-22, -6, 44, 7);
  ctx.fillRect(-4, -8, 8, 52);
  ctx.beginPath();
  ctx.arc(0, 14, 30, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  for (const sx of [-1, 1]) {
    const ax = sx * 30 * Math.cos(Math.PI * 0.15);
    const ay = 14 + 30 * Math.sin(Math.PI * 0.15);
    ctx.beginPath();
    ctx.moveTo(ax + sx * 7, ay - 12);
    ctx.lineTo(ax + sx * 3, ay + 6);
    ctx.lineTo(ax - sx * 9, ay + 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function hexCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, "0")}`;
}

/** The cache key of a name board. */
function boardKey(name: string, style?: NameStyle): string {
  return style ? `${name}|${JSON.stringify(style)}` : name;
}

type Shared = Omit<ShipTextures, "names">;
let cache: Shared | null = null;
let users = 0;
const nameCache = new Map<string, { texture: Texture; users: number }>();

/**
 * The shared textures (made on first use, freed when the last user goes),
 * with the name boards of the ship `name`.
 */
export function acquireShipTextures(
  name = "TITANIC",
  style?: NameStyle
): ShipTextures {
  const key = boardKey(name, style);
  users += 1;
  if (!cache) {
    const plateNormal = plateNormalMap();
    const weathering = weatheringMap();
    const planks = plankMap();
    cache = {
      plateNormal,
      weathering,
      planks,
      dispose() {
        plateNormal.dispose();
        weathering.dispose();
        planks.dispose();
      },
    };
  }
  let names = nameCache.get(key);
  if (!names) {
    names = { texture: nameMap(name, style), users: 0 };
    nameCache.set(key, names);
  }
  names.users += 1;
  const shared = cache;
  const board = names.texture;
  return {
    ...shared,
    names: board,
    // Shared: only frees them when no one else holds them.
    dispose() {
      releaseShipTextures(name, style);
    },
  };
}

/**
 * The name boards' texture alone for `name` in `style` (a player's own
 * name, 1.45), shared and counted with the ships' own: free it with
 * `releaseNameTexture` and the same arguments.
 */
export function acquireNameTexture(name: string, style?: NameStyle): Texture {
  const key = boardKey(name, style);
  let names = nameCache.get(key);
  if (!names) {
    names = { texture: nameMap(name, style), users: 0 };
    nameCache.set(key, names);
  }
  names.users += 1;
  return names.texture;
}

/** Lets go of `acquireNameTexture`'s texture. */
export function releaseNameTexture(name: string, style?: NameStyle): void {
  const key = boardKey(name, style);
  const names = nameCache.get(key);
  if (!names) return;
  names.users -= 1;
  if (names.users <= 0) {
    names.texture.dispose();
    nameCache.delete(key);
  }
}

export function releaseShipTextures(name = "TITANIC", style?: NameStyle): void {
  const key = boardKey(name, style);
  const names = nameCache.get(key);
  if (names) {
    names.users -= 1;
    if (names.users <= 0) {
      names.texture.dispose();
      nameCache.delete(key);
    }
  }
  users = Math.max(0, users - 1);
  if (users === 0 && cache) {
    cache.dispose();
    cache = null;
  }
}

// ---------------------------------------------------------------------------
// Dazzle (the Carpathia's and the Olympic's 1918 paints).

/** The dazzle texture's frame: the hull's length and the height it covers. */
export interface DazzleFrame {
  /** The hull's after end (texture u = 0) and its length, m. */
  x0: number;
  length: number;
  /** Height covered from the keel up, m. */
  height: number;
  /** Whose pattern (default the Carpathia's). */
  scheme?: DazzleSchemeId;
}

/**
 * Both sides' dazzle in one texture, 1024 x 256: the port side in the top
 * half, the starboard in the bottom, u along the hull from its after end,
 * v up from the keel within each half (`dazzle.ts` holds the shapes).
 */
function dazzleMap(frame: DazzleFrame): Texture {
  const W = 1024;
  const H = 256;
  const [c, ctx] = canvas(W, H);
  const half = H / 2;
  (["port", "starboard"] as const).forEach((side, k) => {
    // Canvas rows run down: the keel at the bottom of each half.
    const top = k * half;
    const px = (s: number) => (s / frame.length) * W;
    const py = (z: number) => top + half - (z / frame.height) * half;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top, W, half);
    ctx.clip();
    const shapes = schemeShapes(
      frame.scheme ?? "carpathia",
      side,
      frame.length,
      frame.height
    );
    for (const shape of shapes) {
      ctx.fillStyle = hexCss(shape.rgb);
      ctx.beginPath();
      shape.pts.forEach(([s, z], i) => {
        if (i === 0) ctx.moveTo(px(s), py(z));
        else ctx.lineTo(px(s), py(z));
      });
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  });
  const t = new CanvasTexture(c);
  // Raw sRGB bytes: the shaders decode them (`DAZZLE_GLSL` in
  // materials.ts), the same in the hull's and the walls' materials.
  t.colorSpace = NoColorSpace;
  t.anisotropy = 8;
  t.minFilter = LinearMipmapLinearFilter;
  return t;
}

const dazzles = new Map<string, { texture: Texture; users: number }>();

/** The dazzle texture for a hull (made on first use, shared, counted). */
export function acquireDazzleTexture(frame: DazzleFrame): Texture {
  const key = `${frame.x0}|${frame.length}|${frame.height}|${frame.scheme ?? "carpathia"}`;
  let d = dazzles.get(key);
  if (!d) {
    d = { texture: dazzleMap(frame), users: 0 };
    dazzles.set(key, d);
  }
  d.users += 1;
  return d.texture;
}

/** Frees it when its last user lets go. */
export function releaseDazzleTexture(texture: Texture): void {
  for (const [key, d] of dazzles) {
    if (d.texture !== texture) continue;
    d.users -= 1;
    if (d.users <= 0) {
      d.texture.dispose();
      dazzles.delete(key);
    }
    return;
  }
}
