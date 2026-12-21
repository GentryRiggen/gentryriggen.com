import type {
  Board,
  CardFaction,
  CardId,
  FactionId,
  Lane,
  OrderId,
  SlotIndex,
  UnitId,
} from "./types";

/**
 * Which enemy slots a mech can hit. Data, so new units add easily.
 *
 * - `lanes`: its own lane only, or any lane.
 * - `ignoresGuard`: a back slot can be hit even when a front mech guards it.
 *   Otherwise a lane's back slot is hittable only when its front is empty.
 * - `revealedOnly`: only mechs face-up to it (the Drone Bay's drones).
 * - `bombards`: may fire at the enemy Walker through a clear lane.
 * - `remote`: its shots can't be answered by return fire (drones aren't
 *   the bay).
 * - `frontOnly`: only the front row (the Mortar, 0.14.0).
 */
export interface Pattern {
  lanes: "own" | "any";
  ignoresGuard: boolean;
  frontOnly: boolean;
  revealedOnly: boolean;
  bombards: boolean;
  remote: boolean;
}

/**
 * What a mech does the moment it is deployed:
 * - "lane": shows every enemy mech in its lane (the Spotter).
 * - "stealth": shows any Stalker in its lane (the Scout's ping).
 */
export type DeployScan = "lane" | "stealth";

export interface UnitDef {
  kind: "mech";
  id: UnitId;
  name: string;
  /** Whose pool it is in, for deck building (0.14.0). */
  faction: CardFaction;
  /** For the small board cards, where the full name won't fit. */
  short: string;
  cost: number;
  atk: number;
  hull: number;
  /** `null`: can't attack (and never returns fire). */
  pattern: Pattern | null;
  /** Where it may be deployed: any empty slot, or one row only. */
  deploy: "any" | "back" | "front";
  /**
   * Truly hidden until revealed: the opponent sees an empty slot (no cost),
   * and firing doesn't give it away. A Scout's ping, a Spotter, being hit
   * or bumped into reveals it.
   */
  stealth: boolean;
  scan: DeployScan | null;
  /**
   * Legs built in (the Strider): once a turn it may step one slot, by the
   * move rules.
   */
  legs: boolean;
  /**
   * Lands face-up and stays that way (the Cathedral: nothing that size
   * hides). Never a face-down card, so never among the guesses.
   */
  landsFaceUp: boolean;
  /**
   * Guards the back slots of its own lane and the lanes beside it, as a
   * front mech guards its own (the Cathedral, front row only).
   */
  guardsNear: boolean;
  /** Extra damage when it hits the enemy Walker (the Wrecker). */
  bombardBonus: number;
  /**
   * While unseen it may hit the enemy Walker even through a held lane
   * (the Wraith).
   */
  slipsPast: boolean;
  /** +1 attack for each shot its side has fired this turn (the Chain Gun). */
  revsUp: boolean;
  /** Free once its side has destroyed a mech this turn (the Scavenger). */
  salvages: boolean;
  /** Destroying a mech lets it fire again (the Ripsaw). */
  rampages: boolean;
  /** Extra damage on a mech that is hurt already (the Breacher). */
  damagedBonus: number;
  /** Extra damage on a jammed mech (the Knife). */
  jammedBonus: number;
  /** The mech in front of it hits harder (the Loader). */
  loads: boolean;
  /** Each hit it survives adds 1 to its attack for good (Grudge Engine). */
  holdsGrudge: boolean;
  /** Its attack grows each turn it starts face-down (the Sleeper). */
  sleeps: boolean;
  /** While it stands, what the Walker's gun hits is lit up (Fire Control). */
  lights: boolean;
  /** +1 attack for each face-up enemy mech (the Rail Gun). */
  tracks: boolean;
  /**
   * The field kit (0.92.0), each read through ./combo.ts:
   * - `retort`: what its return fire adds (the Bastion).
   * - `redlineAtk`: more attack while its Walker is at half hull or less
   *   (the Berserker).
   * - `charges`: may fire the turn it lands (the Hotrod).
   * - `ambushAtk`: more on its shot while it is face-down (the Ambusher).
   * - `seenAtk`: more on a shot at a revealed mech (the Marksman).
   * - `boostsGun`: while one stands, its Walker's gun hits harder (the
   *   Relay, which lands face-up so the gun never names a hidden card).
   * - `mends`: as its turn starts it mends the face-up mech in front of it
   *   (the Field Medic, which lands face-up).
   */
  retort: number;
  redlineAtk: number;
  charges: boolean;
  ambushAtk: number;
  seenAtk: number;
  boostsGun: boolean;
  mends: boolean;
  /**
   * A combo card (0.38.0): open to every deck of its faction, and no
   * starter carries one, so a face-down guess weighs it less. The field
   * kit (0.92.0) is one too.
   */
  combo: boolean;
  /** One of the Arsenal's unique cards, bought in its faction's tree. */
  arsenal: boolean;
  /** Rough worth for the AI's trades. */
  value: number;
  /** One line for the card's info panel. */
  rule: string;
}

/** The usual shapes, so each unit only spells out what is different. */
const LANE: Pattern = {
  lanes: "own",
  ignoresGuard: false,
  frontOnly: false,
  revealedOnly: false,
  bombards: true,
  remote: false,
};
const PLAIN = {
  kind: "mech",
  deploy: "any",
  stealth: false,
  scan: null,
  legs: false,
  landsFaceUp: false,
  guardsNear: false,
  bombardBonus: 0,
  slipsPast: false,
  revsUp: false,
  salvages: false,
  rampages: false,
  damagedBonus: 0,
  jammedBonus: 0,
  loads: false,
  holdsGrudge: false,
  sleeps: false,
  lights: false,
  tracks: false,
  retort: 0,
  redlineAtk: 0,
  charges: false,
  ambushAtk: 0,
  seenAtk: 0,
  boostsGun: false,
  mends: false,
  combo: false,
  arsenal: false,
} as const;

