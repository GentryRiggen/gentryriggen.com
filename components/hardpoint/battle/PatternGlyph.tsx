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
  hit: "bg-[#ea580c]",
  maybe: "border-[1.5px] border-[#ea580c] bg-[#fdba74]/40",
  seen: "bg-[#38bdf8]",
  none: "bg-[#e6edf0]/15",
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
      className={`grid grid-cols-3 gap-[2px] rounded-[3px] bg-[#0b0f14]/85 p-[2px] ring-1 ring-black/40 ${className}`}
    >
      {rows.flat().map((cell, i) => (
        <span key={i} className={`aspect-square rounded-[1px] ${CELL[cell]}`} />
      ))}
    </span>
  );
}

interface GuardGlyphProps {
  className?: string;
}

/**
 * Where a mech that never fires (a Bulwark, 0 attack) would show its reach:
 * a plain shield on the same plate, so nothing on the card says it shoots.
 */
export function GuardGlyph({ className = "" }: GuardGlyphProps) {
  return (
    <span
      aria-hidden="true"
      data-testid="hp-guard-glyph"
      className={`flex aspect-[3/2] items-center justify-center rounded-[3px] bg-[#0b0f14]/85 p-[2px] ring-1 ring-black/40 ${className}`}
    >
      <svg viewBox="0 0 12 12" className="h-full">
        <path
          d="M6 0.8 10.6 2.5v3.2c0 2.7-1.9 4.4-4.6 5.3C3.3 10.1 1.4 8.4 1.4 5.7V2.5z"
          className="fill-[#cbd5e1]"
        />
        <path
          d="M6 2.4 9 3.5v2.2c0 1.8-1.2 3-3 3.7z"
          className="fill-[#64748b]"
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
