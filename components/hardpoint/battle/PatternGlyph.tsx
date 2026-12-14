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
