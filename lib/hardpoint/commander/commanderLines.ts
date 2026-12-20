/**
 * What the commanders say (0.8.0), one file each in ./voices. Pure data: the
 * battle goes through a moment's lines in order, across battles, so none comes
 * round again until you have heard the rest (0.62.0, ./heard.ts). Add new lines
 * anywhere; the engine never sees any of it.
 *
 * Gentry's rule: no nudging. A commander taunts, brags, bluffs and reacts,
 * but never points at the player's best move ("attack lane 2"). Lines are
 * short (4 to 12 words), punchy and clean.
 *
 * Written to be said out loud (0.58.0): each one turns at the end, and each
 * of them has a life off the battlefield that keeps coming up. Brix has a
 * crusher called Mabel; Okoro his act; Rook a clerk, Perkins, and a form for
 * everything; Harrow hounds; Varga a brass band; Kessra a courtyard of
 * statues; Vane a Mother; Rattle a crew of Steves; Wren a chair kept for
 * you; Pell cameras, and Denise.
 */

import type { CommanderId } from "./commanders";
import { BRIX } from "./voices/brix";
import { HARROW } from "./voices/harrow";
import { KESSRA } from "./voices/kessra";
import { OKORO } from "./voices/okoro";
import { PELL } from "./voices/pell";
import { RATTLE } from "./voices/rattle";
import { ROOK } from "./voices/rook";
import { VANE } from "./voices/vane";
import { VARGA } from "./voices/varga";
import { WREN } from "./voices/wren";
import { GRISTLE } from "./voices/gristle";
import { HOLLIS } from "./voices/hollis";
import { IMRE } from "./voices/imre";
import { ODELL } from "./voices/odell";
import { RATCHET } from "./voices/ratchet";
import { TELLER } from "./voices/teller";

/**
 * What a line answers. "Their" is the commander's side, "player" yours.
 * - `intro`: the entrance card, before the fight.
 * - `playerHitsWalker`: you hit their Walker (under 3 damage).
 * - `playerBigHit`: you hit their Walker for 3 or more.
 * - `playerDestroysMech`: you destroyed one of their mechs.
 * - `theyDestroyMech`: they destroyed one of yours.
 * - `theyHitWalkerHard`: they hit your Walker for 3 or more.
 * - `stalkerRevealed`: one of their Stalkers (or Shades) shows itself
 *   (you hit it, or found it).
 * - `lowHull`: their Walker is at 30% or less (once a battle).
 * - `playerLowHull`: yours is (once a battle).
 * - `playerBigOrder`: you played an order costing 2 or more (0.9.0).
 * - `theyOrder`: they played an order (0.9.0).
 * - `playerOverdrive`, `theyOverdrive`: either side's Overdrive (0.30.0).
 * - `playerDoubleKill`, `theyDoubleKill`: a second mech down in one turn, by
 *   you or by them (0.62.0, like everything below).
 * - `playerClearsBoard`, `theyClearBoard`: the last mech in play is down.
 * - `playerRepairs`, `theyRepair`: a mech or a Walker was mended.
 * - `playerTrap`, `theyTrap`: your Tripwire (or rigged mech) caught them, or
 *   theirs caught you.
 * - `longBattle`: round 10 (once a battle).
 * - `idle`: now and then as their turn starts, a word about nothing.
 */
export type Trigger =
  | "intro"
  | "playerHitsWalker"
  | "playerBigHit"
  | "playerDestroysMech"
  | "theyDestroyMech"
  | "theyHitWalkerHard"
  | "stalkerRevealed"
  | "lowHull"
  | "playerLowHull"
  | "playerBigOrder"
  | "theyOrder"
  | "idle"
  | "playerOverdrive"
  | "theyOverdrive"
  | "playerDoubleKill"
  | "theyDoubleKill"
  | "playerClearsBoard"
  | "theyClearBoard"
  | "playerRepairs"
  | "theyRepair"
  | "playerTrap"
  | "theyTrap"
  | "longBattle";

export const TRIGGERS: readonly Trigger[] = [
  "intro",
  "playerHitsWalker",
  "playerBigHit",
  "playerDestroysMech",
  "theyDestroyMech",
  "theyHitWalkerHard",
  "stalkerRevealed",
  "lowHull",
  "playerLowHull",
  "idle",
  "playerBigOrder",
  "theyOrder",
  "playerOverdrive",
  "theyOverdrive",
  "playerDoubleKill",
  "theyDoubleKill",
  "playerClearsBoard",
  "theyClearBoard",
  "playerRepairs",
  "theyRepair",
  "playerTrap",
  "theyTrap",
  "longBattle",
];

export interface CommanderVoice {
  /** A few words on who they are (the entrance and the tap-to-read card). */
  personality: string;
  lines: Record<Trigger, readonly string[]>;
  /** Typed out, line by line, as their Walker goes down. */
  defeat: readonly string[];
  /** Other last words, for the ones you beat most (0.59.0). */
  moreDefeats?: readonly (readonly string[])[];
  /** Over your loss: one of these. */
  victory: readonly string[];
}

export const COMMANDER_VOICES: Record<CommanderId, CommanderVoice> = {
  brix: BRIX,
  okoro: OKORO,
  rook: ROOK,
  harrow: HARROW,
  varga: VARGA,
  kessra: KESSRA,
  vane: VANE,
  rattle: RATTLE,
  wren: WREN,
  pell: PELL,
  ratchet: RATCHET,
  teller: TELLER,
  odell: ODELL,
  imre: IMRE,
  gristle: GRISTLE,
  hollis: HOLLIS,
};
