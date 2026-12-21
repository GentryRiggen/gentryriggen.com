import { Quaternion, Vector3 } from "three";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { CleverView } from "./cleverView";
import type {
  CrashCause,
  FlightEvent,
  Phase,
} from "@/lib/wingworks/sim/flight";

/**
 * A splash, a dust cloud, a little puff, or the spray of floats touching
 * down on the sea, in flight time.
 */
export interface Burst {
  id: number;
  kind: "splash" | "dust" | "puff" | "spray";
  at: Vector3;
  /** Flight time it started (slow motion slows it too). */
  t0: number;
  /** Scale: the plane's size for a crash, smaller for a touchdown. */
  size: number;
}

/**
 * What the flight's 3D parts share each frame, written by the runner and
 * read by the camera, the sun and the effects (a plain mutable object, so
 * nothing re-renders per frame).
 */
export interface Track {
  /** The plane's drawn origin and turn (between the last two steps). */
  pos: Vector3;
  quat: Quaternion;
  /** Its drawn centre of mass. */
  com: Vector3;
  phase: Phase;
  /** The end card is up: the camera circles slowly. */
  ended: boolean;
  /** Flight seconds (slowed during the crash's slow motion). */
  time: number;
  /** Rough radius of the plane, m. */
  size: number;
  bursts: Burst[];
  /** Bumped when `bursts` changes. */
  burstsVersion: number;
  /** World points trailing smoke this frame (lit boosters' nozzles). */
  smoke: Vector3[];
  /** World points on the sea leaving a wake this frame (running floats). */
  wake: Vector3[];
}

export function createTrack(size: number): Track {
  return {
    pos: new Vector3(),
    quat: new Quaternion(),
    com: new Vector3(),
    phase: "rolling",
    ended: false,
    time: 0,
    size,
    bursts: [],
    burstsVersion: 0,
    smoke: [],
    wake: [],
  };
}

/** How a flight ended, for the end card. */
export type Ending =
  | { kind: "crashed"; cause: CrashCause }
  /** Came to rest: on the runway it never left, or anywhere after flying. */
  | { kind: "stuck"; flew: boolean }
  /**
   * Stopped after a touchdown: on a runway, on the sea, or in a field.
   * `stranded`: nothing left to push it off again (no fuel off a runway, no
   * booster to light, no balloon), so it can only fly again from the start.
   */
  | {
      kind: "landed";
      where: "runway" | "water" | "field";
      stranded?: true;
    }
  /** A delivery landed on its destination's runway with the cargo whole. */
  | { kind: "delivered"; stars: 0 | 1 | 2 | 3 }
  /** ...but the glass broke on a hard touchdown. */
  | { kind: "broken" }
  /** ...but cargo fell off with a torn-off part. */
  | { kind: "lost" };

/** A delivery's end card, not a free flight's. */
export function isDeliveryEnding(
  e: Ending
): e is Extract<Ending, { kind: "delivered" | "broken" | "lost" }> {
  return e.kind === "delivered" || e.kind === "broken" || e.kind === "lost";
}

/** A twist on the HUD: held so far (or for good), gone, or still open. */
export type TwistMark = "ok" | "lost" | "pending";

/**
 * The card a flight event brings, or null for the events that end nothing
 * (liftoff, touchdown, tear, fuel-out, bounds, splash, boost, drop,
 * chute). `airborneOnce`: the plane has left the ground this flight.
 * `canTakeOff`: it could take off again from where it stopped
 * (`canTakeOffAgain`).
 */
export function endingFor(
  event: FlightEvent,
  airborneOnce: boolean,
  canTakeOff = true
): Ending | null {
  switch (event.type) {
    case "crash":
      return { kind: "crashed", cause: event.cause };
    case "stuck":
      return { kind: "stuck", flew: airborneOnce };
    case "landed":
      return canTakeOff
        ? { kind: "landed", where: event.where }
        : { kind: "landed", where: event.where, stranded: true };
    default:
      return null;
  }
}

/** The HUD's slow-changing numbers, updated a few times a second. */
export interface HudState {
  /** What the clever buttons show. */
  clever: CleverView;
  /** Fuel left, 0..1 (0 with no tanks). */
  fuel: number;
  /** World x, z and heading (radians, 0 along +x) for the mini-map. */
  x: number;
  z: number;
  heading: number;
  /** On a delivery: each twist's mark now (live). */
  twist0: TwistMark;
  twist1: TwistMark;
  /** Whole seconds left on the job's clock (null: no time twist). */
  left: number | null;
  /** The glass broke on a hard touchdown. */
  broken: boolean;
}

export type HudStore = StoreApi<HudState>;

export function createHudStore(): HudStore {
  return createStore<HudState>()(() => ({
    // Nothing has flown yet: the parachute waits (the first frame's view
    // replaces this at once).
    clever: { balloonOn: true, spent: [], waiting: ["parachute"] },
    fuel: 1,
    x: 0,
    z: 0,
    heading: 0,
    twist0: "pending",
    twist1: "pending",
    left: null,
    broken: false,
  }));
}
