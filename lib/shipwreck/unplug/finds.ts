/**
 * What is on the bottom of the sea when it has gone: eight of these a visit,
 * never laid out the same way twice. `isPretend`: ours, and the card says so.
 */
export interface SeabedFind {
  id: string;
  name: string;
  /** Said at once, in the game's own voice. */
  line: string;
  fact: string;
  isPretend?: boolean;
  /** Needs its own puddle: every animal has water. */
  isWet?: boolean;
  /** Too big to be under a heap. */
  isBig?: boolean;
}

export const SEABED_FINDS: readonly SeabedFind[] = [
  {
    id: "octopus",
    name: "The octopus who hates being found",
    line: "All right, all right. You win!",
    fact: "A real octopus can change colour and even go bumpy like a rock in less than a second.",
    isWet: true,
  },
  {
    id: "whale",
    name: "A whale in a puddle",
    line: "She was fast asleep. Now she wants her sea back, please.",
    fact: "Humpback whales sing. One song can last 20 minutes, and other whales learn it.",
    isWet: true,
    isBig: true,
  },
  {
    id: "squid",
    name: "A giant squid",
    line: "It's very shy, and somebody just took its ocean away.",
    fact: "Giant squid are real! Their eyes are as big as dinner plates, and nobody filmed one deep in the sea until 2012.",
    isWet: true,
    isBig: true,
  },
  {
    id: "submarine",
    name: "A lost yellow submarine",
    line: "Beep! Its lights still work.",
    fact: "Little submarines like this have been to the very deepest place in the sea, nearly 11 kilometres down.",
    isBig: true,
  },
  {
    id: "chest",
    name: "A treasure chest",
    line: "Gold! And one very surprised crab.",
    fact: "In 1985, divers found a real Spanish treasure ship, the Atocha, with about 40 tonnes of silver and gold.",
  },
  {
    id: "smoker",
    name: "An underwater chimney",
    line: "It's hot! Don't put your toes in.",
    fact: "Real ones are called black smokers. The water comes out hot enough to melt lead, and some crabs and worms live right beside it.",
    isBig: true,
  },
  {
    id: "angler",
    name: "An anglerfish",
    line: "Who turned the lights on?",
    fact: "Real anglerfish live where it's always dark. The little lamp on their head glows, and dinner swims right up to it.",
    isWet: true,
  },
  {
    id: "crab",
    name: "A giant spider crab",
    line: "Sideways is the only way it dances.",
    fact: "The Japanese spider crab is the biggest crab there is. Claw to claw, it's nearly as wide as a car is long.",
  },
  {
    id: "tooth",
    name: "A megalodon tooth",
    line: "It's as big as your hand. Imagine the rest of them!",
    fact: "Megalodon was a giant shark. It died out over three million years ago, but its teeth are still down there.",
  },
  {
    id: "cable",
    name: "The internet",
    line: "Careful! Somebody is watching a video through that.",
    fact: "It's true: nearly all the internet between countries goes through cables lying on the bottom of the sea.",
  },
  {
    id: "anchor",
    name: "An enormous anchor",
    line: "So that's where somebody left it.",
    fact: "One anchor on a really big ship weighs more than two elephants. The heavy chain does a lot of the holding.",
    isBig: true,
  },
  {
    id: "clam",
    name: "A giant clam",
    line: "It opened up to see what all the noise was.",
    fact: "Real giant clams can weigh as much as three grown-ups, and can live for 100 years.",
    isWet: true,
  },
  {
    id: "temple",
    name: "A sunken city",
    line: "Nobody's home. Only fish.",
    fact: "There are real towns under the sea. Pavlopetri in Greece has streets and houses about 5,000 years old.",
    isBig: true,
  },
  {
    id: "bottle",
    name: "A message in a bottle",
    line: "It says: “Please do NOT pull the plug.” Oops.",
    fact: "The oldest message in a bottle ever found had been waiting for 131 years.",
  },
  {
    id: "sock",
    name: "The missing sock",
    line: "So THIS is where they all go.",
    fact: "It would fit a giant. It smells like one, too.",
    isPretend: true,
  },
  {
    id: "soap",
    name: "A giant's bar of soap",
    line: "Whoops, slippery!",
    fact: "If the sea has a plug, somebody must have a very big bath.",
    isPretend: true,
  },
];

