// Follows one delivery: fed the flight's events, it knows when the cargo
// arrived, whether the twists held and how many stars it earned. Pure.
import type { PlaneDesign } from "../build/design";
import { layout } from "../build/layout";
import { PARTS } from "../parts/catalog";
import type { FlightEvent, FlightState } from "../sim/flight";
import { CARGO_UNIT_KG, cargoCapacity } from "../sim/mass";
import type { World } from "../world/world";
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
  if (run.done !== null) return;
  const dest = world.airports.find((a) => a.id === run.job.to);
  for (const e of events) {
    if (e.type === "liftoff") {
      if (run.startT === null) run.startT = s.t;
    } else if (e.type === "touchdown") {
      run.maxSink = Math.max(run.maxSink, e.speed);
      if (run.job.cargo === "glass" && e.speed > GLASS_BREAK) run.broken = true;
    } else if (e.type === "tear") {
      run.torn = true;
    } else if (
      e.type === "landed" &&
      e.where === "runway" &&
      dest &&
      e.runway === dest.runway
    ) {
      run.endT = s.t;
      run.landedFuelFrac = s.fuelMax > 0 ? s.fuel / s.fuelMax : 0;
      if (s.cargoKg < run.job.units * CARGO_UNIT_KG - 1) run.done = "lost";
      else if (run.broken) run.done = "broken";
      else run.done = "delivered";
      return;
    }
  }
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

/** Do the plane's holds take the job's cargo? */
export function canCarry(job: Job, design: PlaneDesign): boolean {
  return cargoCapacity(layout(design.parts)) >= job.units;
}
