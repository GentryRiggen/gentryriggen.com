// The one test hook for Wingworks: `window.__wingworks`, for e2e and unit
// tests. Dev and `NEXT_PUBLIC_E2E=1` builds only (`createTestHooks` gates it).
import { createTestHooks } from "@/lib/game-kit/testHooks";
import type { CleverState, FlightInput, Phase } from "./sim/flight";
import type { PartId } from "./parts/types";

export interface HangarSnapshot {
  screen: "hangar" | "board" | "flight";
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
  /**
   * Puts the plane in level flight at that world point (heading 0 along +x,
   * PI/2 along +z) at a cruise speed. With `hold` the sim stops advancing
   * (the scene keeps drawing) until `place` is called again without it.
   */
  place(at: {
    x: number;
    y: number;
    z: number;
    heading: number;
    hold?: boolean;
  }): void;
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
  /** The hangar canvas's last frame (shadow pass included); null in flight. */
  renderInfo(): { calls: number; triangles: number } | null;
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

/** The hangar canvas registers its probe here and clears it on leaving. */
let hangarInfo: (() => { calls: number; triangles: number }) | null = null;
export function setHangarRenderInfo(
  info: (() => { calls: number; triangles: number }) | null
): () => void {
  hangarInfo = info;
  return () => {
    if (hangarInfo === info) hangarInfo = null;
  };
}

/** Installs `window.__wingworks`; call from an effect; returns the cleanup. */
export function installWingworksHooks(hooks: WingworksHooks): () => void {
  const api: WingworksTestApi = {
    ...hooks,
    get flight() {
      return currentFlight;
    },
    renderInfo: () => (currentFlight || !hangarInfo ? null : hangarInfo()),
  };
  return createTestHooks("__wingworks", api);
}
