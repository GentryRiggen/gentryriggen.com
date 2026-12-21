// Follows one delivery: fed the flight's events, it knows when the cargo
// arrived, whether the twists held and how many stars it earned. Pure.
import type { PlaneDesign } from "../build/design";
import { layout } from "../build/layout";
import { PARTS } from "../parts/catalog";
import type { FlightEvent, FlightState } from "../sim/flight";
import { CARGO_UNIT_KG, cargoCapacity } from "../sim/mass";
import { startOn, type Start, type World } from "../world/world";
import { GLASS_BREAK, type Job } from "./jobs";

export interface JobRun {
  job: Job;
  /** Flight time of the first liftoff; the clock's start. */
  startT: number | null;
  /** Fastest touchdown so far, m/s. */
  maxSink: number;
  /** A part has torn off. */
  torn: boolean;
  /** Fragile cargo took a touchdown over `GLASS_BREAK`. */
  broken: boolean;
  done: "delivered" | "broken" | "lost" | null;
  /** Fuel over tank size at the delivering landing. */
  landedFuelFrac: number | null;
  /**
   * Fuel over tank size at the last touchdown: a runway fills the tanks as
   * the plane stops, so the landing's own fuel is read here.
   */
  touchFuelFrac: number | null;
  /** Flight time of the delivering landing. */
  endT: number | null;
  /** The plane has no part of the "without" twist's group (true when the
   *  job has no such twist). */
  without: boolean;
}

export function createJobRun(job: Job, design: PlaneDesign): JobRun {
  let without = true;
  for (const t of job.twists) {
    if (t.kind === "without") {
      without = !design.parts.some((p) => PARTS[p.part].group === t.group);
    }
  }
  return {
    job,
    startT: null,
    maxSink: 0,
    torn: false,
    broken: false,
    done: null,
    landedFuelFrac: null,
    touchFuelFrac: null,
    endT: null,
    without,
  };
}

/** Feed it each step's events (and the state after them). */
export function noteEvents(
  run: JobRun,
  events: FlightEvent[],
  s: FlightState,
  world: World
): void {
  // Called every 1/60 s step, nearly always with no events: allocate nothing.
  if (run.done !== null || events.length === 0) return;
  for (const e of events) {
    if (e.type === "liftoff") {
      if (run.startT === null) run.startT = s.t;
    } else if (e.type === "touchdown") {
      run.maxSink = Math.max(run.maxSink, e.speed);
      run.touchFuelFrac = s.fuelMax > 0 ? s.fuel / s.fuelMax : 0;
      if (run.job.cargo === "glass" && e.speed > GLASS_BREAK) run.broken = true;
    } else if (e.type === "tear") {
      run.torn = true;
    } else if (
      e.type === "landed" &&
      e.where === "runway" &&
      e.runway !== null &&
      e.runway === destRunway(world, run.job.to)
    ) {
      run.endT = s.t;
      run.landedFuelFrac =
        run.touchFuelFrac ?? (s.fuelMax > 0 ? s.fuel / s.fuelMax : 0);
      if (s.cargoKg < run.job.units * CARGO_UNIT_KG - 1) run.done = "lost";
      else if (run.broken) run.done = "broken";
      else run.done = "delivered";
      return;
    }
  }
}

/** The runway of the airport `id`, or null if there is none. */
function destRunway(world: World, id: string): string | null {
  for (const a of world.airports) if (a.id === id) return a.runway;
  return null;
}

/** One twist for the HUD: held, gone, or not decided yet. */
export function twistState(
  run: JobRun,
  i: 0 | 1,
  s: FlightState
): "ok" | "lost" | "pending" {
  const tw = run.job.twists[i];
  const over = run.done !== null;
  const delivered = run.done === "delivered";
  switch (tw.kind) {
    case "without":
      return run.without ? "ok" : "lost";
    case "intact":
      if (run.torn) return "lost";
      return over && !delivered ? "lost" : delivered ? "ok" : "pending";
    case "gentle":
      if (run.maxSink >= tw.sink) return "lost";
      return over && !delivered ? "lost" : delivered ? "ok" : "pending";
    case "time": {
      if (over) {
        if (!delivered) return "lost";
        const took = (run.endT ?? 0) - (run.startT ?? run.endT ?? 0);
        return took <= tw.s ? "ok" : "lost";
      }
      if (run.startT !== null && s.t - run.startT > tw.s) return "lost";
      return "pending";
    }
    case "fuel":
      if (!over) return "pending";
      return delivered && (run.landedFuelFrac ?? 0) >= tw.frac ? "ok" : "lost";
  }
}

/** 0 until delivered; then 1, plus one for each twist that held. */
export function jobStars(run: JobRun): 0 | 1 | 2 | 3 {
  if (run.done !== "delivered") return 0;
  // Once delivered a twist depends on the run alone (the state is unused).
  const settled = { t: Infinity } as FlightState;
  let n = 1;
  for (const i of [0, 1] as const)
    if (twistState(run, i, settled) === "ok") n++;
  return n as 1 | 2 | 3;
}

/**
 * Seconds left on the job's clock (its time twist), or null with no time
 * twist: the whole time until the first liftoff, never below 0, and stopped
 * where it was once the delivery is over.
 */
export function timeLeft(run: JobRun, s: FlightState): number | null {
  const tw = run.job.twists.find((t) => t.kind === "time");
  if (!tw || tw.kind !== "time") return null;
  if (run.startT === null) return tw.s;
  const now = run.done !== null && run.endT !== null ? run.endT : s.t;
  return Math.max(0, tw.s - (now - run.startT));
}

/** Where a delivery starts: on its pickup runway, loaded. */
export function jobStart(
  job: Job,
  world: World
): { start: Start; cargoUnits: number } {
  const a = world.airports.find((p) => p.id === job.from);
  if (!a) throw new Error(`no airport ${job.from}`);
  return {
    start: startOn(world, a.runway, a.takeoffDir),
    cargoUnits: job.units,
  };
}

/** Do the plane's holds take the job's cargo? */
export function canCarry(job: Job, design: PlaneDesign): boolean {
  return cargoCapacity(layout(design.parts)) >= job.units;
}
