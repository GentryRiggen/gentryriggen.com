"use client";

import { useState } from "react";
import type { UnitId } from "@/lib/hardpoint/battle/types";
import { type PaintId, unitArt } from "../art/art";
import Picture from "../art/Picture";
import { usePaint } from "./PaintContext";

interface MechArtProps {
  unit: UnitId;
  /** The paint it wears; its side's (`PaintProvider`) when left out. */
  paint?: PaintId | null;
  className?: string;
}

/** Painted pictures that failed to load, so each is only tried once. */
const missing = new Set<string>();

/**
 * A mech's card art: rendered, square, facing right on black. A painted
 * picture that isn't there falls back to the unpainted one.
 */
export default function MechArt({ unit, paint, className = "" }: MechArtProps) {
  const worn = usePaint();
  const [, setFailed] = useState<string | null>(null);
  const plain = unitArt(unit);
  const wanted = unitArt(unit, paint === undefined ? worn : paint);
  const src = missing.has(wanted) ? plain : wanted;
  return (
    <Picture
      src={src}
      width={480}
      height={480}
      onError={() => {
        if (src === plain) return;
        missing.add(src);
        setFailed(src);
      }}
      className={`object-cover ${className}`}
    />
  );
}
