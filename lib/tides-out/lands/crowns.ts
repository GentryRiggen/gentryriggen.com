import type { LandsGot } from "../progress";

/** A crown for how fast: everyone who gets the flag has at least bronze. */
export const CROWNS = ["bronze", "silver", "gold"] as const;
export type Crown = (typeof CROWNS)[number];
/** Times the gold time, for silver. */
export const SILVER = 1.5;

type One = LandsGot[keyof LandsGot];
/** The best she has ever had for a level; null: no flag yet. */
export function crownOf(quick: number, got: One): Crown | null {
  if (!got) return null;
  if (got.quick) return "gold";
  return got.best !== undefined && got.best <= quick * SILVER
    ? "silver"
    : "bronze";
}
export const crownFor = (quick: number, time: number): Crown =>
  time <= quick ? "gold" : time <= quick * SILVER ? "silver" : "bronze";
/** Seconds to beat for the next one up; null: it is gold. */
export const nextCrown = (
  quick: number,
  crown: Crown
): { crown: Crown; time: number } | null =>
  crown === "gold"
    ? null
    : crown === "silver"
      ? { crown: "gold", time: quick }
      : { crown: "silver", time: Math.floor(quick * SILVER) };
