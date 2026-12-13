/**
 * Perks (0.10.0): the engine hooks that modules switch on. A side's perks
 * are plain numbers and flags, summed from its modules before the battle
 * (lib/hardpoint/run/modules.ts) and public to both sides: the engine and
 * the AI read these, never a module id.
 */
export interface Perks {
  /**
   * Extra hull (and max hull) on every mech this side deploys that costs
   * `HEAVY_COST` or more.
   */
  heavyHull: number;
  /** Extra damage on this side's mechs' shots at the enemy Walker. */
  bombardBonus: number;
  /** Extra power on this side's first turn. */
  firstTurnPower: number;
  /** Power gained each time an enemy mech is destroyed on this side's turn. */
  salvagePower: number;
  /** Walker hull mended after each battle won (a run hook, not a battle one). */
  repairAfter: number;
  /**
   * Enemy Scans, Spotters and Intel Feeds reveal nothing of this side's (a
   * Scout's ping still finds Stalkers).
   */
  jammer: boolean;
  /** Extra damage on this side's first shot each turn. */
  firstShotBonus: number;
  /** Extra hand size. */
  handBonus: number;
  /** Extra cards in this side's opening hand. */
  openingBonus: number;
  /**
   * This side's mechs stay cloaked when they fire (a hit, a scan or a ping
   * still reveals them; a Stalker needs no help).
   */
  ghost: boolean;
  /** Every mech this side deploys has Legs (if it can take them). */
  freeLegs: boolean;
  /** Hits on this side's Walker prevented outright, first ones first. */
  walkerShield: number;
  /**
   * One enemy lane, picked at the start of the battle, is watched: any
   * enemy mech that enters it (deployed or stepping in) is revealed.
   */
  intel: boolean;
}

/** What counts as a heavy mech for `heavyHull`. */
export const HEAVY_COST = 4;

export const NO_PERKS: Perks = {
  heavyHull: 0,
  bombardBonus: 0,
  firstTurnPower: 0,
  salvagePower: 0,
  repairAfter: 0,
  jammer: false,
  firstShotBonus: 0,
  handBonus: 0,
  openingBonus: 0,
  ghost: false,
  freeLegs: false,
  walkerShield: 0,
  intel: false,
};

/** Adds perks up: numbers sum, flags or together. */
export function mergePerks(list: readonly Partial<Perks>[]): Perks {
  const out: Record<keyof Perks, number | boolean> = { ...NO_PERKS };
  for (const perks of list) {
    for (const key of Object.keys(NO_PERKS) as (keyof Perks)[]) {
      const value = perks[key];
      const now = out[key];
      if (typeof value === "boolean" && typeof now === "boolean") {
        out[key] = now || value;
      } else if (typeof value === "number" && typeof now === "number") {
        out[key] = now + value;
      }
    }
  }
  return out as Perks;
}
