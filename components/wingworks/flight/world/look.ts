// The flying screen's day: a low warm afternoon sun, a deep blue sky that
// pales to a warm haze at the horizon, and the fog that melts into it.
import { Vector3 } from "three";

/** Direction to the sun (world: +x east along the runway, +z south). */
export const FLIGHT_SUN = new Vector3(0.32, 0.6, 0.74).normalize();

export const SKY = {
  zenith: "#2a6fc9",
  upper: "#5c9be0",
  horizon: "#dbe9f1",
  /** The warm glow round the sun, strongest at the horizon. */
  glow: "#ffe0b0",
  sun: "#fff4dc",
} as const;

/** Haze colour: the horizon's, so land and sea melt into the sky. */
export const FOG = SKY.horizon;
export const FOG_NEAR = 380;
export const FOG_FAR = 3600;

export const SUNLIGHT = "#ffe8c6";
