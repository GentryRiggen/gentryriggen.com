import { HEADWAY_STOP_HALF_LIFE_S, KNOT_MS } from "../sim/constants";
import { SHIPS, specFor } from "../ships";
import type { Compartment, Opening, ShipId, ShipSpec } from "../ships/types";
import { bowOf } from "./bow";
import type { RamDamage } from "./energy";
import { isRamSpec } from "./marker";
import { crushOpenings, ramOpenings } from "./openings";
import type { RammerKind } from "./types";

export { isRamSpec };

/**
 * Ram mode's runs (spec R4–R6, R9, R10, R12, R13): the struck ship's spec
 * and the rammer's, for a choice of rammer, where her bow hits, which
 * side, and whether the struck ship is steaming or stopped.
 *
 * Rulings:
 * - The sea (2.0, `RamChoice.sea`): the Hawke crash's (R4, "olympic", the
 *   default) or the Empress's fog on the St. Lawrence ("empress"). The
 *   struck ship is `specFor(target, sea)` (the story's own ship, or her
 *   crossover into it), with nothing of the story changed but her damage,
 *   her rammer and her way; the rammer is `specFor(kind, sea)`. The
 *   default sea leaves the cache key and every 1.x and 2.0 run as it was.
 * - HMS Hawke (or a rammer equal to her own ship, R2: the save falls back
 *   to the Hawke) plays the Hawke crash exactly as it is: the same spec
 *   object, no rammer's run, whatever sea is asked (the Hawke belongs to
 *   the Solent; the Empress's fog with no ship of the game in it would be
 *   the Storstad's own story, which the wreck picker already plays).
 * - A ram run's struck ship carries `rammer.ram` (`isRamSpec`), so the
 *   words tell ram mode's crash, never the Storstad's, in either sea.
 * - Her bow hits the middle of the chosen compartment (R12); none chosen,
 *   her middle compartment: the main room holding her midships (x = 0),
 *   as the Doria and the Empress were struck amidships. The side defaults
 *   to starboard (the Hawke's).
 * - The aim (2.0): the angle between the two courses (`angleDeg`, 20° to
 *   160°: under 90 from astern, over 90 from ahead; missing, square on,
 *   R6's 90°) and the rammer's speed (`speed`: Slow, Half or Full, a
 *   share of her service speed, `serviceSpeedKn`, R5; missing, Full).
 *   Missing and the explicit defaults are the same run, and 1.x's runs
 *   are unchanged to the last bit (`__tests__/ramPinned.test.ts`). The
 *   struck ship at the story's 16 knots or her own service speed if
 *   lower, or stopped (0); either way losing what way she has with the
 *   story's half-life (engines stopped at the blow).
 * - Her holes are `ramOpenings` (R9) as her `realNight`, so the existing
 *   run path works: `whatIfOpenings(spec, whatIfRealIds(spec))` is her
 *   `realNight` (`ramRunOpenings` says so in one call). A dent gives none.
 * - Her `rammer` is the straight run-in (`path: "straight"`, R13), 30 s,
 *   with the rammer's bow tip (`bowXM`) and crush (`crushM`) for the scene.
 * - The rammer's run (R10): her own crossover into the same story, her
 *   crushed bow's openings (`crushOpenings`) as her `realNight`, no rammer
 *   of her own, the same shelter. Her way: her speed along her course
 *   just after the blow (`RamDamage.rammerAfterMs`: square on, her share
 *   of the normal way the two ships share after a plastic blow, not 0 and
 *   not her service speed; at an angle, plus the way along the struck
 *   side she keeps, `v_R cos² θ`), losing it with the story's half-life
 *   (engines stopped after the blow). The sim decides whether she floats.
 * - Every spec is cached by its choice (as `specFor` caches crossovers),
 *   so the same choice gives the same object while it is cached: the
 *   last `RAM_RUN_CACHE_MAX` choices used (an LRU).
 */

/** The What-if choices of a ram run (R12). */
export interface RamChoice {
  /** The struck ship's compartment her bow hits (its middle). Missing:
   *  her middle compartment (`defaultRamCompartmentId`). */
  hitCompartmentId?: string;
  /** The struck side. Missing: starboard. */
  side?: "port" | "starboard";
  /** The struck ship stopped (an Empress-style blow). Missing: steaming. */
  stopped?: boolean;
  /** The blow's angle between the two courses (degrees, 2.0 aim): 90
   *  square on; under 90 she comes from astern (as the Hawke did), over
   *  90 from ahead. Clamped to `RAM_ANGLE_MIN_DEG`..`RAM_ANGLE_MAX_DEG`
   *  (`clampRamAngle`). Missing: `RAM_ANGLE_DEG`. */
  angleDeg?: number;
  /** The rammer's speed (2.0): a share of her service speed
   *  (`RAM_SPEED_FRACTION`). Missing: "full" (her service speed). */
  speed?: RamSpeed;
  /** The sea (2.0): the Hawke crash's sunny Solent afternoon ("olympic")
   *  or the Empress's foggy night on the St. Lawrence ("empress").
   *  Missing: "olympic". */
  sea?: RamSea;
}

