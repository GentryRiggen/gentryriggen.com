import { glyphCells } from "@/lib/hardpoint/battle/cards";
import type { Pattern } from "@/lib/hardpoint/battle/cards";
import type { Lane } from "@/lib/hardpoint/battle/types";

interface PatternGlyphProps {
  pattern: Pattern | null;
  lane: Lane;
  /** Enemy cards aim down the screen: their front row is on top. */
  isFlipped?: boolean;
  className?: string;
}

const CELL = {
  hit: "bg-white",
  maybe: "border border-white",
  seen: "bg-[#7fe6ff]",
  none: "bg-white/20",
} as const;

/**
 * The 3x2 grid of enemy cells this mech can hit, laid out as the enemy grid
 * looks from its owner's side (front row nearest the line). Solid: always
 * hittable; outlined: only when that lane's front is empty; blue: only a
 * revealed mech there (drones).
 */
export default function PatternGlyph({
  pattern,
  lane,
  isFlipped = false,
  className = "",
}: PatternGlyphProps) {
  const cells = glyphCells(pattern, lane);
  const front = cells.slice(0, 3);
  const back = cells.slice(3);
  const rows = isFlipped ? [front, back] : [back, front];
  return (
    <span
      aria-hidden="true"
      className={`grid grid-cols-3 gap-[1.5px] ${className}`}
    >
      {rows.flat().map((cell, i) => (
        <span key={i} className={`aspect-square ${CELL[cell]}`} />
      ))}
    </span>
  );
}

interface GuardGlyphProps {
  className?: string;
}

/**
 * Where a mech that never fires (a Bulwark, 0 attack) would show its reach:
 * a plain shield in the same white line, so nothing on the card says it shoots.
 */
export function GuardGlyph({ className = "" }: GuardGlyphProps) {
  return (
    <span
      aria-hidden="true"
      data-testid="hp-guard-glyph"
      className={`flex justify-start ${className}`}
    >
      <svg viewBox="0 0 12 12" className="w-[85%]">
        <path
          d="M6 1 10.4 2.6v3.1c0 2.6-1.8 4.2-4.4 5.1C3.4 9.9 1.6 8.3 1.6 5.7V2.6z"
          strokeWidth={1.1}
          strokeLinejoin="round"
          className="fill-none stroke-white"
        />
      </svg>
    </span>
  );
}

/**
 * A mech's reach on its card: the pattern grid, or the shield for a wall
 * that has a place in the line but never fires (a Bulwark). A Holo Decoy
 * has no pattern at all and keeps its empty grid.
 */
export function ReachGlyph({
  atk,
  ...props
}: PatternGlyphProps & { atk: number }) {
  return atk > 0 || props.pattern === null ? (
    <PatternGlyph {...props} />
  ) : (
    <GuardGlyph className={props.className} />
  );
}
