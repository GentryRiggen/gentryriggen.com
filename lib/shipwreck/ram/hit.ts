import type { ShipSpec } from "../ships/types";

/**
 * Where a rammer's bow strikes in a run (ship-frame x of the struck ship),
 * from the What-if chips opened (spec R16): the aftmost chosen chip's
 * middle, as the Hawke came at her from astern; the real hit (`rammer.hitX`)
 * when that chip holds it and the real afternoon opened it (so her real
 * chips strike where the real Hawke did); and the real hit when nothing is
 * chosen or she has no such chip. Other holes open with it, as the
 * iceberg's do. A ship with no rammer: 0 (nothing strikes her). A ram-mode
 * spec (`path: "straight"`, `ramSpec.ts`) is built for its hit: always
 * `rammer.hitX` (its holes may run into the room aft of it).
 */
export function rammerHitXFor(
  spec: Pick<ShipSpec, "compartments" | "realNight" | "rammer">,
  openedIds: readonly string[]
): number {
  const real = spec.rammer?.hitX ?? 0;
  if (spec.rammer?.path === "straight") return real;
  const chosen = spec.compartments.filter((c) => openedIds.includes(c.id));
  if (chosen.length === 0) return real;
  const aft = chosen.reduce((a, c) => (c.fromX < a.fromX ? c : a));
  const holdsReal =
    spec.rammer !== undefined &&
    aft.fromX <= real &&
    real < aft.toX &&
    spec.realNight.some((o) => o.compartmentId === aft.id);
  return holdsReal ? real : (aft.fromX + aft.toX) / 2;
}
