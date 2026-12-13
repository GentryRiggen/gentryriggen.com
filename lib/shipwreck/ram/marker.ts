import type { ShipSpec } from "../ships/types";

/**
 * Is this spec a ram run's (ram mode: a ship of the game bumping into her
 * in either sea, `ramRun(...).target`)? Read from the marker `ramRun` sets
 * on her rammer (`RammerSpec.ram`). A story's own rammer (the Storstad in
 * the Empress's night, or the Empress in the Storstad's) is not: its
 * words are the story's, not ram mode's.
 *
 * Its own module, with type imports only, so the sim (`sim/run.ts`, which
 * the ships' modules import) can read it without closing a cycle through
 * `ramSpec.ts`.
 */
export function isRamSpec(
  spec: Partial<Pick<ShipSpec, "id" | "story" | "rammer">>
): boolean {
  return spec.rammer?.ram === true;
}