/** The tunable numbers of the combo cards (0.38.0). */
export const COMBO_RULES = {
  breacherAtk: 2,
  loaderAtk: 2,
  /** Ranging Shot: more damage on the next hit. */
  markDamage: 3,
  knifeAtk: 3,
  /** Each turn it waits, up to the most it can hold. */
  sleeperStep: 2,
  sleeperMax: 4,
  rigDamage: 4,
  wireDamage: 3,
  /** Fire Control: more from each mech on what the gun hit. */
  litAtk: 2,
} as const;

/** The field kit's numbers (0.92.0). */
export const KIT_RULES = {
  /** The Bastion's return fire. */
  retort: 2,
  /** The Berserker, at half hull or less. */
  redlineAtk: 2,
  /** The Ambusher's shot from face-down. */
  ambushAtk: 2,
  /** The Marksman's shot at a revealed mech. */
  seenAtk: 2,
  /** The Cutthroat's shot at a damaged mech. */
  cutthroatAtk: 2,
  /** The Relay's gun, however many stand. */
  relayGun: 1,
  /** The Field Medic's mend as its turn starts. */
  mend: 2,
  /** Entrench: hull, for good. */
  entrenchHull: 2,
  /** Nitro: power now, hull off your own Walker. */
  nitroPower: 2,
  // 2 in the first cut: a Rattlers deck carrying Nitro won 63%.
  nitroHull: 3,
  /** Resupply: cards drawn. */
  resupplyDraw: 2,
} as const;

/** The drones' shape: any revealed mech, past guards, never answered. */
const DRONES: Pattern = {
  lanes: "any",
  ignoresGuard: true,
  frontOnly: false,
  revealedOnly: true,
  bombards: false,
  remote: true,
};

