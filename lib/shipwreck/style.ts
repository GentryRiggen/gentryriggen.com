/**
 * "Make her yours" (1.45): a name of the player's own on her bows and
 * stern, in a letter style and colour of their own, and funnels in a
 * pattern, colours and letters of their own. Pure data: the save keeps one
 * `ShipStyle` per ship, the model draws it (`components/shipwreck/model/
 * shipStyle.ts`), the studio edits it (`ui/StyleStudio.tsx`). What a player
 * types stays on the device: never in analytics.
 */

/** The studio's colours (ids saved; hex for the model and the previews). */
export const STYLE_COLORS = [
  { id: "white", label: "White", hex: 0xf4f1e8 },
  { id: "buff", label: "Buff", hex: 0xc9a25d },
  { id: "gold", label: "Gold", hex: 0xd9b24a },
  { id: "silver", label: "Silver", hex: 0xb8bec6 },
  { id: "black", label: "Black", hex: 0x16171a },
  { id: "red", label: "Red", hex: 0xc62f28 },
  { id: "orange", label: "Orange", hex: 0xe8782a },
  { id: "yellow", label: "Yellow", hex: 0xf2c82f },
  { id: "green", label: "Green", hex: 0x2f8f4e },
  { id: "teal", label: "Teal", hex: 0x1d9ea0 },
  { id: "blue", label: "Blue", hex: 0x2c6ed8 },
  { id: "navy", label: "Navy", hex: 0x1d2c52 },
  { id: "purple", label: "Purple", hex: 0x7b3fc4 },
  { id: "pink", label: "Pink", hex: 0xe56aa6 },
] as const;

export type StyleColor = (typeof STYLE_COLORS)[number]["id"];
export const STYLE_COLOR_IDS: readonly StyleColor[] = STYLE_COLORS.map(
  (c) => c.id
);

/** A colour's hex (sRGB). */
export function styleHex(id: StyleColor): number {
  return STYLE_COLORS.find((c) => c.id === id)?.hex ?? 0xffffff;
}

/** A colour's CSS. */
export function styleCss(id: StyleColor): string {
  return `#${styleHex(id).toString(16).padStart(6, "0")}`;
}

/** The name's letters: hers (her real lettering) or one of ours. */
export const LETTER_FONTS = [
  "hers",
  "classic",
  "bold",
  "modern",
  "fancy",
] as const;
export type LetterFont = (typeof LETTER_FONTS)[number];

export const LETTER_FONT_LABELS: Record<LetterFont, string> = {
  hers: "Hers",
  classic: "Classic",
  bold: "Bold",
  modern: "Modern",
  fancy: "Fancy",
};

/** The CSS (and canvas) font of each letter style, `px` big. */
export function letterFontCss(font: LetterFont, px: number): string {
  switch (font) {
    case "bold":
      return `900 ${px}px "Arial Black", "Helvetica Neue", Arial, Helvetica, sans-serif`;
    case "modern":
      return `bold ${px}px "Helvetica Neue", Arial, Helvetica, sans-serif`;
    case "fancy":
      return `italic bold ${px}px "Snell Roundhand", "Apple Chancery", "Brush Script MT", "Segoe Script", Georgia, cursive`;
    default:
      return `bold ${px}px Georgia, "Times New Roman", serif`;
  }
}

/** The funnels' patterns: hers (her real paint) or one of ours. */
export const FUNNEL_PATTERNS = [
  "hers",
  "plain",
  "top",
  "bands",
  "stripe",
  "half",
  "candy",
] as const;
export type FunnelPattern = (typeof FUNNEL_PATTERNS)[number];

export const FUNNEL_PATTERN_LABELS: Record<FunnelPattern, string> = {
  hers: "Hers",
  plain: "Plain",
  top: "Black top",
  bands: "Two bands",
  stripe: "Big stripe",
  half: "Half and half",
  candy: "Candy",
};

/**
 * Where a pattern puts the stripe colour, as fractions of the funnel's
 * height from its foot: the top (from `top` to 1) and stripes; `mark` is
 * the middle of the letters' badge, on a quiet part of the funnel.
 */
export interface PatternBands {
  top: number;
  stripes: [number, number][];
  mark: number;
}

export const PATTERN_BANDS: Record<
  Exclude<FunnelPattern, "hers">,
  PatternBands
> = {
  plain: { top: 1, stripes: [], mark: 0.5 },
  top: { top: 0.84, stripes: [], mark: 0.48 },
  bands: {
    top: 0.88,
    stripes: [
      [0.64, 0.7],
      [0.75, 0.81],
    ],
    mark: 0.4,
  },
  stripe: { top: 0.92, stripes: [[0.47, 0.73]], mark: 0.6 },
  half: { top: 0.5, stripes: [], mark: 0.27 },
  candy: {
    top: 0.9,
    stripes: [
      [0.1, 0.2],
      [0.3, 0.4],
      [0.5, 0.6],
      [0.7, 0.8],
    ],
    mark: 0.45,
  },
};

/** The badge behind the funnel's letters. */
export const MARK_SHAPES = [
  "none",
  "circle",
  "star",
  "diamond",
  "heart",
] as const;
export type MarkShape = (typeof MARK_SHAPES)[number];

