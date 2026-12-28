import { findsFor } from "../dive/finds";
import type { DiveFind } from "../dive/types";

/**
 * The beach (the Tokio Express's "Go to the beach!"): a Cornish beach after
 * a storm, where her toys wash up, as they really do. Pure: what the sea
 * brought this visit, where it hides, and what is said. Eight of the finds
 * are her dive's (`dive/finds.ts`), so one found here counts there too; the
 * rest are the beach's own, saved in the same list and in no sticker.
 */

/** How a thing lies: in plain sight, under a mound of sand to brush away,
 *  under seaweed to lift, in a rock pool, or rolling in with the waves. */
export type Hide = "open" | "sand" | "weed" | "pool" | "wave";

export interface BeachThing {
  id: string;
  hide: Hide;
  /** Metres along the beach, and down it toward the sea (−). */
  x: number;
  z: number;
  /** How it lies: turned, and tipped into the sand. */
  yaw: number;
  tip: number;
}
export type BeachFind = Pick<
  DiveFind,
  "id" | "name" | "line" | "fact" | "source"
>;

export const BEACH_HALF_M = 16;

/** The ship's own list of what was in the box (Beachcombers' Alert, 1997),
 *  as the BBC printed it, 21 July 2014. */
const BBC = "https://www.bbc.com/news/magazine-28367198";

/** The beach's own finds (never on the dive). */
const EXTRAS: readonly BeachFind[] = [
  {
    id: "daisy",
    name: "A toy daisy",
    line: "A little flower that never needs watering.",
    fact: "353,264 toy daisies fell in. A beachcomber found one that still looked new after 17 years at sea!",
    source: BBC,
  },
  {
    id: "rigging-net",
    name: "A toy ship's net",
    line: "Rigging for a tiny ship. Climb aboard!",
    fact: "26,400 of these little brown nets were in the box.",
    source: BBC,
  },
  {
    id: "cutlass",
    name: "A toy cutlass",
    line: "A sword for a pirate as tall as your finger.",
    fact: "Some of the toys in the box were for pirate sets, so little cutlasses fell in too. Arrr!",
    source: BBC,
  },
];

/** The one that doesn't turn up every visit. */
export const RARE: BeachFind = {
  id: "green-dragon",
  name: "The GREEN dragon!",
  line: "Wow! This one hardly ever washes up here.",
  fact: "The dragons in the box were black or green. One beachcomber said that if your neighbour found a green one, you'd want to run out and find one yourself!",
  source: BBC,
};
export const RARE_CHANCE = 0.2;

/** Pretend, and says so: never counted, never saved. */
export const BEACH_DUCK: Omit<BeachFind, "source"> = {
  id: "duck",
  name: "A pretend rubber duck",
  line: "Quack! We put this one here just for fun.",
  fact: "The real ducks fell off a different ship, in the Pacific, in 1992. So this one doesn't count!",
};

/** Every toy that turns up, the rare one apart. */
export const beachFinds = (): readonly BeachFind[] => [
  ...findsFor("tokio"),
  ...EXTRAS,
];
/** What the player has found, in the bucket's order. */
export function bucketOf(saved: readonly string[]): BeachFind[] {
  return [...beachFinds(), RARE].filter((f) => saved.includes(f.id));
}
export function beachFind(
  id: string | null
): Omit<BeachFind, "source"> | undefined {
  return [...beachFinds(), RARE, BEACH_DUCK].find((f) => f.id === id);
}

export const LITTER = [
  { id: "bottle", name: "a plastic bottle" },
  { id: "cup", name: "a cup" },
  { id: "rope", name: "a bit of old rope" },
  { id: "top", name: "a bottle top" },
  { id: "can", name: "a drinks can" },
] as const;
export type LitterId = (typeof LITTER)[number]["id"];

/** Mounds and seaweed with no toy in them: a hunt needs a few. */
export const DECOYS = [
  { id: "decoy-sand", hide: "sand", words: "Just more sand in there. Tricky!" },
  { id: "decoy-weed", hide: "weed", words: "Only seaweed. Squelch!" },
  {
    id: "decoy-weed-2",
    hide: "weed",
    words: "Nothing here but slimy seaweed. Eww!",
  },
] as const;

/** Toys on a visit (of all `beachFinds`), and how the first of them hide. */
export const TOYS_A_VISIT = 8;
const HIDES: readonly Hide[] = ["sand", "sand", "weed", "pool", "wave"];
/** Strokes of a finger to brush a mound away. */
export const STROKES = 3;

