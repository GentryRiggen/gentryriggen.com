import type { Noise } from "./effects";
import type { ValleyId } from "@/lib/floodgate/types";
import {
  add,
  between,
  finished,
  hit,
  type Luck,
  luckOf,
  RATE,
  silence,
} from "./dsp";

/**
 * Who lives there: heard now and then while the water is low, so an empty
 * valley isn't a silent one. The lava and the sea have beds of their own.
 */
const TAU = 2 * Math.PI;

function bird(luck: Luck): Float32Array {
  const out = silence(1.5);
  const home = between(luck, 2100, 3100);
  let at = 0.01;
  const notes = 2 + Math.floor(luck() * 4);
  for (let i = 0; i < notes; i += 1) {
    const long = 0.06 + 0.13 * luck();
    const from = home * between(luck, 0.8, 1.25);
    const bend = 0.5 * luck() - 0.25;
    const trill = luck() < 0.3 ? 0.05 : 0;
    let phase = 0;
    add(out, at, long, (t) => {
      const x = t / long;
      const f = from * (1 + bend * x) * (1 + trill * Math.sin(TAU * 32 * t));
      phase += (TAU * f) / RATE;
      return (
        Math.sin(Math.PI * x) ** 0.8 * Math.sin(phase) * (0.6 + 0.4 * luck())
      );
    });
    at += long + 0.03 + 0.09 * luck();
  }
  return finished(out);
}

function cricket(luck: Luck): Float32Array {
  const out = silence(1.8);
  const f = between(luck, 3300, 3900);
  for (let burst = 0; burst < 3; burst += 1)
    for (let i = 0; i < 4; i += 1)
      add(
        out,
        0.01 + burst * 0.52 + i * 0.045,
        0.035,
        (t) => hit(t, 0.012, 0.006) * Math.sin(TAU * f * t)
      );
  return finished(out);
}

export const NATURE_VERSIONS = 6;
const CALLS = { bird, cricket } as const;
export type Call = keyof typeof CALLS;
const LEVEL: Record<Call, number> = { bird: 0.05, cricket: 0.022 };

export const renderCall = (call: Call, version: number) =>
  CALLS[call](luckOf(700 + version * 19));

/** The crabs keep it to themselves. */
const HERD: Record<ValleyId, Noise | null> = {
  creek: "sheep",
  canyon: "goat",
  volcano: "pig",
  beach: null,
};

/**
 * Who calls next, if anybody. Dry ground is nearly silent; the birds come
 * with the green, and a sheep once there is a field to stand in.
 */
export function callerIn(
  valley: ValleyId,
  green: number,
  luck: () => number
): { call: Call; level: number } | { noise: Noise } | null {
  const isBySea = valley === "beach" || valley === "volcano";
  if (isBySea && luck() < 0.35) return { noise: "gull" };
  const herd = HERD[valley];
  if (herd && green > 0.3 && luck() < 0.16) return { noise: herd };
  const isBird = luck() < (valley === "creek" ? 0.4 : 0) + 0.6 * green;
  if (isBird) return { call: "bird", level: LEVEL.bird * (0.7 + 0.5 * green) };
  if (valley === "canyon") return { call: "cricket", level: LEVEL.cricket };
  return null;
}
/** Seconds to the next call: greener is livelier. */
export const callsAfter = (green: number, luck: () => number): number =>
  (4 + 9 * luck()) * (1 - 0.5 * green);
