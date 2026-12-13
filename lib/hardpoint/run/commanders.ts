import type { CardSpec, UnitId } from "../battle/types";

/** A computer commander: one per battle of the run, the last is the boss. */
export interface Commander {
  name: string;
  /** A few words under the name on the ladder. */
  title: string;
  /** What they say before the fight. */
  taunt: string;
  /** The mech drawn on their ladder node. */
  signature: UnitId;
  walker: number;
  deck: readonly CardSpec[];
  isBoss: boolean;
}

/** `count` copies of a unit, optionally upgraded. */
function cards(
  count: number,
  unit: UnitId,
  guns = 0,
  plating = 0,
  legs = 0
): CardSpec[] {
  return Array.from({ length: count }, () => ({ unit, guns, plating, legs }));
}

/**
 * The six commanders, in order. Decks get heavier (Brawlers, then Lancers,
 * then Artillery), the middle three each bring a signature mech (Okoro's
 * unseen Stalkers, Harrow's Spotters, Varga's Drone Bay), from Harrow on
 * a few cards have Legs (0.7.0), and the boss brings upgraded cards and a
 * 28-hull Walker.
 * Tuned with the run sim (lib/hardpoint/run/__tests__/sim.test.ts): an AI
 * player wins about 20% of runs and most reach battle 3. Even a Scout
 * swarm beats the AI player now and then, so the early commanders
 * are deliberately light.
 */
export const COMMANDERS: readonly Commander[] = [
  {
    name: "Sergeant Brix",
    title: "Scrapyard patrol",
    taunt: "Bolts and bad luck. Let's go.",
    signature: "scout",
    walker: 10,
    deck: [...cards(7, "scout"), ...cards(4, "decoy"), ...cards(1, "brawler")],
    isBoss: false,
  },
  {
    name: "Captain Okoro",
    title: "Smoke and mirrors",
    taunt: "Half my mechs aren't real. The rest you'll never see.",
    signature: "stalker",
    walker: 12,
    deck: [
      ...cards(5, "scout"),
      ...cards(4, "decoy"),
      ...cards(1, "brawler"),
      ...cards(2, "stalker"),
    ],
    isBoss: false,
  },
  {
    name: "Major Rook",
    title: "The iron line",
    taunt: "Nothing gets past my front row.",
    signature: "brawler",
    walker: 14,
    deck: [
      ...cards(6, "scout"),
      ...cards(3, "decoy"),
      ...cards(2, "brawler"),
      ...cards(1, "lancer"),
    ],
    isBoss: false,
  },
  {
    name: "Colonel Harrow",
    title: "Spot and strike",
    taunt: "My Spotters find it. My Lancers finish it.",
    signature: "spotter",
    walker: 14,
    deck: [
      ...cards(4, "scout"),
      ...cards(2, "decoy"),
      ...cards(1, "brawler"),
      ...cards(1, "brawler", 0, 0, 1),
      ...cards(2, "spotter"),
      ...cards(1, "lancer"),
      ...cards(1, "lancer", 1, 0),
    ],
    isBoss: false,
  },
  {
    name: "General Varga",
    title: "Guns and drones",
    taunt: "Show yourself once. My drones will do the rest.",
    signature: "dronebay",
    walker: 14,
    deck: [
      ...cards(5, "scout"),
      ...cards(2, "decoy"),
      ...cards(1, "brawler"),
      ...cards(1, "brawler", 0, 0, 1),
      ...cards(1, "lancer"),
      ...cards(1, "dronebay"),
      ...cards(1, "artillery", 1, 0),
    ],
    isBoss: false,
  },
  {
    name: "Warlord Kessra",
    title: "The last fortress",
    taunt: "Six battles to reach me. One to lose it all.",
    signature: "brawler",
    walker: 28,
    deck: [
      ...cards(4, "scout"),
      ...cards(1, "scout", 1, 0),
      ...cards(3, "decoy"),
      ...cards(2, "brawler"),
      ...cards(1, "brawler", 0, 1, 1),
      ...cards(1, "lancer", 1, 0),
      ...cards(1, "artillery"),
    ],
    isBoss: true,
  },
];
