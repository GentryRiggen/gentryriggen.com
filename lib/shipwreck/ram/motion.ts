import { HAWKE } from "./hawke";
import type { RammerSpec } from "./types";

/**
 * A rammer's way in and out (spec R11, R12): where she is at shown time
 * `t` (s after contact; the run-in is negative), worked out from the
 * struck ship's pose at contact alone. Pure: seeking anywhere is right,
 * and nothing is kept between calls.
 *
 * Frame: the sim's earth frame, as the track's bodies (x, y with y to
 * port, `heading` a yaw off +x toward +y, as `BodyPose.yaw`). The scene
 * puts it on the sea as `shipToThree` does (three x = x, z = -y, the
 * rotation about three's y = heading).
 *
 * The path, all of it ours (no source gives the Hawke's track, only that
 * the two ran down the Solent side by side, the Hawke on the Olympic's
 * starboard side, and that she swung to port into her quarter [WB]):
 *
 * 1. Before the turn: steaming the target's course at `speedKn` on the
 *    struck side, about 60 m out (her nearest side 40 m or more off the
 *    target's).
 * 2. The turn: helm over at `TURN_DEG_S` toward her, an arc of radius
 *    v / ω, until she heads `angleDeg` across the target's course.
 * 3. `FINAL_S` steady on that course, closing, until her bow's ram meets
 *    the target's side at `hitX` (`halfBreadthM` out from her centreline).
 * 4. Contact: her bow is crushed (`smashed` 0 to 1 in `SMASH_S`), she
 *    recoils off the side (`RECOIL_*`), heels away about `HEEL_PEAK_DEG`
 *    and rights in a few seconds ("nearly capsized" [WP-O]), her bow
 *    swings round toward the target's course (`SWING_*`), and she loses
 *    her way (`ALONG_TAU_S`, from no more than `ALONG_SHARE` of the
 *    target's speed): the target steams on and she falls astern, drifting.
 *
 * The run-in is laid out on the sea from the fixed point where the blow
 * lands (the target's side at `hitX`, where she is at contact), at the
 * rammer's own speed: `speedMs` is not read before contact. The target
 * runs in along her heading at her own speed (the scene runs her back at
 * `headway.startMs`), so contact is exact whatever her speed, but the
 * rammer is abreast of her after half before the turn only when the two
 * speeds are close: the Hawke's 17 kn beside the Olympic's 16 kn on the
 * real afternoon, and every ship in that story, which keeps the story's
 * headway. A much slower target would have her come up from astern
 * instead (a faster one would see her start ahead). After contact the
 * rammer moves on her own, so whatever the target does, her way is the
 * same.
 *
 * The straight path (`path: "straight"`, ram mode, spec R13): no beside
 * run and no turn. She is on her final course (`angleDeg` off the target's,
 * 90° in ram mode) for the whole run-in, at `speedKn`, laid out back along
 * that course from the fixed hit point, so her bow tip is on the target's
 * side at `hitX` at 0 whatever the target's speed, a stopped target
 * included. After contact she moves as on the beside path (the same
 * smash, recoil, swing and loss of way). Her bow tip is `bowXM` ahead of
 * her origin (her own stem; missing: the Hawke's `RAMMER_BOW_X`).
 *
 * Her bow in the side (the Storstad's in the Empress's): `holdS` keeps it
 * there that long after contact before the recoil, swing, heel and loss
 * of way start (`afterMotionS`); `staysIn` keeps it there for good (the
 * What if where she does not back out). Her crush and drive are the same.
 * `driftMs` keeps her drifting out from the side after her recoil (into
 * the fog), so she does not lie alongside a stopped ship for good.
 *
 * Steering works (`passBy`, the American Heritage's What if): she never
 * turns in. She keeps her course along the struck ship's line (the
 * tanker's upbound course, the riverboat lying bow upstream), at
 * `speedKn`, `PASS_BY_OFF_M` out from the struck side, her middle abreast
 * the hit point at contact; nothing is crushed and she never heels.
 */

