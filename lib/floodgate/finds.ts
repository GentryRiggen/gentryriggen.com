/** The buried things: found once enough of one really shows. */
import { heightAt } from "./sim";
import type { Field, Find, FindNow, SessionEvent } from "./types";

export const FOUND_AT = 0.55;
/** Earth this thin over it still shows its shape. */
const THIN = 0.1;

/** Places round its middle, in its own half width. */
const SPOTS: readonly { x: number; z: number; far: number }[] = [
  { x: 0, z: 0, far: 0 },
  ...ring(6, 0.4),
  ...ring(8, 0.75),
];

function ring(count: number, far: number) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    return { x: Math.cos(a) * far, z: Math.sin(a) * far, far };
  });
}

/** How much of it has no earth on it, 0 to 1. */
export function shownOf(field: Field, find: Find): number {
  let clear = 0;
  for (const spot of SPOTS) {
    // Rounded: highest in the middle.
    const top = find.y + find.r * (0.7 - 0.4 * spot.far);
    const ground = heightAt(
      field,
      find.x + spot.x * find.r,
      find.z + spot.z * find.r
    );
    if (ground < top + THIN) clear++;
  }
  return clear / SPOTS.length;
}

export function stepFinds(
  field: Field,
  finds: readonly FindNow[]
): SessionEvent[] {
  const events: SessionEvent[] = [];
  for (const now of finds) {
    now.shown = shownOf(field, now.find);
    if (now.isFound || now.shown < FOUND_AT) continue;
    now.isFound = true;
    events.push({ kind: "find", find: now.find });
  }
  return events;
}
