"use client";

import { useState } from "react";
import type { UnitId } from "@/lib/hardpoint/battle/types";
import { type PaintId, unitArt } from "../art/art";
import Picture from "../art/Picture";
import { usePaint, useSideFaction } from "./PaintContext";

interface MechArtProps {
  unit: UnitId;
  /** The paint it wears; its side's (`PaintProvider`) when left out. */
  paint?: PaintId | null;
  /** The wide picture, for a slot on the board. */
  isWide?: boolean;
  className?: string;
}

/** Painted pictures that failed to load, so each is only tried once. */
const missing = new Set<string>();

/**
 * A mech's card art: rendered, facing right, in its side's light. A painted
 * picture that isn't there falls back to the unpainted one.
 */
export default function MechArt({
  unit,
  paint,
  isWide = false,
  className = "",
}: MechArtProps) {
  const worn = usePaint();
  const side = useSideFaction();
  const [, setFailed] = useState<string | null>(null);
  const plain = unitArt(unit, { side, isWide });
  const wanted = unitArt(unit, {
    paint: paint === undefined ? worn : paint,
    side,
    isWide,
  });
  const src = missing.has(wanted) ? plain : wanted;
  return (
    <Picture
      src={src}
      width={480}
      height={isWide ? 360 : 600}
      onError={() => {
        if (src === plain) return;
        missing.add(src);
        setFailed(src);
      }}
      className={`object-cover ${className}`}
    />
  );
}
