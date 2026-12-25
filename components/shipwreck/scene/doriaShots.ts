import { DORIA_HIT_X } from "@/lib/shipwreck/ships/doria";
import type { SimEvent } from "@/lib/shipwreck/sim/events";
import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import {
  levelToThree,
  shipToThree,
  type ShotContext,
  type V3,
  type View,
} from "./cameraMath";
import {
  ILE_COMES_S,
  doriaShownAt,
  ilePoseInto,
  type IlePose,
} from "./doriaNight";

/**
 * The Andrea Doria's night on camera (README "The Andrea Doria's night"):
 * the Stockholm coming out of the fog at her starboard side, the blow
 * close and low, the Stockholm's crushed bow as she backs off, the Doria
 * lying over toward us, her starboard boats going down her low side while
 * the port boats hang high on the far one, the Île de France lit up beyond
 * her, the dawn behind her, the morning from the air (the photographers'
 * plane), her capsize and her stern going under from the air (Harry
 * Trask's photographs' view), and her wreck on its side 75 m down. The
 * night shots stand within 260 m of her (the fog takes a ship 600 m off);
 * the struck side's offsets mirror for a port blow, and the offsets are
 * from the hit (`hitX`) or ship-sized, so a crossover in her story is
 * framed too. Times are her clock's through her lapse (`doriaShownAt`).
 * Pure: the camera rig and the tests read the same views.
 */

export type DoriaShot =
  | "doria-night"
  | "doria-run-in"
  | "doria-closing"
  | "doria-hit"
  | "doria-crushed"
  | "doria-list"
  | "doria-boats"
  | "doria-ile"
  | "doria-dawn"
  | "doria-air"
  | "doria-capsize"
  | "doria-going"
  | "doria-wreck";

export const DORIA_SHOTS: readonly DoriaShot[] = [
  "doria-night",
  "doria-run-in",
  "doria-closing",
  "doria-hit",
  "doria-crushed",
  "doria-list",
  "doria-boats",
  "doria-ile",
  "doria-dawn",
  "doria-air",
  "doria-capsize",
  "doria-going",
  "doria-wreck",
];

/** The wide shot holding both ships from this long before contact (s). */
export const DORIA_CLOSING_S = 10;
/** The blow, close, until this long after contact (shown s). */
export const DORIA_HIT_SHOT_S = 8;
/** Then the Stockholm's crushed bow as she backs off, until this (shown s). */
export const DORIA_CRUSHED_S = 40;
/** Her boats from her first boat (or this, with none). */
const BOATS_FALLBACK_S = doriaShownAt(23, 40);
/** Dawn behind her from 4:40 AM to 6:30. */
export const DORIA_DAWN_S = doriaShownAt(4, 40);
export const DORIA_AIR_S = doriaShownAt(6, 30);
/** Her capsize from the air from 8:50 AM (her list past 40°). */
export const DORIA_CAPSIZE_S = doriaShownAt(8, 50);
/** Her side's distance out from her centreline, with a margin (m). */
const CRUSHED_SIDE_M = 16;
/** Never look further past her than this for the Île de France (m). */
const ILE_LOOK_M = 130;
/** Her list: one sweep from her starboard bow to her beam and back (s). */
const LIST_SWEEP_S = 240;

function firstOf(events: readonly SimEvent[], kind: string): number | null {
  for (const e of events) if (e.kind === kind) return e.t;
  return null;
}

