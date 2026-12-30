import type { Opening, ShipId, ShipSpec } from "./types";

/** Short names for small places (the title's chips, the line-up's labels),
 *  so all of them fit on an upright iPad. */
const SHORT_NAME: Partial<Record<ShipId, string>> = {
  fitzgerald: "Fitzgerald",
  concordia: "Concordia",
  // "Carnival Triumph" crowds the line-up's row (the Storstad's name
  // gave way): her name without the line's, as the Concordia's.
  triumph: "Triumph",
  icon: "Icon",
  legend: "Legend",
  wonder: "Wonder",
  heritage: "Heritage",
  // "Andrea Doria" is long for the line-up's crowded middle: the name
  // she was called by, as the Triumph's.
  doria: "Doria",
  revenge: "Revenge",
  icecream: "Ice Cream",
};

export function shortNameOf(spec: Pick<ShipSpec, "id" | "name">): string {
  return SHORT_NAME[spec.id] ?? spec.name;
}

/**
 * A name standing on its own (a title, a card, a sentence's first words),
 * where it differs from `spec.name`: "The $1 Yacht", though sentences
 * already say "the $1 Yacht" around her bare name.
 */
const FULL_NAME: Partial<Record<ShipId, string>> = {
  winterhaven: "The $1 Yacht",
};

export function fullNameOf(spec: Pick<ShipSpec, "id" | "name">): string {
  return FULL_NAME[spec.id] ?? spec.name;
}

/**
 * The rest of a short name, for a label with room for a second line (the
 * line-up's): "Icon" over "of the Seas" reads as her whole name where her
 * painted name is too small to (1.41).
 */
const SUB_NAME: Partial<Record<ShipId, string>> = {
  icon: "of the Seas",
  legend: "of the Seas",
  wonder: "of the Seas",
};

export function subNameOf(spec: Pick<ShipSpec, "id">): string | undefined {
  return SUB_NAME[spec.id];
}

/** Ships that never sailed: they say so, with no year (R1). */
export const MADE_UP: ReadonlySet<ShipId> = new Set(["poseidon", "icecream"]);

/** What a made-up ship is, in a few words (the Poseidon is from a film; the
 *  Ice Cream Ship is this game's own). */
export function madeUpWords(id: ShipId): string {
  return id === "poseidon" ? "a made-up ship from a film" : "a made-up ship";
}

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

/**
 * Her end card's next words when every hole opened only a side tank (the
 * Seas upgrades' R5: her double hull, a wall 6 m in from her side, kept
 * the sea out of her rooms), in words a six-year-old follows: no "double
 * hull". One tank, or several.
 */
export const DOUBLE_HULL_NOTE =
  "The sea only filled a small tank behind the hole.";
export const DOUBLE_HULL_NOTE_MANY =
  "The sea only filled small tanks behind the holes.";

/**
 * The double hull's words for a run's openings, or null: every opening is
 * in one of her side tanks (a room with a port or starboard `span`), and
 * there is at least one.
 */
export function doubleHullNote(
  spec: Pick<ShipSpec, "compartments">,
  openings: readonly Pick<Opening, "compartmentId">[]
): string | null {
  if (openings.length === 0) return null;
  const tanks = new Set<string>();
  for (const o of openings) {
    const c = spec.compartments.find((r) => r.id === o.compartmentId);
    const side = c?.span?.side;
    if (side !== "port" && side !== "starboard") return null;
    tanks.add(o.compartmentId);
  }
  return tanks.size === 1 ? DOUBLE_HULL_NOTE : DOUBLE_HULL_NOTE_MANY;
}
