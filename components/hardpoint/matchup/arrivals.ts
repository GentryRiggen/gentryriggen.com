import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { SoundName } from "../audio/sound";
import { deal, loadSeen, nextSeen, saveSeen } from "../cinema/deal";

/**
 * How each Walker turns up at the matchup. Since 0.71.0 the Walkers are
 * painted, and each arrives as its two pictures (dark and lit) and a few
 * CSS effects: the `hp-arr` block in globals.css. The two sides never come
 * in the same way, and none comes round again until you have seen them all.
 * `seam` replaced `ignite` (and its expanding oval) in 0.75.3: a saved
 * "seen" list simply drops the old id.
 */

/** The painted ways in (they replaced the pilot's rope). */
export type PaintedId = "slam" | "seam" | "haze" | "scan" | "stride";

export const ARRIVALS: readonly PaintedId[] = [
  "slam",
  "seam",
  "haze",
  "scan",
  "stride",
];

/** What suits each faction, first choice first. */
const BY_FACTION: Readonly<Record<FactionId, readonly PaintedId[]>> = {
  brass: ["stride", "seam", "slam"],
  rattlers: ["slam", "stride", "seam"],
  quiet: ["haze", "seam", "scan"],
  overwatch: ["scan", "slam", "seam"],
};

/** A Warlord makes an entrance: never a quiet one. */
const FOR_A_BOSS: readonly PaintedId[] = ["slam", "stride", "seam"];

export interface Arrivals {
  theirs: PaintedId;
  yours: PaintedId;
}

interface Match {
  theirs: FactionId;
  yours: FactionId;
  isBoss: boolean;
  seed: number;
}

/** Test hooks: both sides' next way in, whoever they are. */
let forced: Arrivals | null = null;
export const forceEntries = (next: Arrivals | null): void => {
  forced = next;
};

export function pickArrivals(
  { theirs, yours, isBoss, seed }: Match,
  seen: readonly PaintedId[]
): Arrivals {
  if (forced) return forced;
  const first = deal(
    {
      all: ARRIVALS,
      from: isBoss ? FOR_A_BOSS : ARRIVALS,
      fits: BY_FACTION[theirs],
      seed,
    },
    seen
  );
  const second = deal(
    {
      all: ARRIVALS,
      from: ARRIVALS.filter((id) => id !== first),
      fits: BY_FACTION[yours],
      seed: Math.floor(seed / 7) + 1,
    },
    nextSeen(ARRIVALS, seen, first)
  );
  return { theirs: first, yours: second };
}

const KEY = "hardpoint:arrivals";

export function dealArrivals(match: Omit<Match, "seed">): Arrivals {
  const seed = Math.floor(Math.random() * 1e6);
  return pickArrivals({ ...match, seed }, loadSeen(KEY, ARRIVALS));
}

/** They are on: don't show these again for a while. */
export function rememberArrivals({ theirs, yours }: Arrivals): void {
  const seen = loadSeen(KEY, ARRIVALS);
  saveSeen(KEY, nextSeen(ARRIVALS, nextSeen(ARRIVALS, seen, theirs), yours));
}

/** When each side's pilot is aboard, in seconds (`--hp-wake` too). */
export const WAKES_AT = { theirs: 1.84, yours: 2.2 } as const;

export interface Cue {
  /** Seconds from when boarding starts. */
  at: number;
  sound: SoundName;
  weight?: number;
}

/**
 * What each arrival sounds like, given the moment its lights come on
 * (`--hp-wake`, WAKES_AT). Matches the keyframes' beats.
 */
export function cuesOf(arrival: PaintedId, wake: number): Cue[] {
  switch (arrival) {
    case "slam":
      return [
        { at: wake - 0.94, sound: "stomp", weight: 3 },
        { at: wake, sound: "powerUp" },
      ];
    case "seam":
      return [
        { at: wake - 0.9, sound: "blip" },
        { at: wake, sound: "powerUp" },
      ];
    case "haze":
      // The Quiet make no noise about it.
      return [{ at: wake - 1.4, sound: "fade" }];
    case "scan":
      return [
        { at: wake - 1.6, sound: "scan" },
        { at: wake, sound: "powerUp" },
      ];
    case "stride":
      return [
        { at: wake - 1.3, sound: "stomp", weight: 2 },
        { at: wake - 0.65, sound: "stomp", weight: 3 },
        { at: wake, sound: "powerUp" },
      ];
  }
}
