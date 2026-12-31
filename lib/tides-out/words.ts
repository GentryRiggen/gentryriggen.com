import type { TrickKind } from "./drive";
import type { JobId } from "./ids";
import { jobOf, kindOf } from "./jobs";
import type { SurpriseId } from "./openplay";

const PLACES = ["1st", "2nd", "3rd", "4th"] as const;
export const placeWord = (n: number) => PLACES[Math.max(0, Math.min(3, n - 1))];

/** What a star asks for, short enough to sit beside it. */
export function goalWord(id: JobId, star: 0 | 1 | 2): string {
  const n = jobOf(id).goals[star];
  switch (kindOf(id)) {
    case "treasure":
      return `${n} home`;
    case "race":
      return placeWord(n);
    case "rescue":
      return `${n} fish`;
    case "hunt":
    case "chase":
      return star === 0 ? "Do it" : `${n} s`;
    case "air":
      return n.toLocaleString("en");
    case "wave":
      return n <= 100 ? "Get home" : `Bring ${n - 100}`;
  }
}

/** A result, in the job's own measure. */
export function scoreWord(id: JobId, score: number): string {
  switch (kindOf(id)) {
    case "treasure":
      return String(score);
    case "race":
    case "hunt":
    case "chase":
      return `${score.toFixed(1)} s`;
    case "rescue":
      return `${score} fish`;
    case "air":
      return score.toLocaleString("en");
    case "wave":
      return score >= 100 ? `Home with ${score - 100}` : `${score}% there`;
  }
}

const TIMES = ["", "", "Double ", "Triple ", "Quadruple "] as const;
export const trickWord = (kind: TrickKind, turns: number): string => {
  const what =
    kind === "flip" ? "flip" : kind === "backflip" ? "backflip" : "barrel roll";
  const word = turns > 4 ? `${turns}x ${what}` : `${TIMES[turns]}${what}`;
  return `${word[0].toUpperCase()}${word.slice(1)}!`;
};

/** A new line in the free drive, one at a time, until it has been done. */
export const LESSONS = [
  "Slide your thumb to drive.",
  "Drive up a ramp. In the air, hold TURBO to flip!",
  "Go anywhere you like! The garage has forty-nine cars, and they're all yours.",
] as const;

/** What a mystery box did. */
export const SURPRISE_WORDS: Readonly<
  Record<SurpriseId, readonly [shout: string, more: string]>
> = {
  rain: ["What?!", "It's raining!"],
  moon: ["Moon jumps!", "So floaty!"],
  giant: ["GIANT!", "Look at you!"],
  tiny: ["Tiny!", "Squeak!"],
  gold: ["Treasure!", "Grab it all!"],
  turbo: ["Mega turbo!", "It never runs out!"],
  disco: ["Disco!", "Everybody dance!"],
  ufo: ["Uh oh!", "Up you go!"],
  swap: ["Swap!", "Whose car is this?"],
  bouncy: ["Boing!", "Everything bounces!"],
  fireworks: ["Fireworks!", "Ooooh!"],
  parade: ["Parade!", "They're all following you!"],
};

// ---- Said as well as shown. Each is recorded whole (voice/said.ts): change
// one and record it again, `npm run voices:tides-out`.
export const HORN_WORDS = "Here comes the sea! Low ground floods first.";
export const TREASURE_HOME = "Get home!";
export const STUNT_WORDS =
  "The Stunt Park! Loops, cannons and the biggest ramps.";
export const carWords = (car: { name: string; line: string }) =>
  `${car.name}! ${car.line}`;
export const seaWords = (sea: { name: string; line: string }) =>
  `${sea.name}! ${sea.line}`;
export const foundWords = (fact: string) => `You found it! ${fact}`;
/** Its name, then what to do: two recordings. */
export const jobWords = (name: string, what: string): [string, string] => [
  /[.!?]$/.test(name) ? name : `${name}.`,
  what,
];
