import type { Slot } from "@/lib/quiz/games/ledges/run";
import type { Size } from "../../ink/useSize";

/** Where everything on the wall is, in pixels, for this screen. */
export interface Geometry {
  width: number;
  height: number;
  /** How wide Dunno is: everything goes by him. */
  unit: number;
  /** From one ledge up to the next. */
  rise: number;
  /** Where the ledge he is on comes on the screen. */
  standsAt: number;
  slab: Size;
  sheet: Size;
}

/** Until it is measured: an iPad. */
const USUAL: Size = { width: 744, height: 1080 };

export function geometryOf(wall: Size | null, top: number): Geometry {
  const { width, height } = wall ?? USUAL;
  const room = height - top;
  const unit = Math.min(180, Math.max(52, Math.min(width * 0.23, room / 3.3)));
  const rise = Math.min(2.7 * unit, Math.max(2.4 * unit, room * 0.45));
  // What is left over goes mostly below him: he looks up at the answers.
  const spare = Math.max(0, room - rise - 0.5 * unit);
  const column = width / 3;
  return {
    width,
    height,
    unit,
    rise,
    standsAt: top + 0.2 * unit + rise + spare * 0.42,
    slab: {
      width: Math.min(1.24 * unit, column - 14),
      height: Math.max(15, 0.17 * unit),
    },
    sheet: { width: Math.min(1.08 * unit, column - 26), height: 0.78 * unit },
  };
}

export const slotX = ({ width }: Geometry, slot: Slot) =>
  (width * (2 * slot + 1)) / 6;

/** How far over a ledge the line of their best is: over his head. */
export const LINE_OVER = 1.24;
