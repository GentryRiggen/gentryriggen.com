import { EMPRESS_HIT_X } from "@/lib/shipwreck/ships/empress";
import type { SimEvent } from "@/lib/shipwreck/sim/events";
import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import {
  aimedHitView,
  levelToThree,
  shipToThree,
  type ShotContext,
  type V3,
  type View,
} from "./cameraMath";

/**
 * The Empress's foggy night on camera (README "The Empress's foggy
 * night"): the Storstad coming straight in out of the fog at her
 * starboard side, the blow close and low, the Storstad backing off into
 * the fog, her list toward us, her bow going under, her on her side with
 * her stern up, and her wreck on its side 40 m down. Every shot stands on
 * the struck side (starboard; a port blow mirrors), and closer than the
 * other stories' (100–220 m: the fog takes a ship 600 m off). Offsets are
 * from the hit (`hitX`) or ship-sized, so a crossover in her story is
 * framed too. Pure: the camera rig and the tests read the same views.
 */

export type EmpressShot =
  | "fog-night"
  | "fog-run-in"
  | "fog-closing"
  | "fog-hit"
  | "fog-apart"
  | "fog-list"
  | "fog-going"
  | "fog-on-side"
  | "fog-wreck";

export const EMPRESS_SHOTS: readonly EmpressShot[] = [
  "fog-night",
  "fog-run-in",
  "fog-closing",
  "fog-hit",
  "fog-apart",
  "fog-list",
  "fog-going",
  "fog-on-side",
  "fog-wreck",
];

/** The wide shot holding both ships from this long before contact (s). */
export const EMPRESS_CLOSING_S = 10;
/** The blow, close, until this long after contact (shown s). */
export const EMPRESS_HIT_SHOT_S = 12;
/** Then the Storstad backing off into the fog until this (shown s). */
export const EMPRESS_APART_S = 60;
/** Her bow going under from this long after the forecastle is (shown s). */
const GOING_AFTER_S = 0;
/** On her side from this long before her bow lands (shown s). */
const ON_SIDE_LEAD_S = 4;
/** Her wreck from this long after her stern goes under (shown s): at
 *  once, as her run ends a few seconds later. */
const WRECK_AFTER_S = 0;
/** Her list: one sweep from her starboard bow to her quarter and back (s). */
const LIST_SWEEP_S = 240;

function firstOf(events: readonly SimEvent[], kind: string): number | null {
  for (const e of events) if (e.kind === kind) return e.t;
  return null;
}

/** Which of her shots plays at shown time t (cinematic camera). */
export function empressShot(
  track: Pick<SimTrack, "events" | "sankAtT">,
  t: number
): EmpressShot {
  if (t < -EMPRESS_CLOSING_S) return "fog-run-in";
  if (t < 0) return "fog-closing";
  const ev = track.events;
  const sternUnder = firstOf(ev, "stern-under") ?? track.sankAtT;
  if (sternUnder !== null && t >= sternUnder + WRECK_AFTER_S)
    return "fog-wreck";
  const lands = firstOf(ev, "bow-lands");
  if (lands !== null && t >= lands - ON_SIDE_LEAD_S) return "fog-on-side";
  const going = firstOf(ev, "forecastle-under") ?? firstOf(ev, "bow-under");
  if (going !== null && t >= going + GOING_AFTER_S) return "fog-going";
  if (t < EMPRESS_HIT_SHOT_S) return "fog-hit";
  if (t < EMPRESS_APART_S) return "fog-apart";
  return "fog-list";
}

function main(ctx: ShotContext): BodyPose {
  return (
    ctx.bodies.find((b) => b.part === "bow") ??
    ctx.bodies.find((b) => b.part === "whole") ??
    ctx.bodies[0]
  );
}

/** A point `k` of the way from `a` to `b`, at height `y`. */
function between(a: V3, b: V3, k: number, y: number): V3 {
  return [a[0] + (b[0] - a[0]) * k, y, a[2] + (b[2] - a[2]) * k];
}

/** The point `d` metres from `from` toward `to`. */
function toward(from: V3, to: V3, d: number): V3 {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const k = d / Math.max(1e-6, Math.hypot(dx, dy, dz));
  return [from[0] + dx * k, from[1] + dy * k, from[2] + dz * k];
}

