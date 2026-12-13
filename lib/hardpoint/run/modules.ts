/**
 * Modules (0.10.0): run-long passive bonuses, like relics. Each one is data:
 * a name, plain words and the perks it switches on
 * (lib/hardpoint/battle/perks.ts). The engine and the AI only ever read the
 * summed perks, never a module id, and modules are public: both sides see
 * what the other has fitted.
 */

import { HEAVY_COST, type Perks, mergePerks } from "../battle/perks";
import { mulberry32, shuffle } from "../battle/rng";
import { RULES } from "../battle/cards";

export type ModuleId =
  | "reinforcedFrame"
  | "targetingUplink"
  | "quickDeploy"
  | "salvageRig"
  | "spareParts"
  | "signalJammer"
  | "hotBarrels"
  | "deepHand"
  | "ghostProtocol"
  | "servoLegs"
  | "scrapShield"
  | "intelFeed";

export interface ModuleDef {
  id: ModuleId;
  name: string;
  /** What it does, in a few plain words (the tap-to-read line). */
  effect: string;
  perks: Partial<Perks>;
  /**
   * How much the greedy pick (the sims, and the AI's own picks) likes it.
   * Rough, from the run sims.
   */
  value: number;
}

/** The tunable numbers of the modules. */
export const MODULE_RULES = {
  frameHull: 2,
  uplinkBombard: 2,
  quickPower: 1,
  salvagePower: 1,
  spareParts: 5,
  hotBarrels: 1,
  deepHand: 1,
  shieldHits: 1,
} as const;

export const MODULES: Record<ModuleId, ModuleDef> = {
  reinforcedFrame: {
    id: "reinforcedFrame",
    name: "Reinforced Frame",
    effect: `+${MODULE_RULES.frameHull} hull on every mech costing ${HEAVY_COST} or more you deploy.`,
    perks: { heavyHull: MODULE_RULES.frameHull },
    value: 3.2,
  },
  targetingUplink: {
    id: "targetingUplink",
    name: "Targeting Uplink",
    effect: `Your mechs' shots at the enemy Walker hit +${MODULE_RULES.uplinkBombard}.`,
    perks: { bombardBonus: MODULE_RULES.uplinkBombard },
    value: 4,
  },
  quickDeploy: {
    id: "quickDeploy",
    name: "Quick Deploy",
    effect: `+${MODULE_RULES.quickPower} power on your first turn.`,
    perks: { firstTurnPower: MODULE_RULES.quickPower },
    value: 3.8,
  },
  salvageRig: {
    id: "salvageRig",
    name: "Salvage Rig",
    effect: `+${MODULE_RULES.salvagePower} power each time you destroy an enemy mech on your turn.`,
    perks: { salvagePower: MODULE_RULES.salvagePower },
    value: 2.4,
  },
  spareParts: {
    id: "spareParts",
    name: "Spare Parts",
    effect: `+${MODULE_RULES.spareParts} Walker hull after each battle you win.`,
    perks: { repairAfter: MODULE_RULES.spareParts },
    value: 2.5,
  },
  signalJammer: {
    id: "signalJammer",
    name: "Signal Jammer",
    effect: "Enemy Scans, Spotters and Intel Feeds show nothing of yours.",
    perks: { jammer: true },
    value: 1.5,
  },
  hotBarrels: {
    id: "hotBarrels",
    name: "Hot Barrels",
    effect: `Your first shot each turn hits +${MODULE_RULES.hotBarrels}.`,
    perks: { firstShotBonus: MODULE_RULES.hotBarrels },
    value: 3,
  },
  deepHand: {
    id: "deepHand",
    name: "Deep Hand",
    effect: `Hold ${RULES.handMax + MODULE_RULES.deepHand} cards, and start each battle with ${MODULE_RULES.deepHand} more.`,
    perks: {
      handBonus: MODULE_RULES.deepHand,
      openingBonus: MODULE_RULES.deepHand,
    },
    value: 4,
  },
  ghostProtocol: {
    id: "ghostProtocol",
    name: "Ghost Protocol",
    effect: "Your mechs stay cloaked when they fire. A hit still shows them.",
    perks: { ghost: true },
    value: 2.8,
  },
  servoLegs: {
    id: "servoLegs",
    name: "Servo Legs",
    effect: "Every mech you deploy has Legs: it can step one slot a turn.",
    perks: { freeLegs: true },
    value: 2,
  },
  scrapShield: {
    id: "scrapShield",
    name: "Scrap Shield",
    effect: "The first hit on your Walker each battle does nothing.",
    perks: { walkerShield: MODULE_RULES.shieldHits },
    value: 3.5,
  },
  intelFeed: {
    id: "intelFeed",
    name: "Intel Feed",
    effect:
      "Each battle one enemy lane is watched: any mech that enters it is revealed.",
    perks: { intel: true },
    value: 2.6,
  },
};

export const MODULE_IDS = Object.keys(MODULES) as ModuleId[];

export function isModuleId(v: unknown): v is ModuleId {
  return (
    typeof v === "string" && Object.prototype.hasOwnProperty.call(MODULES, v)
  );
}

/** The engine hooks a set of modules switches on. */
export function perksOf(ids: readonly ModuleId[]): Perks {
  return mergePerks(ids.map((id) => MODULES[id].perks));
}

/** How many modules each pick shows. */
export const MODULE_PICKS = {
  /** Before the first battle: one of two. */
  start: 2,
  /** After an elite win: one of three. */
  elite: 3,
  /** From an event (the deserter's crate, 0.11.0): one of two. */
  event: 2,
} as const;

/**
 * `count` modules the run doesn't have yet, seeded (the same offer after a
 * reload). Fewer when there aren't that many left.
 */
export function offerModules(
  seed: number,
  owned: readonly ModuleId[],
  count: number
): ModuleId[] {
  const left = MODULE_IDS.filter((id) => !owned.includes(id));
  return shuffle(left, mulberry32(seed)).slice(0, count);
}

/** The greedy pick: the highest `value` on offer. */
export function greedyModule(offer: readonly ModuleId[]): ModuleId | null {
  let best: ModuleId | null = null;
  for (const id of offer) {
    if (!best || MODULES[id].value > MODULES[best].value) best = id;
  }
  return best;
}
