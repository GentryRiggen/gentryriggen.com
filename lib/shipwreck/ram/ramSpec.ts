import { HEADWAY_STOP_HALF_LIFE_S, KNOT_MS } from "../sim/constants";
import { SHIPS, specFor } from "../ships";
import type {
  Compartment,
  Opening,
  ShipId,
  ShipSpec,
  WreckId,
} from "../ships/types";
import { bowOf } from "./bow";
import type { RamDamage } from "./energy";
import { crushOpenings, ramOpenings } from "./openings";
import type { RammerKind } from "./types";

/**
 * Ram mode's runs (spec R4–R6, R9, R10, R12, R13): the struck ship's spec
 * and the rammer's, for a choice of rammer, where her bow hits, which
 * side, and whether the struck ship is steaming or stopped.
 *
 * Rulings:
 * - The sea is the Hawke crash's (R4): the struck ship is `specFor(target,
 *   "olympic")` (the Olympic herself, or her crossover into the story),
 *   with nothing of the story changed but her damage, her rammer and her
 *   way.
 * - HMS Hawke (or a rammer equal to her own ship, R2: the save falls back
 *   to the Hawke) plays the story exactly as it is: the same spec object,
 *   no rammer's run.
 * - Her bow hits the middle of the chosen compartment (R12); none chosen,
 *   her middle compartment: the main room holding her midships (x = 0),
 *   as the Doria and the Empress were struck amidships. The side defaults
 *   to starboard (the Hawke's).
 * - Square on (R6): 90°. The rammer at her service speed
 *   (`serviceSpeedKn`, R5). The struck ship at the story's 16 knots or her
 *   own service speed if lower, or stopped (0); either way losing what way
 *   she has with the story's half-life (engines stopped at the blow).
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
 *   not her service speed), losing it with the story's half-life (engines
 *   stopped after the blow). The sim decides whether she floats.
 * - Every spec is cached by its choice (as `specFor` caches crossovers),
 *   so the same choice gives the same object.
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

/** The angle of every ram-mode blow (R6). */
export const RAM_ANGLE_DEG = 90;
/** The most the struck ship steams at (knots): the story's (R5). */
export const RAM_TARGET_MAX_KN = 16;
/** The run-in shown before the blow (s). */
export const RAM_APPROACH_S = 30;

const STORY: WreckId = "olympic";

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

/**
 * Is this spec a ram run's (ram mode: a ship of the game bumping into her
 * in the Hawke crash, `ramRun(...).target`)? A story's own rammer (the
 * Storstad in the Empress's night, or the Empress in the Storstad's) is
 * not: its words are the story's, not ram mode's.
 */
export function isRamSpec(
  spec: Partial<Pick<ShipSpec, "id" | "story" | "rammer">>
): boolean {
  const kind = spec.rammer?.kind;
  return (
    (spec.story ?? spec.id) === STORY && kind !== undefined && kind !== "hawke"
  );
}

/** Is this a ram-mode rammer (a ship of the game, not her own)? */
export function isRamMode(target: ShipId, kind: RammerKind): kind is ShipId {
  return kind !== "hawke" && kind !== target;
}

const runs = new Map<string, RamRun>();

/**
 * The ram run for a target, a rammer and a choice (header). HMS Hawke (or
 * her own ship) gives the story as it is: `{ target: specFor(target,
 * "olympic"), rammer: null, damage: null }`.
 */
export function ramRun(
  targetId: ShipId,
  kind: RammerKind,
  choice: RamChoice = {}
): RamRun {
  const base = specFor(targetId, STORY);
  if (!isRamMode(targetId, kind))
    return { target: base, rammer: null, damage: null };
  const hitId =
    choice.hitCompartmentId &&
    base.compartments.some((c) => c.id === choice.hitCompartmentId)
      ? choice.hitCompartmentId
      : defaultRamCompartmentId(base);
  const side = choice.side ?? "starboard";
  const stopped = choice.stopped === true;
  const key = `${targetId}<${kind}|${hitId}|${side}|${stopped ? 1 : 0}`;
  const hit = runs.get(key);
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
  const rammerKn = own.serviceSpeedKn;
  const { damage, openings } = ramOpenings(base, bow, {
    hitX,
    side,
    blow: { speedMs: rammerKn * KNOT_MS, angleDeg: RAM_ANGLE_DEG },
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
      angleDeg: RAM_ANGLE_DEG,
      speedKn: rammerKn,
      approachS: RAM_APPROACH_S,
      path: "straight",
      bowXM: bow.stemX,
      crushM: damage.reachM,
      approachM: damage.approachM,
    },
  };
  const rammerBase = specFor(kind, STORY);
  const rammer: ShipSpec = {
    ...rammerBase,
    realNight: crushOpenings(rammerBase, damage.reachM),
    headway: { startMs: round2(damage.rammerAfterMs), halfLifeS },
    rammer: undefined,
  };
  const run = { target, rammer, damage };
  runs.set(key, run);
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
