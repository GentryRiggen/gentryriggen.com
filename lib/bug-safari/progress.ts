/** What the player has, and what it opens. Pure: no storage, no clock. */
import {
  ALL_BUGS,
  BUGS,
  PLACE_IDS,
  PLACES,
  type BugId,
  type PlaceId,
} from "./bugs";
import type { HelpId } from "./helps";
import type { RareId } from "./rare";
import { TRICK_IDS, TRICKS, type TrickId } from "./tricks";

export interface Progress {
  /** The explorer's name, "" if they skipped it. Stays on this device. */
  name: string;
  /** Times each bug was met. */
  met: Partial<Record<BugId, number>>;
  /** Times each rescue was done. */
  helped: Partial<Record<HelpId, number>>;
  /** Babies raised, of any kind. */
  raised: number;
  /** Bugs caught with each trick. */
  tricked: Partial<Record<TrickId, number>>;
  /** Times each rare colour was met. */
  rare: Partial<Record<RareId, number>>;
  /** Places whose opening has been celebrated. */
  seenPlaces: PlaceId[];
}

export function newProgress(): Progress {
  return {
    name: "",
    met: {},
    helped: {},
    raised: 0,
    tricked: {},
    rare: {},
    seenPlaces: ["meadow"],
  };
}

/** Meetings that still teach something new. */
export const MAX_STARS = 3;

export function starsOf(p: Progress, id: BugId): number {
  return Math.min(MAX_STARS, p.met[id] ?? 0);
}

export function kindsMet(p: Progress): number {
  return ALL_BUGS.filter((bug) => (p.met[bug.id] ?? 0) > 0).length;
}

export function helpsDone(p: Progress): number {
  return Object.values(p.helped).reduce((sum, n) => sum + (n ?? 0), 0);
}

export function isOpen(p: Progress, place: PlaceId): boolean {
  return kindsMet(p) >= PLACES[place].opensAt;
}

/** A place that has opened and not been shown off yet. */
export function newPlace(p: Progress): PlaceId | null {
  return (
    PLACE_IDS.find((id) => isOpen(p, id) && !p.seenPlaces.includes(id)) ?? null
  );
}

export function isTrickOpen(p: Progress, trick: TrickId): boolean {
  return kindsMet(p) >= TRICKS[trick].opensAt;
}

/** Tricks that are open and haven't caught anybody yet. */
export function untriedTricks(p: Progress): TrickId[] {
  return TRICK_IDS.filter((id) => isTrickOpen(p, id) && !p.tricked[id]);
}

export interface Rank {
  at: number;
  name: string;
}

const EVERY_RANK: readonly Rank[] = [
  { at: 0, name: "New Explorer" },
  { at: 1, name: "Bug Spotter" },
  { at: 5, name: "Bug Scout" },
  { at: 10, name: "Bug Friend" },
  { at: 15, name: "Bug Ranger" },
  { at: 20, name: "Bug Expert" },
  { at: 26, name: "Bug Professor" },
  { at: 30, name: "Bug Champion" },
  { at: 38, name: "Bug Detective" },
  { at: 46, name: "Bug Wizard" },
  { at: 54, name: "Bug Legend" },
  { at: 62, name: "Bug Superhero" },
  { at: 68, name: "Ruler of All the Bugs" },
];

/** Never one that needs more bugs than there are. */
export const RANKS = EVERY_RANK.filter((rank) => rank.at <= ALL_BUGS.length);

export function rankFor(kinds: number): Rank {
  let best = RANKS[0];
  for (const rank of RANKS) if (kinds >= rank.at) best = rank;
  return best;
}

export function nextRank(kinds: number): Rank | null {
  return RANKS.find((rank) => rank.at > kinds) ?? null;
}

export interface Meeting {
  progress: Progress;
  isNew: boolean;
  /** The secret this meeting opened (0, 1 or 2), or null when all are known. */
  secret: number | null;
  /** The rank just reached, if any. */
  rank: Rank | null;
  /** The place just opened, if any. */
  place: PlaceId | null;
}

/** Meets a bug once more. */
export function meet(p: Progress, id: BugId): Meeting {
  const before = p.met[id] ?? 0;
  const kinds = kindsMet(p);
  const progress = { ...p, met: { ...p.met, [id]: before + 1 } };
  const after = kindsMet(progress);
  const rank = rankFor(after);
  return {
    progress,
    isNew: before === 0,
    secret: before < BUGS[id].secrets.length ? before : null,
    rank: rank.at > rankFor(kinds).at ? rank : null,
    place: after > kinds ? newPlace(progress) : null,
  };
}

/** The two best halves of two copies (another tab's save): nothing is lost. */
export function joinProgress(a: Progress, b: Progress): Progress {
  const most = <K extends string>(
    x: Partial<Record<K, number>>,
    y: Partial<Record<K, number>>
  ) => {
    const out: Partial<Record<K, number>> = { ...x };
    for (const key of Object.keys(y) as K[]) {
      out[key] = Math.max(out[key] ?? 0, y[key] ?? 0);
    }
    return out;
  };
  return {
    name: a.name || b.name,
    met: most(a.met, b.met),
    helped: most(a.helped, b.helped),
    raised: Math.max(a.raised, b.raised),
    tricked: most(a.tricked, b.tricked),
    rare: most(a.rare, b.rare),
    seenPlaces: PLACE_IDS.filter(
      (id) => a.seenPlaces.includes(id) || b.seenPlaces.includes(id)
    ),
  };
}
