/** What the signs need to know of a session, rounded so that they are only
 *  drawn again when there is something new to see. */
import { FALLS, RUNS } from "@/lib/floodgate/hold";
import { goalsIn, type Progress } from "@/lib/floodgate/progress";
import {
  VALLEY_IDS,
  type Mode,
  type Session,
  type ValleyId,
} from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
import type { Mood } from "../audio/useFloodSound";
import type { HoldView } from "./HoldHud";
import type { PlacesView } from "./Places";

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

export interface View {
  readonly places: PlacesView;
  readonly hold: HoldView | null;
}

const inTwentieths = (part: number) => Math.ceil(part * 20) / 20;

export function viewOf(s: Session): View {
  const { hold } = s;
  return {
    places: {
      goals: s.goals.map(({ goal, part, isDone }) => ({
        goal,
        part: isDone ? 1 : Math.min(0.95, inTwentieths(part)),
      })),
      finds: s.finds.map(({ find, isFound }) => ({ id: find.id, isFound })),
    },
    hold: hold && {
      stage: hold.stage,
      earth: inTwentieths(hold.earthLeft / s.valley.hold.earth),
      flood: hold.flood,
      held: hold.held,
      left:
        hold.stage === "flood" ? inTwentieths(hold.left / (RUNS + FALLS)) : 0,
      soon: hold.stage === "build" ? Math.ceil(hold.left) : 0,
    },
  };
}
