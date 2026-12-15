import {
  CanvasTexture,
  DoubleSide,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  SRGBColorSpace,
  type BufferGeometry,
  type Texture,
} from "three";
import {
  PATTERN_BANDS,
  finalName,
  styleCss,
  styleHex,
  type FunnelChoice,
  type MarkChoice,
  type NameChoice,
} from "@/lib/shipwreck/style";
import { GeoBuffer, type RGB } from "./geoBuffer";
import type { NameStyle } from "./textures";
import type {
  FunnelRecipe,
  NameBoard,
  ShipPaint,
  ShipRecipe,
  V3,
} from "./titanicRecipe";

/**
 * "Make her yours" (1.45) on the model: a player's own name on her name
 * boards (`styledName`, a texture swap), the boards painted BIG down her
 * side (`withBigNames`, a rebuild), funnels in their own pattern and
 * colours (`styledFunnel`, the funnel geometry built again) and letters on
 * them (`funnelMarkGeometry` with `markMaterial`). `shipModel.ts`'s
 * `setStyle` puts them on a built model.
 */

/** The gilt of a liner's names (`textures.ts`'s default). */
const GILT = 0xe2bf62;

/** Her topsides when her paint does not say (the liners' black,
 *  `materials.ts`). */
const BLACK_TOPSIDES = 0x121315;

/** Letters read on a ground at this contrast or more (WCAG's 3:1 for
 *  large text). */
export const LETTERS_READ = 3;

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function luminance(c: number): number {
  return (
    0.2126 * channel((c >> 16) & 255) +
    0.7152 * channel((c >> 8) & 255) +
    0.0722 * channel(c & 255)
  );
}

/** The WCAG contrast ratio of two sRGB colours (1 to 21). */
export function contrastRatio(a: number, b: number): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Her topsides' colour as built. */
export function topsidesOf(r: ShipRecipe): number {
  return r.paint?.hull?.topsides ?? BLACK_TOPSIDES;
}

/**
 * Her own lettering's colour for a name painted BIG down her topsides:
 * her bow letters, or, when they are painted on a strake of their own
 * (`ShipPaint.nameGround`) and do not read on her hull, her stern's if
 * those read better. The Andrea Doria's black bow capitals sit on her
 * white strake, which a BIG name grows past onto her black side; her gold
 * stern letters read there.
 */
export function bigLetters(r: ShipRecipe): number {
  const style = realName(r).style;
  const bow = style?.bow ?? GILT;
  if (r.paint?.nameGround === undefined) return bow;
  const stern = style?.stern ?? GILT;
  const hull = topsidesOf(r);
  const onBow = contrastRatio(bow, hull);
  return onBow < LETTERS_READ && contrastRatio(stern, hull) > onBow
    ? stern
    : bow;
}

/** Her real name and lettering as the model draws them. */
export function realName(r: ShipRecipe): {
  name: string;
  style: NameStyle | undefined;
} {
  const letters = r.paint?.letters;
  return {
    name: r.paint?.name ?? "TITANIC",
    style: letters && { ...letters, port: r.paint?.port ?? "LIVERPOOL" },
  };
}

/** The name and lettering a player's choice draws on `r`'s boards. */
export function styledName(
  r: ShipRecipe,
  n: NameChoice
): { name: string; style: NameStyle | undefined } {
  const real = realName(r);
  const name = finalName(n.text) || real.name;
  // Her own bow letters, or on her topsides (BIG) the ones that read there.
  const hersBow = n.big ? bigLetters(r) : (real.style?.bow ?? GILT);
  if (
    n.font === "hers" &&
    n.color === "hers" &&
    hersBow === (real.style?.bow ?? GILT)
  )
    return { name, style: real.style };
  const own: Partial<NameStyle> = real.style ?? {};
  const bow = n.color === "hers" ? hersBow : styleHex(n.color);
  const stern =
    n.color === "hers" ? (real.style?.stern ?? GILT) : styleHex(n.color);
  const style: NameStyle = {
    bow,
    stern,
    port: real.style?.port ?? r.paint?.port ?? "LIVERPOOL",
    font: "serif",
  };
  if (n.font === "hers") {
    style.font = own.font ?? "serif";
    if (own.weight) style.weight = own.weight;
  } else if (n.font === "bold") {
    style.font = "sans";
    style.weight = "heavy";
  } else if (n.font === "modern") style.font = "sans";
  else if (n.font === "fancy") style.font = "script";
  // Her board's own layout stays (the Icon's stacked words, a long name
  // squeezed, the Endurance's trailboard, the crown and anchor).
  if (own.condensed) style.condensed = true;
  if (own.stack) style.stack = true;
  if (own.panel !== undefined) style.panel = own.panel;
  if (own.emblem !== undefined) style.emblem = own.emblem;
  return { name, style };
}

