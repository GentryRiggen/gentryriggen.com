import { choicesFor } from "./choices";
import {
  expectedMs,
  isKnown,
  learn,
  wasTooSlow,
  type Climber,
} from "./climber";
import {
  find,
  foundRung,
  nextFact,
  startFinding,
  COMES_BACK,
  type Finding,
} from "./deal";
import { LADDER, rungOf, sumOf, type Random, type Sum } from "./facts";
import { HOP_MS, inkFor, usualClimb } from "./pace";

// One climb, from the ground until the ink runs out. Pure: the screen says what
// was tapped and how long it took, and draws what comes back.

export type Slot = 0 | 1 | 2;

export interface Asked {
  sum: Sum;
  choices: [number, number, number];
  slot: Slot;
  /** How long his ledge lasts. null: it stays, they are still learning this. */
  inkMs: number | null;
  /** They don't know it yet, as far as we know. */
  isNew: boolean;
  /** They have missed it, and here it is again. */
  isBack: boolean;
}

export interface Run {
  climber: Climber;
  asked: Asked;
  height: number;
  /** The highest so far. */
  top: number;
  /** Where he stood at each height, from the ground up. */
  path: Slot[];
  /** The same, when he was at his highest. */
  been: Slot[];
  /** Their line when it began. 0: there was none. */
  line: number;
  usual: number;
  playedMs: number;
  /** null once it is known where they belong. */
  finding: Finding | null;
  lately: string[];
  missed: { id: string; in: number }[];
  /** Where the right one will stand next. */
  slots: Slot[];
  story: Story;
  /** "dry": the ink ran out. "rest": nothing did, and that is enough. */
  over: "dry" | "rest" | null;
}

/** What there is to be proud of afterwards. */
export interface Story {
  everMissed: string[];
  /** Missed, and then right in the same climb. */
  gotAfter: Sum | null;
  /** Used to take them long. */
  quickNow: Sum | null;
  /** Right first time twice, for the first time. */
  knownNow: Sum | null;
  hardest: Sum | null;
  /** A new rung of the ladder. */
  newRung: number | null;
}

/** Long enough, when nothing they know is there to run out. */
const ENOUGH_MS = 108_000;
/** The first climb is mostly without a clock, and its line is there to pass. */
const ENOUGH_AT_FIRST_MS = 78_000;
/** A miss is shown for a while. */
export const MISS_MS = 2_600;

export function startRun(climber: Climber, random: Random): Run {
  const run: Omit<Run, "asked"> = {
    climber,
    height: 0,
    top: 0,
    path: [1],
    been: [1],
    line: climber.best,
    usual: usualClimb(climber),
    playedMs: 0,
    finding: climber.isFound ? null : startFinding(),
    lately: [],
    missed: [],
    slots: [],
    story: {
      everMissed: [],
      gotAfter: null,
      quickNow: null,
      knownNow: null,
      hardest: null,
      newRung: null,
    },
    over: null,
  };
  return ask(run, random);
}

/** The next sum, and its three ledges. */
function ask(run: Omit<Run, "asked">, random: Random): Run {
  const { climber, finding, lately, missed, playedMs } = run;
  const id = finding
    ? findingFact(run, finding, random)
    : nextFact(climber, { lately, missed, playedMs }, random);
  const slots = run.slots.length > 0 ? run.slots : dealSlots(random);
  const [slot] = slots;
  const sum = sumOf(id, random);
  return {
    ...run,
    slots: slots.slice(1),
    lately: [...lately, id].slice(-8),
    missed: missed
      .filter((one) => one.id !== id)
      .map((one) => ({ ...one, in: one.in - 1 })),
    asked: {
      sum,
      slot,
      choices: choicesFor(sum, slot, random),
      inkMs: inkFor(climber, id, run),
      isNew: !finding && !isKnown(climber, id),
      isBack: run.story.everMissed.includes(id),
    },
  };
}

