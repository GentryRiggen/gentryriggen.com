/** How far she leans from upright (0° to 180°), as the lean chip reads it. */
export function leanFromUpright(listDeg: number): number {
  const a = ((Math.abs(listDeg) % 360) + 360) % 360;
  return a > 180 ? 360 - a : a;
}
