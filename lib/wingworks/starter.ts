// The starter plane, built through the same placePart rules a child uses.
import {
  ROOT_UID,
  newDesign,
  placePart,
  type PlaneDesign,
} from "./build/design";
import type { PartId } from "./parts/types";

export interface BuildStep {
  part: PartId;
  /** uid of an earlier step's part (by its key), or "cockpit". */
  on: string;
  socket: string;
  mirror?: boolean;
  key?: string;
}

/** Builds a plane from steps; throws if a step cannot be placed. */
export function buildPlane(
  id: string,
  name: string,
  now: number,
  steps: BuildStep[]
): PlaneDesign {
  let n = 0;
  let d = newDesign(id, name, now);
  const keys = new Map<string, string>([["cockpit", ROOT_UID]]);
  for (const s of steps) {
    const owner = keys.get(s.on);
    if (!owner) throw new Error(`no part ${s.on}`);
    const r = placePart(d, s.part, owner, s.socket, {
      mirror: s.mirror === true,
      uid: () => `p${++n}`,
      now,
    });
    if (!r.ok) throw new Error(`${s.part} on ${s.socket}: ${r.reason}`);
    d = r.design;
    if (s.key) keys.set(s.key, r.placed[0]);
  }
  return d;
}

export const NOSE_PROP: BuildStep = {
  part: "propeller",
  on: "cockpit",
  socket: "nose",
};
export const WINGS: BuildStep = {
  part: "wing-small",
  on: "cockpit",
  socket: "wing-r",
  mirror: true,
};
export const TAIL: BuildStep[] = [
  { part: "tail-cone", on: "cockpit", socket: "tail", key: "cone" },
  { part: "tail-fin", on: "cone", socket: "fin" },
  { part: "tailplane", on: "cone", socket: "plane-r", mirror: true },
];
export const GEAR: BuildStep = {
  part: "wheels-small",
  on: "cockpit",
  socket: "bottom",
};
export const TANK: BuildStep = {
  part: "tank-small",
  on: "cockpit",
  socket: "top",
};

/**
 * Cockpit, propeller on the nose, two small wings, a tail cone with a fin and
 * two tailplanes, wheels under the cockpit and a small tank on top.
 */
export function starterPlane(id: string, now: number): PlaneDesign {
  return buildPlane(id, "Starter", now, [
    NOSE_PROP,
    WINGS,
    ...TAIL,
    GEAR,
    TANK,
  ]);
}
