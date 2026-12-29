import { findsFor } from "../dive/finds";
import type { DiveFind } from "../dive/types";
import type { WreckId } from "../ships/types";
import type { ShipId } from "../ships/types";

/**
 * The dig (the Arabia's, in place of a dive): find her under the corn, dig
 * down to her with the crane, keep the water out, then hunt through her
 * holds by hand. Pure: where she is, what hides where this visit, and what
 * is said. Her finds are `dive/finds.ts`'s, saved in the same list.
 */
export type DigPhase = "years" | "search" | "pit" | "hold" | "done";

/** Buried under a field, not under water: she is dug up, never dived to. */
export function isDigSite(ship: ShipId, story: WreckId): boolean {
  return ship === "arabia" && story === "arabia";
}

export const digFinds = (): readonly DiveFind[] => findsFor("arabia");
export const digFind = (id: string | null): DiveFind | undefined =>
  digFinds().find((f) => f.id === id);

/** In the mud, or shut in a barrel or a crate to open. */
export type DigHide = "mud" | "barrel" | "crate";
export interface DigThing {
  id: string;
  hide: DigHide;
  /** Metres across the hold's mud, and toward us. */
  x: number;
  z: number;
  /** Its top under the mud's (m). */
  deep: number;
  yaw: number;
  tip: number;
}
export type HoldId = "front" | "middle" | "back";
export interface DigHold {
  id: HoldId;
  things: DigThing[];
  /** The finds in it, in no order. */
  finds: string[];
}
export interface DigVisit {
  /** Where she lies under the field (`FIELD`). */
  spot: { x: number; z: number };
  holds: DigHold[];
}

/** The part of the field we search (m, from the middle). */
export const FIELD = { x: 30, zNear: -11, zFar: -42 } as const;
/** Close enough to dig. */
export const FOUND_M = 3;
/** The hold's mud (half its size). */
export const HOLD_M = { x: 2.1, z: 1.3 } as const;
export const FINDS_A_HOLD = 4;
export const HOLDS_A_VISIT = 2;
/** Knocks to open a barrel or a crate. */
export const KNOCKS = 3;
export const PUMPS = 3;

/** Things in the mud that are not a find. All but the last were aboard. */
export const DECOYS = [
  {
    id: "log",
    words:
      "A log, burned at one end! The real diggers found logs still in her fire.",
  },
  { id: "nails", words: "Rusty nails. She carried about a million of them!" },
  {
    id: "beam",
    words: "Just a bit of plank. She was a wooden ship, after all.",
  },
  { id: "lump", words: "A big lump of… mud. Squelch!" },
] as const;
export type DecoyId = (typeof DECOYS)[number]["id"];
export const isDecoy = (id: string): id is DecoyId =>
  DECOYS.some((d) => d.id === id);

/** In the barrel or crate with no find in it. */
export const EMPTY_WORDS = [
  "Straw! Only straw. They packed the dishes in it.",
  "Empty! Somebody forgot to pack this one.",
  "A crate full of… air. Hello, 1856 air!",
] as const;

const HOLDS: readonly HoldId[] = ["front", "middle", "back"];
export const HOLD_NAMES: Record<HoldId, string> = {
  front: "her front hold",
  middle: "the hold by her engines",
  back: "her back hold",
};

