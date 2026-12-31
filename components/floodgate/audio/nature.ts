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
export const NATURE: Record<
  ValleyId,
  { make: (luck: Luck) => Float32Array; level: number } | null
> = {
  creek: { make: bird, level: 0.05 },
  canyon: { make: cricket, level: 0.022 },
  volcano: null,
  beach: null,
};

export const renderNature = (valley: ValleyId, version: number) =>
  NATURE[valley]?.make(luckOf(700 + version * 19)) ?? silence(0.1);