export const UNITS: Record<UnitId, UnitDef> = {
  scout: {
    id: "scout",
    faction: "rattlers",
    name: "Scout",
    short: "Scout",
    cost: 1,
    atk: 3,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    scan: "stealth",
    value: 2,
    rule: "Hits the front of its lane, or an open back. Pings for Stalkers.",
  },
  decoy: {
    id: "decoy",
    faction: "quiet",
    name: "Holo Decoy",
    short: "Decoy",
    cost: 1,
    atk: 0,
    hull: 1,
    pattern: null,
    ...PLAIN,
    value: 1,
    rule: "A fake: can't attack, but face-down it passes for a real 1.",
  },
  spotter: {
    id: "spotter",
    faction: "overwatch",
    name: "Spotter",
    short: "Spotter",
    cost: 2,
    // 1 attack until 0.7.0: even played well, a deck with Spotters lost
    // about 30% to the starter deck in the sims.
    atk: 2,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    scan: "lane",
    value: 2.5,
    rule: "Shows every enemy mech in its lane as it lands. Hits its lane, front first.",
  },
  stalker: {
    id: "stalker",
    faction: "quiet",
    name: "Stalker",
    short: "Stalker",
    cost: 2,
    atk: 2,
    hull: 2,
    pattern: { ...LANE, ignoresGuard: true },
    ...PLAIN,
    stealth: true,
    value: 3.5,
    rule: "Unseen by the enemy, even when it fires. Hits its lane past guards.",
  },
  strider: {
    id: "strider",
    faction: "rattlers",
    name: "Strider",
    short: "Strider",
    cost: 2,
    atk: 2,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    legs: true,
    value: 2.8,
    rule: "Steps one slot a turn, which shows it. Hits its lane, front first.",
  },
  brawler: {
    id: "brawler",
    faction: "neutral",
    name: "Brawler",
    short: "Brawler",
    cost: 3,
    atk: 3,
    hull: 4,
    pattern: LANE,
    ...PLAIN,
    value: 4,
    rule: "Hits the front of its lane, or the back if nothing guards it.",
  },
  lancer: {
    id: "lancer",
    faction: "rattlers",
    name: "Lancer",
    short: "Lancer",
    cost: 3,
    // 4 attack until 0.22.4: the Rattlers' Lancers punched through Brass's
    // walls, so Brass couldn't hold them off at Clearance 2 (47%).
    atk: 3,
    hull: 3,
    pattern: { ...LANE, ignoresGuard: true },
    ...PLAIN,
    value: 4,
    rule: "Hits either slot of its lane, even past a guard.",
  },
  dronebay: {
    id: "dronebay",
    faction: "overwatch",
    name: "Drone Bay",
    short: "Drones",
    cost: 4,
    // 1/3 in the first cut and 2/3 in 0.6.0: the sims had it the weakest
    // card by far, then still a drag on any deck. 4 attack since 0.14.0:
    // drones are how Overwatch gets past Brass's walls. 5 since 0.22.4:
    // Overwatch is meant to beat Brass, and at 4 it lost to it 62%.
    atk: 5,
    hull: 4,
    pattern: DRONES,
    ...PLAIN,
    deploy: "back",
    value: 4,
    rule: "Back row. Drones hit any revealed mech, no hit back, no Walker.",
  },
  artillery: {
    id: "artillery",
    faction: "brass",
    name: "Artillery",
    short: "Artillery",
    // 5, then 6 in 0.13.0 (a deck with two beat every other deck), and 5
    // again in 0.14.0: one Artillery in a Brass deck, no Siege to stack.
    cost: 5,
    // 4 attack until 0.22.4: it one-shot a Drone Bay, Overwatch's answer
    // to Brass. At 3 a Brass deck carries two (the starter since 0.22.4).
    atk: 3,
    // 6 until 0.30.0: what Hammerfall costs Brass.
    hull: 5,
    pattern: { ...LANE, lanes: "any" },
    ...PLAIN,
    value: 6,
    rule: "Hits the front of any lane, or the back of an unguarded one.",
  },
  militia: {
    id: "militia",
    faction: "neutral",
    name: "Militia",
    short: "Militia",
    cost: 1,
    atk: 1,
    hull: 2,
    pattern: LANE,
    ...PLAIN,
    value: 1.6,
    rule: "Cheap filler. Hits the front of its lane, or an open back.",
  },
  bulwark: {
    id: "bulwark",
    faction: "brass",
    name: "Bulwark",
    short: "Bulwark",
    cost: 2,
    // 1/4 until 0.22.0. A pure wall now: its one attack was what let a
    // Clearance 1 Brass deck beat the Quiet two games in three (it pops
    // Decoys and finishes 2-hull Stalkers), and the extra hull keeps
    // Brass level at Clearance 2. 5 hull since 0.22.4, so Overwatch's
    // drones can break a wall (Overwatch counters Brass).
    atk: 0,
    hull: 5,
    pattern: LANE,
    ...PLAIN,
    value: 2.6,
    rule: "A wall of plate: never fires, never hits back. Stands in the way.",
  },
  mortar: {
    id: "mortar",
    faction: "brass",
    name: "Mortar",
    short: "Mortar",
    cost: 2,
    // 2 attack until 0.22.0: with the Bulwark a pure wall, the Mortar is
    // Brass's cheap answer to a front row of 3-hull Rattlers.
    atk: 3,
    hull: 2,
    pattern: { ...LANE, lanes: "any", frontOnly: true },
    ...PLAIN,
    deploy: "back",
    value: 2.8,
    rule: "Back row. Lobs shells at the front of any lane.",
  },
  shade: {
    id: "shade",
    faction: "quiet",
    name: "Shade",
    short: "Shade",
    cost: 3,
    atk: 3,
    hull: 4,
    pattern: LANE,
    ...PLAIN,
    stealth: true,
    value: 4,
    rule: "Unseen by the enemy, even when it fires. Hits its lane, front first.",
  },
  picket: {
    id: "picket",
    faction: "overwatch",
    name: "Picket",
    short: "Picket",
    cost: 1,
    // 1 attack until 0.22.0: at Clearance 1 (one Brawler, not two)
    // Overwatch had no way through Brass's front row and won 29%.
    atk: 2,
    hull: 2,
    // A sniper, not a second Spotter: in the first cut it showed its lane,
    // and Overwatch saw so much that the Quiet could never hide from it.
    pattern: { ...LANE, remote: true },
    ...PLAIN,
    value: 1.8,
    rule: "A light guard that snipes: nothing can hit it back.",
  },
  // The Arsenal (0.22.0): one rule each, bought in the faction's tree.
  cathedral: {
    id: "cathedral",
    faction: "brass",
    name: "Cathedral",
    short: "Cathedral",
    // 6 in the design: Brass's leader deck lost to the Rattlers'.
    cost: 5,
    atk: 2,
    // 10 until 0.30.0: what Hammerfall costs Brass.
    hull: 8,
    pattern: LANE,
    ...PLAIN,
    deploy: "front",
    landsFaceUp: true,
    guardsNear: true,
    arsenal: true,
    value: 7,
    rule: "Front row, face-up. Guards the back slots of its lane and the lanes beside it.",
  },
  wrecker: {
    id: "wrecker",
    faction: "rattlers",
    name: "Wrecker",
    short: "Wrecker",
    cost: 4,
    // 4 until 0.30.0: with Redline it fires twice in one turn.
    atk: 3,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    legs: true,
    bombardBonus: 2,
    arsenal: true,
    value: 5,
    rule: "Legs built in. Hits their Walker for 2 more through a clear lane.",
  },
  wraith: {
    id: "wraith",
    faction: "quiet",
    name: "Wraith",
    short: "Wraith",
    cost: 4,
    // 4/3 in the design: with Fade hiding it again each turn, the Quiet's
    // leader deck won 70% in the Arsenal matrix. 2 since 0.22.4: at 3
    // the Quiet's leader deck beat the Rattlers', who are meant to win.
    atk: 2,
    hull: 2,
    pattern: LANE,
    ...PLAIN,
    stealth: true,
    slipsPast: true,
    arsenal: true,
    value: 5,
    rule: "Unseen. While unseen it can hit their Walker even past their mechs.",
  },
  hunterKiller: {
    id: "hunterKiller",
    faction: "overwatch",
    name: "Hunter-Killer",
    short: "Hunter",
    // 3 until 0.22.4: Overwatch's leader deck beat the Rattlers' 62%, an
    // even pairing.
    cost: 4,
    // 3/2 in the design: it picked off revealed Rattlers and Brass with
    // nothing hitting back (Overwatch's leader deck won 64% against them).
    atk: 2,
    hull: 3,
    pattern: DRONES,
    ...PLAIN,
    arsenal: true,
    value: 4,
    rule: "Hits any revealed mech, in any lane, and nothing hits it back.",
  },
  // The combo cards (0.38.0): each is worth more later in a turn played in
  // the right order.
  scavenger: {
    id: "scavenger",
    faction: "rattlers",
    name: "Scavenger",
    short: "Scavenger",
    cost: 2,
    atk: 2,
    hull: 2,
    pattern: LANE,
    ...PLAIN,
    salvages: true,
    combo: true,
    value: 2.4,
    rule: "Free once you have destroyed a mech this turn.",
  },
  chainGun: {
    id: "chainGun",
    faction: "rattlers",
    name: "Chain Gun",
    short: "Chain Gun",
    cost: 3,
    atk: 1,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    revsUp: true,
    combo: true,
    value: 3.6,
    rule: "+1 attack for each shot you fired before it this turn.",
  },
  ripsaw: {
    id: "ripsaw",
    faction: "rattlers",
    name: "Ripsaw",
    short: "Ripsaw",
    cost: 4,
    atk: 3,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    rampages: true,
    combo: true,
    value: 5,
    rule: "Each time it destroys a mech, it can fire again.",
  },
  breacher: {
    id: "breacher",
    faction: "brass",
    name: "Breacher",
    short: "Breacher",
    cost: 3,
    atk: 2,
    hull: 4,
    pattern: LANE,
    ...PLAIN,
    damagedBonus: COMBO_RULES.breacherAtk,
    combo: true,
    value: 3.8,
    rule: `Hits a damaged mech ${COMBO_RULES.breacherAtk} harder.`,
  },
  loader: {
    id: "loader",
    faction: "brass",
    name: "Loader",
    short: "Loader",
    cost: 2,
    atk: 0,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    deploy: "back",
    loads: true,
    combo: true,
    value: 2.4,
    rule: `The mech in front of it hits ${COMBO_RULES.loaderAtk} harder. Never fires.`,
  },
  grudge: {
    id: "grudge",
    faction: "brass",
    name: "Grudge Engine",
    short: "Grudge",
    cost: 4,
    atk: 1,
    hull: 5,
    pattern: LANE,
    ...PLAIN,
    holdsGrudge: true,
    combo: true,
    value: 5,
    rule: "+1 attack, for good, each time it is hit.",
  },
  sleeper: {
    id: "sleeper",
    faction: "quiet",
    name: "Sleeper",
    short: "Sleeper",
    cost: 2,
    atk: 1,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    sleeps: true,
    combo: true,
    value: 3,
    rule: `+${COMBO_RULES.sleeperStep} attack a turn it waits face-down, up to +${COMBO_RULES.sleeperMax}.`,
  },
  knife: {
    id: "knife",
    faction: "quiet",
    name: "Knife",
    short: "Knife",
    cost: 2,
    atk: 2,
    hull: 2,
    pattern: LANE,
    ...PLAIN,
    jammedBonus: COMBO_RULES.knifeAtk,
    combo: true,
    value: 2.6,
    rule: `Hits a jammed mech ${COMBO_RULES.knifeAtk} harder.`,
  },
  fireControl: {
    id: "fireControl",
    faction: "overwatch",
    name: "Fire Control",
    short: "Fire Ctrl",
    cost: 3,
    atk: 2,
    hull: 4,
    pattern: LANE,
    ...PLAIN,
    lights: true,
    combo: true,
    value: 3.8,
    rule: `After your gun hits a mech, your mechs hit it ${COMBO_RULES.litAtk} harder.`,
  },
  railGun: {
    id: "railGun",
    faction: "overwatch",
    name: "Rail Gun",
    short: "Rail Gun",
    cost: 4,
    atk: 2,
    hull: 4,
    pattern: LANE,
    ...PLAIN,
    tracks: true,
    combo: true,
    value: 5,
    rule: "+1 attack for each enemy mech that is face-up.",
  },
  // The field kit (0.92.0).
  bastion: {
    id: "bastion",
    faction: "brass",
    name: "Bastion",
    short: "Bastion",
    cost: 4,
    atk: 2,
    hull: 5,
    pattern: LANE,
    ...PLAIN,
    retort: KIT_RULES.retort,
    combo: true,
    value: 4.6,
    rule: `Hits back ${KIT_RULES.retort} harder.`,
  },
  berserker: {
    id: "berserker",
    faction: "rattlers",
    name: "Berserker",
    short: "Berserker",
    cost: 3,
    atk: 2,
    hull: 4,
    pattern: LANE,
    ...PLAIN,
    redlineAtk: KIT_RULES.redlineAtk,
    combo: true,
    value: 3.8,
    rule: `+${KIT_RULES.redlineAtk} attack while your Walker is at half hull or less.`,
  },
  hotrod: {
    id: "hotrod",
    faction: "rattlers",
    name: "Hotrod",
    short: "Hotrod",
    cost: 3,
    atk: 3,
    hull: 2,
    pattern: LANE,
    ...PLAIN,
    charges: true,
    combo: true,
    value: 3.4,
    rule: "Can fire the turn it lands.",
  },
  ambusher: {
    id: "ambusher",
    faction: "quiet",
    name: "Ambusher",
    short: "Ambusher",
    cost: 3,
    atk: 2,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    ambushAtk: KIT_RULES.ambushAtk,
    combo: true,
    value: 3.6,
    rule: `Its shot hits ${KIT_RULES.ambushAtk} harder while it is face-down.`,
  },
  cutthroat: {
    id: "cutthroat",
    faction: "quiet",
    name: "Cutthroat",
    short: "Cutthroat",
    cost: 3,
    // 2/2 in the first cut: in place of a Brawler it won 28%.
    atk: 3,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    stealth: true,
    damagedBonus: KIT_RULES.cutthroatAtk,
    combo: true,
    value: 3.8,
    rule: `Unseen, even when it fires. Hits a damaged mech ${KIT_RULES.cutthroatAtk} harder.`,
  },
  marksman: {
    id: "marksman",
    faction: "overwatch",
    name: "Marksman",
    short: "Marksman",
    cost: 3,
    atk: 2,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    seenAtk: KIT_RULES.seenAtk,
    combo: true,
    value: 3.6,
    rule: `Hits a revealed mech ${KIT_RULES.seenAtk} harder.`,
  },
  relay: {
    id: "relay",
    faction: "overwatch",
    name: "Relay",
    short: "Relay",
    cost: 2,
    // 1/4 in the first cut: with it, Overwatch's starter won 61%.
    atk: 0,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    landsFaceUp: true,
    boostsGun: true,
    combo: true,
    value: 2.6,
    rule: `Never fires; lands face-up. While one stands, your Walker's gun hits ${KIT_RULES.relayGun} harder.`,
  },
  medic: {
    id: "medic",
    faction: "neutral",
    name: "Field Medic",
    short: "Medic",
    cost: 2,
    atk: 1,
    hull: 3,
    pattern: LANE,
    ...PLAIN,
    deploy: "back",
    // Lands face-up: a mend from a face-down card (or none, when one was
    // due) would say what it is.
    landsFaceUp: true,
    mends: true,
    combo: true,
    value: 2.6,
    rule: `Back row, lands face-up. As your turn starts it mends the face-up mech in front of it by ${KIT_RULES.mend}.`,
  },
};

