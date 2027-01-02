import type { KindId } from "@/lib/tattletale/inside/types";
import { placeOf } from "@/lib/tattletale/inside/places";
import { reachOf, tallOf } from "@/lib/tattletale/inside/solid";
import { ANSWERS } from "@/lib/tattletale/voice/answers";

/** A thing with something to say for itself. */
export const ANSWER = "answer-poke";
const LINES = ANSWERS[ANSWER];

/** Which of them comes next: all of them, before any comes again. */
export const answerFor = (n: number): { version: number; words: string } => {
  const i = ((n % LINES.length) + LINES.length) % LINES.length;
  return { version: i + 1, words: LINES[i] };
};

/** A teapot squeaks it and a clock as tall as you growls it. */
export function speedOf(where: string, kind: KindId): number {
  const { room } = placeOf(where);
  const { hx, hz } = reachOf(room, kind);
  const big = Math.cbrt(hx * hz * 4 * tallOf(room, kind));
  return Math.max(0.82, Math.min(1.42, 1.55 - big * 1.05));
}
