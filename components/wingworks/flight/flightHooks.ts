// The flight's test hooks (dev and e2e builds only), apart from the runner so
// a unit test can drive them without a canvas.
import type { FlightHooks } from "@/lib/wingworks/testHooks";
import { qFromAxisAngle, v3 } from "@/lib/wingworks/math";
import {
  STEP,
  attitudeOf,
  step,
  type FlightEvent,
  type FlightInput,
  type FlightState,
} from "@/lib/wingworks/sim/flight";
import { WORLD } from "@/lib/wingworks/world/archipelago";

const HANDS_OFF: FlightInput = { pitch: 0, roll: 0 };

/** Metres a second `place` flies at: a calm cruise. */
export const PLACE_SPEED = 35;

export interface FlightHookDeps {
  sim: FlightState;
  /** Runs the sim's events through the runner (sounds, debris, endings). */
  handle: (events: FlightEvent[]) => void;
  /** Moves the drawn plane to the sim after `n` steps ran without drawing. */
  settle: (n: number) => FlightState["phase"];
  renderInfo: () => { calls: number; triangles: number };
}

export interface FlightHooksHandle {
  hooks: FlightHooks;
  /** True while a `place(..., { hold: true })` has the sim stopped. */
  held: () => boolean;
}

/** Puts the plane in level flight at a world point (sim state only). */
export function placePlane(
  sim: FlightState,
  at: {
    x: number;
    y: number;
    z: number;
    heading: number;
    speed?: number;
    sink?: number;
  }
): void {
  const v = at.speed ?? PLACE_SPEED;
  sim.pos = v3(at.x, at.y, at.z);
  sim.rot = qFromAxisAngle(v3(0, 1, 0), -at.heading);
  sim.vel = v3(
    Math.cos(at.heading) * v,
    -(at.sink ?? 0),
    Math.sin(at.heading) * v
  );
  sim.omega = v3(0, 0, 0);
  sim.phase = "flying";
  sim.airborneOnce = true;
  sim.onGround = false;
  sim.braking = false;
  sim.groundTime = 0;
  sim.atSpeedTime = 0;
  sim.seaTime = 0;
  sim.trim = 0;
}

export function createFlightHooks(deps: FlightHookDeps): FlightHooksHandle {
  const { sim, handle, settle, renderInfo } = deps;
  let hold = false;
  const hooks: FlightHooks = {
    phase: () => sim.phase,
    /** Last frame's draw calls and triangles (shadow pass included). */
    renderInfo,
    /** The balloons, boosters and parachute now (a copy). */
    clever: () =>
      JSON.parse(JSON.stringify(sim.clever)) as FlightState["clever"],
    parts: () => sim.parts.map((p) => p.def.id),
    where: () => {
      const a = attitudeOf(sim.rot);
      return { ...sim.pos, heading: a.heading, pitch: a.pitch };
    },
    place: (at) => {
      placePlane(sim, at);
      hold = Boolean(at.hold);
      settle(0);
    },
    fastForward: (seconds, input = HANDS_OFF) => {
      if (hold) return sim.phase;
      const n = Math.round(Math.max(0, Math.min(seconds, 600)) / STEP);
      for (let i = 0; i < n; i++) handle(step(sim, input, WORLD));
      return settle(n);
    },
    /** The sims' robot pilot flies it in and lands (loaded on use). */
    land: async (seconds, runway) => {
      const { botInput } = await import("@/lib/wingworks/sim/bot");
      const n = Math.round(Math.max(0, Math.min(seconds, 900)) / STEP);
      let i = 0;
      for (; i < n; i++) {
        if (sim.phase !== "rolling" && sim.phase !== "flying") break;
        const goal = i * STEP < 40 ? "climb" : "land";
        handle(step(sim, botInput(sim, WORLD, { kind: goal, runway }), WORLD));
      }
      return settle(i);
    },
  };
  return { hooks, held: () => hold };
}