/**
 * Ram mode's seas (2.0): the story whose sea, place, time and weather a
 * ram run plays in. The Olympic's Hawke crash (the Solent, 20 m, Cowes
 * Roads' shelter) and the Empress's night (fog on the St. Lawrence, 40 m,
 * no shelter): both collision stories, so the scene, the camera and the
 * marks already follow whatever rammer the spec carries.
 */
export type RamSea = "olympic" | "empress";
export const RAM_SEAS: readonly RamSea[] = ["olympic", "empress"];

/** Whether a value is a ram sea. */
export function isRamSea(v: unknown): v is RamSea {
  return v === "olympic" || v === "empress";
}

/** A choice's sea (missing or unknown: the Hawke crash's). */
export function ramSeaOfChoice(choice: Pick<RamChoice, "sea">): RamSea {
  return isRamSea(choice.sea) ? choice.sea : "olympic";
}

/** The rammer's speed choices (2.0): Slow, Half, Full (her service speed). */
export type RamSpeed = "slow" | "half" | "full";
export const RAM_SPEEDS: readonly RamSpeed[] = ["slow", "half", "full"];
/**
 * Each speed choice's share of her service speed (README, "The aim"):
 * Full is her service speed (1.x's). Half and Slow follow the engine-order
 * telegraph's "half ahead" and "slow ahead": one large bulk carrier's
 * table (Takagi, Tokyo University of Marine Science and Technology,
 * "Engine orders") gives 10.0 and 7.0 knots loaded against 11.9 at full
 * ahead (0.84, 0.59), and full ahead is a manoeuvring speed under her
 * full sea speed (the ICS pilot card lists both, ICS Bridge Procedures
 * Guide, checklist C1). Against a sea speed about 2 knots over full ahead
 * (ours) that is about 0.7 and 0.5. Ours, rounded; not tuned to dent.
 */
export const RAM_SPEED_FRACTION: Record<RamSpeed, number> = {
  slow: 0.5,
  half: 0.7,
  full: 1,
};
/** The shallowest and steepest aim (degrees between the two courses). */
export const RAM_ANGLE_MIN_DEG = 20;
export const RAM_ANGLE_MAX_DEG = 160;

/** An aim's angle, whole degrees inside the aim's range (bad input:
 *  `RAM_ANGLE_DEG`). */
export function clampRamAngle(deg: unknown): number {
  if (typeof deg !== "number" || !Number.isFinite(deg)) return RAM_ANGLE_DEG;
  return Math.round(
    Math.min(RAM_ANGLE_MAX_DEG, Math.max(RAM_ANGLE_MIN_DEG, deg))
  );
}

/** Whether a value is a speed choice. */
export function isRamSpeed(v: unknown): v is RamSpeed {
  return v === "slow" || v === "half" || v === "full";
}

/** A ram run's two specs and the blow. */
export interface RamRun {
  /** The struck ship's spec: her run (the run's track). */
  target: ShipSpec;
  /** The rammer's own spec (her crushed bow), or null for HMS Hawke. */
  rammer: ShipSpec | null;
  /** The blow worked out (null for HMS Hawke: the story's holes). */
  damage: RamDamage | null;
}

/** The default aim: square on (R6; every 1.x blow). */
export const RAM_ANGLE_DEG = 90;
/** The most the struck ship steams at (knots): the story's (R5). */
export const RAM_TARGET_MAX_KN = 16;
/** The run-in shown before the blow (s). */
export const RAM_APPROACH_S = 30;

function isMain(c: Compartment): boolean {
  return !c.span || c.span.side === "centre";
}

/** Her middle compartment: the main room holding her midships (x = 0). */
export function defaultRamCompartmentId(spec: ShipSpec): string {
  const at = (c: Compartment) => c.fromX <= 0 && 0 < c.toX;
  const room =
    spec.compartments.find((c) => at(c) && isMain(c)) ??
    spec.compartments.find(at) ??
    spec.compartments[Math.floor(spec.compartments.length / 2)];
  return room.id;
}

/** A ram run's sea, from her spec (null for any other spec). */
export function ramSeaOf(
  spec: Partial<Pick<ShipSpec, "id" | "story" | "rammer">>
): RamSea | null {
  if (!isRamSpec(spec)) return null;
  return (spec.story ?? spec.id) === "empress" ? "empress" : "olympic";
}

/** Is this a ram-mode rammer (a ship of the game, not her own)? */
export function isRamMode(target: ShipId, kind: RammerKind): kind is ShipId {
  return kind !== "hawke" && kind !== target;
}

