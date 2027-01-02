import type { Rng } from "../rng";
import type { Input, Seen } from "./types";

export interface Mind {
  dice: Rng;
}
export const newMind = (seed: number): Mind => ({ dice: { s: seed } });
export const think = (_seen: Seen, _mind: Mind, _dt: number): Input => ({});
