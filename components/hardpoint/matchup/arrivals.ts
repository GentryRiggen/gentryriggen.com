import type { FactionId } from "@/lib/hardpoint/battle/types";
import { deal, loadSeen, nextSeen, saveSeen } from "../cinema/deal";
import type { ArrivalId } from "../cinema/arrivals/scenes";

/**
 * How each Walker turns up at the matchup (0.54.0). "rope" is the first
 * one there was: its pilot runs in and climbs aboard. The two sides never
 * come in the same way, and none comes round again until you have seen them
 * all.
 */

export type EntryId = ArrivalId | "rope";

export const ENTRIES: readonly EntryId[] = [
  "rope",
  "drop",
  "march",
  "burst",
  "crane",
  "crate",
  "jets",
  "lift",
  "eyes",
  "dust",
  "parts",
];

/** What suits each faction, first choice first. */
const BY_FACTION: Readonly<Record<FactionId, readonly EntryId[]>> = {
  brass: ["crate", "march", "crane"],
  rattlers: ["jets", "burst", "drop"],
  quiet: ["dust", "eyes", "rope"],
  overwatch: ["lift", "drop", "parts"],
};

/** A Warlord makes an entrance: nobody delivers one. */
const FOR_A_BOSS: readonly EntryId[] = [
  "burst",
  "drop",
  "eyes",
  "march",
  "jets",
];

export interface Entries {
  theirs: EntryId;
  yours: EntryId;
}

interface Match {
  theirs: FactionId;
  yours: FactionId;
  isBoss: boolean;
  seed: number;
}

/** Test hooks: both sides' next way in, whoever they are. */
let forced: Entries | null = null;
export const forceEntries = (next: Entries | null): void => {
  forced = next;
};

export function pickEntries(
  { theirs, yours, isBoss, seed }: Match,
  seen: readonly EntryId[]
): Entries {
  if (forced) return forced;
  const first = deal(
    {
      all: ENTRIES,
      from: isBoss ? FOR_A_BOSS : ENTRIES,
      fits: BY_FACTION[theirs],
      seed,
    },
    seen
  );
  const second = deal(
    {
      all: ENTRIES,
      from: ENTRIES.filter((id) => id !== first),
      fits: BY_FACTION[yours],
      seed: Math.floor(seed / 7) + 1,
    },
    nextSeen(ENTRIES, seen, first)
  );
  return { theirs: first, yours: second };
}

const KEY = "hardpoint:entries";

export function dealEntries(match: Omit<Match, "seed">): Entries {
  const seed = Math.floor(Math.random() * 1e6);
  return pickEntries({ ...match, seed }, loadSeen(KEY, ENTRIES));
}

/** They are on: don't show these again for a while. */
export function rememberEntries({ theirs, yours }: Entries): void {
  const seen = loadSeen(KEY, ENTRIES);
  saveSeen(KEY, nextSeen(ENTRIES, nextSeen(ENTRIES, seen, theirs), yours));
}
