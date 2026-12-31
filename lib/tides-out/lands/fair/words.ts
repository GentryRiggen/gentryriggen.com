/** Everything said at the Funfair. Whole sentences, each recorded. */
export const LAND_LINE =
  "The Funfair! It is long past bedtime, and everything is still on.";

export const PLACE = {
  dizzy: "Hold on to your hubcaps!",
  bell: "Ding! What a strong little car.",
  puny: "Nearly. Have you tried being heavier?",
  dark: "Oh. That was the switch for everything.",
  light: "And we are back! Nobody touch that again.",
} as const;

export const RINGS = {
  line: "The flag is right in the middle. It just will not stay still.",
  off: "Hang on. Are the horses allowed off?",
  won: [
    "What goes around comes around. Usually on a horse.",
    "He only wanted to see where the rest of the fair was.",
    "That horse has been going round since breakfast. Let him have a lie down.",
  ],
} as const;

export const DODGE = {
  line: "He has the flag, and he would rather not be bumped.",
  pass: "Butterfingers! Now that one has it.",
  yours: "It is yours! Oh dear. Now everybody has noticed.",
  lost: "Bumped! He has it now. Go and be rude to him.",
  won: [
    "Everybody bumped into everybody. Very good dodging.",
    "They will be sorting out that pile until Tuesday.",
    "Please drive carefully on your way out. Ha! Only joking.",
  ],
} as const;

export const WHEEL = {
  line: "The flag is on the big wheel. So is a lot of up.",
  heavy: "You are the heaviest thing on this wheel. No offence.",
  clunk: "Clunk. What was that clunk?",
  roll: "That was the bit that holds the wheel on!",
  won: [
    "Best seat at the fair, and it goes places!",
    "That is what they mean by a big wheel getting about.",
    "Lovely view. Several of them, in fact.",
  ],
} as const;

export const GHOSTS = {
  line: "One of these ghosts is only a flag in a sheet. Boo!",
  mop: "That is a mop. Sorry, mop.",
  hats: "And that is a hat stand. It is only haunted by hats.",
  hoover: "That one is the hoover. It is on its break.",
  sheet: "Nobody move. They think you are one of them.",
  tall: "Who is that tall one? Nobody has ever met him.",
  lonely: "They are far more scared of you, you know.",
  won: [
    "It was the tall one. It is always the tall one.",
    "The ghosts say you must come again. They mean the mop.",
    "Not one person was haunted. A very poor haunted house.",
  ],
} as const;

export const CLAW = {
  line: "You are a prize. The flag is out there. Try not to look cuddly.",
  first: "It dropped you. They always drop you.",
  second: "So close! He is getting another coin.",
  cow: "He wanted the car. He has got a cow.",
  third: "He has got you! Somebody has actually won!",
  won: [
    "He spent all his pocket money, and he has won a car.",
    "Nobody has ever got out of one of these before.",
    "Best prize ever. It even honks.",
  ],
} as const;

export const COASTER = {
  line: "You are at the front. Some of the track is on order.",
  low: "The scenic route! Nobody ever goes down there.",
  gnomes: "Quick, lads! She is coming! Keep building!",
  out: "They have run out of track. Oh no. They are waving.",
  won: [
    "A perfect landing. Please keep your arms inside the car.",
    "Full marks. The gnomes would like their track back.",
    "They will finish building it tomorrow. Probably.",
  ],
  oops: [
    "That bit was missing. Back you go, a little quicker.",
    "Mind the gap! That one there. That gap.",
    "Turbo goes further. So we have heard.",
  ],
} as const;

/** Every sentence of a level but its title line, punchlines and falls. */
export const saidIn = (words: object): string[] =>
  Object.entries(words)
    .filter(([k]) => !["line", "won", "oops"].includes(k))
    .map(([, v]) => v as string);
