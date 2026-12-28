import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import { LAST_BOX_S, spillOf } from "@/lib/shipwreck/toys/spill";
import type { SceneCue } from "./cues";

/**
 * The toy spill in sounds, from her run: the chains going twang, boxes
 * clanging down her deck and booming into the sea, the long rattle of a
 * million toys as one bursts, and squeaks now and then from the ducks
 * while they are out.
 */
const CLANKS = 13;

export function toySceneCues(
  track: SimTrack | null,
  spec: ShipSpec,
  ducks: boolean
): SceneCue[] {
  const spill = spillOf(track, spec);
  if (!track || !spill) return [];
  const out: SceneCue[] = [
    { t: spill.t - 0.5, cue: "twang", level: 1 },
    { t: spill.t + 1.7, cue: "twang", level: 0.8 },
    { t: spill.burstT, cue: "toyRattle", level: 1 },
    { t: spill.burstT + 3.6, cue: "toyRattle", level: 0.7 },
    { t: spill.burstT + 0.5, cue: "cheer", level: 0.6 },
  ];
  for (let i = 0; i < CLANKS; i += 1) {
    const u = i / CLANKS;
    out.push({
      t: spill.t + 0.4 + LAST_BOX_S * u + 0.13 * (i % 3),
      cue: "boxClank",
      level: 0.65 + 0.35 * ((i * 0.618) % 1),
    });
    if (i % 3 === 1)
      out.push({ t: spill.t + 1.8 + LAST_BOX_S * u, cue: "splash", level: 1 });
  }
  if (ducks) {
    const end = track.frames[track.frames.length - 1].t;
    let t = spill.burstT + 1;
    for (let i = 0; t < end; i += 1) {
      out.push({ t, cue: "duckSqueak", level: 1, isFill: true });
      // A crowd of them at first, then one here and there.
      t += i < 9 ? 0.45 + 0.4 * ((i * 0.618) % 1) : 5 + 6 * ((i * 0.618) % 1);
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

/** `toySceneCues` with the run's other sounds (`base`), kept while nothing
 *  changes (the sound asks on every change of the store). */
export function createToyCues(): (
  base: readonly SceneCue[],
  track: SimTrack | null,
  spec: ShipSpec,
  ducks: boolean
) => readonly SceneCue[] {
  let was: readonly unknown[] = [];
  let list: readonly SceneCue[] = [];
  return (base, track, spec, ducks) => {
    if (spec.id !== "tokio") return base;
    const now = [base, track, spec, ducks, track?.frames.length];
    if (now.some((v, i) => v !== was[i])) {
      was = now;
      const mine = toySceneCues(track, spec, ducks);
      list = mine.length ? [...base, ...mine].sort((a, b) => a.t - b.t) : base;
    }
    return list;
  };
}
