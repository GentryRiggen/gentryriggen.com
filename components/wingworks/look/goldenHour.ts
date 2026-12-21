// Golden hour: the one low warm sun, the sky, the haze and the light that
// both screens (the hangar and the flight) are lit by, so the island outside
// the hangar's doors is the island you take off over. Looks only.
import { NeutralToneMapping, Vector3 } from "three";

/**
 * Direction to the sun (unit, world: +x east along the runway, +y up, +z
 * south): about 17 degrees up, ahead and to the left on takeoff, and in
 * through the hangar's open doors, which face -z.
 */
export const SUN = new Vector3(0.45, 0.28, -0.82).normalize();

/** The sky, from overhead down to the horizon, and the sun in it. */
export const SKY = {
  /** Straight up: a soft blue. */
  zenith: "#5a8fc8",
  /** Half way down: a pale teal-blue. */
  upper: "#9fc3dc",
  /** The horizon all round: gold-peach. */
  horizon: "#f6d9a8",
  /** The wide warm glow round the sun, strongest at the horizon. */
  glow: "#ffc27a",
  /** The sun's disc and its bloom. */
  sun: "#fff3d6",
} as const;

/**
 * Distance haze (fog), in the horizon's colour so land and sea melt into
 * the sky. Metres; the hangar passes its own nearer pair.
 */
export const HAZE = { color: SKY.horizon, near: 350, far: 5200 } as const;

/**
 * The light: a warm gold sun, a soft blue fill from the sky above and a warm
 * olive bounce from the ground below (a hemisphere light).
 */
export const LIGHT = {
  sun: "#ffd9a0",
  sunIntensity: 4.0,
  skyFill: "#bcd3e6",
  groundFill: "#8a7a55",
  fillIntensity: 0.6,
} as const;

/**
 * Tone mapping for both canvases. Neutral, not ACES: ACES greyed the greens
 * and the sea and cooled the warm white paint; Neutral keeps the palette's
 * colours as picked, with the paint a sunlit cream like the key art's.
 */
export const TONE = { mapping: NeutralToneMapping, exposure: 1.0 } as const;
