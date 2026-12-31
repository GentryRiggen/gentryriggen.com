/** Everything said on Goat Mountain. Whole sentences, each recorded. */
export const LAND_LINE =
  "Goat Mountain! Lovely views. Please do not stare at the goats.";

export const BALL = {
  line: "It is downhill all the way. Mind the snow!",
  chalet: "You have picked up a house. Somebody is still in the bath.",
  tooSmall: "Not quite big enough. Hit it again!",
  won: [
    "You have been bowled over. So has everybody else.",
    "Please put the village back where you found it.",
  ],
} as const;

export const BUTT = {
  line: "The flag is up there. That cliff is far too steep for a car.",
  stare: "That goat has been looking at you for quite a while.",
  second: "Oh good. A bigger one.",
  tiny: "Aww. This one is only little.",
  won: [
    "Never, ever laugh at a small goat.",
    "Up you go! Goats are nature's lifts.",
  ],
} as const;

export const HUSH = {
  line: "Shhh! Do not wake the avalanche.",
  goat: "It was not you. It was the goat!",
  you: "Well, it is awake now.",
  surf: "You are on top of it! Steer!",
  late: "Everybody seems to be coming.",
  won: [
    "Fastest way down the mountain. Nobody tell the bus.",
    "The avalanche says thank you, and good night.",
  ],
} as const;

export const YETI = {
  line: "Do not look now, but there is a yeti behind you.",
  wait: "He is shouting something. Best not to listen!",
  please: "Did that yeti just say please?",
  puffed: "He only wanted to give you your flag back!",
  won: [
    "You dropped it. He ran all that way!",
    "What a nice yeti. He needs a sit down now.",
  ],
} as const;

export const ECHO = {
  line: "Give the mountain a honk. It always honks back.",
  ice: "Look at that! A bridge.",
  faint: "Do not worry. Goats do that.",
  quiet: "Nothing. How very rude.",
  behind: "It went the long way round!",
  won: [
    "The mountain had the last honk.",
    "That echo has been all round the world. It is tired.",
  ],
} as const;

export const PEAK = {
  line: "You are a goat now. Do try to keep up.",
  hat: "That was not a mountain. That was a hat!",
  cone: "And that one is a pudding.",
  bath: "Sorry! He was in the bath.",
  stack: "It is goats all the way up.",
  won: [
    "Top goat! Nobody is even surprised.",
    "Peak performance. You may go back to being a car.",
  ],
} as const;

export const PLACE = {
  chew: "Did that statue just chew?",
  alive: "That is not a statue. Hold on to your wheels!",
  butted: "Do not park next to the goats.",
} as const;

/** Said when she falls off, up here. */
export const OOPS = [
  "The cloud says no thank you. Up you come!",
  "Boing! Clouds are springier than they look.",
  "A goat saw that. It did not even blink.",
] as const;
