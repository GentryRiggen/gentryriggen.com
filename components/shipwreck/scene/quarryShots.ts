import { leanFromUpright } from "@/lib/shipwreck/lean";
import { getShip } from "@/lib/shipwreck/ships";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import { winterhaven } from "@/lib/shipwreck/ships/winterhaven";
import { lakeScaleFor } from "@/lib/shipwreck/ships/quarry";
import type { BodyPose, SimFrame, SimTrack } from "@/lib/shipwreck/sim/track";
import {
  levelToThree,
  shipToThree,
  type ShotContext,
  type V3,
  type View,
} from "./cameraMath";

/**
 * The $1 Yacht's morning on camera (README "The $1 Yacht's quarry"): the
 * crane setting her down; from high over the ledge; low by her leaking
 * stern; the first jump, with the motorboat waiting; her tipping, from off
 * her starboard quarter; her bow in the air; the last bubbles past the
 * people in the motorboat; and her on the bottom. Sized for her 17 m, and
 * grown with the lake (`lakeScaleFor`) for a bigger ship. Her moments are
 * the run's own (her tilt, when she goes under), so a What if or a guest
 * is framed by its own. Pure: the camera rig and the tests read the same
 * views.
 */

export type QuarryShot =
  | "quarry-float"
  | "quarry-launch"
  | "quarry-ledge"
  | "quarry-leak"
  | "quarry-jump"
  | "quarry-tip"
  | "quarry-bow"
  | "quarry-gone"
  | "quarry-under";

export const QUARRY_SHOTS: readonly QuarryShot[] = [
  "quarry-float",
  "quarry-launch",
  "quarry-ledge",
  "quarry-leak",
  "quarry-jump",
  "quarry-tip",
  "quarry-bow",
  "quarry-gone",
  "quarry-under",
];

/** Shown seconds (some around her own moments) each shot starts. */
export const QUARRY_SHOT_TIMES = {
  /** From over the ledge, once she is afloat. */
  ledge: 3,
  leak: 30,
  /** The first jump from this long before it; then her tipping. */
  jump: -4,
  tip: 14,
  /** Her last moments from this long before she goes under. */
  gone: -9,
  under: 19.5,
  /** A ship that has not tipped by now is watched floating. */
  float: 240,
} as const;

/** Her tilt (degrees) at the first jump, and with one end in the air. */
const JUMP_DEG = 6;
const UP_DEG = 19;

type ShotTrack = Pick<SimTrack, "sankAtT"> & Partial<Pick<SimTrack, "frames">>;

interface Moments {
  /** How many frames have been looked at (a run still computing grows). */
  seen: number;
  jump: number | null;
  up: number | null;
}
const memo = new WeakMap<readonly SimFrame[], Moments>();

function momentsOf(track: ShotTrack): Moments {
  const frames = track.frames;
  if (!frames) return { seen: 0, jump: null, up: null };
  let m = memo.get(frames);
  if (!m) {
    m = { seen: 0, jump: null, up: null };
    memo.set(frames, m);
  }
  for (; m.seen < frames.length && m.up === null; m.seen += 1) {
    const f = frames[m.seen];
    const tilt = Math.max(Math.abs(f.trimDeg), leanFromUpright(f.listDeg) / 2);
    if (f.t <= 0) continue;
    if (m.jump === null && tilt >= JUMP_DEG) m.jump = f.t;
    if (tilt >= UP_DEG) m.up = f.t;
  }
  return m;
}

/** Which of her shots plays at shown time t (cinematic camera). */
export function quarryShot(
  track: ShotTrack,
  t: number,
  /** Every leak plugged: she only floats (and drives away). */
  calm = false
): QuarryShot {
  const T = QUARRY_SHOT_TIMES;
  if (t < T.ledge) return "quarry-launch";
  if (t < T.leak) return "quarry-ledge";
  if (calm) return "quarry-float";
  const m = momentsOf(track);
  const gone = track.sankAtT;
  if (gone !== null && t >= gone + T.under) return "quarry-under";
  if (gone !== null && t >= gone + T.gone) return "quarry-gone";
  if (m.up !== null && t >= m.up) return "quarry-bow";
  if (m.jump !== null && t >= m.jump + T.tip) return "quarry-tip";
  if (m.jump !== null && t >= m.jump + T.jump) return "quarry-jump";
  return t >= T.float ? "quarry-float" : "quarry-leak";
}