function findingFact(
  { lately, missed }: Omit<Run, "asked">,
  { rung }: Finding,
  random: Random
): string {
  const due = missed.find((one) => one.in <= 0);
  if (due) return due.id;
  const free = LADDER[rung].ids.filter((id) => !lately.includes(id));
  return free[Math.floor(random() * free.length)];
}

/** Each place as often as the others, in no order anybody could learn. */
function dealSlots(random: Random): Slot[] {
  const slots: Slot[] = [0, 0, 1, 1, 2, 2];
  for (let i = slots.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  return slots;
}

/** One of the three was tapped. */
export function hop(run: Run, to: Slot, ms: number, random: Random): Run {
  if (run.over) return run;
  const { asked, finding } = run;
  const { sum } = asked;
  const isRight = to === asked.slot;
  const height = isRight ? run.height + 1 : Math.max(0, run.height - 1);
  const wasOver = finding && find(finding, isRight, ms);
  let climber = learn(run.climber, sum.id, isRight, ms);
  if (wasOver?.isOver) {
    climber = { ...climber, isFound: true, rung: foundRung(wasOver) };
  }
  const top = Math.max(run.top, height);
  climber = { ...climber, best: Math.max(climber.best, top) };

  const path = isRight
    ? [...run.path.slice(0, run.height + 1), to]
    : run.path.slice(0, height + 1);

  const next: Omit<Run, "asked"> = {
    ...run,
    climber,
    height,
    top,
    path,
    been: height > run.top ? path : run.been,
    playedMs: run.playedMs + ms + (isRight ? HOP_MS : MISS_MS),
    finding: wasOver && !wasOver.isOver ? wasOver : null,
    // Their own pace is known by now.
    usual: wasOver?.isOver ? usualClimb(climber) : run.usual,
    missed: isRight
      ? run.missed
      : [...run.missed, { id: sum.id, in: COMES_BACK }],
    story: tell(run, climber, isRight, ms),
  };
  const after = ask(next, random);
  // Nothing is running out, so he sits down where he is.
  const enough = run.line === 0 ? ENOUGH_AT_FIRST_MS : ENOUGH_MS;
  return isRight && after.playedMs > enough && after.asked.inkMs === null
    ? { ...after, over: "rest" }
    : after;
}

/** The ink ran out under him. */
export function runDry(run: Run): Run {
  if (run.over || run.asked.inkMs === null) return run;
  const { sum, inkMs } = run.asked;
  return {
    ...run,
    climber: wasTooSlow(run.climber, sum.id, inkMs),
    playedMs: run.playedMs + inkMs,
    over: "dry",
  };
}

function tell(
  { story, climber: before, asked: { sum }, finding }: Run,
  after: Climber,
  isRight: boolean,
  ms: number
): Story {
  const { id } = sum;
  if (!isRight) {
    return story.everMissed.includes(id)
      ? story
      : { ...story, everMissed: [...story.everMissed, id] };
  }
  const { firstMs = 0 } = before.facts[id] ?? {};
  const isQuick =
    firstMs > 4_000 &&
    ms < firstMs * 0.55 &&
    ms < expectedMs(before, id) &&
    after.facts[id].right >= 2;
  const isHarder =
    !story.hardest ||
    LADDER[rungOf(id)].load * 100 + sum.total >
      LADDER[rungOf(story.hardest.id)].load * 100 + story.hardest.total;
  const isKnownNow = after.facts[id].right === 2 && !isKnown(before, id);
  return {
    ...story,
    gotAfter: story.everMissed.includes(id) ? sum : story.gotAfter,
    quickNow: isQuick ? sum : story.quickNow,
    knownNow: isKnownNow ? sum : story.knownNow,
    hardest: isHarder ? sum : story.hardest,
    newRung:
      !finding && after.rung > before.rung && rungOf(id) === before.rung
        ? after.rung
        : story.newRung,
  };
}
