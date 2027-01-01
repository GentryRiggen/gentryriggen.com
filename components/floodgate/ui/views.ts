/** What the signs need to know of a session, rounded so that they are only
 *  drawn again when there is something new to see. */
import { goalsIn, type Progress } from "@/lib/floodgate/progress";
import {
  VALLEY_IDS,
  type DareNow,
  type FindId,
  type Goal,
  type Hold,
  type Mode,
  type Rank,
  type Session,
  type TownHad,
  type ValleyId,
  type Wish,
} from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
import type { Mood } from "../audio/useFloodSound";

export type Screen = "title" | Mode;

export function moodOf(screen: Screen, s: Session): Mood {
  if (screen === "title") return "title";
  if (s.gate === 2) return "flood";
  if (screen === "hold") return "build";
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

export interface HoldView {
  readonly stage: Hold["stage"];
  /** What is left of the first cartload; over 1 if gathered. */
  readonly earth: number;
  readonly flood: number;
  readonly held: number;
  readonly offer: Hold["offer"];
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
  readonly hold: HoldView | null;
  readonly dare: DareView | null;
}

const inTwentieths = (part: number) => Math.ceil(part * 20) / 20;

export function viewOf(s: Session): View {
  const { hold, town } = s;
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
    hold: hold && {
      stage: hold.stage,
      earth: Math.ceil((hold.earthLeft / s.valley.hold.earth) * 50) / 50,
      flood: hold.flood,
      held: hold.held,
      offer: hold.offer,
    },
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