/**
 * Steering works (`RammerSpec.passBy`, the American Heritage's What if):
 * how far out from the struck side her centreline runs as she steams past
 * (m, ours). The Atlantic Asphalt's 23.5 m beam leaves about 60 m of river
 * between her side and the riverboat's (R9: "about 60 m off").
 */
export const PASS_BY_OFF_M = 72;

/** The rammer's bow tip (her ram's forefoot) ahead of her origin (m). */
export const RAMMER_BOW_X = HAWKE.loaM / 2;
/** How deep her ram's tip is under the water (m): the model's forefoot. */
export const RAM_DEPTH_M = 3;
/** Her turn toward the target, helm hard over (degrees a second; ours). */
export const TURN_DEG_S = 2;
/** Seconds steady on her closing course before the blow (ours). */
export const FINAL_S = 6;
/** Seconds her bow takes to crush. */
export const SMASH_S = 1;
/** Her recoil off the side: speed (m/s) and its decay (s). */
export const RECOIL_MS = 2.5;
export const RECOIL_TAU_S = 8;
/** Her bow swinging round: the share of the angle she keeps, and its decay (s). */
export const SWING_KEEP = 0.15;
export const SWING_TAU_S = 5;
/** Her way along after the blow decays this fast (s). */
export const ALONG_TAU_S = 15;
/** ...from at most this share of the target's speed (she falls astern). */
export const ALONG_SHARE = 0.9;
/** Her heel away from the target: its peak (degrees) and when (s). */
export const HEEL_PEAK_DEG = 10;
export const HEEL_AT_S = 2.5;
/** The spray at the blow lasts this long (s). */
export const SPRAY_S = 4;
/** The least half-breadth taken for the struck side (m): near a pointed
 *  end, or under a cut-up stern, her hull can be nothing wide at the ram's
 *  depth, and her bow would then strike her centreline. */
export const MIN_SIDE_HALF_M = 0.5;

/** Her side's half-breadth at the blow for `RammerTarget.halfBreadthM`,
 *  from the hull's measure there: never under `MIN_SIDE_HALF_M`. */
export function sideHalfBreadth(measured: number): number {
  return Number.isFinite(measured)
    ? Math.max(MIN_SIDE_HALF_M, measured)
    : MIN_SIDE_HALF_M;
}

const KN = 0.514444;
const RAD = Math.PI / 180;

/** The struck ship at contact (sim earth frame). */
export interface RammerTarget {
  x: number;
  y: number;
  /** Her yaw (rad, off +x toward +y). */
  heading: number;
  /** Her speed at contact (m/s). */
  speedMs: number;
  /**
   * Her half-breadth at `hitX` at the ram's depth (m): where her side is.
   * From the run's own hull (a crossover's, not the Olympic's).
   */
  halfBreadthM: number;
}

export interface RammerPose {
  /** Her origin (midships, at the waterline), sim earth frame. */
  x: number;
  y: number;
  /** Her yaw (rad). */
  heading: number;
  /** Her heel away from the struck ship (degrees, ≥ 0). */
  heelDeg: number;
  /** How crushed her bow is (0 whole, 1 smashed). */
  smashed: number;
}

export function createRammerPose(): RammerPose {
  return { x: 0, y: 0, heading: 0, heelDeg: 0, smashed: 0 };
}

/** Her bow tip ahead of her origin (m): her own (`bowXM`), else the
 *  Hawke's (`RAMMER_BOW_X`). */
export function rammerBowX(rammer: Pick<RammerSpec, "bowXM">): number {
  return rammer.bowXM ?? RAMMER_BOW_X;
}

/** Seconds before contact she puts her helm over (negative). On the
 *  straight path she never turns: she is on her final course from the
 *  start of her run-in (`-approachS`). */
export function rammerTurnAtS(
  rammer: Pick<RammerSpec, "angleDeg"> &
    Partial<Pick<RammerSpec, "path" | "approachS">>
): number {
  if (rammer.path === "straight") return -(rammer.approachS ?? 0);
  return -(FINAL_S + Math.abs(rammer.angleDeg) / TURN_DEG_S);
}

