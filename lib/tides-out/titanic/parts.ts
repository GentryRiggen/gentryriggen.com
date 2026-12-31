/**
 * The twelve big parts of the Titanic that lie lost about the sea bed. Append
 * only: a save holds these ids. The facts are about the real ship, who sank in
 * 1912: true, kind and short, and never a joke about that.
 */
export const PART_IDS = [
  "funnel1",
  "funnel2",
  "funnel3",
  "funnel4",
  "wheel",
  "anchor",
  "propeller",
  "bell",
  "mast",
  "lifeboat",
  "stairs",
  "whistle",
] as const;
export type PartId = (typeof PART_IDS)[number];
export const PARTS = PART_IDS.length;

/** What it answers a honk with. */
export type PartVoice = "clang" | "ding" | "toot" | "tick" | "knock";

export interface PartKind {
  name: string;
  /** Half as high as it is, lying down: its middle is this far up. */
  r: number;
  voice: PartVoice;
  /** Said when the chain goes on, and when it is bolted back. */
  found: string;
  fact: string;
}
export const PART_KINDS: Readonly<Record<PartId, PartKind>> = {
  funnel1: {
    name: "First funnel",
    r: 3.6,
    voice: "clang",
    found: "A funnel! It's as big as a bus. Tow it home!",
    fact: "Her front funnel is on! It was so wide that a train could have driven right through it.",
  },
  funnel2: {
    name: "Second funnel",
    r: 3.6,
    voice: "clang",
    found: "Another funnel! Don't blow down it. Too late, a crab did.",
    fact: "Funnel number two! The smoke came up from twenty-nine boilers, deep down inside her.",
  },
  funnel3: {
    name: "Third funnel",
    r: 3.6,
    voice: "clang",
    found: "A funnel! Somebody was using it as a slide.",
    fact: "Funnel number three! That colour is called buff, and all the White Star ships wore it, with a black top.",
  },
  funnel4: {
    name: "Fourth funnel",
    r: 3.6,
    voice: "clang",
    found: "It's the last funnel! This one has a secret.",
    fact: "The fourth funnel! Here's the secret: no boiler smoke came out of it. It let the stale air out, and it looked splendid.",
  },
  wheel: {
    name: "Ship's wheel",
    r: 4.2,
    voice: "knock",
    found: "The ship's wheel! Now who has been steering?",
    fact: "The wheel is on! When a sailor turned it, a giant rudder moved, all the way at the other end of the ship.",
  },
  anchor: {
    name: "Anchor",
    r: 2.6,
    voice: "clang",
    found: "The anchor! It's very, very heavy. Pull!",
    fact: "The anchor is on! Her biggest one was so heavy that twenty horses had to pull it down the road.",
  },
  propeller: {
    name: "Propeller",
    r: 4.4,
    voice: "clang",
    found: "A bronze propeller! The biggest fan in the sea.",
    fact: "The propeller is on! She had three of them, and the two at the sides were taller than a giraffe.",
  },
  bell: {
    name: "Ship's bell",
    r: 3.4,
    voice: "ding",
    found: "Ding! That's the ship's bell!",
    fact: "The bell is on! When a lookout saw something straight ahead, he rang it three times.",
  },
  mast: {
    name: "Mast and crow's nest",
    r: 2.4,
    voice: "knock",
    found: "The mast, with the crow's nest! No crows. One very surprised crab.",
    fact: "Up goes the mast! The lookouts climbed a ladder inside it to get to the crow's nest.",
  },
  lifeboat: {
    name: "Lifeboat",
    r: 2.9,
    voice: "knock",
    found: "A lifeboat! Everybody in. Not you, crab.",
    fact: "The lifeboat is on! She only had twenty. Because of her, ships now carry enough for everybody.",
  },
  stairs: {
    name: "Grand staircase",
    r: 4,
    voice: "tick",
    found: "The grand staircase! Even the clock came with it.",
    fact: "The grand staircase is in! It had a carved clock, and a glass dome on top to let the daylight in.",
  },
  whistle: {
    name: "Steam whistle",
    r: 3.2,
    voice: "toot",
    found: "Toot toot! It's the whistle!",
    fact: "The whistle is on! It sat high up on a funnel, and people could hear it from miles away.",
  },
};

/** Everything else that is said about her. */
export const TITANIC_WORDS = {
  tow: "It's on the chain! Follow the arrow to the shipyard.",
  drop: "Off the chain. It'll wait for you here.",
  /** The foreman's: a gnome in a hard hat. */
  welcome:
    "Welcome to the shipyard! We're mending the Titanic. Twelve big parts are lost out there. Can you find them?",
  story:
    "The real Titanic sank in 1912. This one is ours, and we're making her as good as new.",
  honk: "Honk your horn out there. If a part is near, it answers!",
  half: "Half a ship! Which half? Best not to ask.",
  nearly: "Only one more part! Hold on to your hard hats!",
  lazy: "Tea break! Oh, it's you. Back to work, everybody!",
  finale:
    "She's finished! The lights are on, the whistle works, and... are those wheels? Who ordered wheels?",
  ready: "All aboard! Drive into the ring, and you are the Titanic!",
  aboard:
    "You are the Titanic! Honk to blow the whistle. And do mind the snowmen.",
  again:
    "Oops! We sneezed, and she fell apart. All twelve parts are lost again!",
} as const;

export const TITANIC_LINES: readonly string[] = [
  ...PART_IDS.flatMap((id) => [PART_KINDS[id].found, PART_KINDS[id].fact]),
  ...Object.values(TITANIC_WORDS),
];