export const UNIT_IDS = Object.keys(UNITS) as UnitId[];

/**
 * What an order aims at:
 * - "enemyLane": one enemy lane (both its slots).
 * - "enemyMech": one revealed enemy mech (an EMP: that can still fire; a
 *   Turncoat: that is jammed).
 * - "ownMech": one of your mechs.
 * - "ownAnyMech": any mech of yours, ready or not (Getaway).
 * - "ownMechOrWalker": one of your mechs, or your Walker.
 * - "enemySlot": one enemy slot that isn't face-up (the Flare).
 * - "enemyAnySlot": any one enemy slot, seen or not (the Orbital Lance).
 * - "ownWalker": no aim either: your Walker does it (Rerun, Nitro, Reload,
 *   Resupply).
 * - "ownSide": no aim, your whole side at once (Hold the Line, All-In).
 */
export type OrderAim =
  | "enemyLane"
  | "enemyMech"
  | "ownMech"
  | "ownAnyMech"
  | "ownMechOrWalker"
  | "enemySlot"
  | "enemyAnySlot"
  | "ownWalker"
  | "ownSide";

export interface OrderDef {
  kind: "order";
  id: OrderId;
  name: string;
  /** Whose pool it is in, for deck building (0.14.0). */
  faction: CardFaction;
  short: string;
  cost: number;
  aim: OrderAim;
  /** Rough worth (the AI scores each play on its own). */
  value: number;
  /** One line for the card and the info panel. */
  rule: string;
  /** A few words for the small card face. */
  blurb: string;
  /** One of the Arsenal's unique cards, bought in its faction's tree. */
  arsenal: boolean;
  /** A combo card (0.38.0): see `UnitDef.combo`. */
  combo?: boolean;
  /** Its aim stays its player's secret (Rigged, Tripwire). */
  secret?: boolean;
}

