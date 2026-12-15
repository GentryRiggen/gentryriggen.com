import type { UnitId } from "@/lib/hardpoint/battle/types";
import { type PaintId, unitArt } from "../art/art";
import Picture from "../art/Picture";

interface MechArtProps {
  unit: UnitId;
  /** The paint its side wears, if any. */
  paint?: PaintId | null;
  className?: string;
}

/** A mech's card art: rendered, square, facing right on black. */
export default function MechArt({
  unit,
  paint = null,
  className = "",
}: MechArtProps) {
  return (
    <Picture
      src={unitArt(unit, paint)}
      width={480}
      height={480}
      className={`object-cover ${className}`}
    />
  );
}
