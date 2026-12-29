import { storyIdOf, type ShipSpec } from "../ships/types";

/**
 * What the player can climb onto once she has gone ("Float", 1.79): the
 * wreckage's big pieces, each with its size, how it rides and a line about
 * it. Pure data; the shapes are `components/shipwreck/scene/float/rideMesh.ts`.
 */

export type RideKind =
  | "door"
  | "hatch"
  | "chairs"
  | "trunk"
  | "crate"
  | "barrel"
  | "piano"
  | "lounger"
  | "ring"
  | "duck"
  | "boat";

export interface RideSpec {
  kind: RideKind;
  name: string;
  /** Said when the player climbs on. */
  line: string;
  /** Along x and z (m). */
  length: number;
  beam: number;
  /** Its top over the water: where the player sits (m). */
  seatM: number;
  /** Paddling speed (m/s). */
  speed: number;
  /** How much it rocks (1: the door). */
  wobble: number;
}

export const RIDES: Record<RideKind, RideSpec> = {
  door: {
    kind: "door",
    name: "The door",
    line: "A big carved wooden door. Wood floats, even a door this heavy!",
    length: 2.5,
    beam: 1.25,
    seatM: 0.16,
    speed: 1.6,
    wobble: 1,
  },
  hatch: {
    kind: "hatch",
    name: "A hatch cover",
    line: "It covered a hole in the deck. It's big and steady, the best raft here.",
    length: 3.2,
    beam: 2.4,
    seatM: 0.24,
    speed: 1.3,
    wobble: 0.55,
  },
  chairs: {
    kind: "chairs",
    name: "Deck chairs",
    line: "Three deck chairs tied together. Now it's a raft with a view!",
    length: 2.1,
    beam: 1.9,
    seatM: 0.3,
    speed: 1.6,
    wobble: 0.9,
  },
  trunk: {
    kind: "trunk",
    name: "A travel trunk",
    line: "Somebody's big suitcase. The air shut inside keeps it up.",
    length: 1.3,
    beam: 0.8,
    seatM: 0.42,
    speed: 1.8,
    wobble: 1.4,
  },
  crate: {
    kind: "crate",
    name: "A crate",
    line: "A wooden box from the cargo hold. It's stamped: this way up.",
    length: 1.35,
    beam: 1.35,
    seatM: 0.55,
    speed: 1.5,
    wobble: 1.2,
  },
  barrel: {
    kind: "barrel",
    name: "A barrel",
    line: "Sit on it like a horse and hold on. It's the wobbliest ride here!",
    length: 1.25,
    beam: 0.85,
    seatM: 0.5,
    speed: 2,
    wobble: 2,
  },
  piano: {
    kind: "piano",
    name: "A piano",
    line: "A grand piano! A real one would sink in the end, but this one is having a swim.",
    length: 2,
    beam: 1.6,
    seatM: 0.5,
    speed: 1.2,
    wobble: 0.7,
  },
  lounger: {
    kind: "lounger",
    name: "A sun lounger",
    line: "Straight from the pool deck. It still has its stripy cushion.",
    length: 2.1,
    beam: 0.95,
    seatM: 0.26,
    speed: 1.8,
    wobble: 1.1,
  },
  ring: {
    kind: "ring",
    name: "A pool ring",
    line: "It's full of air, so it's very good at floating.",
    length: 1.7,
    beam: 1.7,
    seatM: 0.34,
    speed: 1.9,
    wobble: 1.3,
  },
  duck: {
    kind: "duck",
    name: "A giant rubber duck",
    line: "It got away from the kids' pool. Quack!",
    length: 2.2,
    beam: 1.6,
    seatM: 0.62,
    speed: 2,
    wobble: 1,
  },
  boat: {
    kind: "boat",
    name: "The lifeboat",
    line: "They heard your whistle! You're safe. You can row it around too.",
    length: 7.8,
    beam: 2.35,
    seatM: 0.55,
    speed: 3,
    wobble: 0.4,
  },
};

const LINER: readonly RideKind[] = [
  "door",
  "chairs",
  "trunk",
  "hatch",
  "barrel",
  "piano",
  "crate",
];
const MODERN: readonly RideKind[] = [
  "door",
  "lounger",
  "duck",
  "hatch",
  "ring",
  "barrel",
  "crate",
];
/** Working ships: no pianos and no pool. */
const WORKING: readonly RideKind[] = [
  "door",
  "hatch",
  "barrel",
  "crate",
  "trunk",
];

const MODERN_SHIPS: ReadonlySet<string> = new Set([
  "concordia",
  "triumph",
  "icon",
  "legend",
  "wonder",
  "poseidon",
]);
const WORKING_SHIPS: ReadonlySet<string> = new Set([
  "fitzgerald",
  "felicity",
  "tokio",
  "endurance",
  "vasa",
  "revenge",
  "arabia",
  "lexington",
  "arizona",
  "storstad",
  "heritage",
  "asphalt",
]);

/** What floats off her: the first is the one the player starts on. */
export function ridesFor(shipId: string): readonly RideKind[] {
  if (MODERN_SHIPS.has(shipId)) return MODERN;
  if (WORKING_SHIPS.has(shipId)) return WORKING;
  return LINER;
}

/**
 * Stories nobody floats in: the Arizona's harbour is a memorial, the
 * Endurance's sea is ice, and the others lie at a wharf or in a small lake.
 */
const NO_FLOAT: ReadonlySet<string> = new Set([
  "arizona",
  "endurance",
  "winterhaven",
  "normandie",
  "heritage",
  "elizabeth",
]);

export function floatsInStory(
  spec: Pick<ShipSpec, "id" | "story" | "smallCraft">
): boolean {
  return (
    !spec.smallCraft && spec.id !== "arizona" && !NO_FLOAT.has(storyIdOf(spec))
  );
}
