import {
  arrival,
  diveWater,
  findPosition,
  findUp,
  findsFor,
  treasureFor,
  placeSights,
  sightSolids,
  siteFor,
  subAt,
  subWorld,
  wreckLie,
  SUB_SPEED_MS,
  type SubState,
  type DiveSite,
  type SubWorld,
  type V3 as EarthV3,
} from "@/lib/shipwreck/dive";
import { storyIdOf, type ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import type { LightUniforms } from "@/components/shipwreck/model/materials";
import type { DiveRuntime } from "./runtime";
import type { WalkerView } from "./walkCamera";

/**
 * The dive's pure pieces for DiveRunner and CameraRig (no three.js, no
 * React): building a dive from the run, the way down, the sub's eyes and
 * the camera's numbers while diving (spec R1, R9, R10, R20).
 */

/** The way down's length (s, R10). */
export const LEAD_IN_S = 6;
/** The camera's near plane while diving (m): the window rim is close. */
export const DIVE_NEAR_M = 0.3;
/** Its field of view (degrees): a little sub's wide window. */
export const DIVE_FOV = 60;
/** The far plane is the water's visibility times this (R20)… */
export const DIVE_FAR_PER_VISIBILITY = 3;
/** …and at least this (m). */
export const DIVE_MIN_FAR_M = 120;

/** The camera's far plane in water with this visibility (m, R20). */
export function diveFar(visibilityM: number): number {
  if (!Number.isFinite(visibilityM)) return DIVE_MIN_FAR_M;
  return Math.max(DIVE_MIN_FAR_M, DIVE_FAR_PER_VISIBILITY * visibilityM);
}

/** A dive built from the run (everything but the live sub's steps). */
export interface BuiltDive {
  runtime: DiveRuntime;
  world: SubWorld;
  arrival: ReturnType<typeof arrival>;
}

/**
 * Builds a dive from the run's last frame (R3): her lie, her story's site
 * at its floor depth, her ship's finds placed on it (those that cannot be
 * shown, or that her `livery` does not draw, left out, R33), the sub at
 * the way down's start, looking where it will arrive looking.
 */
export function buildDive(
  track: SimTrack,
  spec: ShipSpec,
  found: readonly string[],
  livery: string | null = null
): BuiltDive {
  const lie = wreckLie(track, spec);
  const site = siteFor(storyIdOf(spec), lie.depthM, spec.id);
  const targets: DiveRuntime["targets"] = [];
  for (const f of findsFor(spec.id)) {
    // Not in the paint she wears (the Olympic's dazzle has no names).
    if (livery !== null && f.notInLiveries?.includes(livery)) continue;
    const pos = findPosition(f, lie, spec);
    if (pos)
      targets.push({
        id: f.id,
        pos,
        look: f.look,
        ...(f.fromItsSide ? { faces: findUp(f, lie, spec) } : {}),
      });
  }
  // Our pretend treasure (never one of her finds: `treasureFor`).
  const treasure = treasureFor(spec.id);
  const chestAt = treasure && findPosition(treasure, lie, spec);
  if (treasure && chestAt)
    targets.push({ id: treasure.id, pos: chestAt, look: treasure.look });
  const sights = placeSights(site.sights, lie, spec);
  const world = subWorld(lie, spec);
  if (sights.length > 0) world.solids = sightSolids(sights);
  const a = arrival(lie, spec, site.water.visibilityM);
  const sub = subAt(a.from, a.yaw, a.pitch);
  return {
    runtime: {
      site,
      water: diveWater(site, -sub.z),
      depthM: -sub.z,
      lie,
      targets,
      sights,
      sight: null,
      found: new Set(found),
      lit: null,
      bumps: 0,
      finds: 0,
      pings: 0,
      speed01: 0,
      arrivingS: LEAD_IN_S,
      sub,
    },
    world,
    arrival: a,
  };
}

/**
 * The way down `s` seconds in (R10): the sub sinks from the arrival's
 * start to its end, easing in and out, looking as it will arrive. Writes
 * `sub` in place (at rest); returns 0..1 of the way.
 */
export function leadIn(
  a: { from: EarthV3; to: EarthV3; yaw: number; pitch: number },
  s: number,
  sub: SubState
): number {
  const u = Number.isFinite(s) ? Math.min(1, Math.max(0, s / LEAD_IN_S)) : 1;
  const k = u * u * (3 - 2 * u);
  sub.x = a.from[0] + (a.to[0] - a.from[0]) * k;
  sub.y = a.from[1] + (a.to[1] - a.from[1]) * k;
  sub.z = a.from[2] + (a.to[2] - a.from[2]) * k;
  sub.yaw = a.yaw;
  sub.pitch = a.pitch;
  sub.vx = 0;
  sub.vy = 0;
  sub.vz = 0;
  return u;
}

/**
 * The sub's eyes as a first-person view (three.js axes: x, then earth z
 * up, then earth −y), its yaw and pitch as they are (the walk camera's
 * conventions: `viewDirection` honours the pitch). Into `out`.
 */
export function subEyes(sub: SubState, out: WalkerView): WalkerView {
  out.pos[0] = sub.x;
  out.pos[1] = sub.z;
  out.pos[2] = -sub.y;
  out.yaw = sub.yaw;
  out.pitch = sub.pitch;
  return out;
}

/** 0..1 of the sub's full speed now. */
export function subSpeed01(sub: SubState): number {
  const v = Math.hypot(sub.vx, sub.vy, sub.vz) / SUB_SPEED_MS;
  return Number.isFinite(v) ? Math.min(1, v) : 0;
}

/** The model handles' shared light uniforms the aged look reads. */
export type WreckUniforms = Pick<
  LightUniforms,
  | "uWreck"
  | "uWreckSilt"
  | "uWreckGrowth"
  | "uWreckGrowthAmount"
  | "uWreckOrigin"
>;

/**
 * Each growth kind's look on her plating (sRGB, share of her in patches)
 * and its lumps' second colour (`other`: each lump mixes the two): a
 * crust of sponges and weed ("sparse": the Britannic's "covered in marine
 * life", unnamed), olive-brown to rust-orange; paler and pinker with
 * anemones; a little green algae (the Concordia's two years: the seagrass
 * grows on the floor round her, not on her), or only its film (the $1
 * Yacht's lake); nothing on a bare wreck.
 */
export const GROWTH_LOOK: Record<
  DiveSite["growth"],
  { color: number; other: number; amount: number }
> = {
  sparse: { color: 0x857a58, other: 0xa0633a, amount: 0.4 },
  anemones: { color: 0xc4b0a2, other: 0xd88f7a, amount: 0.5 },
  seagrass: { color: 0x4f6e2a, other: 0x6f7a34, amount: 0.3 },
  algae: { color: 0x4f6e2a, other: 0x6f7a34, amount: 0.5 },
  none: { color: 0x9a8e6e, other: 0x857a58, amount: 0 },
};

/**
 * Ages her models' materials for the dive (R18): `uWreck` her site's age
 * (0..1), the silt her site's sediment, the growth her site's kind
 * (`GROWTH_LOOK`; none where she grows rusticles), the noise's origin her wreck's
 * middle (three.js axes). `site` null puts every model back (0).
 */
export function setWreckLook(
  lights: readonly (WreckUniforms | null | undefined)[],
  site: Pick<DiveSite, "age" | "sediment" | "growth" | "rusticles"> | null,
  centre: readonly number[] = [0, 0, 0]
): void {
  const age = site ? Math.min(1, Math.max(0, site.age)) : 0;
  for (const l of lights) {
    if (!l) continue;
    l.uWreck.value = Number.isFinite(age) ? age : 0;
    if (!site) continue;
    l.uWreckSilt.value.setHex(site.sediment);
    const growth = GROWTH_LOOK[site.growth] ?? GROWTH_LOOK.none;
    l.uWreckGrowth.value.setHex(growth.color);
    // A deep wreck's crust is her rusticles (the scene's mesh), not growth.
    l.uWreckGrowthAmount.value = site.rusticles ? 0 : growth.amount;
    // Earth (x, y port, z up) to three.js (x, y up, z starboard).
    l.uWreckOrigin.value.set(centre[0], centre[2], -centre[1]);
  }
}
