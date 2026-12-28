/** Where Blackbeard's parrot sits on her (1.91), pure. */

export interface Perch {
  id: string;
  /** Ship frame: forward, to port (m). */
  x: number;
  y: number;
  /** The deck it is over, or "rig": a height over the keel. */
  on: "poop" | "quarter" | "waist" | "rig";
  up: number;
}

/** First Blackbeard's shoulder, while he is aboard. */
export const PERCHES: readonly Perch[] = [
  { id: "shoulder", x: -10.72, y: 1.14, on: "poop", up: 1.7 },
  { id: "bowsprit", x: 23.2, y: 0, on: "rig", up: 14.3 },
  { id: "barrel", x: 1.6, y: 1.9, on: "waist", up: 0.8 },
  { id: "main-truck", x: -0.42, y: 0, on: "rig", up: 33.05 },
  { id: "mizzen-truck", x: -9.0, y: 0, on: "rig", up: 24.05 },
];
const SHOULDER = 0;
/** A perch nearer the sea than this is too wet (m). */
const DRY_M = 1.2;

/** The perches it may use, from their heights over the sea. */
export function clearPerches(
  heights: readonly number[],
  hasShoulder: boolean
): number[] {
  const out: number[] = [];
  for (let i = 0; i < heights.length; i += 1)
    if (heights[i] > DRY_M && (i !== SHOULDER || hasShoulder)) out.push(i);
  return out;
}

/** How long a flight takes (s). */
export function flightS(m: number): number {
  return 1.6 + m / 7;
}