/** The tunable numbers of the orders. */
export const ORDER_RULES = {
  scanDraw: 1,
  repairMech: 4,
  repairWalker: 3,
  overchargeAtk: 2,
  /**
   * 1 in the first cut (worth far less than a Brawler), 2 until 0.14.0.
   * 3 now, for 4 power: Brass's answer to a swarm of 3-hull Rattlers.
   */
  barrageDamage: 3,
  /** All-In: extra attack on every ready mech's next shot this turn. */
  allInAtk: 2,
  /** Orbital Lance: damage to one revealed mech. */
  orbitalDamage: 6,
} as const;

/**
 * Orders (0.9.0): one-shot tactics. Played from the hand for power at a
 * legal target, they resolve at once and go to the discard pile, face-up
 * for both sides.
 */
export const ORDERS: Record<OrderId, OrderDef> = {
  scan: {
    kind: "order",
    id: "scan",
    faction: "overwatch",
    name: "Scan",
    short: "Scan",
    // 1 until 0.13.0, and EMP 2: Shadow was the weakest doctrine (Ghost
    // Ops won about 33% against Kessra).
    cost: 0,
    aim: "enemyLane",
    value: 2,
    rule: `Shows every enemy mech in a lane, Stalkers too. Draw ${ORDER_RULES.scanDraw} card.`,
    blurb: "Show a lane, draw 1",
    arsenal: false,
  },
  emp: {
    kind: "order",
    id: "emp",
    faction: "quiet",
    name: "EMP",
    short: "EMP",
    cost: 1,
    aim: "enemyMech",
    value: 3,
    rule: "A revealed enemy mech can't fire, step or hit back till its next turn ends.",
    blurb: "Jam a revealed mech",
    arsenal: false,
  },
  fieldRepair: {
    kind: "order",
    id: "fieldRepair",
    faction: "neutral",
    name: "Field Repair",
    short: "Repair",
    cost: 2,
    aim: "ownMechOrWalker",
    value: 2.5,
    rule: `Up to ${ORDER_RULES.repairMech} hull back on a mech of yours, or ${ORDER_RULES.repairWalker} on your Walker.`,
    blurb: `+${ORDER_RULES.repairMech} mech or +${ORDER_RULES.repairWalker} Walker`,
    arsenal: false,
  },
  overcharge: {
    kind: "order",
    id: "overcharge",
    faction: "rattlers",
    name: "Overcharge",
    short: "Overch.",
    cost: 1,
    aim: "ownMech",
    value: 2,
    rule: `A ready mech of yours hits +${ORDER_RULES.overchargeAtk} harder on its next shot this turn.`,
    blurb: `+${ORDER_RULES.overchargeAtk} attack, one shot`,
    arsenal: false,
  },
  barrage: {
    kind: "order",
    id: "barrage",
    faction: "brass",
    name: "Barrage",
    short: "Barrage",
    cost: 4,
    aim: "enemyLane",
    value: 3.5,
    rule: `${ORDER_RULES.barrageDamage} damage to every enemy mech in a lane, hidden ones too.`,
    blurb: `${ORDER_RULES.barrageDamage} damage to a lane`,
    arsenal: false,
  },
  flare: {
    kind: "order",
    id: "flare",
    faction: "neutral",
    name: "Flare",
    short: "Flare",
    cost: 1,
    aim: "enemySlot",
    value: 1.5,
    rule: "Lights up one enemy slot: the card there, or a Stalker hiding in it.",
    blurb: "Show one slot",
    arsenal: false,
  },
  holdTheLine: {
    kind: "order",
    id: "holdTheLine",
    faction: "brass",
    name: "Hold the Line",
    short: "Hold",
    cost: 1,
    aim: "ownSide",
    value: 2,
    rule: "Each of your front-row mechs shrugs off the next hit before your next turn.",
    blurb: "Front row shrugs off a hit",
    arsenal: true,
  },
  allIn: {
    kind: "order",
    id: "allIn",
    faction: "rattlers",
    name: "All-In",
    short: "All-In",
    cost: 5,
    aim: "ownSide",
    value: 5,
    rule: `Every ready mech of yours hits +${ORDER_RULES.allInAtk} harder on its next shot this turn.`,
    blurb: `Every ready mech +${ORDER_RULES.allInAtk}`,
    arsenal: true,
  },
  blackout: {
    kind: "order",
    id: "blackout",
    faction: "quiet",
    name: "Blackout",
    short: "Blackout",
    cost: 5,
    aim: "enemyLane",
    value: 5,
    rule: "Every enemy mech in a lane, hidden ones too, can't fire, step or hit back till its next turn ends.",
    blurb: "Jam a whole lane",
    arsenal: true,
  },
  orbitalLance: {
    kind: "order",
    id: "orbitalLance",
    faction: "overwatch",
    name: "Orbital Lance",
    short: "Lance",
    cost: 6,
    aim: "enemyAnySlot",
    value: 6,
    rule: `${ORDER_RULES.orbitalDamage} damage to whatever stands in one enemy slot, seen or not.`,
    blurb: `${ORDER_RULES.orbitalDamage} damage, one slot`,
    arsenal: true,
  },
  getaway: {
    kind: "order",
    id: "getaway",
    faction: "rattlers",
    name: "Getaway",
    short: "Getaway",
    cost: 1,
    aim: "ownAnyMech",
    value: 2,
    rule: "Returns one of your mechs to your hand, repaired.",
    blurb: "A mech back to hand",
    arsenal: false,
    combo: true,
  },
  rangingShot: {
    kind: "order",
    id: "rangingShot",
    faction: "brass",
    name: "Ranging Shot",
    short: "Ranging",
    cost: 1,
    aim: "enemyMech",
    value: 2,
    rule: `Your next hit on a revealed enemy mech does ${COMBO_RULES.markDamage} more.`,
    blurb: `Next hit on it +${COMBO_RULES.markDamage}`,
    arsenal: false,
    combo: true,
  },
  rigged: {
    kind: "order",
    id: "rigged",
    faction: "quiet",
    name: "Rigged",
    short: "Rigged",
    cost: 1,
    aim: "ownAnyMech",
    value: 2.2,
    rule: `Secret. What destroys this mech of yours takes ${COMBO_RULES.rigDamage}.`,
    blurb: `Secret: it blows for ${COMBO_RULES.rigDamage}`,
    arsenal: false,
    combo: true,
    secret: true,
  },
  turncoat: {
    kind: "order",
    id: "turncoat",
    faction: "quiet",
    name: "Turncoat",
    short: "Turncoat",
    cost: 2,
    aim: "enemyMech",
    value: 3,
    rule: "A jammed enemy fires on its lane-mate, or its own Walker.",
    blurb: "A jammed mech fires on its own",
    arsenal: false,
    combo: true,
  },
  tripwire: {
    kind: "order",
    id: "tripwire",
    faction: "overwatch",
    name: "Tripwire",
    short: "Tripwire",
    cost: 1,
    aim: "enemyLane",
    value: 2,
    rule: `Secret. The next enemy to fire from a lane takes ${COMBO_RULES.wireDamage} first.`,
    blurb: `Secret: next to fire takes ${COMBO_RULES.wireDamage}`,
    arsenal: false,
    combo: true,
    secret: true,
  },
  rerun: {
    kind: "order",
    id: "rerun",
    faction: "overwatch",
    name: "Rerun",
    short: "Rerun",
    cost: 1,
    aim: "ownWalker",
    value: 2,
    rule: "Puts the last order you played back in your hand.",
    blurb: "Your last order, again",
    arsenal: false,
    combo: true,
  },
  // The field kit's orders (0.92.0).
  entrench: {
    kind: "order",
    id: "entrench",
    faction: "brass",
    name: "Entrench",
    short: "Entrench",
    // 2 in the first cut: in place of a Field Repair it won 35%.
    cost: 1,
    aim: "ownAnyMech",
    value: 2.4,
    rule: `A mech of yours shows itself and gets +${KIT_RULES.entrenchHull} hull, for good.`,
    blurb: `+${KIT_RULES.entrenchHull} hull for good`,
    arsenal: false,
    combo: true,
  },
  counterfire: {
    kind: "order",
    id: "counterfire",
    faction: "brass",
    name: "Counterfire",
    short: "Counter",
    cost: 2,
    aim: "enemyMech",
    value: 3,
    rule: "Hits a revealed enemy mech for its own attack.",
    blurb: "Hit it for its own attack",
    arsenal: false,
    combo: true,
  },
  nitro: {
    kind: "order",
    id: "nitro",
    faction: "rattlers",
    name: "Nitro",
    short: "Nitro",
    cost: 0,
    aim: "ownWalker",
    value: 1.6,
    rule: `+${KIT_RULES.nitroPower} power this turn. Your Walker takes ${KIT_RULES.nitroHull}.`,
    blurb: `+${KIT_RULES.nitroPower} power, ${KIT_RULES.nitroHull} to your Walker`,
    arsenal: false,
    combo: true,
  },
  smoke: {
    kind: "order",
    id: "smoke",
    faction: "quiet",
    name: "Smoke",
    short: "Smoke",
    // 1 in the first cut: a Quiet starter with two won 65%.
    cost: 2,
    aim: "ownAnyMech",
    value: 2,
    rule: "A face-up mech of yours goes unseen till your next turn, or till it fires.",
    blurb: "Hide a face-up mech",
    arsenal: false,
    combo: true,
  },
  reload: {
    kind: "order",
    id: "reload",
    faction: "overwatch",
    name: "Reload",
    short: "Reload",
    cost: 1,
    aim: "ownWalker",
    value: 2,
    rule: "Your Walker's gun may fire again this turn.",
    blurb: "Fire the gun again",
    arsenal: false,
    combo: true,
  },
  resupply: {
    kind: "order",
    id: "resupply",
    faction: "neutral",
    name: "Resupply",
    short: "Resupply",
    cost: 3,
    aim: "ownWalker",
    value: 2,
    rule: `Draw ${KIT_RULES.resupplyDraw} cards.`,
    blurb: `Draw ${KIT_RULES.resupplyDraw}`,
    arsenal: false,
    combo: true,
  },
};

