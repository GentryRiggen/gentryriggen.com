/**
 * The babies to raise, and every word said while they grow. All true, like
 * the bugs (they are read aloud): short sentences, at most 120 characters.
 */

export const BABY_IDS = ["monarch", "luna", "stick"] as const;
export type BabyId = (typeof BABY_IDS)[number];

export const RAISE_STEPS = [
  "egg",
  "eat",
  "hang",
  "wait",
  "open",
  "fly",
  "done",
] as const;
export type RaiseStep = (typeof RAISE_STEPS)[number];

/** Leaves eaten, and nights slept. */
export const LEAVES = 5;
export const DAYS = 5;

export interface Baby {
  id: BabyId;
  name: string;
  /** Said when each step begins; a stick insect has no hang or wait. */
  words: Readonly<
    Record<Exclude<RaiseStep, "hang" | "wait">, string> &
      Partial<Record<"hang" | "wait", string>>
  >;
  /** Said once it is ready to go. */
  ready: string;
  /** After each leaf, and each night. */
  eating: readonly string[];
  waiting: readonly string[];
  goodbye: string;
}

export const BABIES: Readonly<Record<BabyId, Baby>> = {
  monarch: {
    id: "monarch",
    name: "Butterfly",
    words: {
      egg: "Look! A butterfly egg, as small as a pinhead. Tap it to help it hatch.",
      eat: "Hello, little caterpillar! It's very hungry. Feed it five leaves.",
      hang: "It's full! Now it hangs upside down, in the shape of a letter J.",
      wait: "It's a chrysalis! It looks still, but inside it's turning into something new. Say good night!",
      open: "Look, it's coming out! Its wings are wet and crumpled. Let's wait while they dry.",
      fly: "Goodbye, butterfly! Have a good trip!",
      done: "You raised a monarch butterfly! A real one takes about a month. It's now flying to look for flowers.",
    },
    ready: "Its wings are dry. It's ready to fly!",
    eating: [
      "Munch munch! First it ate its own eggshell. Now it wants leaves.",
      "It only eats one plant: milkweed!",
      "It's growing so fast that its skin gets too tight. So it takes it off!",
      "Its stripes tell birds: don't eat me, I taste yucky!",
      "One more bite. It's two thousand times heavier than when it hatched!",
    ],
    waiting: [
      "Night one. Shhh.",
      "Night two. Its caterpillar body has turned to soup inside. Really!",
      "Night three. It's growing wings.",
      "Night four. Can you see orange through the shell?",
      "Night five. Something's moving!",
    ],
    goodbye: "Let it fly",
  },
  luna: {
    id: "luna",
    name: "Moon Moth",
    words: {
      egg: "Look! A luna moth's egg, as small as a crumb. Tap it to help it hatch.",
      eat: "Hello, little green caterpillar! It's very hungry. Feed it five leaves.",
      hang: "It's full! It spins a blanket of silk around itself, with a leaf on the outside.",
      wait: "This is a cocoon. Inside, it's turning into something new. Say good night!",
      open: "Here it comes! Its wings are small and wet. Let's wait while they grow big.",
      fly: "Goodbye, luna moth! It flies at night, when the moon is out.",
      done: "You raised a luna moth! A real one sleeps in its cocoon for about two weeks.",
    },
    ready: "Look at those long tails! It's ready to fly.",
    eating: [
      "Munch munch! It eats leaves from trees, like walnut and birch.",
      "Its skin got too tight, so it took it off. There was a new one underneath!",
      "If something scares it, it sits up tall and clicks its jaws. Click click!",
      "It has to eat a lot now, because a grown-up luna moth never eats.",
      "One more bite. It's as long as your finger!",
    ],
    waiting: [
      "Night one. Shhh.",
      "Night two. A real one sometimes wiggles in there, and you can hear it!",
      "Night three. It's growing wings.",
      "Night four. Sleep tight in your silk blanket.",
      "Night five. Something's moving!",
    ],
    goodbye: "Let it fly",
  },
  stick: {
    id: "stick",
    name: "Stick Insect",
    words: {
      egg: "Is this a seed? No! It's a stick insect's egg. Tap it to help it hatch.",
      eat: "Hello, tiny twig! It's hungry. Feed it five leaves.",
      open: "It's all grown up! It was never a caterpillar, and it never needed a cocoon.",
      fly: "Goodbye, stick insect! Off it goes to find a good twig.",
      done: "You raised a stick insect! Next time you see a twig, look twice.",
    },
    ready: "It's ready to go exploring!",
    eating: [
      "Munch munch! It loves the leaves of blackberry bushes.",
      "Its skin got too tight, so it climbed out of it. Now it's bigger!",
      "If it loses a leg, it can grow a new one along with a new skin!",
      "Some ants carry stick insect eggs home, just like they carry seeds.",
      "One more new skin. Look how long it is!",
    ],
    waiting: [],
    goodbye: "Let it go",
  },
};
