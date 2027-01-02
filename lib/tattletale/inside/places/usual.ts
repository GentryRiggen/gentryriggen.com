import type { About, Sense } from "./types";

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a));

/** How well it is seen: in the open, near, and in the middle. 0 to 1. */
export const clearly = ({ shown, gap, across }: About): number =>
  shown *
  (0.3 + 0.7 * (1 - ramp(gap, 1, 4.2))) *
  (0.45 + 0.55 * (1 - ramp(Math.abs(across), 0.1, 0.6)));

/** Gran's eye: whatever looks odd, where it was heard, or where it moved. */
export const usual: Sense = (about) => {
  const { thing, odd, shown, noise } = about;
  const isBy = (at: { x: number; z: number }, far: number) =>
    Math.hypot(at.x - thing.pose.x, at.z - thing.pose.z) < far;
  // What is twice as odd catches it four times as soon.
  let much = 0.05 + 4 * Math.pow(odd, 2.2);
  if (noise && isBy(noise, 1.3)) much += 0.45;
  much *= clearly(about);
  // It moved. It did. She saw it.
  if (thing.isStirring) much += 1.6 * shown;
  return much;
};