/** A camera and what it looks at about her (level with the water): along
 *  her heading, to port, and over the water (m at her own size). */
interface Stand {
  pos: V3;
  target: V3;
}

const STANDS: Record<
  Exclude<QuarryShot, "quarry-float" | "quarry-under">,
  Stand
> = {
  // The sun behind us, the crane over the ledge beyond her.
  "quarry-launch": { pos: [17, -24, 5.5], target: [1, 0, 5] },
  // High over the water off her bow: the ledge, the crane, the people.
  "quarry-ledge": { pos: [19, -7, 35], target: [-3, 7.5, 0] },
  "quarry-leak": { pos: [-17, -10.5, 2.7], target: [-3, 0, 1.3] },
  "quarry-jump": { pos: [1.5, -24, 4.6], target: [0.8, -2, 1.6] },
  // Off her starboard quarter, a little over her deck.
  "quarry-tip": { pos: [-19.5, -8, 4.8], target: [-1.8, 0, 1.2] },
  // Her bow against the trees, the whole motorboat beside her.
  "quarry-bow": { pos: [23, -13, 3.4], target: [3.5, -4.2, 2] },
  // Past the motorboat to where she was.
  "quarry-gone": { pos: [15, -23, 4.6], target: [1.5, -2, 0.2] },
};

/** How many times bigger the lake (and so each shot) is for the ship. */
function scaleOf(ctx: ShotContext): number {
  const ship: ShipId = ctx.hull ?? ctx.ship ?? "winterhaven";
  return lakeScaleFor(getShip(ship), winterhaven);
}

function main(ctx: ShotContext): BodyPose {
  return (
    ctx.bodies.find((b) => b.part === "whole") ??
    ctx.bodies.find((b) => b.part === "stern") ??
    ctx.bodies[0]
  );
}

function scaled(p: V3, k: number): V3 {
  return [p[0] * k, p[1] * k, p[2] * k];
}

/** The camera for one of her shots. */
export function quarryView(shot: QuarryShot, ctx: ShotContext): View {
  const b = main(ctx);
  const k = scaleOf(ctx);
  if (shot === "quarry-under") return quarryUnderwater(ctx);
  if (shot === "quarry-float") {
    // Off her starboard bow, a slow swing, the ledge beyond her.
    const a = -0.85 + 0.16 * Math.sin(ctx.wall * 0.05);
    return {
      pos: levelToThree(b, scaled([29 * Math.cos(a), 29 * Math.sin(a), 6], k)),
      target: levelToThree(b, scaled([0, 0, 1.7], k)),
    };
  }
  const s = STANDS[shot];
  return {
    pos: levelToThree(b, scaled(s.pos, k)),
    target: levelToThree(b, scaled(s.target, k)),
  };
}

/** Low on the water off her starboard quarter: the "lifeboat" camera (the
 *  motorboat's view; the ledge is too near on her other side). */
export function quarryBoatView(ctx: ShotContext): View {
  const b = main(ctx);
  const k = scaleOf(ctx);
  const bob = Math.sin(ctx.wall * 0.7) * 0.05;
  return {
    pos: levelToThree(b, scaled([-17, -19, 1.5 + bob], k)),
    target: levelToThree(b, scaled([0, 0, 1.8], k)),
  };
}

/** Under water: swinging round her lake side (never into the rock on the
 *  other), under her while she is up there, over her on the bottom. */
export function quarryUnderwater(ctx: ShotContext): View {
  const k = scaleOf(ctx);
  const target = shipToThree(main(ctx), scaled([0, 0, 1.5], k));
  const floor = -ctx.seaDepthM;
  const y = target[1] < floor + 5 * k ? target[1] + 3 * k : target[1] - 2 * k;
  const a = 1.35 + 0.95 * Math.sin(ctx.wall * 0.04 - 0.5);
  return {
    pos: [
      target[0] + Math.cos(a) * 14 * k,
      Math.max(Math.min(y, -0.9 * k), floor + 3 * k),
      target[2] + Math.sin(a) * 14 * k,
    ],
    target,
  };
}
