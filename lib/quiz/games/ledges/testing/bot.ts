import { newClimber, type Climber } from "../climber";
import { LADDER, rungOf, type Random } from "../facts";
import { hop, runDry, startRun, type Run, type Slot } from "../run";

/** The same numbers every time. */
export function seeded(seed: number): Random {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Child {
  /** How often they are right about this. */
  right: (id: string, climber: Climber) => number;
  /** About how long a small adding sum takes them. */
  pace: number;
  /** Quicker each time they meet a fact again, as children are. */
  isLearning?: boolean;
}

/** Always as good as that, whatever is asked. */
export const steady = (share: number, pace: number): Child => ({
  right: () => share,
  pace,
});

/** Good at everything up to a rung, and guessing a little way past it. */
export const upTo = (rung: number, pace: number): Child => ({
  pace,
  right: (id, { facts }) => {
    const over = rungOf(id) - rung;
    const met = Math.min(0.3, (facts[id]?.at ?? 0) > 0 ? 0.12 : 0);
    if (facts[id]?.right > 1) return 0.95;
    return over <= -1
      ? 0.96
      : Math.min(0.96, Math.max(0.36, 0.84 - over * 0.24 + met));
  },
});

export const tapsAnything: Child = { right: () => 1 / 3, pace: 700 };

/** One climb of theirs, to the end. */
export function climb(child: Child, climber: Climber, random: Random): Run {
  let run = startRun(climber, random);
  for (let i = 0; i < 1_000 && !run.over; i += 1) {
    const { sum, slot, inkMs } = run.asked;
    // Mostly about the same, and now and then a good deal longer.
    const wobble = Math.exp((random() + random() + random() - 1.4) * 0.55);
    const met = run.climber.facts[sum.id]?.right ?? 0;
    const practice = child.isLearning ? Math.max(0.5, 0.92 ** met) : 1;
    const ms =
      child === tapsAnything
        ? child.pace
        : child.pace * LADDER[sum.rung].load * wobble * practice;
    if (inkMs !== null && ms > inkMs) {
      run = runDry(run);
    } else {
      const isRight = random() < child.right(sum.id, run.climber);
      const wrong = ((slot + 1 + Math.floor(random() * 2)) % 3) as Slot;
      run = hop(run, isRight ? slot : wrong, ms, random);
    }
  }
  return run;
}

export function climbs(child: Child, count: number, seed: number) {
  const random = seeded(seed);
  let climber = newClimber();
  return Array.from({ length: count }, () => {
    const run = climb(child, climber, random);
    climber = run.climber;
    return run;
  });
}
