import { HEAVES, SHOVES } from "./run";
import { ESCAPES } from "./finds";

export const HELLO =
  "Somebody left a plug in the bottom of the ocean. Pull the chain!";

const HEAVE_WORDS = [
  "HEAVE! It moved a bit.",
  "HEAVE! Something went glug…",
  "HEAVE! The fish look worried.",
  "HEAVE! One more!",
] as const;
export const heaveWords = (n: number) =>
  n >= HEAVES
    ? "POP!"
    : HEAVE_WORDS[Math.max(0, Math.min(HEAVE_WORDS.length, n) - 1)];

export const WHIRL_WORDS = "Whoa! Tap the sea to throw in rubber ducks!";
export const goingWords = (name: string) => `Uh-oh. There goes ${name}…`;
export const stuckWords = (name: string) =>
  `${name} is STUCK! Give her a shove!`;

const SHOVE_WORDS = [
  "Squeak! She wiggled.",
  "Harder!",
  "Pffffft. Excuse me!",
  "Nearly! Mind the propellers.",
  "One more BIG shove!",
] as const;
export const shoveWords = (n: number) =>
  n >= SHOVES
    ? "GULP!"
    : SHOVE_WORDS[Math.max(0, Math.min(SHOVE_WORDS.length, n) - 1)];

export const RIDE_WORDS = "After her! Down the plug hole!";
/** Said as she goes: `RideEvent`s that have words. */
export const RIDE_SAID: Readonly<Record<string, string>> = {
  gunk: "Eww, the gunky bit. Mind the hair!",
  glass: "Whoa! That's the MIDDLE OF THE EARTH!",
  loop: "Hold on… LOOP THE LOOP!",
  tap: "Shiny! Is that… a tap?",
  gold: "The GOLDEN one! Ten ducks!",
  splat: "SPLAT! Somebody's hair. Yuck!",
  soap: "Soap! WHEEEEE!",
  spin: "All the way round! You're UPSIDE DOWN!",
};
export const BONK_TITLE = "BONK!";
export const bonkWords = (name: string) =>
  `${name} is stuck again! In the tap, this time.`;

export const SLURP_WORDS = "Sluuuuurp… BURP!";
export const DRY_WORDS =
  "You're standing on the bottom of the sea! Look all around. What's been hiding down here?";
export const DRIVE_WORDS = "Push the way you want to go!";
/** Said on the drive: `DriveEvent`s that have words. */
export const DRIVE_SAID: Readonly<Record<string, string>> = {
  big: "BIG AIR!",
  hole: "You drove down the PLUG HOLE!",
  spat: "BUUURP! It spat you out!",
  all: "Every pearl! Your buggy is GOLD!",
  island: "You drove up on to an island!",
};
export const HEAP_WORDS = [
  "Squelch. Only seaweed.",
  "Just more seaweed. Yuck!",
  "Seaweed, seaweed, seaweed.",
] as const;
export const escapeWords = (n: number) =>
  n < ESCAPES
    ? "That rock had EYES! Where did it go?"
    : "It ran off again! Look for a rock that's looking at you.";

export const PLUG_WORDS = "Plug in. Now, where's the tap?";
export const TAP_WORDS = "There it is!";
export const SPLUTTER_WORDS = "Hmm. Something's stuck in the tap…";
export const shipOutWords = (name: string) => `It's ${name}!`;
export const DONE_TITLE = "The sea is full again!";
export const doneWords = (name: string) =>
  `Every fish is back home, and so is ${name}. She smells a bit of drains.`;
/** A 20 m hole under 11 km of sea lets out about 146,000 m³ a second; the
 *  sea is 1.3 billion km³: about 290,000 years. */
export const TRUE_WORDS =
  "The real sea has no plug. If it had a hole as wide as a tennis court is long, it would still take hundreds of thousands of years to empty!";
/** A grave is left in peace. */
export const restingWords = (ship: string, instead: string) =>
  `${ship} is resting, so ${instead} came instead.`;
export const SAFE_WORDS = "Nobody is on the ships. Everybody got off first!";
