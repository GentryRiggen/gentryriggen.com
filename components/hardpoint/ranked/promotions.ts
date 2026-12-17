import { RANK } from "@/lib/hardpoint/ranked/ranks";

/** How each rank's badge arrives (0.57.0): no two ranks the same way. */
export const PROMOTION_WAYS = [
  "stamp",
  "coin",
  "halves",
  "scan",
  "shards",
  "forge",
  "echo",
  "quarters",
  "crown",
] as const;
export type PromotionWay = (typeof PROMOTION_WAYS)[number];

/** Private is the first rank there is to be promoted to. */
export const promotionWay = (rank: number): PromotionWay =>
  PROMOTION_WAYS[
    Math.min(PROMOTION_WAYS.length - 1, Math.max(0, rank - RANK.recruit - 1))
  ];

/** When the new badge is there, in ms: everything else waits for it. */
export const BADGE_LANDS_MS = 1000;
/** The old badge hangs there this long first. */
export const OLD_BADGE_MS = 450;

/** One piece of a badge: what of it shows, and where it comes from. */
export interface Piece {
  clip: string;
  x: number;
  y: number;
  turn: number;
}

/** Past the edges: a badge glows outside its own box. */
const OUT = 30;
const box = (x0: number, y0: number, x1: number, y1: number) =>
  `polygon(${x0}% ${y0}%, ${x1}% ${y0}%, ${x1}% ${y1}%, ${x0}% ${y1}%)`;
const edge = (i: number, of: number) =>
  i === 0 ? -OUT : i === of ? 100 + OUT : (100 * i) / of;

function grid(cols: number, rows: number, far: number): Piece[] {
  return Array.from({ length: cols * rows }, (_, n) => {
    const [c, r] = [n % cols, Math.floor(n / cols)];
    const x = c - (cols - 1) / 2;
    const y = r - (rows - 1) / 2;
    const out = Math.hypot(x, y) || 1;
    // The middle one comes straight at you.
    const isMid = x === 0 && y === 0;
    return {
      clip: box(
        edge(c, cols),
        edge(r, rows),
        edge(c + 1, cols),
        edge(r + 1, rows)
      ),
      x: isMid ? 0 : (x / out) * far,
      y: isMid ? -far : (y / out) * far,
      turn: ((n * 137) % 360) - 180,
    };
  });
}

/** The ways that come in pieces. */
const PIECES: Partial<Record<PromotionWay, readonly Piece[]>> = {
  halves: grid(2, 1, 260).map((k) => ({ ...k, turn: 0 })),
  quarters: grid(2, 2, 300).map((k) => ({ ...k, turn: k.turn / 2 })),
  shards: grid(3, 3, 240),
};
const WHOLE: readonly Piece[] = [];

/** The same list every time, so a badge isn't put together twice. */
export const piecesOf = (way: PromotionWay): readonly Piece[] =>
  PIECES[way] ?? WHOLE;
