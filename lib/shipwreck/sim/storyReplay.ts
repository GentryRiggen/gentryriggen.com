import type { RunOpening, ShipSpec } from "../ships/types";
import { rotateYaw } from "./body";
import type { SimEvent } from "./events";
import type { SimOptions, SimRunner } from "./run";
import type { BodyPose, SimFrame, SimTrack, TrackHole } from "./track";

/**
 * "Just like the real wreck" (1.29): another ship in a story (a crossover,
 * `crossover.ts`) that goes down the way the story's own ship did, at the
 * same pace, instead of by her own physics. A rule, not physics: the
 * story's ship runs her own real night in the sim and each frame is laid
 * onto the crossover's hull.
 *
 * - Poses: each body keeps the story's angles. A reference point (her
 *   waterline at midships; after a break, the middle of each part at her
 *   waterline) is placed where the story's same point was, so she floats
 *   at her own draught. A part on the floor is lifted or lowered so her
 *   lowest corner sits where the story's lowest corner did.
 * - The $1 Yacht's lake is deeper for a guest (`quarry.ts`): every point
 *   goes down as many times farther, so she lands on her own floor. Every
 *   other story's sea is as deep for any ship.
 * - The $1 Yacht in another ship's story (`smallCraft`): a liner's middle
 *   is tens of metres up or down while one of her ends is still at the
 *   surface, where a 17 m boat would hang in the air or drop in one frame.
 *   So she stays by the surface in the story's pose, her heights shrunk as
 *   she is, until the story's ship lands or goes under; then she falls to
 *   her place on the floor at a boat's own pace (`smallBoatFall`).
 * - The break comes at the same moment, at the same share of her length.
 * - Water: each of her compartments takes the fill of the story's
 *   compartment at the same share of the length; her named boxes take the
 *   nearest named box's, when the story has any.
 * - Holes (1.53): the story's holes moved onto her hull the way a
 *   crossover's openings are (the same share of her length, breadth and
 *   height), each frame's flow scaled with the hole's area so the water
 *   rushes in as fast: the scene's white water at them (`holeM3s`).
 * - Events: the story's, less the ones that name things she may not have
 *   (a funnel, a hatch, a lifeboat): her funnels fall only by number if
 *   she has that funnel, her hatches only if she has that hatch, and her
 *   own lifeboats go down as the crossover lowers them (`scriptedFor`),
 *   until the story's ship went under.
 */
export function createStoryReplayRunner(
  spec: ShipSpec,
  story: ShipSpec,
  makeRunner: (
    spec: ShipSpec,
    openings: readonly RunOpening[],
    options: SimOptions
  ) => SimRunner,
  options: SimOptions = {}
): SimRunner {
  const inner = makeRunner(story, story.realNight, {
    ...options,
    // The story's own real night, whatever the crossover's choices were.
    portholesOpen: true,
    storm: "real",
    doorsClosed: false,
    enginesStopped: false,
    toSea: false,
    ...(story.cause === "wave" ? { wave: "real" as const } : {}),
    // The fire's real water, her sea cocks shut (the real night).
    ...(story.cause === "fire"
      ? { fireWater: "real" as const, seaCocks: false }
      : {}),
    // The wind's real afternoon: no extra ballast, both gusts.
    ...(story.cause === "gust" ? { ballast: false, gusts: true } : {}),
    // The airstrike's real day: the torpedoes, the blasts, the scuttling.
    ...(story.cause === "airstrike"
      ? { fuelPurged: false, aerialTorpedoes: true, scuttle: true }
      : {}),
    // The car fire's real tow: the rough seas of her last morning.
    ...(story.calmTow ? { calmTow: false } : {}),
    ...(story.cause === "snag" || story.cause === "melt"
      ? { slowIn: false, steerClear: false, doorsClosed: false }
      : {}),
    // The sandbar's real evening: low water, her speed, onto the bar.
    ...(story.cause === "sandbar"
      ? { highTide: false, slowIn: false, steerClear: false }
      : {}),
  });
  const map = replayMap(spec, story);
  const frames: SimFrame[] = [];
  let seen: SimFrame[] | null = null;
  let cache: SimTrack | null = null;
  let cacheKey = "";

  const mapped = (): SimTrack => {
    const src = inner.track();
    // A new run's arrays (never expected): start over.
    if (seen !== src.frames) {
      seen = src.frames;
      frames.length = 0;
    }
    for (let i = frames.length; i < src.frames.length; i += 1)
      frames.push(map.frame(src.frames[i], src.breakX, src.sankAtT));
    const key = `${frames.length}:${src.events.length}:${inner.done}:${src.breakX}:${src.sankAtT}`;
    if (cache && key === cacheKey) return cache;
    cacheKey = key;
    const holes = src.holes ? map.holes(src.holes) : undefined;
    cache = {
      ...src,
      frames,
      ...(holes ? { holes } : {}),
      events: map.events(src, inner.done),
      breakX: src.breakX === null ? null : src.breakX * map.fx,
    };
    return cache;
  };

  return {
    advance(budgetMs) {
      return inner.advance(budgetMs);
    },
    get done() {
      return inner.done;
    },
    progress() {
      return inner.progress();
    },
    track() {
      return mapped();
    },
  };
}

