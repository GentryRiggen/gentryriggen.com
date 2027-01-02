import { weigh, type Fit, type FitAbout, type Stands } from "../../belong";
import { wrap } from "../../place";
import { ARMOURY_KINDS } from "./kinds";
import { alongOf, outOf, rowAt, type Rank } from "./ranks";

/**
 * In the armoury everything stands in a row, and a row is straight, its gaps
 * are even, and all of it looks the same way. Rules for a ruler: a good eye
 * and a steady finger are what it takes.
 */
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const fade = (v: number, a: number, b: number) => clamp((b - v) / (b - a));
const middle = (all: readonly number[]): number =>
  [...all].sort((a, b) => a - b)[all.length >> 1];

/** How far out of its row something is: metres, metres, radians. */
export interface Off {
  line: number;
  gap: number;
  turn: number;
}

/** What is in that row: its own kind, and nearly where it ought to be. */
export const rowOf = <T extends Stands>(r: Rank, things: readonly T[]): T[] =>
  things.filter((t) => t.kind === r.kind && rowAt(t.pose) === r);

/** Beside the others in the row, as they really stand tonight. */
export function offOf(r: Rank, others: readonly Stands[], me: Stands): Off {
  const at = alongOf(r, me.pose);
  const steps = others.map((t) => alongOf(r, t.pose) - at);
  const wrong = (d: number) =>
    Math.abs(d - Math.max(1, Math.round(d / r.pitch)) * r.pitch);
  const before = Math.min(...steps.filter((d) => d < 0).map((d) => -d));
  const after = Math.min(...steps.filter((d) => d >= 0));
  // One beside it may be a little out itself: the other side says so.
  const gaps = [before, after].filter(Number.isFinite).map(wrong);
  const isRound = ARMOURY_KINDS[r.kind]?.habit.isRound;
  return {
    line: Math.abs(
      outOf(r, me.pose) - middle(others.map((t) => outOf(r, t.pose)))
    ),
    gap: gaps.reduce((a, b) => a + b, 0) / Math.max(1, gaps.length),
    turn: isRound
      ? 0
      : Math.abs(
          wrap(
            me.pose.turn -
              r.turn -
              middle(others.map((t) => wrap(t.pose.turn - r.turn)))
          )
        ),
  };
}

const WEIGHTS = {
  even: { ground: 0.1, company: 0.14, turned: 0.34, line: 0.42 },
  off: { ground: 0.1, company: 0.1, turned: 0, line: 0 },
};

export function rowFit(fit: Fit, { things, me }: FitAbout): Fit {
  const r = rowAt(me.pose);
  const others = r ? rowOf(r, things).filter((t) => t.key !== me.key) : [];
  if (!r || r.kind !== me.kind || others.length < 2) {
    // Nobody stands about by themselves here, and a jug is no helmet.
    const parts = {
      ...fit,
      company: Math.min(fit.company, 0.3),
      line: Math.min(fit.line, 0.4),
    };
    return {
      ...parts,
      all: weigh(parts, WEIGHTS),
      why: fit.ground < 1 && !r ? "ground" : "alone",
    };
  }
  const off = offOf(r, others, me);
  const straight = fade(off.line, 0.012, 0.12);
  const even = fade(off.gap, 0.016, 0.14);
  const turned = fade(off.turn, 0.05, 0.7);
  const parts = {
    ground: 1,
    company: 1,
    turned,
    line: Math.min(straight, even) * 0.75 + Math.max(straight, even) * 0.25,
  };
  const worst = Math.min(straight, even, turned);
  return {
    ...parts,
    all: weigh(parts, WEIGHTS),
    why:
      worst > 0.88
        ? "none"
        : worst === turned
          ? "turned"
          : worst === even
            ? "gap"
            : "line",
  };
}