/** Whether her names should look like gold leaf (shiny) in this choice. */
export function giltNames(
  n: NameChoice | undefined,
  paintedByDefault: boolean
): boolean {
  if (!n || n.color === "hers") return !paintedByDefault;
  return n.color === "gold";
}

/** Bow boards wider than this are already big (the cruise ships'). */
const ALREADY_BIG_M = 30;

/**
 * Her bow boards painted big down her side: as tall as her side allows
 * (up to 2.6 times), as much longer, the forward end where it was. A board
 * already big (a cruise ship's) or with no room to grow stays.
 */
export function bigBoard(r: ShipRecipe, n: NameBoard): NameBoard {
  if (n.where !== "bow" || n.side === "aft" || n.width >= ALREADY_BIG_M)
    return n;
  const length = r.hull.xMax - r.hull.xMin;
  const fwd = n.x + n.width / 2;
  const water = r.layout.loadWaterline;
  let k = 2.6;
  let width = n.width * k;
  if (width > length * 0.32) {
    k = (length * 0.32) / n.width;
    width = n.width * k;
  }
  // The lowest deck edge under the board (her sheer falls aft).
  const topAt = (w: number) => {
    let top = Infinity;
    for (let i = 0; i <= 8; i += 1)
      top = Math.min(top, n.surface?.topZ ?? r.hull.zTop(fwd - (w * i) / 8));
    return top;
  };
  let top = topAt(width);
  const room = (top - 0.4 - (water + 0.8)) * 0.92;
  if (n.height * k > room) {
    k = room / n.height;
    width = n.width * k;
    top = topAt(width);
  }
  if (k < 1.25) return n;
  const height = n.height * k;
  const z = Math.max(water + 0.8 + height / 2, top - 0.4 - height / 2);
  return {
    ...n,
    x: fwd - width / 2,
    z,
    width,
    height,
    rows: Math.max(n.rows ?? 1, 4),
  };
}

const bigRecipes = new WeakMap<ShipRecipe, ShipRecipe>();

/** `r` with her bow names painted big (the same object for the same `r`). */
export function withBigNames(r: ShipRecipe): ShipRecipe {
  let big = bigRecipes.get(r);
  if (!big) {
    big = { ...r, names: r.names.map((n) => bigBoard(r, n)) };
    bigRecipes.set(r, big);
  }
  return big;
}

/** Whether BIG makes a difference on her (her bow boards can grow). */
export function canBeBig(r: ShipRecipe): boolean {
  return r.names.some((n) => bigBoard(r, n) !== n);
}

/**
 * A funnel in a player's pattern (`f` her own): the same shape, her own
 * marks off (bands, stripes, emblem, wave, dazzle), the pattern's top and
 * stripes on, and the colours to paint it.
 */
export function styledFunnel(
  f: FunnelRecipe,
  c: FunnelChoice
): { funnel: FunnelRecipe; paint: Pick<ShipPaint, "funnel" | "funnelTop"> } {
  const paint = { funnel: styleHex(c.body), funnelTop: styleHex(c.trim) };
  if (c.pattern === "hers") return { funnel: f, paint };
  const b = PATTERN_BANDS[c.pattern];
  const H = f.topZ - f.baseZ;
  const rest: FunnelRecipe = { ...f };
  delete rest.emblem;
  delete rest.wave;
  delete rest.slants;
  delete rest.stripes;
  return {
    funnel: {
      ...rest,
      bands: [],
      blackTop: (1 - b.top) * H,
      stripes: b.stripes.map(([from, to]) => ({
        from,
        to,
        color: styleHex(c.trim),
      })),
    },
    paint,
  };
}

/** Where a funnel's letters sit, a fraction of its height. */
export function markHeight(c: FunnelChoice): number {
  return c.pattern === "hers" ? 0.45 : PATTERN_BANDS[c.pattern].mark;
}

/**
 * The letters and badge on both sides of a funnel, in its own frame (as
 * `funnelGeometry`: origin at the centre of its foot, raked aft): a square
 * patch on its curve, just proud of the paint, mapped with `markTexture`
 * so the letters read the right way round from outboard. Null on a
 * whale-tail funnel (no flat side for it).
 */