export const MARK_SHAPE_LABELS: Record<MarkShape, string> = {
  none: "No badge",
  circle: "Circle",
  star: "Star",
  diamond: "Diamond",
  heart: "Heart",
};

/** Letters a name may hold (anything else is dropped as it is typed). */
export const NAME_MAX = 18;
/** Letters on a funnel. */
export const MARK_MAX = 3;

export interface NameChoice {
  /** Her name as typed (empty: her real one). */
  text: string;
  font: LetterFont;
  /** The letters' colour ("hers": her real lettering's). */
  color: StyleColor | "hers";
  /** Painted big down her side instead of at her real size. */
  big: boolean;
}

export interface MarkChoice {
  /** Up to `MARK_MAX` capitals or digits (empty: just the badge). */
  text: string;
  shape: MarkShape;
  /** The letters'. */
  color: StyleColor;
  /** The badge's. */
  badge: StyleColor;
}

export interface FunnelChoice {
  pattern: FunnelPattern;
  /** The funnel's own colour (unused with "hers"). */
  body: StyleColor;
  /** The top and stripes (unused with "hers"). */
  trim: StyleColor;
  /** Letters on both sides of every funnel; null: none. */
  mark: MarkChoice | null;
}

/** A ship's own look; a part missing is hers. */
export interface ShipStyle {
  name?: NameChoice;
  funnel?: FunnelChoice;
}

export const DEFAULT_NAME: NameChoice = {
  text: "",
  font: "hers",
  color: "hers",
  big: false,
};

export const DEFAULT_MARK: MarkChoice = {
  text: "",
  shape: "circle",
  color: "white",
  badge: "red",
};

export const DEFAULT_FUNNEL: FunnelChoice = {
  pattern: "hers",
  body: "red",
  trim: "black",
  mark: null,
};

/** Characters a name may use. */
const NAME_CHAR = /[A-Za-z0-9 &'.!?-]/;

/**
 * A name as typed, cleaned: only letters, digits, spaces and & ' . ! ? -,
 * no double spaces or leading space, at most `NAME_MAX` long. A trailing
 * space stays (the next word is being typed): `finalName` trims it.
 */
export function cleanName(raw: string): string {
  const kept = Array.from(raw)
    .filter((ch) => NAME_CHAR.test(ch))
    .join("")
    .replace(/ {2,}/g, " ")
    .replace(/^ +/, "");
  return kept.slice(0, NAME_MAX);
}

/** The name as drawn: cleaned and trimmed. */
export function finalName(raw: string): string {
  return cleanName(raw).trim();
}

/** Funnel letters as typed: capitals and digits only, `MARK_MAX` long. */
export function cleanMark(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9&]/g, "")
    .slice(0, MARK_MAX);
}

function has<T extends string>(list: readonly T[], v: unknown): v is T {
  return typeof v === "string" && (list as readonly string[]).includes(v);
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * A saved style, checked field by field: anything unreadable is dropped on
 * its own (that part goes back to hers), never the save. Null when nothing
 * is left.
 */
export function parseStyle(raw: unknown): ShipStyle | null {
  if (!isObj(raw)) return null;
  const out: ShipStyle = {};
  const n = raw.name;
  if (
    isObj(n) &&
    typeof n.text === "string" &&
    has(LETTER_FONTS, n.font) &&
    (n.color === "hers" || has(STYLE_COLOR_IDS, n.color))
  )
    out.name = {
      text: cleanName(n.text),
      font: n.font,
      color: n.color,
      big: n.big === true,
    };
  const f = raw.funnel;
  if (
    isObj(f) &&
    has(FUNNEL_PATTERNS, f.pattern) &&
    has(STYLE_COLOR_IDS, f.body) &&
    has(STYLE_COLOR_IDS, f.trim)
  ) {
    const m = f.mark;
    const mark =
      isObj(m) &&
      typeof m.text === "string" &&
      has(MARK_SHAPES, m.shape) &&
      has(STYLE_COLOR_IDS, m.color) &&
      has(STYLE_COLOR_IDS, m.badge)
        ? {
            text: cleanMark(m.text),
            shape: m.shape,
            color: m.color,
            badge: m.badge,
          }
        : null;
    out.funnel = { pattern: f.pattern, body: f.body, trim: f.trim, mark };
  }
  const tidy = tidyStyle(out);
  return tidy;
}

/** Whether a name choice changes nothing (her own name, letters, size). */
function nameIsHers(n: NameChoice): boolean {
  return (
    finalName(n.text) === "" &&
    n.font === "hers" &&
    n.color === "hers" &&
    !n.big
  );
}

/** Whether a funnel choice changes nothing. */
function funnelIsHers(f: FunnelChoice): boolean {
  return (
    f.pattern === "hers" &&
    (f.mark === null || (f.mark.text === "" && f.mark.shape === "none"))
  );
}

/** The style without the parts that change nothing; null if none is left. */
export function tidyStyle(style: ShipStyle | null): ShipStyle | null {
  if (!style) return null;
  const out: ShipStyle = {};
  if (style.name && !nameIsHers(style.name)) out.name = style.name;
  if (style.funnel && !funnelIsHers(style.funnel)) out.funnel = style.funnel;
  return out.name || out.funnel ? out : null;
}

/** Whether the model must be built again for this change (a BIG name). */
export function bigNameOf(style: ShipStyle | null | undefined): boolean {
  return style?.name?.big === true;
}
