import type { UnitId } from "@/lib/hardpoint/battle/types";
import type { PaintId } from "../art/art";
import MechArt from "../battle/MechArt";

interface PaintArtProps {
  unit: UnitId;
  /** The paint it wears; null for the standard plate. */
  paint: PaintId | null;
  className?: string;
}

/**
 * A mech in a paint, filling its box. The standard picture sits under the
 * painted one, so a paint whose picture isn't there still shows a mech.
 */
export default function PaintArt({
  unit,
  paint,
  className = "",
}: PaintArtProps) {
  return (
    <span
      data-paint={paint ?? "standard"}
      className={`relative block overflow-hidden bg-[#0b1118] ${className}`}
    >
      <MechArt unit={unit} className="absolute inset-0 h-full w-full" />
      {paint && (
        <MechArt
          key={paint}
          unit={unit}
          paint={paint}
          className="absolute inset-0 h-full w-full"
        />
      )}
    </span>
  );
}
