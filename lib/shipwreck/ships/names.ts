import type { ShipId, ShipSpec } from "./types";

/** Short names for small places (the title's chips, the line-up's labels),
 *  so all of them fit on an upright iPad. */
const SHORT_NAME: Partial<Record<ShipId, string>> = {
  fitzgerald: "Fitzgerald",
  concordia: "Concordia",
  icon: "Icon",
};

export function shortNameOf(spec: Pick<ShipSpec, "id" | "name">): string {
  return SHORT_NAME[spec.id] ?? spec.name;
}

/** Ships that never sailed: they say so, with no year (R1). */
export const MADE_UP: ReadonlySet<ShipId> = new Set(["poseidon"]);

/** Real ships sailing today: they have never sunk, and say so (R6). */
export const SAILING_TODAY: ReadonlySet<ShipId> = new Set(["icon"]);