interface ReplayMap {
  /** Her length over the story's. */
  fx: number;
  /** `storySankAtT`: when the story's ship went under (null: not yet, or
   *  never). Frames come in order. */
  frame(
    f: SimFrame,
    storyBreakX: number | null,
    storySankAtT?: number | null
  ): SimFrame;
  /** The story's holes on her hull (the same array for the same input:
   *  the scene caches per array). */
  holes(src: readonly TrackHole[]): TrackHole[];
  events(src: SimTrack, done: boolean): SimEvent[];
}

/** The tallest point of a hull over its keel (m): hull or superstructure. */
function topOf(s: ShipSpec): number {
  let top = s.depth;
  for (const b of s.superstructure) top = Math.max(top, b.topZ);
  return top;
}

/** The middle of a part along the hull (ship frame x), and its ends. */
function partRange(
  part: BodyPose["part"],
  lbp: number,
  breakX: number | null
): [number, number] {
  const aft = -lbp / 2;
  const fwd = lbp / 2;
  if (part === "whole" || breakX === null) return [aft, fwd];
  return part === "bow" ? [breakX, fwd] : [aft, breakX];
}

/** The earth z of the lowest corner of a part's box in a pose. */
function lowestZ(
  pose: BodyPose,
  range: [number, number],
  halfBeam: number,
  top: number
): number {
  let low = Infinity;
  for (const x of range)
    for (const y of [-halfBeam, halfBeam])
      for (const z of [0, top]) {
        const r = rotateYaw(pose.yaw, pose.pitch, pose.roll, x, y, z);
        low = Math.min(low, pose.z + r[2]);
      }
  return low;
}

/** A small boat falls through the water about this fast (m per shown s,
 *  ours), or, where the story shows a fall sped up, this many times the
 *  story ship's own speed. */
const SMALL_BOAT_FALL_MS = 5;
const SMALL_BOAT_FALL_SHARE = 2;

/**
 * A small boat's height in a replay, frame by frame: `near` (by the
 * surface) until she is `going`, then down to `target` (on the floor, or
 * following the story's ship) no faster than she would fall. `storyZ`:
 * the story's own ship's height, for her speed.
 */
function smallBoatFall(): (
  t: number,
  near: number,
  target: number,
  going: boolean,
  storyZ: number
) => number {
  let last: { t: number; z: number; storyZ: number } | null = null;
  return (t, near, target, going, storyZ) => {
    if (last && t <= last.t) last = null;
    let z = near;
    if (going && last) {
      const dt = t - last.t;
      const story = Math.abs(storyZ - last.storyZ) / dt;
      const most =
        dt * Math.max(SMALL_BOAT_FALL_MS, story * SMALL_BOAT_FALL_SHARE);
      z = last.z + Math.min(most, Math.max(-most, target - last.z));
    }
    last = { t, z, storyZ };
    return z;
  };
}

