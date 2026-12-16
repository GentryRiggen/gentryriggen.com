import { dollarPeoplePlan, peopleMoments } from "@/lib/shipwreck/leaky/people";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import type { SceneCue } from "./cues";

/**
 * The $1 Yacht's morning in sounds, worked out from her run: the till as
 * she is sold and the crane's creak (only hers), drips that come faster and
 * turn to glugs with the water aboard, a splash for each jump as it
 * happens, a small cheer once all five are safe, and a burp of bubbles
 * after her last glug. A guest in her lake keeps the drips and glugs.
 */

/** The run-in's own sounds (shown s, before she touches the water). */
const CHA_CHING_T = -14;
const CRANE_TS = [-11, -7, -3.4] as const;
/** The first drip, after the splash and the pleased silence. */
const FIRST_DRIP_T = 4;
/** Shown seconds between drips, from the first to the last of them. */
const DRIP_SLOW_S = 3.4;
const DRIP_FAST_S = 1.1;
/** Water aboard (a share of what she weighs) when the drips are glugs. */
const GLUGS_FROM_SHARE = 0.8;
/** ...and when the glugs are as quick and as loud as they get. */
const GLUGS_FULL_SHARE = 5;
const GLUG_SLOW_S = 5;
const GLUG_FAST_S = 2.2;
/** After the last of her goes under: the burp, then the till again. */
const BURP_AFTER_S = 3;
const TILL_AFTER_S = 5;

const clamp01 = (u: number) => Math.min(1, Math.max(0, u));

/** A leaky story's sounds, in time order (none for any other story). */
export function leakySceneCues(
  track: SimTrack | null,
  spec: ShipSpec
): SceneCue[] {
  if (!track || spec.cause !== "leaky") return [];
  const hers = spec.id === "winterhaven";
  const out: SceneCue[] = [];
  if (hers) {
    out.push({ t: CHA_CHING_T, cue: "chaChing", level: 1 });
    for (const t of CRANE_TS) out.push({ t, cue: "craneCreak", level: 0.8 });
  }
  drips(track, spec.displacementT, out);
  const plan = dollarPeoplePlan(track, spec);
  for (const m of peopleMoments(plan)) {
    if (m.kind === "splash")
      out.push({
        t: m.t,
        cue: "splash",
        // The cannonball is the biggest.
        level: 0.55 + 0.45 * (plan?.jumps[m.person].tuck ?? 0),
      });
    if (m.kind === "all-safe") out.push({ t: m.t, cue: "cheer", level: 0.8 });
  }
  if (track.sankAtT !== null) {
    out.push({ t: track.sankAtT + BURP_AFTER_S, cue: "burp", level: 1 });
    if (hers)
      out.push({
        t: track.sankAtT + TILL_AFTER_S,
        cue: "chaChing",
        level: 0.8,
      });
  }
  const tied = track.events.find((e) => e.kind === "sheltered");
  if (tied) out.push({ t: tied.t, cue: "cheer", level: 0.8 });
  return out.sort((a, b) => a.t - b.t);
}

/** The drips and glugs: faster and louder with the water, until she is
 *  under (a dry boat makes none). */
function drips(track: SimTrack, weighsT: number, out: SceneCue[]): void {
  const { frames } = track;
  if (!track.holes?.length) return;
  const until = track.sankAtT ?? track.endT;
  let next = FIRST_DRIP_T;
  let n = 0;
  for (const f of frames) {
    if (f.t < next) continue;
    if (f.t >= until) break;
    const share = f.waterAboardT / weighsT;
    if (share < GLUGS_FROM_SHARE) {
      const u = clamp01(share / GLUGS_FROM_SHARE);
      out.push({
        t: f.t,
        cue: "drip",
        level: 0.45 + 0.35 * u + 0.2 * ((n * 0.618) % 1),
        isFill: true,
      });
      next = f.t + DRIP_SLOW_S + (DRIP_FAST_S - DRIP_SLOW_S) * u;
    } else {
      const u = clamp01(
        (share - GLUGS_FROM_SHARE) / (GLUGS_FULL_SHARE - GLUGS_FROM_SHARE)
      );
      out.push({
        t: f.t,
        cue: "bubble",
        level: 0.45 + 0.35 * u + 0.2 * ((n * 0.618) % 1),
        isFill: true,
      });
      next = f.t + GLUG_SLOW_S + (GLUG_FAST_S - GLUG_SLOW_S) * u;
    }
    n += 1;
  }
}

/** `leakySceneCues`, kept while the run is the same (the sound asks on
 *  every change of the store). */
export function createLeakyCues(): (
  track: SimTrack | null,
  spec: ShipSpec
) => readonly SceneCue[] {
  let forTrack: SimTrack | null = null;
  let forSpec: ShipSpec | null = null;
  let list: readonly SceneCue[] = [];
  return (track, spec) => {
    if (track !== forTrack || spec !== forSpec) {
      forTrack = track;
      forSpec = spec;
      list = leakySceneCues(track, spec);
    }
    return list;
  };
}
