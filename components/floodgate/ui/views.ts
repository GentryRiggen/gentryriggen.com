/** What the signs need to know of a session, rounded so that they are only
 *  drawn again when there is something new to see. */
import { goalsIn, type Progress } from "@/lib/floodgate/progress";
import {
  VALLEY_IDS,
  type DareNow,
  type FindId,
  type Goal,
  type Mode,
  type Rank,
  type Session,
  type ThingId,
  type TownHad,
  type ValleyId,
  type WantId,
  type Wish,
  type Years,
} from "@/lib/floodgate/types";
import { canGoOn, folkIn } from "@/lib/floodgate/years/run";
import { YEARS } from "@/lib/floodgate/years/floods";
import { VALLEYS } from "@/lib/floodgate/valleys";
import type { Mood } from "../audio/useFloodSound";

export type Screen = "title" | Mode;

export function moodOf(screen: Screen, s: Session): Mood {
  if (screen === "title") return "title";
  if (s.gate === 2) return "flood";
  if (screen === "years") return "build";
  return s.gate === 1 || s.rush > 0.35 ? "river" : "calm";
}

export const isAllAwake = (p: Progress, id: ValleyId): boolean =>
  VALLEYS[id].goals.every((g) => goalsIn(p, id).includes(g.id));

/** The next valley round that still sleeps, or else just the next. */
export function valleyAfter(p: Progress, now: ValleyId): ValleyId {
  const at = VALLEY_IDS.indexOf(now);
  const round = [...VALLEY_IDS.slice(at + 1), ...VALLEY_IDS.slice(0, at)];
  return round.find((id) => !isAllAwake(p, id)) ?? round[0];
}

/** What the beat sees of the goals and the finds. */
export interface PlacesView {
  /** `part`: in twentieths, so nothing is drawn again every beat. */
  readonly goals: readonly { readonly goal: Goal; readonly part: number }[];
  readonly finds: readonly { readonly id: FindId; readonly isFound: boolean }[];
}

/** One home as the signs see it. */
export interface HomeView {
  readonly x: number;
  readonly z: number;
  readonly thing: ThingId;
  readonly isWet: boolean;
  /** It hasn't been through a flood yet. */
  readonly isNew: boolean;
}
/** One thing wanted of the river. */
export interface WantView {
  readonly id: WantId;
  readonly x: number;
  readonly z: number;
  readonly isMet: boolean;
  readonly isNew: boolean;
}

export interface YearsView extends Pick<
  Years,
  "year" | "stage" | "flood" | "got" | "offers" | "past"
> {
  readonly folk: number;
  readonly homes: readonly HomeView[];
  readonly wants: readonly WantView[];
  /** What is left of the cart; over 1 if gathered. */
  readonly earth: number;
  readonly canGoOn: boolean;
  readonly isLast: boolean;
}

export interface DareView {
  readonly ask: string;
  readonly stage: DareNow["stage"];
  readonly swipes: number;
  readonly par: number;
  readonly why: string | null;
  readonly isGateFixed: boolean;
}

export interface TownView {
  readonly folk: number;
  readonly rank: Rank;
  readonly had: TownHad;
  readonly wish: Wish | null;
  /** How many there are to grant, all told. */
  readonly wishes: number;
}

export interface View {
  readonly town: TownView | null;
  readonly places: PlacesView;
  readonly undos: number;
  readonly years: YearsView | null;
  readonly dare: DareView | null;
}

const yearsOf = (y: Years): YearsView => ({
  year: Math.min(YEARS, y.year),
  stage: y.stage,
  flood: y.flood,
  got: y.got,
  offers: y.offers,
  past: [...y.past],
  folk: folkIn(y),
  homes: y.homes.map(({ x, z, thing, isWet }, i) => ({
    x,
    z,
    thing,
    isWet,
    isNew:
      y.tries === 0 &&
      (y.year === 1 ||
        (i === y.homes.length - 1 && !y.wants.some((want) => want.isNew))),
  })),
  // Before the lever nothing has come of it yet.
  wants: y.wants.map(({ id, x, z, isMet, isNew }) => ({
    id,
    x,
    z,
    isMet: isMet && y.stage !== "build",
    isNew,
  })),
  earth: Math.ceil((y.earthLeft / y.cart) * 50) / 50,
  canGoOn: canGoOn(y),
  isLast: y.year === YEARS,
});

const inTwentieths = (part: number) => Math.ceil(part * 20) / 20;

export function viewOf(s: Session): View {
  const { years } = s;
  // The flood years have a line of their own on top.
  const town = years ? null : s.town;
  return {
    town: town && {
      folk: town.folk,
      rank: town.rank,
      had: town.had,
      wish: town.wish?.wish ?? null,
      wishes: town.plan.wishes.length,
    },
    places: {
      goals: s.goals.map(({ goal, part, isDone }) => ({
        goal,
        part: isDone ? 1 : Math.min(0.95, inTwentieths(part)),
      })),
      finds: s.finds.map(({ find, isFound }) => ({ id: find.id, isFound })),
    },
    undos: s.undos,
    years: years && yearsOf(years),
    dare: s.dare && {
      ask: s.dare.dare.ask,
      stage: s.dare.stage,
      swipes: s.dare.swipes,
      par: s.dare.dare.par,
      why: s.dare.why,
      isGateFixed: s.dare.dare.isGateFixed === true,
    },
  };
}