/** Not always there. */
export const GOLDEN: SeabedFind = {
  id: "golden-duck",
  name: "The Golden Duck",
  line: "QUACK! You found the rarest thing in the whole ocean!",
  fact: "It's only here once in a while. Not many people have seen it.",
  isPretend: true,
};

export const ALL_FINDS: readonly SeabedFind[] = [...SEABED_FINDS, GOLDEN];
export const findOf = (id: string | null): SeabedFind | null =>
  ALL_FINDS.find((f) => f.id === id) ?? null;

export const A_VISIT = 8;
/** The octopus gets away this often before it gives up. */
export const ESCAPES = 2;

/** "weed" and "mud" cover a thing until the first tap; "rock" is the
 *  octopus's own disguise. */
export type SeabedCover = "open" | "weed" | "mud" | "rock";

export interface SeabedThing {
  /** A find's id, or `heap-n`: only seaweed. */
  id: string;
  /** Round from the hole (radians) and out from it. */
  angle: number;
  r: number;
  yaw: number;
  cover: SeabedCover;
}

export interface SeabedVisit {
  things: SeabedThing[];
  /** The ids that count. */
  finds: string[];
  /** Where the octopus runs to. */
  escapes: { angle: number; r: number }[];
}

/** A small repeatable stream of numbers from one. */
export function dice(seed: number): () => number {
  let s = Math.floor(seed * 2147483646) + 1;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}

const HEAPS = 3;
/** Places round the hole: each thing has a slot to itself. */
const SLOTS = A_VISIT + 1 + HEAPS + ESCAPES;

/**
 * A visit: things never found first, the octopus always, the Golden Duck one
 * time in six. `last`: the visit before, so the same eight never come twice.
 */
export function seabedVisit(
  seed: number,
  found: readonly string[] = [],
  last: SeabedVisit | null = null
): SeabedVisit {
  const roll = dice(seed);
  const shuffle = <T>(list: readonly T[]): T[] => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(roll() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const rest = shuffle(SEABED_FINDS.filter((f) => f.id !== "octopus"));
  const rank = (f: SeabedFind) =>
    (found.includes(f.id) ? 1 : 0) + (last?.finds.includes(f.id) ? 2 : 0);
  rest.sort((a, b) => rank(a) - rank(b));
  // No more than four big ones: they would hide everything else.
  const picked: SeabedFind[] = [];
  for (const f of rest) {
    if (picked.length === A_VISIT - 1) break;
    if (f.isBig && picked.filter((p) => p.isBig).length >= 4) continue;
    picked.push(f);
  }
  const finds = ["octopus", ...picked.map((f) => f.id)];
  if (roll() < 1 / 6) finds.push(GOLDEN.id);

  const turn = roll() * Math.PI * 2;
  const slots = shuffle(
    Array.from({ length: SLOTS }, (_, i) => ({
      angle: turn + ((i + 0.25 + 0.5 * roll()) / SLOTS) * Math.PI * 2,
      near: roll(),
    }))
  );
  const place = (isBig: boolean) => {
    const s = slots.pop()!;
    return {
      angle: s.angle % (Math.PI * 2),
      r: isBig ? 84 + 26 * s.near : 46 + 30 * s.near,
    };
  };
  const things: SeabedThing[] = finds.map((id) => {
    const f = findOf(id)!;
    const cover: SeabedCover =
      id === "octopus"
        ? "rock"
        : f.isBig || f.isWet
          ? "open"
          : roll() < 0.4
            ? "weed"
            : roll() < 0.6
              ? "mud"
              : "open";
    return {
      id,
      ...place(!!f.isBig),
      yaw: (roll() - 0.5) * 1.4,
      cover: id === GOLDEN.id ? "weed" : cover,
    };
  });
  const escapes = Array.from({ length: ESCAPES }, () => place(false));
  for (let i = 0; i < HEAPS; i += 1)
    things.push({
      id: `heap-${i}`,
      ...place(false),
      yaw: roll() * 6,
      cover: "weed",
    });
  return { things, finds, escapes };
}

export const isHeap = (id: string) => id.startsWith("heap-");