/**
 * How many ram runs the cache keeps: the most recently used ones (a small
 * LRU). The aim screen asks for a new run at every settled aim, so an
 * unbounded cache grew for the whole session; the run being played and
 * the aim being shown are always the most recent, so they stay the same
 * objects while they are in use.
 */
export const RAM_RUN_CACHE_MAX = 32;

const runs = new Map<string, RamRun>();

/** The cached run for a key, now the most recently used, or undefined. */
function cachedRun(key: string): RamRun | undefined {
  const run = runs.get(key);
  if (run === undefined) return undefined;
  // A Map keeps insertion order: re-inserting makes it the newest.
  runs.delete(key);
  runs.set(key, run);
  return run;
}

/** Caches a run, dropping the least recently used past the cap. */
function cacheRun(key: string, run: RamRun): void {
  runs.set(key, run);
  while (runs.size > RAM_RUN_CACHE_MAX) {
    const oldest = runs.keys().next().value as string;
    runs.delete(oldest);
  }
}

/** How many ram runs are cached now (tests). */
export function ramRunCacheSize(): number {
  return runs.size;
}

/**
 * The ram run for a target, a rammer and a choice (header). HMS Hawke (or
 * her own ship) gives the Hawke crash as it is, whatever the sea: `{
 * target: specFor(target, "olympic"), rammer: null, damage: null }`.
 */
export function ramRun(
  targetId: ShipId,
  kind: RammerKind,
  choice: RamChoice = {}
): RamRun {
  if (!isRamMode(targetId, kind))
    return { target: specFor(targetId, "olympic"), rammer: null, damage: null };
  const sea = ramSeaOfChoice(choice);
  const base = specFor(targetId, sea);
  const hitId =
    choice.hitCompartmentId &&
    base.compartments.some((c) => c.id === choice.hitCompartmentId)
      ? choice.hitCompartmentId
      : defaultRamCompartmentId(base);
  const side = choice.side ?? "starboard";
  const stopped = choice.stopped === true;
  const angleDeg = clampRamAngle(choice.angleDeg);
  const speed = isRamSpeed(choice.speed) ? choice.speed : "full";
  // Missing and the explicit defaults (90°, "full", the Hawke's sea) are
  // one entry, and the default sea's key is 2.0's.
  const key = `${targetId}<${kind}|${hitId}|${side}|${stopped ? 1 : 0}|${angleDeg}|${speed}${sea === "olympic" ? "" : `|${sea}`}`;
  const hit = cachedRun(key);
  if (hit) return hit;

  const comp = base.compartments.find((c) => c.id === hitId)!;
  const hitX = (comp.fromX + comp.toX) / 2;
  const own = SHIPS[kind];
  const bow = bowOf(own);
  const halfLifeS = base.headway?.halfLifeS ?? HEADWAY_STOP_HALF_LIFE_S;
  const targetKn = stopped
    ? 0
    : Math.min(RAM_TARGET_MAX_KN, base.serviceSpeedKn);
  const targetMs = round2(targetKn * KNOT_MS);
  const rammerKn = RAM_SPEED_FRACTION[speed] * own.serviceSpeedKn;
  const { damage, openings } = ramOpenings(base, bow, {
    hitX,
    side,
    blow: { speedMs: rammerKn * KNOT_MS, angleDeg },
    targetSpeedMs: targetMs,
  });
  const target: ShipSpec = {
    ...base,
    realNight: openings,
    headway: { startMs: targetMs, halfLifeS },
    rammer: {
      kind,
      hitX,
      side,
      angleDeg,
      speedKn: rammerKn,
      approachS: RAM_APPROACH_S,
      path: "straight",
      bowXM: bow.stemX,
      crushM: damage.reachM,
      approachM: damage.approachM,
      ram: true,
    },
  };
  const rammerBase = specFor(kind, sea);
  const rammer: ShipSpec = {
    ...rammerBase,
    realNight: crushOpenings(rammerBase, damage.reachM),
    headway: { startMs: round2(damage.rammerAfterMs), halfLifeS },
    rammer: undefined,
  };
  const run = { target, rammer, damage };
  cacheRun(key, run);
  return run;
}

/** The struck ship's run spec (`ramRun(...).target`). */
export function ramTargetSpec(
  targetId: ShipId,
  kind: RammerKind,
  choice?: RamChoice
): ShipSpec {
  return ramRun(targetId, kind, choice).target;
}

/** The rammer's run spec (`ramRun(...).rammer`; null for HMS Hawke). */
export function ramRammerSpec(
  targetId: ShipId,
  kind: RammerKind,
  choice?: RamChoice
): ShipSpec | null {
  return ramRun(targetId, kind, choice).rammer;
}

/**
 * A ram spec's run openings: its holes (`realNight`), the same as
 * `whatIfOpenings(spec, whatIfRealIds(spec))` gives. For the struck
 * ship's and the rammer's specs alike.
 */
export function ramRunOpenings(spec: ShipSpec): Opening[] {
  return [...spec.realNight];
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}