/**
 * Where the rammer is at shown time `t`. Pass `out` to reuse one pose
 * (the per-frame path: nothing is allocated).
 */
export function rammerPose(
  rammer: RammerSpec,
  t: number,
  target: RammerTarget,
  out: RammerPose = createRammerPose()
): RammerPose {
  // The hit frame: u along the target's course at contact, v out from
  // her struck side; the origin her side at hitX.
  const s = rammer.side === "port" ? 1 : -1;
  const ch = Math.cos(target.heading);
  const sh = Math.sin(target.heading);
  // Her heading in the hit frame at contact: turned in toward the side.
  const ac = -Math.abs(rammer.angleDeg) * RAD;
  const vh = rammer.speedKn * KN;
  let u: number;
  let v: number;
  let a: number;
  let heel = 0;
  let smashed = 0;
  if (rammer.passBy) {
    // Steering works: straight on up the struck ship's line, out in the
    // river, her middle abreast the hit point at contact. Her bow's reach
    // is added back below, so this is her origin's path.
    a = 0;
    u = vh * t + rammerBowX(rammer);
    v = PASS_BY_OFF_M;
  } else if (t <= 0 && rammer.path === "straight") {
    // Straight in on her final course, back from the hit point.
    a = ac;
    u = vh * t * Math.cos(ac);
    v = vh * t * Math.sin(ac);
  } else if (t <= 0) {
    const tau = -t;
    const w = TURN_DEG_S * RAD;
    const turnS = Math.abs(ac) / w;
    const r = vh / w;
    // Where the turn ends (the closing run's start) and begins.
    const fu = -vh * FINAL_S * Math.cos(ac);
    const fv = -vh * FINAL_S * Math.sin(ac);
    const su = fu - r * Math.sin(Math.abs(ac));
    const sv = fv + r * (1 - Math.cos(ac));
    if (tau <= FINAL_S) {
      a = ac;
      u = -vh * tau * Math.cos(ac);
      v = -vh * tau * Math.sin(ac);
    } else if (tau <= FINAL_S + turnS) {
      // σ seconds into the turn: the arc toward her (v falling).
      const sig = FINAL_S + turnS - tau;
      const g = w * sig;
      a = -g;
      u = su + r * Math.sin(g);
      v = sv - r * (1 - Math.cos(g));
    } else {
      a = 0;
      u = su - vh * (tau - FINAL_S - turnS);
      v = sv;
    }
  } else {
    const k = Math.min(1, t / SMASH_S);
    smashed = k >= 1 ? 1 : k * k * (3 - 2 * k);
    // Her after-motion's clock: held at 0 while her bow stays in the side
    // (`holdS`; for good with `staysIn`), so she backs off only then.
    const ta = afterMotionS(rammer, t);
    a = ac * (SWING_KEEP + (1 - SWING_KEEP) * Math.exp(-ta / SWING_TAU_S));
    // Never sliding ahead along her side faster than she goes (a slower
    // or stopped target stops her bow dead, as a blow would).
    const va = Math.min(vh * Math.cos(ac), ALONG_SHARE * target.speedMs);
    u = va * ALONG_TAU_S * (1 - Math.exp(-ta / ALONG_TAU_S));
    v =
      RECOIL_MS * RECOIL_TAU_S * (1 - Math.exp(-ta / RECOIL_TAU_S)) +
      (rammer.driftMs ?? 0) * ta;
    const q = ta / HEEL_AT_S;
    heel = HEEL_PEAK_DEG * q * Math.exp(1 - q);
    // Ram mode: her bow drives on into the side along her own line while
    // it crushes (`approachM`), so her crushed stem stays at the side: it
    // is out from the side by her recoil plus (crush - approach) along her
    // swinging heading, never in (her crush, `crushM`, is never less than
    // the approach). Along her contact course instead, her swing would
    // carry a long crush's stem metres into the side.
    const drive = (rammer.approachM ?? 0) * smashed;
    if (drive > 0) {
      u += drive * Math.cos(a);
      v += drive * Math.sin(a);
    }
  }
  // Her origin: the bow tip less her bow's reach along her heading.
  const bowX = rammerBowX(rammer);
  const ou = u - bowX * Math.cos(a);
  const ov = v - bowX * Math.sin(a);
  // To the earth: the hit point, then u along her course and v out (the
  // struck side's normal: +y turned with her for port, -y for starboard).
  const hx = target.x + rammer.hitX * ch - s * target.halfBreadthM * sh;
  const hy = target.y + rammer.hitX * sh + s * target.halfBreadthM * ch;
  out.x = hx + ou * ch - s * ov * sh;
  out.y = hy + ou * sh + s * ov * ch;
  out.heading = target.heading + s * a;
  out.heelDeg = heel;
  out.smashed = smashed;
  return out;
}