/** Which of her shots plays at shown time t (cinematic camera). */
export function doriaShot(
  track: Pick<SimTrack, "events" | "sankAtT">,
  t: number
): DoriaShot {
  if (t < -DORIA_CLOSING_S) return "doria-run-in";
  if (t < 0) return "doria-closing";
  const ev = track.events;
  const sternUnder = firstOf(ev, "stern-under") ?? track.sankAtT;
  if (sternUnder !== null && t >= sternUnder) return "doria-wreck";
  const going = firstOf(ev, "bow-under");
  if (going !== null && t >= going - 20) return "doria-going";
  if (t >= DORIA_CAPSIZE_S) return "doria-capsize";
  if (t >= DORIA_AIR_S) return "doria-air";
  if (t >= DORIA_DAWN_S) return "doria-dawn";
  if (t >= ILE_COMES_S) return "doria-ile";
  if (t < DORIA_HIT_SHOT_S) return "doria-hit";
  if (t < DORIA_CRUSHED_S) return "doria-crushed";
  const boat = firstOf(ev, "boat-lowered") ?? BOATS_FALLBACK_S;
  if (t >= boat) return "doria-boats";
  return "doria-list";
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

const ile: IlePose = { x: 0, y: 0, yaw: 0, shown: 0 };

/** The camera for one of her shots. */
export function doriaView(shot: DoriaShot, ctx: ShotContext): View {
  const b = main(ctx);
  const floor = -ctx.seaDepthM;
  const hitX = ctx.hitX ?? DORIA_HIT_X;
  // The struck side's: every offset out from her side below is to
  // starboard (y < 0), mirrored for a port-side blow.
  const m: 1 | -1 = ctx.hitSide === "port" ? -1 : 1;
  const hit = shipToThree(b, [hitX, m * -12, 12]);
  switch (shot) {
    case "doria-night": {
      // The title's ship in the fog: circling slowly off her starboard bow.
      const a = 0.55 + ctx.wall * 0.004;
      return {
        pos: levelToThree(b, [Math.cos(a) * 230, -Math.sin(a) * 230, 34]),
        target: shipToThree(b, [10, 0, 18]),
      };
    }
    case "doria-run-in": {
      // Just off her starboard bridge wing, looking out where her officers
      // saw the Stockholm's lights: her bow coming in out of the fog. The
      // target is a short way along that look (a portrait pull-back stays
      // by her rail).
      const ram = ctx.rammerAt ?? levelToThree(b, [hitX - 40, m * -260, 6]);
      const sway = Math.sin(ctx.wall * 0.05) * 1.5;
      const pos = levelToThree(b, [hitX + 40, m * -18, 27 + sway]);
      return { pos, target: toward(pos, between(hit, ram, 0.8, 7), 4) };
    }
    case "doria-closing": {
      // Off her starboard bow, looking aft along her lit side and out:
      // both ships in the frame as the Stockholm's bow closes.
      const ram = ctx.rammerAt ?? levelToThree(b, [hitX - 30, m * -140, 6]);
      return {
        pos: levelToThree(b, [hitX + 170, m * -120, 34]),
        target: between(hit, ram, 0.45, 8),
      };
    }
    case "doria-hit": {
      // Low off her starboard side ahead of the hit, looking aft at the
      // blow: the Stockholm's bow in her side, the spray; pulling back a
      // little as she sweeps past.
      const k = 1 + Math.min(Math.max(0, ctx.t), DORIA_HIT_SHOT_S) / 16;
      return {
        pos: levelToThree(b, [hitX + 60 * k, m * -80 * k, 13 + 4 * k]),
        target: shipToThree(b, [hitX - 10, m * -12, 10]),
      };
    }
    case "doria-crushed": {
      // The Stockholm backing off: low off the Doria's struck side,
      // forward of the Stockholm's crushed stem and always outside the
      // Doria's side (her bow is still in it at first), looking at the
      // crumpled stem with the Doria's lit side beyond.
      const bow = ctx.rammerBowAt;
      if (!bow) {
        return {
          pos: levelToThree(b, [hitX + 50, m * -70, 10]),
          target: shipToThree(b, [hitX - 10, m * -16, 8]),
        };
      }
      // The stem in the Doria's level frame.
      const cy = Math.cos(b.yaw);
      const sy = Math.sin(b.yaw);
      const dx = bow[0] - b.x;
      const dy = -bow[2] - b.y;
      const along = cy * dx + sy * dy;
      const out = Math.max(CRUSHED_SIDE_M, m * -(-sy * dx + cy * dy));
      return {
        pos: levelToThree(b, [along + 50, m * -(out + 42), 10]),
        target: [bow[0], 6, bow[2]],
      };
    }
    case "doria-list": {
      // Off her starboard bow, sweeping slowly from nearly ahead to her
      // beam and back: she lies over toward us, her boat deck tipping.
      const u = (ctx.t - DORIA_CRUSHED_S) / LIST_SWEEP_S;
      const a = 0.3 + 0.35 * (1 - Math.cos(u * Math.PI * 2));
      return {
        pos: levelToThree(b, [Math.cos(a) * 230, m * -Math.sin(a) * 230, 42]),
        target: shipToThree(b, [0, m * -4, 16]),
      };
    }
    case "doria-boats": {
      // High off her starboard beam, drifting aft to forward, looking
      // down on her deck tipped toward us: the starboard davits empty,
      // their falls down to the sea and the boats pulling away below, the
      // port boats still in their davits high on the far side.
      const x = -60 + 50 * Math.sin(ctx.wall * 0.02);
      const tgt = shipToThree(b, [5, 0, 18]);
      return { pos: levelToThree(b, [x, m * -125, 62]), target: tgt };
    }
    case "doria-ile": {
      // High off her port quarter, over her: her deck tipped away, her
      // boats down her far side, and the Île de France lit up beyond.
      ilePoseInto(b, ctx.t, ile);
      const her = levelToThree(b, [0, 0, 10]);
      const far: V3 = [ile.x, 12, -ile.y];
      const pos = levelToThree(b, [-150, m * 175, 85]);
      // While she is still far off, the Doria stays in the frame.
      const off = Math.hypot(far[0] - her[0], far[2] - her[2]);
      const k = Math.min(0.3, ILE_LOOK_M / Math.max(1, off));
      return { pos, target: between(her, far, k, 4) };
    }
    case "doria-dawn": {
      // Low off her starboard bow looking aft along her side: the dawn
      // over her quarter (the sun rises astern of her heading).
      const tgt = shipToThree(b, [-30, m * -10, 14]);
      tgt[1] = Math.max(tgt[1], 8);
      return { pos: levelToThree(b, [250, m * -150, 16]), target: tgt };
    }
    case "doria-air": {
      // The morning from the air (the photographers' plane): circling
      // slowly, high off her starboard side, looking down on her lying
      // over in the clear morning, her boats gone, the rescue ships off.
      const a = 0.9 + ctx.wall * 0.01;
      return {
        pos: levelToThree(b, [
          Math.cos(a) * 330,
          m * -Math.abs(Math.sin(a)) * 330 - m * 60,
          210,
        ]),
        target: shipToThree(b, [0, 0, 10]),
      };
    }
    case "doria-capsize": {
      // From the air off her port bow: she rolls away onto her side, her
      // port side and her bottom rising toward the sky over the empty
      // morning sea (the Île de France left for New York at dawn).
      const tgt = levelToThree(b, [10, m * -10, 6]);
      return { pos: levelToThree(b, [210, m * 190, 100]), target: tgt };
    }
    case "doria-going": {
      // From the air over her port quarter, as Harry Trask's photograph:
      // her stern and her port screw going under, the white water round
      // her.
      const tgt = levelToThree(b, [-70, 0, 2]);
      return { pos: levelToThree(b, [-260, m * 140, 190]), target: tgt };
    }
    case "doria-wreck": {
      // Under water off her deck side once she lies on her starboard side,
      // aft of her middle: along her decks to her bow, drifting slowly,
      // 75 m down.
      const tgt = shipToThree(b, [25, 0, 12]);
      tgt[1] = Math.min(-10, Math.max(tgt[1], floor + 8));
      const x = -70 + Math.sin(ctx.wall * 0.03) * 25;
      const h = Math.min(-8, Math.max(floor + 18, tgt[1] + 12));
      return { pos: levelToThree(b, [x, m * -95, h]), target: tgt };
    }
  }
}
