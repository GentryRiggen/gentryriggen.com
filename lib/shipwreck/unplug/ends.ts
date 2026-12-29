/**
 * Where the drain comes out (1.100): four places at the end of the pipe, each
 * with four things to poke, a big moment once they have all been poked, and
 * a flush to go home by. Pure; `components/shipwreck/unplug/ends` draws them.
 */
export const END_IDS = ["loo", "bath", "moon", "lost"] as const;
export type EndId = (typeof END_IDS)[number];

export interface Poke {
  id: string;
  /** For a button: "Poke the …". */
  name: string;
  /** Said the first time, and after that. */
  lines: readonly [string, string];
}
export interface End {
  id: EndId;
  name: string;
  hello: string;
  pokes: readonly Poke[];
  /** The big moment. */
  all: string;
}

export const ENDS: Readonly<Record<EndId, End>> = {
  loo: {
    id: "loo",
    name: "the toilet",
    hello: "Oh no. Oh NO. It's a TOILET!",
    pokes: [
      {
        id: "cat",
        name: "cat",
        lines: ["MEOW! It thinks you're a fish.", "Paws off the ship, puss!"],
      },
      {
        id: "roll",
        name: "toilet roll",
        lines: ["Wheee! There goes the whole roll!", "Somebody needed that."],
      },
      {
        id: "lid",
        name: "lid",
        lines: ["BANG! Who turned out the lights?", "BANG! Mind your funnels!"],
      },
      {
        id: "plunger",
        name: "plunger",
        lines: ["SCHLOOOP! SCHLOOOP!", "It gave you a big kiss."],
      },
    ],
    all: "The toilet did a BURP! It was full of DUCKS!",
  },
  bath: {
    id: "bath",
    name: "the giant's bath",
    hello: "You shot out of a GIANT'S tap! Whose bath is this?",
    pokes: [
      {
        id: "toes",
        name: "toes",
        lines: ["Hee hee! That TICKLES!", "Not the LITTLE one! Hee hee!"],
      },
      {
        id: "duck",
        name: "giant duck",
        lines: [
          "SQUEEEAK! Hold on tight!",
          "That duck is bigger than a house.",
        ],
      },
      {
        id: "soap",
        name: "soap",
        lines: ["Whoops! It's slippery!", "Catch it! Catch it! Too late."],
      },
      {
        id: "tap",
        name: "tap",
        lines: ["Glug, glug… SPLOSH!", "That's how you got here."],
      },
    ],
    all: "WHO PUT A SHIP IN MY BATH?",
  },
  moon: {
    id: "moon",
    name: "the Moon",
    hello: "You flew all the way to the MOON! So THIS is where the water went!",
    pokes: [
      {
        id: "diver",
        name: "alien on the diving board",
        lines: ["CANNONBALL!", "Nine out of ten! His feet were messy."],
      },
      {
        id: "floaty",
        name: "alien in the floaty",
        lines: ["Round and round! Now he feels sick.", "Again! Again!"],
      },
      {
        id: "tan",
        name: "sunbathing alien",
        lines: ["Shhh! He's getting a moon tan.", "You woke him up AGAIN!"],
      },
      {
        id: "earth",
        name: "Earth",
        lines: ["That's home! It's leaking.", "Oops. Everybody hold on!"],
      },
    ],
    all: "A UFO! It wants to take your ship for a ride!",
  },
  lost: {
    id: "lost",
    name: "the Land of Lost Things",
    hello: "Everything that ever went down a drain comes HERE!",
    pokes: [
      {
        id: "king",
        name: "King Sock",
        lines: [
          "I am KING SOCK! Have you seen my other foot?",
          "Bow down! And hold your nose.",
        ],
      },
      {
        id: "socks",
        name: "odd socks",
        lines: ["So THAT'S where all the socks go!", "Hop! Hop! Hop!"],
      },
      {
        id: "dino",
        name: "dinosaur at the piano",
        lines: ["He only knows one song.", "It's hard with such little arms."],
      },
      {
        id: "pile",
        name: "pile of lost things",
        lines: ["KABOOM! Did you see your lunch box?", "It's raining toilets!"],
      },
    ],
    all: "Everybody DANCE!",
  },
};

/** A place not seen yet while there is one; never the last one again. */
export function nextEnd(
  seen: readonly string[],
  last: EndId | null,
  roll: number
): EndId {
  const fresh = END_IDS.filter((id) => !seen.includes(id) && id !== last);
  const from = fresh.length > 0 ? fresh : END_IDS.filter((id) => id !== last);
  return from[Math.min(from.length - 1, Math.floor(roll * from.length))];
}

/** Seconds from the pipe to the splash, and from the flush to home. */
export const LAND_S = 1.7;
export const FLUSH_S = 2.6;
/** The last poke is seen out before the big moment. */
const ALL_AFTER_S = 2.4;

export interface Stay {
  id: EndId;
  t: number;
  /** When each was last poked, and how often. */
  poked: Map<string, { at: number; n: number }>;
  allAt: number | null;
  flushAt: number | null;
  isOver: boolean;
}
export type StayEvent = "land" | "all" | "home";

export const newStay = (id: EndId): Stay => ({
  id,
  t: 0,
  poked: new Map(),
  allAt: null,
  flushAt: null,
  isOver: false,
});

/** Pokes a thing: what it says, or null when it is not to be poked now. */
export function poke(stay: Stay, id: string): string | null {
  const it = ENDS[stay.id].pokes.find((p) => p.id === id);
  if (!it || stay.flushAt !== null || stay.t < LAND_S) return null;
  const was = stay.poked.get(id);
  // Let it finish what it is doing.
  if (was && stay.t - was.at < 1) return null;
  stay.poked.set(id, { at: stay.t, n: (was?.n ?? 0) + 1 });
  return it.lines[was ? 1 : 0];
}

export function flush(stay: Stay): boolean {
  if (stay.flushAt !== null || stay.t < LAND_S) return false;
  stay.flushAt = stay.t;
  return true;
}

export function stepStay(stay: Stay, dt: number): StayEvent[] {
  if (stay.isOver) return [];
  const was = stay.t;
  stay.t += dt;
  const events: StayEvent[] = [];
  if (was < LAND_S && stay.t >= LAND_S) events.push("land");
  if (stay.flushAt !== null) {
    if (stay.t - stay.flushAt >= FLUSH_S) {
      stay.isOver = true;
      events.push("home");
    }
    return events;
  }
  if (stay.allAt === null && stay.poked.size === ENDS[stay.id].pokes.length) {
    const last = Math.max(...[...stay.poked.values()].map((p) => p.at));
    if (stay.t - last >= ALL_AFTER_S) {
      stay.allAt = stay.t;
      events.push("all");
    }
  }
  return events;
}
