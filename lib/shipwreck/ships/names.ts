import type { ShipId, ShipSpec } from "./types";

/** Short names for small places (the title's chips, the line-up's labels),
 *  so all of them fit on an upright iPad. */
const SHORT_NAME: Partial<Record<ShipId, string>> = {
  fitzgerald: "Fitzgerald",
  concordia: "Concordia",
};

export function shortNameOf(spec: Pick<ShipSpec, "id" | "name">): string {
  return SHORT_NAME[spec.id] ?? spec.name;
}

/** Ships that never sailed: they say so, with no year (R1). */
export const MADE_UP: ReadonlySet<ShipId> = new Set(["poseidon"]);
