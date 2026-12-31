/** Everything said Inside the Arcade. Whole sentences, each recorded. */
export const LAND_LINE =
  "An arcade machine has swallowed you whole. It did say insert car.";

export const PLACE = {
  stick: "Something is moving that giant stick. Is it you? It is you.",
  thump: "You gave it a good thump. Works every time.",
} as const;

export const FROGS = {
  line: "The flag is on the other side. Mind the frogs. They cannot drive.",
  hop: "They are frogs. Of course they hop.",
  left: "The other side has driven off!",
  again: "There it goes again. Somebody has a job to get to.",
  ribbit: "Ribbit! He says you came out of nowhere.",
  won: [
    "Why did the car cross the road? To get to the lorry!",
    "You made it to the other side. The other side is very late for work.",
  ],
} as const;

export const SNAKE = {
  line: "Eat the blocks. Whatever you do, do not run into yourself.",
  ouch: "Ouch! That was you, that was.",
  on: "Now the flag has got on at the back.",
  wait: "The flag is right behind you. No, right behind you.",
  won: [
    "You ran into yourself. Exactly as we did not say!",
    "You have caught up with yourself at last. How have you been?",
  ],
} as const;

export const SPACE = {
  line: "The gnomes are coming down! Honk at them. They hate that.",
  boot: "That was a welly. He will want it back.",
  down: "They got all the way down, and forgot what they came for.",
  last: "That is the last one. He has had a lot of sweets.",
  puffed: "Too many sweets. He has a tummy ache.",
  won: [
    "The garden is safe. It was their garden, but never mind.",
    "Honked at, in space, by a car. He will be telling everybody.",
  ],
} as const;

export const PLATFORM = {
  line: "The flag is that way. Honk, and she hops.",
  gnome: "There was a gnome in that block. He would like his ceiling back.",
  train: "This train is for cars only. What luck!",
  tall: "That is a tall pole. That is much too tall.",
  timber: "Please do not lean on the pole. Oh.",
  won: [
    "Nobody said the flag had to stay up there.",
    "If you cannot get up to the flag, the flag can come down to you.",
  ],
} as const;

export const BRICKS = {
  line: "The flag is behind the wall. Here is a ball. You are the bat.",
  miss: "Never mind. It always comes back.",
  friends: "The ball has brought some friends.",
  more: "And they have brought all their friends.",
  won: [
    "That was a perfectly good wall.",
    "Somebody will have to put that wall back. Not you. You are a bat.",
  ],
} as const;

export const MAZE = {
  line: "The flag is outside. You are inside. So are they.",
  hug: "Splat! It only wanted a cuddle.",
  sorry: "Oh. Now they are very, very sorry.",
  again: "They have stopped being sorry. Find another big one.",
  out: "Hang on. Who is playing this game?",
  you: "Oh. It was you all along.",
  won: [
    "Game over. You beat the whole machine!",
    "That was the very last flag in here. The gnomes would like another go.",
  ],
} as const;

/** Said when she falls off somewhere. */
export const OOPS = [
  "Mind the gap. That was the gap.",
  "Down you went. Up you come. Same car.",
  "The floor is only painted on, there.",
] as const;

/** Every sentence but its first line and its punchlines. */
export const saidIn = (words: object): string[] =>
  Object.entries(words)
    .filter(([k]) => k !== "line" && k !== "won")
    .flatMap(([, v]): string[] =>
      typeof v === "string" ? [v] : [...(v as readonly string[])]
    );
