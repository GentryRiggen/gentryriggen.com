// The one test hook for Wingworks: `window.__wingworks`, for e2e and unit
// tests. Dev and `NEXT_PUBLIC_E2E=1` builds only (`createTestHooks` gates it).
import { createTestHooks } from "@/lib/game-kit/testHooks";
import type { CleverState, FlightInput, Phase } from "./sim/flight";
import type { PartId } from "./parts/types";

export interface HangarSnapshot {
  screen: "hangar" | "flight";
  planeId: string;
  name: string;
  /** The current design's parts, in build order. */
  parts: { uid: string; part: PartId; parent: string | null }[];
  planes: number;
  sound: boolean;
  mirror: boolean;
  canUndo: boolean;
}

/** What the flying screen gives the hook (set while a flight is on screen). */
export interface FlightHooks {
  phase(): Phase;
  where(): { x: number; y: number; z: number; heading: number; pitch: number };
  renderInfo(): { calls: number; triangles: number };
  /** The balloons, boosters and parachute now (a copy). */
  clever(): CleverState;
  /** The parts still on the plane (torn off or dropped ones are gone). */
  parts(): PartId[];
  /** Runs the flight ahead without drawing; returns the phase after. */
  fastForward(seconds: number, input?: FlightInput): Phase;
  /** The sims' robot pilot flies it home and lands (loaded on use). */
  land(seconds: number): Promise<Phase>;
}

/** What the root gives the hook. */
export interface WingworksHooks {
  state(): HangarSnapshot;
  place(part: PartId, owner: string, socket: string): boolean;
  remove(uid: string): void;
  undo(): void;
  rename(name: string): void;
  /** Opens the flight, whatever the verdict says (the Fly button asks). */
  fly(): void;
  /** Back to the hangar. */
  hangar(): void;
}

export interface WingworksTestApi extends WingworksHooks {
  /** The flight on screen, or null in the hangar. */
  flight: FlightHooks | null;
}

declare global {
  interface Window {
    __wingworks?: WingworksTestApi;
  }
}

/** The flight on screen registers itself here and clears it on leaving. */
let currentFlight: FlightHooks | null = null;
export function setFlightHooks(flight: FlightHooks | null): () => void {
  currentFlight = flight;
  return () => {
    if (currentFlight === flight) currentFlight = null;
  };
}

/** Installs `window.__wingworks`; call from an effect; returns the cleanup. */
export function installWingworksHooks(hooks: WingworksHooks): () => void {
  const api: WingworksTestApi = {
    ...hooks,
    get flight() {
      return currentFlight;
    },
  };
  return createTestHooks("__wingworks", api);
}
