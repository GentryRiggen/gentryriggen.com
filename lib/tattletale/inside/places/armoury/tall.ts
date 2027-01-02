import { ARMOURY_KINDS } from "./kinds";
import type { Rank } from "./ranks";

/** How high a row stands, and how far out of its line it comes. */
export function tallOfRank({ kind }: Rank): { tall: number; deep: number } {
  const { bodies } = ARMOURY_KINDS[kind];
  return {
    tall: bodies[bodies.length - 1][1],
    deep: Math.max(...bodies.map((b) => b[5])),
  };
}