/** The camera for one of her shots. */
export function empressView(shot: EmpressShot, ctx: ShotContext): View {
  const b = main(ctx);
  const floor = -ctx.seaDepthM;
  const hitX = ctx.hitX ?? EMPRESS_HIT_X;
  // The struck side's: every offset out from her side below is to
  // starboard (y < 0), mirrored for a port-side blow.
  const m: 1 | -1 = ctx.hitSide === "port" ? -1 : 1;
  const hit = shipToThree(b, [hitX, m * -10, 10]);
  switch (shot) {
    case "fog-night": {
      // The title's calm ship: circling slowly off her starboard bow.
      const a = 0.6 + ctx.wall * 0.004;
      return {
        pos: levelToThree(b, [Math.cos(a) * 190, -Math.sin(a) * 190, 30]),
        target: shipToThree(b, [5, 0, 16]),
      };
    }
    case "fog-run-in": {
      // Just off her starboard bridge wing (about 50 m ahead of the hit,
      // as the Empress's was), looking out where her officer saw the
      // collier's lights: the Storstad coming straight in out of the fog.
      // The target is a short way along that look, not on the Storstad,
      // so a portrait screen's pull-back (`portraitPullBack`, along the
      // target-to-camera line) stays by her rail instead of crossing her.
      const ram = ctx.rammerAt ?? levelToThree(b, [hitX - 30, m * -200, 5]);
      const sway = Math.sin(ctx.wall * 0.05) * 1.5;
      const pos = levelToThree(b, [hitX + 50, m * -16, 21 + sway]);
      return { pos, target: toward(pos, between(hit, ram, 0.8, 6), 4) };
    }
    case "fog-closing": {
      // Off her starboard bow, looking aft along her lit side and out:
      // both ships in the frame as the collier closes on her side.
      const ram = ctx.rammerAt ?? levelToThree(b, [hitX - 20, m * -110, 5]);
      return {
        pos: levelToThree(b, [hitX + 150, m * -100, 30]),
        target: between(hit, ram, 0.45, 6),
      };
    }
    case "fog-hit": {
      // Low off her starboard side ahead of the hit, looking aft at the
      // blow: the Storstad's bow in her side, the spray; pulling back a
      // little.
      const k = 1 + Math.min(Math.max(0, ctx.t), EMPRESS_HIT_SHOT_S) / 24;
      const base = {
        pos: levelToThree(b, [hitX + 50 * k, m * -70 * k, 11 + 4 * k]),
        target: shipToThree(b, [hitX - 10, m * -10, 10]),
      };
      // Ram mode in her fog: turned with the aim, clear of the rammer.
      return aimedHitView(base, ctx, b, hitX, m);
    }
    case "fog-apart": {
      // Higher off her starboard bow: the gash in her side, the Storstad
      // backed off beyond it, fading into the fog.
      const ram = ctx.rammerAt ?? levelToThree(b, [hitX - 20, m * -60, 5]);
      return {
        pos: levelToThree(b, [hitX + 95, m * -105, 28]),
        target: between(hit, ram, 0.4, 7),
      };
    }
    case "fog-list": {
      // Off her starboard bow, sweeping slowly from nearly ahead to her
      // beam and back: she leans toward us, her boat deck tipping (the
      // Storstad drifting off astern of the shot).
      const u = (ctx.t - EMPRESS_APART_S) / LIST_SWEEP_S;
      const a = 0.25 + 0.35 * (1 - Math.cos(u * Math.PI * 2));
      return {
        pos: levelToThree(b, [Math.cos(a) * 175, m * -Math.sin(a) * 175, 40]),
        target: shipToThree(b, [0, m * -4, 15]),
      };
    }
    case "fog-going": {
      // Low off her starboard bow: her forecastle under, the river over
      // her starboard rail as she rolls toward us.
      const tgt = shipToThree(b, [25, 0, 10]);
      tgt[1] = Math.max(tgt[1], 3);
      return { pos: levelToThree(b, [125, m * -115, 20]), target: tgt };
    }
    case "fog-on-side": {
      // Off her starboard quarter, low: on her side, her bow on the
      // river bed, her stern and screws still up.
      const tgt = shipToThree(b, [-55, 0, 8]);
      tgt[1] = Math.max(tgt[1], 4);
      return { pos: levelToThree(b, [-150, m * -130, 12]), target: tgt };
    }
    case "fog-wreck": {
      // Under water off her starboard side, where her decks face once she
      // lies on it, and aft of her middle: looking forward along her
      // boat deck to her bow, drifting slowly fore and aft, 40 m down.
      const tgt = shipToThree(b, [25, 0, 10]);
      tgt[1] = Math.min(-8, Math.max(tgt[1], floor + 6));
      const x = -55 + Math.sin(ctx.wall * 0.03) * 20;
      const h = Math.min(-6, Math.max(floor + 15, tgt[1] + 10));
      return { pos: levelToThree(b, [x, m * -85, h]), target: tgt };
    }
  }
}
