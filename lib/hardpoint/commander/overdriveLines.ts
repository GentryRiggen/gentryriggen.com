/**
 * What the commanders say about an Overdrive (0.30.0): yours
 * (`playerOverdrive`) and their own (`theyOverdrive`). Once a battle each,
 * so three of each is plenty. The same rules as ./commanderLines.ts: 4 to
 * 12 words, at most 60 characters, never a hint at a move.
 */

import type { CommanderId } from "./commanders";

export type OverdriveTrigger = "playerOverdrive" | "theyOverdrive";

export const OVERDRIVE_LINES: Readonly<
  Record<CommanderId, Readonly<Record<OverdriveTrigger, readonly string[]>>>
> = {
  brix: {
    playerOverdrive: [
      "Whoa! You never said it did that!",
      "That thing's not street legal!",
      "Hey! Save some yard for the rest of us!",
    ],
    theyOverdrive: [
      "Time to plug in the BIG crusher!",
      "Pulled the red lever. Always wanted to.",
      "Everything must go! Starting with you!",
    ],
  },
  okoro: {
    playerOverdrive: [
      "Oh, bravo! I didn't see the wires.",
      "A grand finale? In MY theatre?",
      "Well. That's going in my act.",
    ],
    theyOverdrive: [
      "And now, the one they came for.",
      "Ladies and gentlemen: the big finish!",
      "I kept this one up my other sleeve.",
    ],
  },
  rook: {
    playerOverdrive: [
      "That lever was clearly marked no.",
      "I was not issued a form for that.",
      "Reckless. Loud. Annoyingly effective.",
    ],
    theyOverdrive: [
      "Section nine. In case of emergency.",
      "Break glass. Pull handle. As trained.",
      "One use only. I signed for it.",
    ],
  },
  harrow: {
    playerOverdrive: [
      "So. The prey had teeth after all.",
      "Wounded things fight hardest. I know.",
      "Hm. I should have seen that coming.",
    ],
    theyOverdrive: [
      "Now you see why I waited.",
      "Wounded is not the same as finished.",
      "The last trap is always the best one.",
    ],
  },
  varga: {
    playerOverdrive: [
      "WHAT was that?! I want TEN of them!",
      "HA! Finally! Somebody brought a SHOW!",
      "My ears! My beautiful ears!",
    ],
    theyOverdrive: [
      "MAXIMUM! EVERYTHING! RIGHT NOW!",
      "You feel that rumble? That's ME!",
      "I've been saving this one ALL DAY!",
    ],
  },
  kessra: {
    playerOverdrive: [
      "You had that all along. I see.",
      "So the fire isn't out. Noted.",
      "Good. I was growing bored.",
    ],
    theyOverdrive: [
      "Nobody makes me bleed for free.",
      "Enough. The fortress wakes.",
      "This is what winter sounds like.",
    ],
  },
  vane: {
    playerOverdrive: [
      "Good heavens. Was that really necessary?",
      "How loud. How dreadfully new-money.",
      "One does not simply DO that.",
    ],
    theyOverdrive: [
      "Very well. The family heirloom, then.",
      "Grandfather's favourite. Mind the carpet.",
      "I had hoped not to raise my voice.",
    ],
  },
  rattle: {
    playerOverdrive: [
      "OH that was SO cool! I'm SO mad!",
      "No fair! Mine's better! Watch! Soon!",
      "Do it again! Do it AGAIN!",
    ],
    theyOverdrive: [
      "RED MEANS GO! RED MEANS GO!",
      "Needle's in the red, baby! YES!",
      "Nobody blink! This is the good bit!",
    ],
  },
  wren: {
    playerOverdrive: [
      "Oh. That was very bright, wasn't it.",
      "Goodness. You were saving that.",
      "I did wonder when you'd do that.",
    ],
    theyOverdrive: [
      "I'm sorry. This is the dark part.",
      "I'll just get the lights.",
      "Hush now. It's only for a moment.",
    ],
  },
  pell: {
    playerOverdrive: [
      "I KNEW it! I had a file on that!",
      "Who leaked that? WHO LEAKED THAT?",
      "That is NOT in any of my reports!",
    ],
    theyOverdrive: [
      "I see you. I see ALL of you.",
      "Every camera. Every screen. NOW!",
      "Nowhere left to hide. I checked twice.",
    ],
  },
};
