import type { ShipId } from "../ships/types";

/**
 * Pull the plug (1.96): the ocean has a plug, and a chain to pull it by. The
 * run is pure and steps by seconds; the scene only draws what it says.
 *
 * Lengths are the scene's own (a ship is about 100 long): the sea's top is 0
 * when it is full, and its bottom at the plug hole is `FLOOR_Y`.
 */
export type UnplugPhase =
  | "ready"
  | "pop"
  | "drain"
  | "stuck"
  | "gulp"
  | "ride"
  | "dry"
  | "fill"
  | "full";

export type UnplugEvent =
  | "heave"
  | "pop"
  | "whirl"
  | "stuck"
  | "shove"
  | "gulp"
  | "ride"
  | "slurp"
  | "dry"
  | "plug"
  | "tap"
  | "splutter"
  | "ship"
  | "full";

export const HEAVES = 5;
export const SHOVES = 6;
export const FLOOR_Y = -130;
export const HOLE_R = 15;
/** Where the sea stops falling when she blocks the hole. */
export const STUCK_Y = -84;
/** Lower than the hole: the last puddle has gone. */
export const DRY_Y = -146;

export const POP_S = 4.2;
export const DRAIN_S = 21;
/** When she leaves the ring of ships and heads for the middle. */
export const DIVE_AT_S = 13;
export const GULP_S = 9;
/** When she is through the hole, and we go after her (`ride.ts`). */
export const RIDE_AT_S = 1.7;
export const FILL_S = 17;
/** When the tap splutters, and when she comes out of it. */
export const SPLUTTER_AT_S = 7.5;
export const SHIP_OUT_AT_S = 9.5;
/** How long she falls from the tap. */
export const SHIP_FALL_S = 1.6;

export interface UnplugRun {
  phase: UnplugPhase;
  /** Seconds in this phase. */
  t: number;
  /** The sea's top, away from the whirlpool. */
  level: number;
  /** The whirlpool, 0 to 1. */
  whirl: number;
  heaves: number;
  shoves: number;
  /** Down the drain and back since the plug came out. */
  hasRidden: boolean;
  /** Where the ride started from: it ends there too. */
  rideFrom: UnplugPhase;
  rideT: number;
}

export function newRun(): UnplugRun {
  return {
    phase: "ready",
    t: 0,
    level: 0,
    whirl: 0,
    heaves: 0,
    shoves: 0,
    hasRidden: false,
    rideFrom: "gulp",
    rideT: 0,
  };
}

const ease = (u: number) => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};

/** One pull on the chain. */
export function heave(run: UnplugRun): UnplugEvent[] {
  if (run.phase !== "ready") return [];
  run.heaves += 1;
  if (run.heaves < HEAVES) return ["heave"];
  run.phase = "pop";
  run.t = 0;
  return ["heave", "pop"];
}

/** One shove at the ship in the hole. */
export function shove(run: UnplugRun): UnplugEvent[] {
  if (run.phase !== "stuck") return [];
  run.shoves += 1;
  if (run.shoves < SHOVES) return ["shove"];
  run.phase = "gulp";
  run.t = 0;
  return ["shove", "gulp"];
}

/** Down the drain: after her, or for fun before or after. */
export function ride(run: UnplugRun): UnplugEvent[] {
  if (run.phase !== "gulp" && run.phase !== "ready" && run.phase !== "full")
    return [];
  run.rideFrom = run.phase;
  run.rideT = run.t;
  if (run.phase === "gulp") run.hasRidden = true;
  run.phase = "ride";
  run.t = 0;
  return ["ride"];
}

/** Out of the pipe, and back to where we were. */
export function rideOver(run: UnplugRun): void {
  if (run.phase !== "ride") return;
  run.phase = run.rideFrom;
  run.t = run.rideT;
}

/** The plug back in, and the tap on. */
export function refill(run: UnplugRun): UnplugEvent[] {
  if (run.phase !== "dry") return [];
  run.phase = "fill";
  run.t = 0;
  return ["plug"];
}

export function step(run: UnplugRun, dt: number): UnplugEvent[] {
  const was = run.t;
  run.t += dt;
  const t = run.t;
  const at = (s: number) => was < s && t >= s;
  const next = (phase: UnplugPhase) => {
    run.phase = phase;
    run.t = 0;
  };
  switch (run.phase) {
    case "pop":
      run.whirl = 0.25 * ease((t - 1.5) / 2.7);
      if (t >= POP_S) {
        next("drain");
        return ["whirl"];
      }
      return [];
    case "drain":
      run.whirl = Math.max(run.whirl, 0.25 + 0.75 * ease(t / 5));
      run.level = STUCK_Y * ease(t / DRAIN_S);
      if (t >= DRAIN_S) {
        next("stuck");
        run.level = STUCK_Y;
        return ["stuck"];
      }
      return [];
    case "stuck":
      run.whirl += (0.06 - run.whirl) * (1 - Math.exp(-dt * 1.6));
      return [];
    case "gulp": {
      if (!run.hasRidden && t >= RIDE_AT_S) return ride(run);
      run.whirl = Math.max(run.whirl, ease(t / 1.5)) * (t > 7 ? 0.95 : 1);
      run.level = STUCK_Y + (DRY_Y - STUCK_Y) * ease((t - 0.8) / (GULP_S - 1));
      const events: UnplugEvent[] = at(5.6) ? ["slurp"] : [];
      if (t >= GULP_S) {
        next("dry");
        run.level = DRY_Y;
        run.whirl = 0;
        events.push("dry");
      }
      return events;
    }
    case "fill": {
      run.whirl = 0;
      run.level = DRY_Y * (1 - ease((t - 2) / (FILL_S - 3)));
      const events: UnplugEvent[] = [];
      if (at(1.4)) events.push("tap");
      if (at(SPLUTTER_AT_S)) events.push("splutter");
      if (at(SHIP_OUT_AT_S)) events.push("ship");
      if (t >= FILL_S) {
        next("full");
        run.level = 0;
        events.push("full");
      }
      return events;
    }
    default:
      return [];
  }
}

/** The whirlpool's width. */
export const WHIRL_R = 30;

/** How far under the level the sea's top is, `r` from the middle: a funnel
 *  that reaches the hole when the whirlpool is at its strongest. */
export function dipAt(level: number, whirl: number, r: number): number {
  const deep = Math.max(0, level - FLOOR_Y + 12) * whirl;
  const u = r / WHIRL_R;
  return deep / (1 + u * u * 1.4 + u * 0.8);
}

/** Graves: a made-up ship stands in for them here. */
const GRAVES: readonly ShipId[] = ["arizona", "lexington", "fitzgerald"];
export const STAND_IN: ShipId = "poseidon";
export const starOf = (ship: ShipId): ShipId =>
  GRAVES.includes(ship) ? STAND_IN : ship;

const FLEET: readonly ShipId[] = ["icon", "revenge", "carpathia", "vasa"];
/** The three ships that ride down with her and sit on the bottom. */
export const fleetOf = (star: ShipId): ShipId[] =>
  FLEET.filter((id) => id !== star).slice(0, 3);
