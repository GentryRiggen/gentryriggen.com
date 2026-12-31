/** Everything said in the Giant's Kitchen. Whole sentences, each recorded. */
export const LAND_LINE =
  "Shhh! You're the size of a pea, and the giant is having a nap.";

export const PEA = {
  line: "Drive! That is a very big pea!",
  over: "Oh no! A gap!",
  plug: "Plop! After you, says the pea.",
  won: [
    "It only wanted to help! What a nice pea.",
    "Best pea ever. Do not eat that one.",
    "You ran away from a friend. Whoops!",
  ],
} as const;
export const EGG = {
  line: "There's an egg on your roof. Nobody knows why. Don't drop it!",
  crack: ["Uh oh. It cracked a bit.", "Crack! It's fine. It's probably fine."],
  hop: "It hopped back on! Clever egg.",
  hatch: "It's a chick! And it's got your flag!",
  won: [
    "It thinks you're its mum. Congratulations!",
    "Got it! Now you have a chick. Good luck!",
    "Eggs-cellent driving, Mum!",
  ],
} as const;
export const TOAST = {
  line: "Jump in the toaster! What could go wrong?",
  ding: "Ding!",
  wait: "Hmm. Is it broken?",
  huge: "Nope! Not broken!",
  look: "Where's the flag? Look up!",
  won: [
    "Butter side up! That never happens!",
    "The flag was on toast. Of course it was.",
    "You're done! Golden brown, too.",
  ],
} as const;
export const CHOP = {
  line: "You're a carrot. Those are knives. Oh dear.",
  boing: "Boing! They're made of rubber!",
  end: "Oh no. The really big one!",
  reveal: "Surprise! It was carrot cake the whole time!",
  won: [
    "It's your party! You're the guest of honour. And the topping.",
    "Nobody wanted to chop you. They wanted you to blow out the candle!",
    "Cake! Best chopping ever.",
  ],
} as const;
export const CEREAL = {
  line: "The flag is on a cornflake. Catch that cornflake!",
  miss: "It keeps floating away!",
  straw: "What is that? Is that a straw?",
  slurp: "Sluuuurp! Who drank the sea?",
  won: [
    "Somebody drank the whole level!",
    "Got it! Thank you, thirsty giant.",
    "You win breakfast!",
  ],
} as const;
export const CAT = {
  line: "What lovely soft hills. Drive over them, nice and quiet.",
  mew: "Mew? Did that hill say mew?",
  eye: "That's not a hill. That is not a hill!",
  sniff: "Don't tickle its nose. Ah. Ah. Ah!",
  sneeze: "Choo!",
  won: [
    "You parked on a cat! It's purring. It likes you!",
    "Bless you, kitty!",
    "Nobody has ever been sneezed to the finish before.",
  ],
} as const;
export const PLACE = {
  snore: "Hold on! The giant is snoring!",
  paw: "Here, kitty! It thinks you're a mouse.",
  jam: "Jam! Now you've got sticky wheels.",
} as const;

/** Said when she falls off the table. */
export const OOPS = [
  "Off the table! The gnomes threw you back.",
  "Five second rule! You're still good.",
  "Whoops-a-crumb! Up you come.",
] as const;

/** Every sentence of a level but its title line and its punchlines. */
export const saidIn = (words: object): string[] =>
  Object.entries(words)
    .filter(([k]) => k !== "line" && k !== "won")
    .flatMap(([, v]): string[] =>
      typeof v === "string" ? [v] : [...(v as readonly string[])]
    );
