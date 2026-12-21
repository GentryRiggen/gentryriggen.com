// Bumpy air: a gentle wind that changes from place to place and moment to
// moment, the same every flight (a fixed sum of sines over world position
// and time; no randomness). Every part feels it (aero.ts), so a plane with
// a good tail rides it out and one without fishtails and porpoises.
import { v3, type Vec3 } from "../math";

/** One wave: amplitude (m/s), wavenumbers along x and z (rad/m), rad/s. */
type Wave = [amp: number, kx: number, kz: number, w: number, phase: number];

// Mostly a level sway that swings back and forth every two seconds or so
// (whichever way the plane flies, some of it comes from the side), with a
// slow rise and fall on top. The swing is near a tail-less plane's own
// wobble, so it fishtails, while a tail damps it. Wavelengths of a few
// hundred metres, so it shifts from place to place. Amplitudes add to at
// most 1.0 m/s along each horizontal axis and 0.6 m/s up and down (under
// 1.6 m/s in all).
const ALONG_X: Wave[] = [
  [0.3, 0.02, 0.02, 0.5, 0.3],
  [0.6, -0.03, 0.02, 3.1, 4.1],
  [0.1, 0.03, -0.01, 2.7, 0.9],
];
const ALONG_Z: Wave[] = [
  [0.6, 0.02, -0.02, 2.9, 1.2],
  [0.4, -0.02, 0.03, 3.3, 2.2],
];
const UP: Wave[] = [
  [0.4, 0.03, 0.02, 0.6, 3.3],
  [0.2, -0.02, 0.03, 0.9, 0.5],
];

function sum(waves: Wave[], t: number, x: number, z: number): number {
  let out = 0;
  for (const [amp, kx, kz, w, phase] of waves)
    out += amp * Math.sin(kx * x + kz * z + w * t + phase);
  return out;
}

/** The wind at world position `pos` at time `t`, world axes, m/s. */
export function gust(t: number, pos: Vec3): Vec3 {
  return v3(
    sum(ALONG_X, t, pos.x, pos.z),
    sum(UP, t, pos.x, pos.z),
    sum(ALONG_Z, t, pos.x, pos.z)
  );
}
