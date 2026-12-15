"use client";

import { useState } from "react";
import { getShip } from "@/lib/shipwreck/ships";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import { THUMB_HEIGHT, THUMB_WIDTH, thumbUrl } from "@/lib/shipwreck/thumbs";
import ShipPicture from "./ShipPicture";

/**
 * A ship's picture (1.64): her real 3D model at sea in daylight
 * (`scripts/shipwreck-thumbs.mjs`), or her drawn outline (`ShipPicture`)
 * if the image can't load. Decorative: the control around it says her
 * name.
 */
interface ShipThumbProps {
  ship: ShipId;
  /** Its size and corners (the image is 16:9). */
  className?: string;
  /** Load it now, not when it nears the screen. */
  eager?: boolean;
}

export default function ShipThumb({
  ship,
  className = "w-full rounded-lg",
  eager = false,
}: ShipThumbProps) {
  // The ship whose picture failed: another one's is tried again.
  const [failed, setFailed] = useState<ShipId | null>(null);
  if (failed === ship)
    return (
      <span
        aria-hidden="true"
        className={`flex aspect-video items-center justify-center overflow-hidden bg-slate-700 p-2 ${className}`}
      >
        <ShipPicture
          spec={getShip(ship)}
          className="h-auto max-h-full w-full"
        />
      </span>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small static file, already sized; next/image adds nothing in a static export
    <img
      src={thumbUrl(ship)}
      alt=""
      width={THUMB_WIDTH}
      height={THUMB_HEIGHT}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      data-testid={`shipwreck-thumb-${ship}`}
      onError={() => setFailed(ship)}
      className={`block aspect-video bg-sky-700 object-cover ${className}`}
    />
  );
}
