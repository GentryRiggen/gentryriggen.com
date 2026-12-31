/** Castle Beach's six, easiest first. Every one has one idea in it. */
import { dam } from "../lay";
import type { Dare } from "../types";

export const BEACH_DARES: readonly Dare[] = [
  {
    // From the water's edge to the ring: the waves come in by themselves.
    id: "beach-1",
    valley: "beach",
    name: "Moat, no water",
    ask: "Let the sea into the moat.",
    tools: ["dig"],
    gate: 0,
    wants: [{ kind: "goal", id: "moat" }],
    par: 1,
    look: { x: 10, z: 18, near: 0.45 },
  },
  {
    id: "beach-2",
    valley: "beach",
    name: "Thin walls",
    ask: "The rock pool's dry. The sea's next door.",
    tools: ["dig", "boom"],
    gate: 0,
    wants: [{ kind: "goal", id: "pool" }],
    par: 1,
    look: { x: 47, z: 20, near: 0.45 },
  },
  {
    // A wall in front, before the next one comes in.
    id: "beach-3",
    valley: "beach",
    name: "Three waves",
    ask: "Keep the little castle dry. Three waves.",
    things: [{ kind: "sandcastle", x: -2, z: 21, size: 0.55 }],
    tools: ["pile", "stone"],
    gate: 0,
    isGateFixed: true,
    wants: [{ kind: "waves", n: 3 }],
    mustnt: [
      { kind: "wet", at: { x: -2, z: 21, r: 2 }, name: "little castle" },
    ],
    par: 1,
    look: { x: -2, z: 22, near: 0.36 },
  },
  {
    // The shortest way from the sea goes through the tent: go round it.
    id: "beach-4",
    valley: "beach",
    name: "Happy campers",
    ask: "Fill the moat. Keep the tent dry.",
    // On a little rise, or the splash of any ditch would reach it.
    land: (field) => dam(field, [[10, 22.4]], 2.8, { wide: 5 }),
    things: [{ kind: "tent", x: 10, z: 22.4, yaw: 0.2, size: 1.1 }],
    tools: ["dig"],
    gate: 0,
    wants: [{ kind: "goal", id: "moat" }],
    mustnt: [{ kind: "wet", at: { x: 10, z: 22.4, r: 1.6 }, name: "tent" }],
    par: 1,
    look: { x: 10, z: 18, near: 0.45 },
  },
  {
    // The tank is full, but its wave goes by: dig the wave a way to the piano.
    id: "beach-5",
    valley: "beach",
    name: "Piano, forte",
    ask: "Wash the piano out to sea. The tank's full.",
    things: [{ kind: "piano", x: -15, z: 10, yaw: 0.4, tag: "piano" }],
    tools: ["dig"],
    gate: 0,
    tank: 1,
    wants: [{ kind: "carry", tag: "piano", to: { x: -2, z: 52, r: 22 } }],
    par: 1,
    look: { x: -14, z: 14, near: 0.5 },
  },
  {
    // The stream is too low for the mill: stop it, and it climbs.
    id: "beach-6",
    valley: "beach",
    name: "Uphill, please",
    ask: "Turn the mill. The stream's too low.",
    tools: ["pile", "stone"],
    gate: 1,
    wants: [{ kind: "goal", id: "mill" }],
    par: 1,
    look: { x: 8, z: -30, near: 0.6 },
  },
];
