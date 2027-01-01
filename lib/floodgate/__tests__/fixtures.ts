/** Small valleys for the tests: a stream bed running south down a gentle hill. */
import { STUFF, type Valley } from "../types";

export const EARTH = 600;
export const HAD = { goals: [], finds: [] };

export const madeUp = (more: Partial<Valley> = {}): Valley => ({
  id: "creek",
  name: "Made up",
  shape: (x, z) => {
    const off = Math.max(0, 1 - Math.abs(x) / 6);
    return {
      ground: 4 - z * 0.05 - 2 * Math.min(1, off * 2),
      bed: -8,
      hard: 0.8,
      stuff: STUFF.earth,
    };
  },
  look: {} as Valley["look"],
  sources: [{ kind: "water", x: 0, z: -58, r: 3, rate: 22 }],
  sea: null,
  goals: [],
  finds: [],
  things: [],
  gate: { x: 0, z: -56, yaw: 0 },
  view: { yaw: 0, pitch: 1, far: 100, x: 0, z: 0 },
  hold: { town: { x: 0, z: 0, r: 20 }, earth: EARTH, step: 0.5 },
  ...more,
});
