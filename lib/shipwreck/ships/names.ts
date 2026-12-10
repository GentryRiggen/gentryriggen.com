import type { ShipId, ShipSpec } from "./types";

/** Short names for small places (the title's chips, the line-up's labels),
 *  so all of them fit on an upright iPad. */
const SHORT_NAME: Partial<Record<ShipId, string>> = {
  fitzgerald: "Fitzgerald",
  concordia: "Concordia",
  icon: "Icon",
  legend: "Legend",
  wonder: "Wonder",
  heritage: "Heritage",
};

export function shortNameOf(spec: Pick<ShipSpec, "id" | "name">): string {
  return SHORT_NAME[spec.id] ?? spec.name;
}

/** Ships that never sailed: they say so, with no year (R1). */
export const MADE_UP: ReadonlySet<ShipId> = new Set(["poseidon"]);

/** Real ships sailing today: they have never sunk, and say so (R6). */
export const SAILING_TODAY: ReadonlySet<ShipId> = new Set([
  "icon",
  "legend",
  "wonder",
]);

/**
 * A ship so big (100,000 t or more: the Icon class, the Wonder) that most
 * other ships' wrecks only scratch her (1.35.1): her wreck tray and end
 * card say so, so a Surprise! that barely floods her reads as the point.
 */
export function isGiant(spec: Pick<ShipSpec, "displacementT">): boolean {
  return spec.displacementT >= 100_000;
}

/** What her wreck tray and end card say about it, in kid words. */
export const GIANT_NOTE = "She is so big that this crash only scratched her!";
