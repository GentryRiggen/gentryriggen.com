import { krakenShipOf } from "./ships";
import type { ShipSpec } from "../ships/types";
import { dragsAt, FIRST_ARM_S, gripOf, HITS_TO_WIN, type Fight } from "./fight";

/**
 * The kraken in words. It is told as what it is, a tale old sailors told,
 * and the end card says so, with the true thing behind it: giant squid.
 */
type KrakenShip = Pick<ShipSpec, "id"> & Partial<Pick<ShipSpec, "kraken">>;

export const KRAKEN_TRUTH =
  "The kraken isn't real. It's a legend that sailors told long ago, maybe after seeing a giant squid. Giant squid are real! They live deep down in the dark, can grow about as long as a bus, and have eyes as big as dinner plates.";

/** Seconds she does nothing, with arms round her, before the one hint. */
const HINT_AFTER_S = 5;
/** It says so when it is about to win (s before). */
const WARNS_S = 13;

/**
 * The line up while the fight is on (`null`: none). From the fight itself,
 * so a pause holds it. The `hint` about her cannons (or what else she has)
 * comes only if nobody has thought of them, and goes for good after a few
 * seconds.
 */
export function fightLine(
  f: Fight,
  hasFired: boolean,
  hint = "Her cannons might make it let go."
): string | null {
  const c = f.clock;
  if (f.wonAt !== null)
    return c - f.wonAt < 7
      ? "It has had enough! It lets go and sinks back into the deep."
      : c - f.wonAt < 13
        ? "The sea is quiet again. She got away!"
        : null;
  if (c < 3.4) return "The wind drops. The sea goes very, very still…";
  if (c < FIRST_ARM_S) return "Bubbles. Something huge is moving under her.";
  if (c < FIRST_ARM_S + 5) return "THE KRAKEN!";
  const gripped = FIRST_ARM_S + 9;
  if (!hasFired && c > gripped + HINT_AFTER_S && c < gripped + HINT_AFTER_S + 8)
    return hint;
  if (dragsAt(f) - c < WARNS_S) return "It's pulling her under!";
  const last = f.arms.reduce((t, a) => Math.max(t, a.hitAt ?? -Infinity), -1e9);
  if (c - last < 4)
    return f.hits === 1
      ? "It let go! One arm slaps back into the sea."
      : f.hits >= HITS_TO_WIN - 2
        ? "It's nearly had enough!"
        : f.hits === Math.ceil(HITS_TO_WIN / 2)
          ? "Another arm lets go!"
          : null;
  if (c < gripped + 4 && gripOf(f) > 0.4)
    return "Its arms are wrapping round her!";
  return null;
}

/** The line up as it drags her down, `t` s in (she goes under at `sankT`). */
export function lostLine(
  t: number,
  sankT: number | null,
  gone = "She's gone under. Everybody is safe in the boats."
): string | null {
  if (t < 7) return "It's too strong! Everybody into the boats!";
  if (sankT === null) return null;
  if (t > sankT - 11 && t < sankT - 4)
    return "Down, down… the sea closes over her deck.";
  if (t > sankT && t < sankT + 4) return gone;
  return null;
}

/** Her end card. */
export function krakenEnd(ship: KrakenShip): {
  title: string;
  lines: string[];
} {
  const words = krakenShipOf(ship.id)?.words;
  if (ship.kraken === "fight")
    return {
      title: "She got away from the kraken!",
      lines: [
        words?.won ?? "It let go of her and sank back into the deep.",
        KRAKEN_TRUTH,
      ],
    };
  return {
    title: "The kraken got her!",
    lines: [
      "It wrapped its arms round her and pulled her down to the bottom of the sea. Everybody got away in the boats.",
      `It never really happened. ${words?.real ?? ""}`.trim(),
    ],
  };
}

export const KRAKEN_STORY = {
  cause: "the kraken came",
  justHit: "The kraken!",
  justBefore: "Out in deep water",
  period: "evening",
  realLabel: "The real evening",
} as const;
