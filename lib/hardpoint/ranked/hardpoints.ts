/**
 * The hardpoints (0.78.0): the ground each rank of a ladder stands for, so
 * the climb is a run of places, not just badges. One place per rank, the
 * same country whichever faction you climb with, and a one-line reason per
 * faction, because each wants the same well for its own ends (the world
 * bible, docs/superpowers/specs/2026-12-17-hardpoint-world-design.md).
 *
 * Nothing here is stored: a hardpoint is held while your rank on that
 * ladder is at or above it (`hardpointState`), so promotion takes one, a
 * demotion or a season's end gives it up, and the best rank you reached
 * remembers what you held before. Recruit's is the farm, yours from the
 * start; the next rank's is the one you are taking. Words only: never a
 * new rule, currency or reward.
 */

import type { FactionId } from "../battle/types";
import { type RankedState, TOP_RANK, clampRank } from "./ranks";

export interface Hardpoint {
  /** Stable, for tests and test ids. */
  id: string;
  /** Short enough for a path node at 375px. */
  name: string;
  /** Why the faction you climb with wants it: one line, no exposition. */
  reasons: Readonly<Record<FactionId, string>>;
}

/** The same reason for every faction (the farm is nobody's but yours). */
function shared(reason: string): Readonly<Record<FactionId, string>> {
  return { brass: reason, rattlers: reason, quiet: reason, overwatch: reason };
}

/** Each rank's hardpoint, Recruit first: `HARDPOINTS[rank]`. */
export const HARDPOINTS: readonly Hardpoint[] = [
  {
    id: "farm",
    name: "The salt farm",
    reasons: shared("Where your Walker came up. Nobody else knows."),
  },
  {
    id: "well",
    name: "Millbrook Well",
    reasons: {
      brass: "The only clean water on the plain. Someone must ration it.",
      rattlers: "Clean water, and nobody charging for it. Keep it that way.",
      quiet: "Clean water a cellar can reach without being seen.",
      overwatch: "Everyone on the plain drinks here. Every face, once a day.",
    },
  },
  {
    id: "grain",
    name: "Harl grain store",
    reasons: {
      brass: "Winter grain for six villages. The Legion kept it once.",
      rattlers: "Winter grain for six villages. Shared out, not sold.",
      quiet: "Food for the cellars, all winter, no questions.",
      overwatch: "Whoever feeds the plain hears everything on it.",
    },
  },
  {
    id: "bridge",
    name: "Narrows Bridge",
    reasons: {
      brass: "The one crossing the convoys can use. Hold it, hold the river.",
      rattlers: "Every convoy crosses here, and every convoy carries parts.",
      quiet: "The only bridge into the dead city. Close it, stay unseen.",
      overwatch: "Count the convoys on it and you know who is moving.",
    },
  },
  {
    id: "relay",
    name: "Ridge relay",
    reasons: {
      brass: "The mast that lets the fields talk. Orders need a line.",
      rattlers: "Strip crews call for help on it. Nobody answered before.",
      quiet: "The mast that lets the fields talk. Cut it, and they lose us.",
      overwatch: "The mast that lets the fields talk. We should be listening.",
    },
  },
  {
    id: "pumphouse",
    name: "Tessel pumphouse",
    reasons: {
      brass: "Water for a whole city. Order starts at the tap.",
      rattlers: "Water for a city. The old men want to meter it.",
      quiet: "Water for the old and the sick in the dead city.",
      overwatch: "A city's water is a city's habits, logged by the hour.",
    },
  },
  {
    id: "junction",
    name: "Cold Junction",
    reasons: {
      brass: "The last working railhead. Guns move by rail.",
      rattlers: "The last working track. Anything on wheels is ours.",
      quiet: "Trains at night, and somewhere to send the frightened.",
      overwatch: "The last working railhead. Every cargo has a manifest.",
    },
  },
  {
    id: "dam",
    name: "Greywater Dam",
    reasons: {
      brass: "Power for three valleys. The lights come back, by order.",
      rattlers: "Power for three valleys, and plenty of it to share.",
      quiet: "Three valleys' power. Ours to switch off when we need dark.",
      overwatch: "It powers every mast east of the river.",
    },
  },
  {
    id: "pass",
    name: "Corran Pass",
    reasons: {
      brass: "The only road through the mountains. The Legion's last line.",
      rattlers: "The only road through the mountains. Nobody boxes us in.",
      quiet: "The road to the mountain villages. Nobody went for them.",
      overwatch: "The high ground. Three countries in sight from the top.",
    },
  },
  {
    id: "hall",
    name: "The Compact Hall",
    reasons: {
      brass: "Where the ledger is kept. Whoever holds it writes the rules.",
      rattlers: "Where the ledger is kept. Time our name went in it.",
      quiet: "Where the ledger is kept. Take it, and they stop counting us.",
      overwatch: "Where the ledger is kept. The one record we don't have.",
    },
  },
];

/** Rank `rank`'s hardpoint. */
export function hardpointAt(rank: number): Hardpoint {
  return HARDPOINTS[clampRank(rank)];
}

/** Why `faction` wants rank `rank`'s hardpoint. */
export function reasonFor(rank: number, faction: FactionId): string {
  return hardpointAt(rank).reasons[faction];
}

/**
 * Where a hardpoint stands for a ladder: held (your rank reaches it),
 * taking (the next one), lost (held once, given up since: a season's end
 * or a demotion) or ahead.
 */
export type HardpointState = "held" | "taking" | "lost" | "ahead";

export function hardpointState(
  rank: number,
  ladder: Pick<RankedState, "rank" | "bestRank">
): HardpointState {
  if (rank <= ladder.rank) return "held";
  if (rank === ladder.rank + 1) return "taking";
  return rank <= ladder.bestRank ? "lost" : "ahead";
}

/** The rank whose hardpoint the next promotion takes (null at the top). */
export function takingRank(ladder: Pick<RankedState, "rank">): number | null {
  return ladder.rank >= TOP_RANK ? null : ladder.rank + 1;
}

/** How many of the ladder's hardpoints are held now. */
export function heldCount(ladder: Pick<RankedState, "rank">): number {
  return clampRank(ladder.rank) + 1;
}

/** The name of the hardpoint the ladder is taking (null at the top). */
export function takingName(ladder: Pick<RankedState, "rank">): string | null {
  const next = takingRank(ladder);
  return next === null ? null : hardpointAt(next).name;
}
