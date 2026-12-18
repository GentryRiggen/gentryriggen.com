/**
 * Who flew your Walker before you (0.45.0), as the commanders tell it: a
 * line at a time, on their entrance, in place of their usual opener. The
 * other half of the story is in your Walker's rebuild scenes
 * (`REBUILT_COPY` in ../walker/stages.ts), which end it at Warlord.
 *
 * The whole of it, for whoever writes the next line: in the last war the
 * pilot was ordered forward over a village. She laid the Walker down on top
 * of it instead and let the guns hit its back. Thirty-one people and a dog
 * were underneath, two of them children who grew up to be Wren and Rattle.
 * She climbed out, walked it home in the dark and took it down into the old
 * salt workings under her farm; the next night the Stall killed every
 * Walker standing. She sealed the shaft and farmed that field for twenty
 * years, mowing round the vent, until a storm dropped it in and you climbed
 * down (0.69.0, ../walker/origin.ts). The four you fight on the way up know
 * bits of it; the leaders were there.
 *
 * The rules of ./commanderLines.ts hold: 4 to 12 words, at most 60
 * characters, never a hint at a move. Never name the player, or say "he" or
 * "she" of them.
 */

import { WALKER_STAGES, type WalkerStageId } from "../walker/stages";
import type { CommanderId } from "./commanders";

export interface Recognised {
  /** How far your Walker is rebuilt before they say it. */
  from: WalkerStageId;
  line: string;
}

/**
 * The commanders who know your Walker. All are on the ranked ladder, so any
 * faction's pilot hears them; the leaders wait until Captain, where they
 * take over from their lieutenants and the list of names has been found.
 */
export const RECOGNISED: Readonly<Partial<Record<CommanderId, Recognised>>> = {
  brix: {
    from: "standing",
    line: "I offered good money for that one. The farmer said no.",
  },
  harrow: {
    from: "standing",
    line: "I hunted that Walker a whole winter. Then it lay down.",
  },
  rook: {
    from: "standing",
    line: "Its last pilot has a trial pending. I keep losing the form.",
  },
  vane: {
    from: "armed",
    line: "My guns made those dents. I have never said sorry. Ahem.",
  },
  wren: {
    from: "armed",
    line: "I was seven. It was so quiet underneath. Sorry. Hello.",
  },
  rattle: {
    from: "armed",
    line: "Thirty-one names and a dog? The dog was MINE!",
  },
  pell: {
    from: "armed",
    line: "On the tape she climbs out and waves. At ME. How?",
  },
};

/** What each of them says when you turn up wearing their own part. */
export const TROPHY_SEEN: Readonly<Record<CommanderId, string>> = {
  brix: "Hey, my magnet arm! It's pulling my fillings out!",
  okoro: "My shrouds! I looked everywhere. Well, I couldn't see them.",
  rook: "I wondered where the top of my fort went.",
  harrow: "My long gun. I'd know that shadow anywhere.",
  varga: "MY DRONES! They never write! Not ONE letter!",
  kessra: "You wear my fan. In winter. How brave.",
  vane: "That was mine. It is dry-clean only. I do hope you knew.",
  rattle: "MY SPIKES! They look SO good on you! Give them BACK!",
  wren: "Oh, my wings. No, keep them. They like you better.",
  pell: "My antennas! So THAT'S who has been listening.",
};

/** They tell you again after this many more fights. */
const EVERY = 4;

interface Meeting {
  /** How far your Walker is rebuilt. */
  stage: WalkerStageId;
  /** Whose part it wears. */
  trophy: CommanderId | null;
  /** How many times you have fought them, drills aside. */
  fights: number;
}

/**
 * What `id` says about your Walker as they arrive, or null for their usual
 * opener: the first time you meet them and every fourth fight after, or
 * every other one while you wear their part.
 */
export function storyLine(
  id: CommanderId,
  { stage, trophy, fights }: Meeting
): string | null {
  if (trophy === id && fights % 2 === 1) return TROPHY_SEEN[id];
  const known = RECOGNISED[id];
  if (!known || fights % EVERY !== 0) return null;
  return WALKER_STAGES.indexOf(stage) >= WALKER_STAGES.indexOf(known.from)
    ? known.line
    : null;
}
