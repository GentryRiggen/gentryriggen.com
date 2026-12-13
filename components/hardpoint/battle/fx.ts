import type { UnitId } from "@/lib/hardpoint/battle/types";
import type { PlaceKey } from "./targeting";

/** A short-lived visual effect on one board place. */
export type Fx =
  | { id: number; kind: "hit"; place: PlaceKey; amount: number }
  | { id: number; kind: "reveal"; place: PlaceKey }
  | { id: number; kind: "destroy"; place: PlaceKey; unit: UnitId }
  | { id: number; kind: "deploy"; place: PlaceKey }
  | { id: number; kind: "fire"; place: PlaceKey }
  /** A Spotter (or a Scout's ping) looking over this slot. */
  | { id: number; kind: "scan"; place: PlaceKey }
  /** A mech with Legs arrived here, sliding in from the slot beside it. */
  | { id: number; kind: "move"; place: PlaceKey; from: SlideFrom };

/** Where, on screen, a moved card slides in from. */
export type SlideFrom = "left" | "right" | "above" | "below";

/**
 * What drew a line: a mech's shot, a return shot, a Walker gun, a Drone
 * Bay's swarm or a look down a lane.
 */
export type FxLineKind = "attack" | "returnFire" | "gun" | "drones" | "scan";

/** An attack line across the board, in frame pixels. */
export interface FxLine {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isEnemy: boolean;
  kind: FxLineKind;
  /** A word or two at the line's middle ("Walker gun", "ANY LANE"). */
  label: string | null;
}

export interface Banner {
  id: number;
  text: string;
  tone: "player" | "enemy" | "warn";
}

/** How long effects stay mounted. */
export const FX_MS = 950;

/** Lines stay a little longer so a shot can be followed to its shooter. */
export const LINE_MS = 1250;