/**
 * Seconds of her after-motion (recoil, swing, heel, loss of way) at shown
 * time `t` after contact: `t` less her hold (`holdS`), never below 0;
 * always 0 when her bow stays in (`staysIn`).
 */
export function afterMotionS(
  rammer: Pick<RammerSpec, "holdS" | "staysIn">,
  t: number
): number {
  if (rammer.staysIn) return 0;
  return Math.max(0, t - (rammer.holdS ?? 0));
}

/**
 * How far her stem is back from her uncrushed bow tip at shown time `t`
 * (m): her crush (`crushM`, missing 0) times how smashed she is. The
 * scene's crushed stem, her bow wave and the e2e checks read it.
 */
export function rammerCrushBack(
  rammer: Pick<RammerSpec, "crushM">,
  smashed: number
): number {
  return (rammer.crushM ?? 0) * smashed;
}

/** A sim body's place and attitude (the fields `rammerBody` reads). */
export interface RammerSimBody {
  part: "whole" | "bow" | "stern";
  z: number;
  pitch: number;
  roll: number;
}

/** The rammer's pose for the scene, as a sim `BodyPose` (ship frame: her
 *  keel at midships, `z` its earth height). */
export interface RammerBodyPose {
  part: "whole";
  x: number;
  y: number;
  z: number;
  pitch: number;
  roll: number;
  yaw: number;
}

export function createRammerBody(): RammerBodyPose {
  return { part: "whole", x: 0, y: 0, z: 0, pitch: 0, roll: 0, yaw: 0 };
}

/**
 * A ram-mode rammer's pose (spec R14): her place and heading from
 * `rammerPose` (the straight run-in, the blow, her recoil and loss of
 * way), her height, pitch and roll from her own sim's frame at that time
 * (her flooded bow down by the head, a sinking rammer going to the floor):
 * no scripted heel. A broken sim follows her bow part (a two-part rammer
 * is a follow-up). Before her track has a frame: afloat at her draught,
 * level. Pure; writes `out`.
 */
export function rammerBody(
  pose: Pick<RammerPose, "x" | "y" | "heading">,
  bodies: readonly RammerSimBody[] | null,
  draughtM: number,
  out: RammerBodyPose = createRammerBody()
): RammerBodyPose {
  let b: RammerSimBody | null = null;
  if (bodies)
    for (const k of bodies) {
      if (k.part === "bow") {
        b = k;
        break;
      }
      if (b === null) b = k;
    }
  out.x = pose.x;
  out.y = pose.y;
  out.yaw = pose.heading;
  out.z = b ? b.z : -draughtM;
  out.pitch = b ? b.pitch : 0;
  out.roll = b ? b.roll : 0;
  return out;
}

/**
 * The white water thrown up where her bow strikes (0..1) at shown time
 * `t`: a quick burst at contact, falling away over `SPRAY_S`. Not a
 * column: a bump, not a blast.
 */
export function rammerSpray(t: number): number {
  if (t < 0 || t > SPRAY_S) return 0;
  const u = t / SPRAY_S;
  return Math.min(1, u * 12) * (1 - u) * (1 - u);
}
