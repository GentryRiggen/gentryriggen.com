import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import { callsignOf } from "@/lib/hardpoint/duel/callsigns";
import type { DuelFoe, LookId } from "@/lib/hardpoint/duel/deck";
import { duelNote } from "@/lib/hardpoint/duel/match";
import { sharpnessAt } from "@/lib/hardpoint/ranked/ranks";
import { isPrestigeId } from "@/lib/hardpoint/seasons/prestige";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import type { PaintId, WalkerWho } from "../art/art";
import { PRESTIGE_VARS } from "../seasons/prestigeLooks";
import { COLOUR_VARS } from "../tree/looks";

/**
 * Who you fight in a duel (0.48.0), as the screens draw them: a callsign and
 * a Walker in place of a commander's face and lines. Words are ours, about
 * the deck; nothing is ever put in a real player's mouth.
 */
export interface Pilot {
  name: string;
  faction: FactionId;
  rank: number;
  stage: WalkerStageId;
  /** Whose pictures to show. */
  who: WalkerWho;
  noise: number;
  isSharp: boolean;
  /** Their cards' paint, and the classes of their paint and trim. */
  paint: PaintId | null;
  look: string;
  /** "Another player built this deck..." or that it is a house deck. */
  note: string;
  /** The commander whose part their Walker wears. */
  trophy: CommanderId | null;
  /** What their Walker wears, in words: nothing since 0.80.0. */
  wears: string | null;
}

const varsOf = (id: LookId | null): string =>
  id === null
    ? ""
    : isPrestigeId(id)
      ? PRESTIGE_VARS[id]
      : (COLOUR_VARS[id] ?? "");

export function pilotOf(foe: DuelFoe): Pilot {
  const { noise, isSharp } = sharpnessAt(foe.rank);
  return {
    name: callsignOf(foe.callsign),
    faction: foe.faction,
    rank: foe.rank,
    stage: foe.stage,
    who: `them-${foe.faction}`,
    noise,
    isSharp,
    paint: foe.paint,
    look: [varsOf(foe.paint), varsOf(foe.trim)].filter(Boolean).join(" "),
    note: duelNote(foe),
    trophy: foe.trophy,
    wears: null,
  };
}