export function replayMap(spec: ShipSpec, story: ShipSpec): ReplayMap {
  const fx = spec.lbp / story.lbp;
  const hostTop = topOf(spec);
  const storyTop = topOf(story);
  // 1 but in the $1 Yacht's lake, deeper for a guest.
  const deeper = spec.seaDepthM / story.seaDepthM;

  // Each of her compartments: the story's at the same share of the length.
  const storyComps = story.compartments;
  const storyAt = (x: number): number => {
    let best = -1;
    let bestD = Infinity;
    storyComps.forEach((c, k) => {
      const inside = c.fromX <= x && x < c.toX;
      const main = !c.span || c.span.side === "centre";
      const d = inside ? (main ? -2 : -1) : Math.abs((c.fromX + c.toX) / 2 - x);
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    });
    return best;
  };
  const waterFrom = spec.compartments.map((c) =>
    storyAt((c.fromX + c.toX) / 2 / fx)
  );

  // Her named boxes: the story's nearest named box (by its middle). Both
  // arrays run over every superstructure box (`SimFrame.boxWater`).
  const named = (s: ShipSpec) =>
    s.superstructure
      .map((b, k) => ({ b, k }))
      .filter(({ b }) => b.id !== undefined);
  const storyBoxes = named(story);
  const hostNamed = spec.superstructure.some((b) => b.id !== undefined);
  const boxFrom =
    storyBoxes.length > 0 && hostNamed
      ? spec.superstructure.map((b) => {
          if (b.id === undefined) return -1;
          const mid = (b.fromX + b.toX) / 2 / fx;
          return storyBoxes
            .map(({ b: sb, k }) => ({
              k,
              d: Math.abs((sb.fromX + sb.toX) / 2 - mid),
            }))
            .sort((a, c) => a.d - c.d)[0].k;
        })
      : null;

  const tonnes = spec.displacementT / story.displacementT;

  // Story heights onto hers: under the waterline by draught, above it by
  // freeboard (as a crossover's openings are moved, `crossover.ts`).
  const fy = spec.beam / story.beam;
  const z = (v: number): number => {
    if (v <= story.draught) return (v / story.draught) * spec.draught;
    const free = (v - story.draught) / Math.max(1, story.depth - story.draught);
    return spec.draught + free * (spec.depth - spec.draught);
  };
  // A hole's area grows with her length and draught; its flow with it, so
  // the sea comes in at the story's speed.
  const areaScale = fx * (spec.draught / story.draught);
  const roomAt = (x: number): number => {
    const comps = spec.compartments;
    let best = 0;
    let bestD = Infinity;
    comps.forEach((c, k) => {
      const inside = c.fromX <= x && x < c.toX;
      const main = !c.span || c.span.side === "centre";
      const d = inside ? (main ? -2 : -1) : Math.abs((c.fromX + c.toX) / 2 - x);
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    });
    return best;
  };
  const boxAt = (x: number): number => {
    let best = -1;
    let bestD = Infinity;
    spec.superstructure.forEach((b, k) => {
      const d =
        b.fromX <= x && x < b.toX ? -1 : Math.abs((b.fromX + b.toX) / 2 - x);
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    });
    return best;
  };
  let holesFor: readonly TrackHole[] | null = null;
  let holesOut: TrackHole[] = [];

  const fall = spec.smallCraft ? smallBoatFall() : null;
  const pose = (
    p: BodyPose,
    breakX: number | null,
    grounded: boolean
  ): BodyPose => {
    const sRange = partRange(p.part, story.lbp, breakX);
    const hRange = partRange(
      p.part,
      spec.lbp,
      breakX === null ? null : breakX * fx
    );
    const sMid = (sRange[0] + sRange[1]) / 2;
    const hMid = (hRange[0] + hRange[1]) / 2;
    const rs = rotateYaw(p.yaw, p.pitch, p.roll, sMid, 0, story.draught);
    const rh = rotateYaw(p.yaw, p.pitch, p.roll, hMid, 0, spec.draught);
    const out: BodyPose = {
      ...p,
      x: p.x + rs[0] - rh[0],
      y: p.y + rs[1] - rh[1],
      z: (p.z + rs[2]) * deeper - rh[2],
    };
    if (grounded) {
      const want = lowestZ(p, sRange, story.beam / 2, storyTop);
      const have = lowestZ(out, hRange, spec.beam / 2, hostTop);
      out.z += want * deeper - have;
    }
    return out;
  };
  /** As `pose` by the surface: the story point's height shrunk as she is. */
  const nearSurfaceZ = (p: BodyPose): number => {
    const rs = rotateYaw(p.yaw, p.pitch, p.roll, 0, 0, story.draught);
    const rh = rotateYaw(p.yaw, p.pitch, p.roll, 0, 0, spec.draught);
    return (p.z + rs[2]) * fx - rh[2];
  };

  return {
    fx,
    frame(f, storyBreakX, storySankAtT = null) {
      const broken = f.bodies.some((b) => b.part !== "whole");
      const breakX = broken ? storyBreakX : null;
      const frame: SimFrame = {
        t: f.t,
        realT: f.realT,
        bodies: f.bodies.map((b) =>
          pose(b, breakX, f.groundedParts.includes(b.part))
        ),
        water: waterFrom.map((k) => (k >= 0 ? (f.water[k] ?? 0) : 0)),
        waterAboardT: f.waterAboardT * tonnes,
        trimDeg: f.trimDeg,
        listDeg: f.listDeg,
        power: f.power,
        groundedParts: f.groundedParts,
      };
      if (fall) {
        // Her parts (if the story's ship broke) keep together.
        const going =
          f.groundedParts.length > 0 ||
          (storySankAtT !== null && f.t >= storySankAtT);
        const [first] = frame.bodies;
        const dz =
          fall(f.t, nearSurfaceZ(f.bodies[0]), first.z, going, f.bodies[0].z) -
          first.z;
        for (const b of frame.bodies) b.z += dz;
      }
      if (f.holeM3s) frame.holeM3s = f.holeM3s.map((q) => q * areaScale);
      if (boxFrom && f.boxWater)
        frame.boxWater = boxFrom.map((k) =>
          k >= 0 ? (f.boxWater?.[k] ?? 0) : 0
        );
      return frame;
    },
    holes(src) {
      if (src === holesFor) return holesOut;
      holesFor = src;
      holesOut = src.map((h) => {
        const x = h.x * fx;
        return {
          ...h,
          x,
          y: h.y * fy,
          zLow: z(h.zLow),
          zHigh: z(h.zHigh),
          areaM2: h.areaM2 * areaScale,
          // A deckhouse hole stays one: her deckhouse there.
          room: h.room < 0 ? -1 : roomAt(x),
          box: h.room < 0 ? boxAt(x) : -1,
        };
      });
      return holesOut;
    },
    events(src, done) {
      const funnels = spec.funnels;
      const hatches = (spec.deckOpenings ?? []).filter(
        (d) => d.kind === "hatch"
      ).length;
      const out = src.events.filter((e) => {
        switch (e.kind) {
          case "boat-lowered":
          case "last-boat":
            return false;
          case "funnel-falls":
            return (
              e.index !== undefined &&
              funnels[e.index] !== undefined &&
              funnels[e.index].falls !== false
            );
          case "hatch-fails":
            return e.index !== undefined && e.index <= hatches;
          default:
            return true;
        }
      });
      // Her own boats, as the crossover lowers them, until the story's
      // ship went under (or the run so far, while it is computing).
      const under =
        src.events.find((e) => e.kind === "stern-under")?.t ??
        src.sankAtT ??
        (done ? src.endT : (src.frames[src.frames.length - 1]?.t ?? 0));
      const boats = spec.scripted.filter(
        (e) => e.kind === "boat-lowered" && e.t < under
      );
      for (const e of boats)
        out.push({ t: e.t, realT: e.t, kind: "boat-lowered", index: e.index });
      const last = boats[boats.length - 1];
      if (last && (done || src.sankAtT !== null))
        out.push({
          t: last.t,
          realT: last.t,
          kind: "last-boat",
          index: last.index,
        });
      return out.sort((a, b) => a.t - b.t);
    },
  };
}