/**
 * The field kit (0.92.0): like the combo cards, open to every deck of its
 * faction and in no starter, preset or filler.
 */
export const FIELD_KIT: readonly CardId[] = [
  "bastion",
  "entrench",
  "counterfire",
  "berserker",
  "hotrod",
  "nitro",
  "ambusher",
  "cutthroat",
  "smoke",
  "marksman",
  "relay",
  "reload",
  "medic",
  "resupply",
];

export const ORDER_IDS = Object.keys(ORDERS) as OrderId[];

/** Every card there is: mechs, then orders. */
export const CARD_IDS: readonly CardId[] = [...UNIT_IDS, ...ORDER_IDS];

export function isOrder(id: CardId): id is OrderId {
  return Object.prototype.hasOwnProperty.call(ORDERS, id);
}

export function isUnit(id: CardId): id is UnitId {
  return Object.prototype.hasOwnProperty.call(UNITS, id);
}

/** A card's definition, mech or order. */
export function cardDef(id: CardId): UnitDef | OrderDef {
  return isOrder(id) ? ORDERS[id] : UNITS[id];
}

/**
 * What a deck must be: exactly `size` cards (20 since 0.47.0), at most `maxCopies` of any
 * one card (0.12.0), all from one faction's pool or Neutral (0.14.0).
 */