function randomFrom(seed: number): () => number {
  let a = Math.floor(seed * 4294967296) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The mud's six places: three across, two deep. */
const PLACES: readonly (readonly [number, number])[] = [
  [-1.35, -0.6],
  [0, -0.62],
  [1.35, -0.6],
  [-1.3, 0.55],
  [0.05, 0.6],
  [1.3, 0.55],
];

function draw(random: () => number, saved: readonly string[]): DigVisit {
  const shuffled = <T>(list: readonly T[]): T[] => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  // What is not in the museum yet comes first, so the set can be finished.
  const all = shuffled(digFinds().map((f) => f.id));
  const finds = shuffled(
    [
      ...all.filter((id) => !saved.includes(id)),
      ...all.filter((id) => saved.includes(id)),
    ].slice(0, FINDS_A_HOLD * HOLDS_A_VISIT)
  );
  const holds = shuffled(HOLDS)
    .slice(0, HOLDS_A_VISIT)
    .map((id, h): DigHold => {
      const mine = finds.slice(h * FINDS_A_HOLD, (h + 1) * FINDS_A_HOLD);
      const boxes = shuffled<DigHide>(["barrel", "crate"]);
      const places = shuffled(PLACES);
      const turn = () => ({
        yaw: (random() - 0.5) * 2.6,
        tip: (random() - 0.5) * 0.5,
      });
      const mud = [
        ...mine.slice(1),
        ...shuffled(DECOYS)
          .slice(0, 2)
          .map((d) => d.id),
      ];
      return {
        id,
        finds: mine,
        things: [
          { id: mine[0], hide: boxes[0], x: 0, z: 0, deep: 0, ...turn() },
          { id: "empty", hide: boxes[1], x: 0, z: 0, deep: 0, yaw: 0, tip: 0 },
          ...mud.map((thing, i): DigThing => ({
            id: thing,
            hide: "mud",
            x: places[i][0] + (random() - 0.5) * 0.6,
            z: places[i][1] + (random() - 0.5) * 0.4,
            deep: 0.1 + 0.16 * random(),
            ...turn(),
          })),
        ],
      };
    });
  return {
    spot: {
      x: (random() * 2 - 1) * FIELD.x * 0.9,
      z: FIELD.zNear + (FIELD.zFar - FIELD.zNear) * (0.1 + 0.8 * random()),
    },
    holds,
  };
}

/** The field's spot is never this near the last one, nor a find's. */
export const SAME_FIELD_M = 14;
export const SAME_SPOT_M = 0.7;

/**
 * This visit, from `seed` (0 to 1): the same for the same seed. She is
 * somewhere else in the field each time, and no find lies where it lay on
 * the visit before (`last`).
 */
export function digVisit(
  seed: number,
  saved: readonly string[] = [],
  last: DigVisit | null = null
): DigVisit {
  const random = randomFrom(seed);
  let best = draw(random, saved);
  if (!last) return best;
  const repeats = (v: DigVisit) => {
    let n =
      Math.hypot(v.spot.x - last.spot.x, v.spot.z - last.spot.z) < SAME_FIELD_M
        ? 1
        : 0;
    v.holds.forEach((hold, h) => {
      for (const t of hold.things) {
        if (!hold.finds.includes(t.id)) continue;
        const was = last.holds[h].things.find((l) => l.id === t.id);
        if (!was) continue;
        if (t.hide !== "mud" ? was.hide === t.hide : was.hide === "mud")
          if (Math.hypot(was.x - t.x, was.z - t.z) < SAME_SPOT_M) n += 1;
      }
    });
    return n;
  };
  let least = repeats(best);
  for (let i = 0; i < 400 && least > 0; i += 1) {
    const next = draw(random, saved);
    const n = repeats(next);
    if (n < least) {
      best = next;
      least = n;
    }
  }
  return best;
}

/** How loud her iron is to the detector, `d` m away (0 to 1). */
export function signalAt(d: number): number {
  return Math.min(1, Math.max(0, 1 - (d - FOUND_M * 0.6) / 34)) ** 1.6;
}
/** Seconds between two beeps. */
export const beepEvery = (signal: number) => 1.25 - 1.12 * signal;

export type Warmth = "cold" | "warmer" | "warm" | "hot" | "found";
export function warmthAt(d: number): Warmth {
  if (d <= FOUND_M) return "found";
  if (d < 7) return "hot";
  if (d < 13) return "warm";
  return d < 22 ? "warmer" : "cold";
}
export const WARMTH_WORDS: Record<Warmth, string> = {
  cold: "Beep… Nothing much here. Try another part of the field.",
  warmer: "Beep, beep. Something is down there. Getting warmer!",
  warm: "Beep-beep-beep! Warm! Keep going!",
  hot: "BEEPBEEPBEEP! HOT! You're nearly on top of her!",
  found: "BEEEEEEP! That's a LOT of iron. She's right under you!",
};
/** After a long look: which way to go. */
export function wayTo(
  from: { x: number; z: number },
  to: { x: number; z: number }
): string {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  if (Math.abs(dx) > Math.abs(dz))
    return dx > 0 ? "Try going right." : "Try going left.";
  return dz < 0 ? "Try further away, toward the barn." : "Try nearer to us.";
}

export const SEARCH_HELLO =
  "She's under this field somewhere! Drag the metal detector through the corn and listen.";
export const PIT_HELLO =
  "The farmer said yes! Now drag the big crane's bucket to dig her out.";
export const WHEEL_WORDS =
  "THUNK! Her paddle wheel! That's the first bit the real diggers hit, too.";
export const DECK_WORDS = "THUNK! Wood! You've found her deck!";
export const WATER_WORDS =
  "Uh-oh, water! The river still hides under the field. Switch on the pumps!";
export const DRY_WORDS =
  "All the pumps are roaring! The real diggers ran 20, day and night.";
export const OUT_WORDS =
  "There she is! Nobody had seen her for 132 years. Let's look inside!";
export const holdHello = (id: HoldId, n: number) =>
  n === 0
    ? `This is ${HOLD_NAMES[id]}. Scoop the mud away with your finger. What's in there?`
    : `Now ${HOLD_NAMES[id]}. Dig in!`;
export const STUCK_WORDS = "Clonk! There's something in the mud!";
export const LOOSE_WORDS = "It's coming loose. Tap it to pull it out!";
export const WASH_WORDS = "Pop! Now rub it to wash the mud off.";
export const knockWords = (hide: DigHide, knocks: number) =>
  knocks >= KNOCKS
    ? "Crack! It's open!"
    : hide === "barrel"
      ? "Knock, knock! Hit the barrel again."
      : "Creak! Hit the crate again.";

/** The pickles' joke: one of the real diggers ate one. */
export const PICKLE = {
  ask: "Take a bite?",
  words:
    "CRUNCH! One of the real diggers really did eat one. They said it tasted great! (Please don't eat 132-year-old pickles.)",
} as const;