export interface BeachVisit {
  things: BeachThing[];
  /** The toys that count this visit. */
  toys: string[];
}

function randomFrom(seed: number): () => number {
  let a = Math.floor(seed * 4294967296) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How far down the beach each kind of place is. */
const DOWN: Record<Hide, readonly [number, number]> = {
  open: [-2.7, 0.8],
  sand: [-1.5, 0.9],
  weed: [-2.7, 0.2],
  pool: [-2.5, -1.7],
  // (Its own way in and out: `BeachScene`.)
  wave: [-4, -4],
};

function draw(
  random: () => number,
  saved: readonly string[],
  hasDuck: boolean
): BeachVisit {
  const shuffled = <T>(list: readonly T[]): T[] => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  // What is not in the bucket yet comes first, so the set can be finished.
  const all = shuffled(beachFinds().map((f) => f.id));
  const toys = [
    ...all.filter((id) => !saved.includes(id)),
    ...all.filter((id) => saved.includes(id)),
  ].slice(0, TOYS_A_VISIT);
  const hides = shuffled([
    ...HIDES,
    ...Array.from({ length: TOYS_A_VISIT - HIDES.length }, (): Hide => "open"),
  ]);
  const lies: { id: string; hide: Hide }[] = [
    ...toys.map((id, i) => ({ id, hide: hides[i] })),
    ...LITTER.map((l) => ({ id: l.id, hide: "open" as Hide })),
    ...DECOYS.map((d) => ({ id: d.id, hide: d.hide as Hide })),
  ];
  if (random() < RARE_CHANCE)
    lies.push({ id: RARE.id, hide: shuffled(HIDES)[0] });
  if (hasDuck) lies.push({ id: BEACH_DUCK.id, hide: "open" });
  // Each gets its own stretch of the beach.
  const step = (2 * BEACH_HALF_M) / lies.length;
  const things = shuffled(lies).map(({ id, hide }, i): BeachThing => {
    const [z0, z1] = DOWN[hide];
    return {
      id,
      hide,
      x: -BEACH_HALF_M + (i + 0.5) * step + (random() - 0.5) * 0.5,
      z: z0 + (z1 - z0) * random(),
      yaw: (random() - 0.5) * 2.4,
      tip: (random() - 0.5) * 0.7,
    };
  });
  return { things, toys };
}

/** A toy where it was last time: near enough the same spot. */
export const SAME_SPOT_M = 2.5;

/**
 * What the sea brought this visit, from `seed` (0 to 1): always the same
 * for the same seed, and no toy within `SAME_SPOT_M` of where it lay on
 * the visit before (`last`).
 */
export function beachVisit(
  seed: number,
  saved: readonly string[] = [],
  last: BeachVisit | null = null,
  hasDuck = false
): BeachVisit {
  const random = randomFrom(seed);
  let best = draw(random, saved, hasDuck);
  if (!last) return best;
  const repeats = (v: BeachVisit) =>
    v.things.filter((t) => {
      const was = last.things.find((l) => l.id === t.id);
      return (
        beachFind(t.id) !== undefined &&
        was !== undefined &&
        Math.abs(was.x - t.x) < SAME_SPOT_M
      );
    }).length;
  let least = repeats(best);
  for (let i = 0; i < 400 && least > 0; i += 1) {
    const next = draw(random, saved, hasDuck);
    const n = repeats(next);
    if (n < least) {
      best = next;
      least = n;
    }
  }
  return best;
}

export const BEACH_HELLO =
  "A beach in Cornwall, after a storm. Drag to walk along it, and tap what you find!";
export const BEACH_KIND =
  "Plastic doesn't belong in the sea, so beachcombers pick it up. You can help on any beach!";

/** What is said as sand is brushed or seaweed lifted. */
export function uncoverWords(hide: Hide, strokes: number): string {
  if (hide === "weed") return "Something was under the seaweed!";
  return strokes >= STROKES
    ? "There it is!"
    : "Something is in there. Brush the sand away!";
}

export function litterWords(id: LitterId, bagged: number): string {
  const name = LITTER.find((l) => l.id === id)?.name ?? "some litter";
  return bagged >= LITTER.length
    ? "That's all the litter. What a clean beach! Thank you!"
    : `Into the bag goes ${name}. Good job!`;
}