export const DECK_RULES = {
  size: 20,
  maxCopies: 2,
} as const;

/** Where a card belongs: a faction's pool, or Neutral. */
export function factionOf(id: CardId): CardFaction {
  return cardDef(id).faction;
}

/** May a deck of `faction` hold this card? Its own cards and Neutral ones. */
export function isInPool(id: CardId, faction: FactionId | null): boolean {
  const own = factionOf(id);
  return own === "neutral" || faction === null || own === faction;
}

/** A faction's whole pool, Neutral cards included, mechs then orders. */
export function poolOf(faction: FactionId): CardId[] {
  return CARD_IDS.filter((id) => isInPool(id, faction));
}

/** Is a card one of the Arsenal's unique ones (bought in a faction tree)? */
export function isArsenal(id: CardId): boolean {
  return cardDef(id).arsenal;
}

/** Is a card one of the combo cards (0.38.0)? */
export function isCombo(id: CardId): boolean {
  return cardDef(id).combo === true;
}

/**
 * Each faction's two unique cards (0.22.0), in the order its tree sells
 * them: the first needs Sergeant, the second Captain.
 */
export const ARSENAL: Readonly<Record<FactionId, readonly [CardId, CardId]>> = {
  brass: ["holdTheLine", "cathedral"],
  rattlers: ["wrecker", "allIn"],
  quiet: ["wraith", "blackout"],
  overwatch: ["hunterKiller", "orbitalLance"],
};

/** What a card costs to play. */
export function costOf(id: CardId): number {
  return cardDef(id).cost;
}

/** Rough worth of a card for the AI's trades. */
export function valueOf(id: CardId): number {
  return cardDef(id).value;
}

/** The tunable numbers of a battle. */
export const RULES = {
  walkerHull: 16,
  startPower: 2,
  maxPower: 6,
  /**
   * A full hand (0.47.0): a side draws up to this many as its turn starts
   * (at least one card, up to `handMax`), and opens with as many. An empty deck is the used cards, shuffled.
   */
  openingHand: 4,
  /** Extra opening cards for the side going second (it skips turn one's draw). */
  secondSideExtra: 1,
  /**
   * Extra power on the second side's first turn. 2 since 0.47.0: with full
   * hands and 1 extra, the side going first won 56–59% of even games; with
   * 2 it wins 49–54%.
   */
  secondSidePower: 2,
  handMax: 6,
  gunDamage: 1,
} as const;

export const SLOTS: readonly SlotIndex[] = [0, 1, 2, 3, 4, 5];
export const LANES: readonly Lane[] = [0, 1, 2];

export function laneOf(slot: SlotIndex): Lane {
  return (slot % 3) as Lane;
}

export function isFront(slot: SlotIndex): boolean {
  return slot < 3;
}

export function frontOf(lane: Lane): SlotIndex {
  return lane as SlotIndex;
}

export function backOf(lane: Lane): SlotIndex {
  return (lane + 3) as SlotIndex;
}

