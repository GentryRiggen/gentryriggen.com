import type { TrickKind } from "./drive";
import type { SurpriseId } from "./openplay";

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
export const STUNT_WORDS =
  "The Stunt Park! Loops, cannons and the biggest ramps.";
export const carWords = (car: { name: string; line: string }) =>
  `${car.name}! ${car.line}`;
export const seaWords = (sea: { name: string; line: string }) =>
  `${sea.name}! ${sea.line}`;
export const foundWords = (fact: string) => `You found it! ${fact}`;