export function funnelMarkGeometry(
  f: FunnelRecipe,
  c: FunnelChoice
): BufferGeometry | null {
  if (f.whaleTail) return null;
  const H = f.topZ - f.baseZ;
  const z = H * markHeight(c);
  const lean = Math.tan(f.rake);
  const taperAt = (zz: number) =>
    f.taper === undefined ? 1 : 1 - ((1 - f.taper) * Math.max(0, zz)) / H;
  const kz = taperAt(z);
  const a = f.semiA * kz;
  const bb = f.semiB * kz;
  const side = Math.min(H * 0.4, a * 1.75, bb * 3.2);
  const half = side / 2;
  const buf = new GeoBuffer({ uv: true });
  const N = 10;
  const twins = f.twinY ? [f.twinY, -f.twinY] : [0];
  const white: RGB = [1, 1, 1];
  for (const ty of twins)
    for (const s of [1, -1]) {
      const at = (u: number, v: number): V3 => {
        // The funnel's own size at this height (a tapering one's).
        const kv = taperAt(z + v) / kz;
        const yy = Math.sqrt(Math.max(0, 1 - (u / (a * kv)) ** 2)) * bb * kv;
        return [-lean * (z + v) + u, ty + s * (yy + 0.08), z + v];
      };
      const idx: number[][] = [];
      for (let i = 0; i <= N; i += 1) {
        const row: number[] = [];
        for (let j = 0; j <= N; j += 1) {
          const u = -half + (side * i) / N;
          const v = -half + (side * j) / N;
          // Read left to right from outboard: to port (s = 1) aft-to-fore
          // reads backwards, so flip.
          const tu = s === 1 ? 1 - i / N : i / N;
          row.push(buf.vertex(at(u, v), white, [tu, j / N]));
        }
        idx.push(row);
      }
      for (let i = 0; i < N; i += 1)
        for (let j = 0; j < N; j += 1) {
          const p00 = idx[i][j];
          const p10 = idx[i + 1][j];
          const p11 = idx[i + 1][j + 1];
          const p01 = idx[i][j + 1];
          if (s === 1) {
            buf.tri(p00, p11, p10);
            buf.tri(p00, p01, p11);
          } else {
            buf.tri(p00, p10, p11);
            buf.tri(p00, p11, p01);
          }
        }
    }
  const g = buf.toGeometry();
  g.computeVertexNormals();
  return g;
}

function shapePath(
  ctx: CanvasRenderingContext2D,
  shape: MarkChoice["shape"],
  S: number
): void {
  const c = S / 2;
  const r = S * 0.46;
  ctx.beginPath();
  if (shape === "circle") ctx.arc(c, c, r, 0, Math.PI * 2);
  else if (shape === "star") {
    for (let i = 0; i < 10; i += 1) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r * 1.04 : r * 0.46;
      const x = c + Math.cos(a) * rr;
      const y = c + 0.04 * S + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  } else if (shape === "diamond") {
    ctx.moveTo(c, c - r);
    ctx.lineTo(c + r * 0.82, c);
    ctx.lineTo(c, c + r);
    ctx.lineTo(c - r * 0.82, c);
    ctx.closePath();
  } else if (shape === "heart") {
    const top = c - r * 0.5;
    ctx.moveTo(c, c + r * 0.95);
    ctx.bezierCurveTo(
      c - r * 1.25,
      c + r * 0.1,
      c - r * 1.0,
      top - r * 0.75,
      c,
      top
    );
    ctx.bezierCurveTo(
      c + r * 1.0,
      top - r * 0.75,
      c + r * 1.25,
      c + r * 0.1,
      c,
      c + r * 0.95
    );
    ctx.closePath();
  }
}

/** The letters' size on a badge (or alone), by how many there are. */
const LETTER_PX = {
  badge: [0, 0.5, 0.38, 0.27],
  alone: [0, 0.8, 0.5, 0.34],
};

/** Draws a funnel's mark (badge and letters) on a canvas `S` px square. */
export function drawMark(
  ctx: CanvasRenderingContext2D,
  m: MarkChoice,
  S: number
): void {
  ctx.clearRect(0, 0, S, S);
  if (m.shape !== "none") {
    shapePath(ctx, m.shape, S);
    ctx.fillStyle = styleCss(m.badge);
    ctx.fill();
  }
  const text = m.text;
  if (!text) return;
  const n = Math.min(3, Array.from(text).length);
  const px = Math.round(
    S * (m.shape === "none" ? LETTER_PX.alone[n] : LETTER_PX.badge[n])
  );
  ctx.font = `900 ${px}px "Arial Black", "Helvetica Neue", Arial, Helvetica, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const y = m.shape === "star" || m.shape === "heart" ? S * 0.53 : S * 0.52;
  const w = ctx.measureText(text).width;
  const room = S * (m.shape === "none" ? 0.96 : 0.74);
  ctx.save();
  ctx.translate(S / 2, y);
  if (w > room) ctx.scale(room / w, 1);
  ctx.fillStyle = styleCss(m.color);
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/** The funnels' mark as a texture (null without a document: tests). */
export function markTexture(m: MarkChoice): Texture | null {
  if (typeof document === "undefined") return null;
  const S = 256;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  drawMark(ctx, m, S);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}

/** The material the funnels' marks are drawn in. */
export function markMaterial(map: Texture | null): MeshStandardMaterial {
  return new MeshStandardMaterial({
    map,
    transparent: true,
    alphaTest: 0.35,
    roughness: 0.62,
    metalness: 0.05,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    depthWrite: false,
  });
}