/**
 * Anything that knows which slots are taken (a real or a redacted board).
 * A slot is face-up when its object says `revealed: true` (a redacted
 * face-down card has no `revealed` at all).
 */
export type Occupancy = readonly (object | null)[];

function isFaceUp(seen: object | null): boolean {
  return (
    seen !== null &&
    "revealed" in seen &&
    (seen as { revealed: unknown }).revealed === true
  );
}

/** A face-up Cathedral (or anything that guards the lanes beside it). */
function guardsNear(seen: object | null): boolean {
  if (!isFaceUp(seen) || !("unit" in (seen as object))) return false;
  const unit = (seen as { unit: unknown }).unit;
  return (
    typeof unit === "string" &&
    Object.prototype.hasOwnProperty.call(UNITS, unit) &&
    UNITS[unit as UnitId].guardsNear
  );
}

/**
 * Is the back slot of `lane` guarded on `board`? By a mech in front of
 * it, or by a Cathedral in the front row of its lane or the lanes beside
 * it (0.22.0). A Cathedral always stands face-up, so this is public.
 */
export function isBackGuarded(board: Occupancy, lane: Lane): boolean {
  if (board[frontOf(lane)]) return true;
  return LANES.some(
    (l) => Math.abs(l - lane) <= 1 && guardsNear(board[frontOf(l)])
  );
}

function lanesFor(pattern: Pattern, lane: Lane): readonly Lane[] {
  return pattern.lanes === "own" ? [lane] : LANES;
}

/**
 * Enemy slots a mech with `pattern` standing in `lane` can hit right now.
 * Depends only on which enemy slots are filled (and, for drones, which are
 * face-up), never on what fills them.
 */
export function reachableSlots(
  pattern: Pattern | null,
  lane: Lane,
  enemy: Occupancy
): SlotIndex[] {
  if (!pattern) return [];
  const canSee = (slot: SlotIndex) =>
    !!enemy[slot] && (!pattern.revealedOnly || isFaceUp(enemy[slot]));
  const out: SlotIndex[] = [];
  for (const l of lanesFor(pattern, lane)) {
    const front = frontOf(l);
    const back = backOf(l);
    if (canSee(front)) out.push(front);
    if (pattern.frontOnly) continue;
    if (canSee(back) && (pattern.ignoresGuard || !isBackGuarded(enemy, l))) {
      out.push(back);
    }
  }
  return out;
}

/**
 * May bombard the enemy Walker: its own lane holds no enemy mech at all.
 * Own lane for every unit, Artillery included (its reach is for mechs); a
 * Drone Bay never does.
 */
export function canBombard(
  pattern: Pattern | null,
  lane: Lane,
  enemy: Occupancy
): boolean {
  if (!pattern?.bombards) return false;
  return !enemy[frontOf(lane)] && !enemy[backOf(lane)];
}

/** May a unit be deployed into `slot` (if it is empty)? */
export function canDeployAt(unit: UnitId, slot: SlotIndex): boolean {
  const deploy = UNITS[unit].deploy;
  return deploy === "any" || (deploy === "front") === isFront(slot);
}

/**
 * The slots next to `slot` on the same side: left and right in its row,
 * and the other row of its lane. Never diagonal.
 */
export function neighbours(slot: SlotIndex): SlotIndex[] {
  const lane = laneOf(slot);
  const row = isFront(slot) ? 0 : 3;
  const out: SlotIndex[] = [];
  if (lane > 0) out.push((row + lane - 1) as SlotIndex);
  if (lane < 2) out.push((row + lane + 1) as SlotIndex);
  out.push(isFront(slot) ? backOf(lane) : frontOf(lane));
  return out;
}

/**
 * Where a mech with Legs (a Strider) at `from` may step on its own `board`: an empty
 * neighbouring slot it could also be deployed in (a Drone Bay keeps to the
 * back row).
 */
export function moveSlots(
  unit: UnitId,
  from: SlotIndex,
  board: Occupancy
): SlotIndex[] {
  return neighbours(from).filter((to) => !board[to] && canDeployAt(unit, to));
}

/**
 * Can a mech of this unit ever be a face-down card? Not a Stalker, a
 * Shade or a Wraith (unseen, or revealed), nor a Cathedral (always
 * face-up).
 */
export function canBeFaceDown(id: UnitId): boolean {
  return !UNITS[id].stealth && !UNITS[id].landsFaceUp;
}

/**
 * What a face-down card with this cost could be, from its side's faction
 * (public) when known: never a card that can't be face-down. Never empty
 * when any card could: a battle begun before factions may hold any card.
 */
export function unitsCosting(
  cost: number,
  faction: FactionId | null = null
): UnitId[] {
  const all = UNIT_IDS.filter(
    (id) => UNITS[id].cost === cost && canBeFaceDown(id)
  );
  const own = all.filter((id) => isInPool(id, faction));
  return own.length > 0 ? own : all;
}

export type GlyphCell = "hit" | "maybe" | "seen" | "none";

/**
 * The 3x2 pattern glyph: which enemy cells a unit in `lane` aims at, front
 * row first. "maybe": only when that lane's front is empty; "seen": only a
 * revealed mech there.
 */
export function glyphCells(pattern: Pattern | null, lane: Lane): GlyphCell[] {
  const cells: GlyphCell[] = ["none", "none", "none", "none", "none", "none"];
  if (!pattern) return cells;
  const hit: GlyphCell = pattern.revealedOnly ? "seen" : "hit";
  for (const l of lanesFor(pattern, lane)) {
    cells[l] = hit;
    if (pattern.frontOnly) continue;
    cells[l + 3] = pattern.ignoresGuard ? hit : "maybe";
  }
  return cells;
}

export function emptyBoard(): Board {
  return [null, null, null, null, null, null];
}
