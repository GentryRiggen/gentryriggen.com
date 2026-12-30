import { ICECREAM_SCOOPS } from "@/lib/shipwreck/ships/icecream";
import {
  MELT_TIMES,
  meltPace,
  type MeltChoice,
} from "@/lib/shipwreck/ships/melt";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import type { SceneCue } from "./cues";

/**
 * The hot day in sounds (the Ice Cream Ship's, or a ship in it), from the
 * melt's own times: drips that come faster, the cherry's boing and plop,
 * the penguins, the mint scoop's splat, and a burp once she is soup. The
 * umbrella's day has none but the cheer.
 */

/** The cherry's flight, the mint's slide and a jump: as the scene has them. */
const POP_S = 9;
const SLIDE_S = 11;
const HOP_S = 6.6;

export function meltSceneCues(
  track: SimTrack | null,
  spec: Pick<ShipSpec, "id" | "cause">,
  choice: MeltChoice
): SceneCue[] {
  if (!track || spec.cause !== "melt") return [];
  const out: SceneCue[] = [];
  const pace = meltPace(choice);
  const end = track.sankAtT ?? track.endT;
  if (pace > 0) {
    let t = 1;
    for (let n = 0; t < end; n += 1) {
      const u = Math.min(1, (t * pace) / 160);
      out.push({
        t,
        cue: u < 1 ? "drip" : "bubble",
        level: 0.45 + 0.3 * u + 0.2 * ((n * 0.618) % 1),
        isFill: true,
      });
      t += (9 - 5 * u) / pace;
    }
  }
  if (spec.id === "icecream" && pace > 0) {
    const at = (what: keyof typeof MELT_TIMES) => MELT_TIMES[what] / pace;
    out.push({ t: at("cherry"), cue: "twang", level: 0.8 });
    out.push({ t: at("cherry") + POP_S, cue: "plunk", level: 1 });
    out.push({ t: at("slide") + SLIDE_S, cue: "splash", level: 1 });
    if (!choice.doorsClosed)
      for (let i = 0; i < ICECREAM_SCOOPS.length; i += 1) {
        out.push({ t: at("hop") + i * 6, cue: "penguin", level: 0.8 });
        out.push({ t: at("hop") + i * 6 + HOP_S, cue: "splash", level: 0.5 });
      }
  }
  if (track.sankAtT !== null) {
    out.push({ t: track.sankAtT + 3, cue: "burp", level: 1 });
    out.push({ t: track.sankAtT + 9, cue: "cheer", level: 0.8 });
  }
  const safe = track.events.find((e) => e.kind === "sheltered");
  if (safe) out.push({ t: safe.t, cue: "cheer", level: 0.8 });
  return out.sort((a, b) => a.t - b.t);
}

/** `meltSceneCues`, kept while the run is the same. */
export function createMeltCues(): (
  before: readonly SceneCue[],
  track: SimTrack | null,
  spec: ShipSpec,
  choice: MeltChoice | null
) => readonly SceneCue[] {
  let last: SimTrack | null = null;
  let of: MeltChoice | null = null;
  let list: SceneCue[] = [];
  return (before, track, spec, choice) => {
    if (spec.cause !== "melt") return before;
    if (track !== last || choice !== of) {
      last = track;
      of = choice;
      list = meltSceneCues(track, spec, choice ?? {});
    }
    return list;
  };
}
